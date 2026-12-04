<?php

namespace App\Http\Controllers\Api\V1;

use App\Billing\Gateways\PaystackGateway;
use App\Billing\Gateways\StripeGateway;
use App\Billing\RevenueCatHandler;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Models\WebhookEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class WebhookController extends Controller
{
    public function __construct(
        protected PaystackGateway $paystackGateway,
        protected StripeGateway $stripeGateway,
        protected RevenueCatHandler $revenueCatHandler
    ) {}

    /**
     * POST /webhooks/paystack
     */
    public function paystack(Request $request): JsonResponse
    {
        $signature = (string) $request->header('x-paystack-signature', '');
        $payloadRaw = (string) $request->getContent();

        if (! $this->paystackGateway->verifyWebhookSignature($payloadRaw, $signature)) {
            return ApiResponse::error('invalid_signature', 'Invalid Paystack webhook signature.', status: 400);
        }

        /** @var array<string, mixed> $payload */
        $payload = $request->all();
        $event = (string) ($payload['event'] ?? '');
        $data = (array) ($payload['data'] ?? []);
        $eventId = (string) ($data['id'] ?? $data['reference'] ?? uniqid('pstk_evt_'));

        // Idempotency check
        if (WebhookEvent::isProcessed('paystack', $eventId)) {
            return response()->json(['received' => true, 'duplicate' => true]);
        }

        $customerEmail = (string) ($data['customer']['email'] ?? '');
        $metadata = (array) ($data['metadata'] ?? []);
        $userId = $metadata['user_id'] ?? null;

        $user = null;
        if ($userId) {
            $user = User::find($userId);
        }
        if (! $user && $customerEmail) {
            $user = User::where('email', $customerEmail)->first();
        }

        $premiumPlan = Plan::where('slug', 'premium')->first();

        if ($user && in_array($event, ['charge.success', 'subscription.create', 'invoice.create'], true)) {
            $reference = (string) ($data['reference'] ?? $eventId);
            $subCode = (string) ($data['subscription_code'] ?? $reference);
            $amount = isset($data['amount']) ? round(((float) $data['amount']) / 100, 2) : 19.00;
            $currency = (string) ($data['currency'] ?? 'NGN');
            $period = ($metadata['period'] ?? null) === 'year' ? 'year' : 'month';
            $periodEnd = $period === 'year' ? now()->addYear() : now()->addMonth();

            Subscription::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'source' => 'paystack',
                ],
                [
                    'plan_id' => $premiumPlan?->id,
                    'gateway' => 'paystack',
                    'gateway_reference' => $subCode,
                    'external_id' => $subCode,
                    'product' => 'smartsplit_premium_'.$period,
                    'status' => 'active',
                    'amount' => $amount,
                    'currency' => $currency,
                    'period' => $period,
                    'current_period_end' => $periodEnd,
                    'cancel_at_period_end' => false,
                    'renews_at' => $periodEnd,
                ]
            );

            // Record payment
            Payment::updateOrCreate(
                ['gateway_reference' => $reference],
                [
                    'user_id' => $user->id,
                    'gateway' => 'paystack',
                    'status' => 'succeeded',
                    'amount' => $amount,
                    'currency' => $currency,
                    'period' => $period,
                    'paid_at' => now(),
                    'customer_email' => $user->email,
                    'customer_name' => $user->name,
                ]
            );
        } elseif ($user && in_array($event, ['subscription.disable', 'subscription.not_renew'], true)) {
            Subscription::where('user_id', $user->id)
                ->where('source', 'paystack')
                ->update([
                    'cancel_at_period_end' => true,
                    'cancelled_at' => now(),
                ]);
        }

        // Record processed webhook event
        WebhookEvent::create([
            'gateway' => 'paystack',
            'event_id' => $eventId,
            'event_type' => $event,
            'payload' => $payload,
            'processed_at' => now(),
        ]);

        return response()->json(['received' => true]);
    }

    /**
     * POST /webhooks/stripe
     */
    public function stripe(Request $request): JsonResponse
    {
        $signature = (string) $request->header('stripe-signature', '');
        $payloadRaw = (string) $request->getContent();

        if (! $this->stripeGateway->verifyWebhookSignature($payloadRaw, $signature)) {
            return ApiResponse::error('invalid_signature', 'Invalid Stripe webhook signature.', status: 400);
        }

        /** @var array<string, mixed> $payload */
        $payload = $request->all();
        $eventId = (string) ($payload['id'] ?? uniqid('str_evt_'));
        $eventType = (string) ($payload['type'] ?? '');
        $dataObject = (array) ($payload['data']['object'] ?? []);

        // Idempotency check
        if (WebhookEvent::isProcessed('stripe', $eventId)) {
            return response()->json(['received' => true, 'duplicate' => true]);
        }

        $customerEmail = (string) ($dataObject['customer_email'] ?? $dataObject['email'] ?? '');
        $clientRefId = (string) ($dataObject['client_reference_id'] ?? '');
        $metadata = (array) ($dataObject['metadata'] ?? []);
        $userId = $metadata['user_id'] ?? $clientRefId;

        $user = null;
        if ($userId) {
            $user = User::find($userId);
        }
        if (! $user && $customerEmail) {
            $user = User::where('email', $customerEmail)->first();
        }

        $premiumPlan = Plan::where('slug', 'premium')->first();

        if ($user && in_array($eventType, ['checkout.session.completed', 'customer.subscription.created', 'customer.subscription.updated', 'invoice.payment_succeeded'], true)) {
            $subId = (string) ($dataObject['subscription'] ?? $dataObject['id'] ?? uniqid('sub_'));
            $amount = isset($dataObject['amount_total']) ? round(((float) $dataObject['amount_total']) / 100, 2) : 19.00;
            $period = ($metadata['period'] ?? null) === 'year' ? 'year' : 'month';

            $periodEnd = isset($dataObject['current_period_end'])
                ? Carbon::createFromTimestamp((int) $dataObject['current_period_end'])
                : now()->addMonth();

            $cancelAtPeriodEnd = (bool) ($dataObject['cancel_at_period_end'] ?? false);

            Subscription::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'source' => 'stripe',
                ],
                [
                    'plan_id' => $premiumPlan?->id,
                    'gateway' => 'stripe',
                    'gateway_reference' => $subId,
                    'external_id' => $subId,
                    'product' => 'smartsplit_premium_'.$period,
                    'status' => 'active',
                    'amount' => $amount,
                    'currency' => strtoupper((string) ($dataObject['currency'] ?? 'USD')),
                    'period' => $period,
                    'current_period_end' => $periodEnd,
                    'cancel_at_period_end' => $cancelAtPeriodEnd,
                    'renews_at' => $periodEnd,
                ]
            );

            // Record payment
            Payment::updateOrCreate(
                ['gateway_reference' => (string) ($dataObject['payment_intent'] ?? $dataObject['id'] ?? $eventId)],
                [
                    'user_id' => $user->id,
                    'gateway' => 'stripe',
                    'status' => 'succeeded',
                    'amount' => $amount,
                    'currency' => strtoupper((string) ($dataObject['currency'] ?? 'USD')),
                    'period' => $period,
                    'paid_at' => now(),
                    'customer_email' => $user->email,
                    'customer_name' => $user->name,
                ]
            );
        } elseif ($user && $eventType === 'customer.subscription.deleted') {
            Subscription::where('user_id', $user->id)
                ->where('source', 'stripe')
                ->update([
                    'status' => 'cancelled',
                    'cancelled_at' => now(),
                ]);
        }

        // Record processed webhook event
        WebhookEvent::create([
            'gateway' => 'stripe',
            'event_id' => $eventId,
            'event_type' => $eventType,
            'payload' => $payload,
            'processed_at' => now(),
        ]);

        return response()->json(['received' => true]);
    }

    /**
     * POST /webhooks/revenuecat
     */
    public function revenuecat(Request $request): JsonResponse
    {
        $authHeader = $request->header('Authorization');
        if (! $this->revenueCatHandler->verifyAuthHeader($authHeader)) {
            return ApiResponse::error('unauthorized', 'Invalid RevenueCat authorization header.', status: 401);
        }

        /** @var array<string, mixed> $payload */
        $payload = $request->all();
        $this->revenueCatHandler->handle($payload);

        return response()->json(['received' => true]);
    }
}
