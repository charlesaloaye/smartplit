<?php

namespace App\Billing\Gateways;

use App\Billing\PlanPricing;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class StripeGateway implements PaymentGateway
{
    public function createCheckoutSession(User $user, string $plan = 'premium', string $period = 'month'): string
    {
        $secretKey = config('services.stripe.secret');
        $reference = 'cs_'.Str::random(24);

        if (! empty($secretKey) && ! app()->environment('testing')) {
            try {
                $amount = (int) round(PlanPricing::amountFor($period) * 100); // in cents
                $response = Http::withToken($secretKey)
                    ->asForm()
                    ->post('https://api.stripe.com/v1/checkout/sessions', [
                        'customer_email' => $user->email,
                        'mode' => 'subscription',
                        'success_url' => url('/billing/callback?gateway=stripe&session_id={CHECKOUT_SESSION_ID}'),
                        'cancel_url' => url('/billing/cancel'),
                        'client_reference_id' => (string) $user->id,
                        'metadata' => [
                            'user_id' => $user->id,
                            'user_ulid' => $user->getPublicId(),
                            'plan' => $plan,
                            'period' => $period,
                        ],
                        'line_items' => [
                            [
                                'price_data' => [
                                    'currency' => 'usd',
                                    'product_data' => [
                                        'name' => 'SmartSplit '.ucfirst($plan),
                                    ],
                                    'unit_amount' => $amount,
                                    'recurring' => [
                                        'interval' => $period === 'year' ? 'year' : 'month',
                                    ],
                                ],
                                'quantity' => 1,
                            ],
                        ],
                    ]);

                if ($response->successful() && ! empty($response->json('url'))) {
                    return (string) $response->json('url');
                }
            } catch (\Throwable) {
                // Fallback to simulated checkout URL
            }
        }

        PlanPricing::abortUnlessSimulatedCheckoutAllowed();

        return "https://checkout.stripe.com/c/pay/{$reference}";
    }

    public function cancelSubscription(Subscription $subscription): void
    {
        $secretKey = config('services.stripe.secret');
        $stripeSubId = $subscription->external_id ?: $subscription->gateway_reference;

        if (! empty($secretKey) && ! empty($stripeSubId) && ! app()->environment('testing')) {
            try {
                Http::withToken($secretKey)
                    ->asForm()
                    ->post("https://api.stripe.com/v1/subscriptions/{$stripeSubId}", [
                        'cancel_at_period_end' => 'true',
                    ]);
            } catch (\Throwable) {
                // Proceed
            }
        }

        $subscription->update([
            'cancel_at_period_end' => true,
            'cancelled_at' => now(),
        ]);
    }

    public function resumeSubscription(Subscription $subscription): void
    {
        $secretKey = config('services.stripe.secret');
        $stripeSubId = $subscription->external_id ?: $subscription->gateway_reference;

        if (! empty($secretKey) && ! empty($stripeSubId) && ! app()->environment('testing')) {
            try {
                Http::withToken($secretKey)
                    ->asForm()
                    ->post("https://api.stripe.com/v1/subscriptions/{$stripeSubId}", [
                        'cancel_at_period_end' => 'false',
                    ]);
            } catch (\Throwable) {
                // Proceed
            }
        }

        $subscription->update([
            'cancel_at_period_end' => false,
            'cancelled_at' => null,
            'status' => 'active',
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getReceipts(User $user): array
    {
        return Payment::where('user_id', $user->id)
            ->where(function ($q) {
                $q->where('gateway', 'stripe')
                    ->orWhereNull('gateway');
            })
            ->latest()
            ->get()
            ->map(function (Payment $payment) {
                return [
                    'id' => (string) $payment->id,
                    'reference' => $payment->gateway_reference,
                    'amount' => (float) $payment->amount,
                    'currency' => $payment->currency,
                    'status' => $payment->status,
                    'paid_at' => $payment->paid_at?->toIso8601String(),
                    'receipt_url' => url("/api/v1/billing/receipts/{$payment->id}/download"),
                ];
            })
            ->all();
    }

    public function verifyWebhookSignature(string $payload, string $signature): bool
    {
        $secret = config('services.stripe.webhook_secret');
        if (empty($secret)) {
            // Unsigned webhooks are only accepted on local and test machines.
            return app()->environment('local', 'testing');
        }

        // Stripe signature header is "t=...,v1=..."
        if (str_contains($signature, 'v1=')) {
            $parts = explode(',', $signature);
            $timestamp = '';
            $sigHash = '';
            foreach ($parts as $part) {
                [$k, $v] = explode('=', trim($part), 2);
                if ($k === 't') {
                    $timestamp = $v;
                }
                if ($k === 'v1') {
                    $sigHash = $v;
                }
            }

            $signedPayload = "{$timestamp}.{$payload}";
            $computed = hash_hmac('sha256', $signedPayload, $secret);

            return hash_equals($computed, $sigHash);
        }

        return hash_equals(hash_hmac('sha256', $payload, $secret), $signature);
    }
}
