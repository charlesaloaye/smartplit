<?php

namespace App\Billing\Gateways;

use App\Billing\PlanPricing;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class PaystackGateway implements PaymentGateway
{
    public function createCheckoutSession(User $user, string $plan = 'premium', string $period = 'month'): string
    {
        $secretKey = config('services.paystack.secret_key');
        $reference = 'pstk_'.Str::random(16);

        // Price in NGN: minor units (kobo). E.g. 19.00 USD * 1600 = ~30,400 NGN = 3,040,000 kobo
        $usdAmount = PlanPricing::amountFor($period);
        $rate = (float) config('services.paystack.usd_to_ngn_rate', 1600);
        $ngnAmount = (int) round($usdAmount * $rate * 100);

        if (! empty($secretKey) && ! app()->environment('testing')) {
            try {
                $response = Http::withToken($secretKey)
                    ->post('https://api.paystack.co/transaction/initialize', [
                        'email' => $user->email,
                        'amount' => $ngnAmount,
                        'currency' => config('services.paystack.currency', 'NGN'),
                        'reference' => $reference,
                        'callback_url' => url('/billing/callback?gateway=paystack'),
                        'metadata' => [
                            'user_id' => $user->id,
                            'user_ulid' => $user->getPublicId(),
                            'plan' => $plan,
                            'period' => $period,
                        ],
                    ]);

                if ($response->successful() && ! empty($response->json('data.authorization_url'))) {
                    return (string) $response->json('data.authorization_url');
                }
            } catch (\Throwable) {
                // Fallback to simulated checkout URL
            }
        }

        PlanPricing::abortUnlessSimulatedCheckoutAllowed();

        return "https://checkout.paystack.com/{$reference}";
    }

    public function cancelSubscription(Subscription $subscription): void
    {
        $secretKey = config('services.paystack.secret_key');

        if (! empty($secretKey) && ! empty($subscription->gateway_reference) && ! app()->environment('testing')) {
            try {
                Http::withToken($secretKey)
                    ->post('https://api.paystack.co/subscription/disable', [
                        'code' => $subscription->gateway_reference,
                        'token' => $subscription->external_id,
                    ]);
            } catch (\Throwable) {
                // Ignore API failure and proceed with local update
            }
        }

        $subscription->update([
            'cancel_at_period_end' => true,
            'cancelled_at' => now(),
        ]);
    }

    public function resumeSubscription(Subscription $subscription): void
    {
        $secretKey = config('services.paystack.secret_key');

        if (! empty($secretKey) && ! empty($subscription->gateway_reference) && ! app()->environment('testing')) {
            try {
                Http::withToken($secretKey)
                    ->post('https://api.paystack.co/subscription/enable', [
                        'code' => $subscription->gateway_reference,
                        'token' => $subscription->external_id,
                    ]);
            } catch (\Throwable) {
                // Ignore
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
                $q->where('gateway', 'paystack')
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
        $secret = config('services.paystack.secret_key') ?: config('services.paystack.webhook_secret');
        if (empty($secret)) {
            // Unsigned webhooks are only accepted on local and test machines.
            return app()->environment('local', 'testing');
        }

        return hash_equals(hash_hmac('sha512', $payload, $secret), $signature);
    }
}
