<?php

namespace App\Http\Controllers\Api\V1;

use App\Billing\Entitlements;
use App\Billing\Gateways\GatewayResolver;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingController extends Controller
{
    public function __construct(
        protected GatewayResolver $gatewayResolver
    ) {}

    /**
     * POST /billing/checkout
     */
    public function checkout(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'plan' => ['sometimes', 'string', 'in:premium'],
            'period' => ['sometimes', 'string', 'in:month,year'],
            'gateway' => ['sometimes', 'string', 'in:paystack,stripe'],
        ]);

        $plan = $validated['plan'] ?? 'premium';
        $period = $validated['period'] ?? 'month';
        $overrideGateway = $validated['gateway'] ?? null;

        $gateway = $this->gatewayResolver->resolve($user, $request, $overrideGateway);
        $checkoutUrl = $gateway->createCheckoutSession($user, $plan, $period);

        return ApiResponse::success([
            'checkout_url' => $checkoutUrl,
            'plan' => $plan,
            'period' => $period,
        ]);
    }

    /**
     * GET /billing/subscription
     */
    public function subscription(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $entitlements = Entitlements::for($user);

        /** @var Subscription|null $sub */
        $sub = $user->subscriptions()
            ->where('status', 'active')
            ->latest('created_at')
            ->first();

        if (! $sub) {
            return ApiResponse::success([
                'plan' => 'free',
                'status' => 'active',
                'source' => 'none',
                'subscription' => null,
            ]);
        }

        $manageUrl = null;
        if ($sub->isStoreSubscription()) {
            $manageUrl = $sub->manage_url ?: (
                $sub->source === 'play_store'
                    ? 'https://play.google.com/store/account/subscriptions'
                    : 'https://apps.apple.com/account/subscriptions'
            );
        }

        return ApiResponse::success([
            'id' => $sub->id,
            'plan' => $entitlements->plan(),
            'source' => $sub->source ?? $sub->gateway,
            'status' => $sub->status,
            'period' => $sub->period,
            'current_period_end' => $sub->current_period_end?->toIso8601String() ?? $sub->ends_at?->toIso8601String(),
            'cancel_at_period_end' => (bool) $sub->cancel_at_period_end,
            'manage_url' => $manageUrl,
        ]);
    }

    /**
     * POST /billing/cancel
     */
    public function cancel(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Subscription|null $sub */
        $sub = $user->subscriptions()
            ->where('status', 'active')
            ->latest('created_at')
            ->first();

        if (! $sub) {
            return ApiResponse::error('no_active_subscription', 'You do not have an active subscription to cancel.', status: 404);
        }

        if ($sub->isStoreSubscription()) {
            $manageUrl = $sub->manage_url ?: (
                $sub->source === 'play_store'
                    ? 'https://play.google.com/store/account/subscriptions'
                    : 'https://apps.apple.com/account/subscriptions'
            );

            return ApiResponse::error(
                code: 'store_subscription_cannot_be_cancelled',
                message: 'In-app subscriptions must be cancelled through your app store settings.',
                meta: [
                    'manage_url' => $manageUrl,
                    'source' => $sub->source,
                ],
                status: 400
            );
        }

        $gateway = $this->gatewayResolver->resolve($user, $request, $sub->gateway ?: $sub->source);
        $gateway->cancelSubscription($sub);

        return ApiResponse::success([
            'message' => 'Your subscription has been cancelled and will end at the current billing period.',
            'cancel_at_period_end' => true,
            'current_period_end' => $sub->current_period_end?->toIso8601String() ?? $sub->ends_at?->toIso8601String(),
        ]);
    }

    /**
     * POST /billing/resume
     */
    public function resume(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Subscription|null $sub */
        $sub = $user->subscriptions()
            ->where('cancel_at_period_end', true)
            ->latest('created_at')
            ->first();

        if (! $sub) {
            return ApiResponse::error('no_cancelled_subscription', 'No pending cancelled subscription found to resume.', status: 404);
        }

        if ($sub->isStoreSubscription()) {
            return ApiResponse::error(
                code: 'store_subscription_cannot_be_managed',
                message: 'Store subscriptions must be managed directly on Apple App Store or Google Play.',
                status: 400
            );
        }

        $gateway = $this->gatewayResolver->resolve($user, $request, $sub->gateway ?: $sub->source);
        $gateway->resumeSubscription($sub);

        return ApiResponse::success([
            'message' => 'Your subscription has been resumed successfully.',
            'status' => 'active',
            'cancel_at_period_end' => false,
        ]);
    }

    /**
     * GET /billing/receipts
     */
    public function receipts(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $gateway = $this->gatewayResolver->resolve($user, $request);
        $receipts = $gateway->getReceipts($user);

        return ApiResponse::success($receipts);
    }

    /**
     * POST /billing/restore
     */
    public function restore(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        // Check if there are active subscriptions or simulate store sync
        $entitlements = Entitlements::for($user);

        return ApiResponse::success([
            'message' => 'Purchases restored successfully.',
            'plan' => $entitlements->plan(),
            'is_premium' => $entitlements->isPremium(),
            'entitlements' => $entitlements->limits(),
        ]);
    }
}
