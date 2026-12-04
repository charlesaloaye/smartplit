<?php

namespace App\Services\Billing;

use App\Billing\PlanPricing;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class BillingService
{
    /**
     * Get active plans with comparison features and pricing.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getPlans(): array
    {
        $plans = Plan::where('is_active', true)->get();

        return $plans->map(function (Plan $plan) {
            $isFree = $plan->slug === 'free';
            $monthlyPrice = $isFree ? 0.0 : PlanPricing::monthly();
            $yearlyPrice = $isFree ? 0.0 : PlanPricing::yearly();
            $discount = PlanPricing::annualDiscountPercent();

            return [
                'id' => $plan->id,
                'name' => $plan->name,
                'slug' => $plan->slug,
                'tagline' => $isFree ? 'Start free. Upgrade when it pays for itself.' : 'Replace 4 subscriptions: AI clipping, reactions, multistreaming & scheduling for under $10.',
                'pricing' => [
                    'monthly' => [
                        'amount' => $monthlyPrice,
                        'currency' => $plan->currency,
                        'formatted' => $isFree ? 'Free' : ('$'.($monthlyPrice == (int) $monthlyPrice ? number_format($monthlyPrice, 0) : number_format($monthlyPrice, 2)).'/mo'),
                    ],
                    'yearly' => [
                        'amount' => $yearlyPrice,
                        'currency' => $plan->currency,
                        'formatted' => $isFree ? 'Free' : ('$'.($yearlyPrice == (int) $yearlyPrice ? number_format($yearlyPrice, 0) : number_format($yearlyPrice, 2)).'/yr'),
                        'discount_note' => $isFree || $discount === 0 ? null : "Save {$discount}%",
                    ],
                ],
                'limits' => [
                    'downloads_per_day' => $plan->downloads_per_day,
                    'max_file_size_mb' => $plan->max_file_size_mb,
                    'processing_minutes_per_month' => $plan->processing_minutes_per_month,
                    'ai_minutes_per_month' => $plan->ai_minutes_per_month,
                    'clip_retention_days' => $plan->clip_retention_days,
                    'temp_file_retention_hours' => $plan->temp_file_retention_hours,
                    'connected_accounts_limit' => $plan->connected_accounts_limit,
                    'scheduling_allowed' => $plan->scheduling_allowed,
                    'background_removal_allowed' => $plan->background_removal_allowed,
                    'reaction_watermark' => $plan->reaction_watermark,
                    'max_live_stream_hours' => $plan->max_live_stream_hours,
                ],
                'features' => $this->planFeatures($isFree),
            ];
        })->toArray();
    }

    /**
     * Feature bullets built from the limits the admin set in Settings.
     *
     * @return array<int, string>
     */
    protected function planFeatures(bool $isFree): array
    {
        $settings = SiteSetting::getAll();
        $tier = $isFree ? 'free' : 'pro';
        $retention = $isFree ? $settings['retention_free_clip_days'] : $settings['retention_premium_clip_days'];

        $features = [
            "{$settings["daily_download_limit_{$tier}"]} downloads per day",
            "Up to {$settings["max_upload_size_{$tier}_mb"]} MB video uploads",
            "{$settings["monthly_processing_mins_{$tier}"]} processing minutes a month",
            "{$settings["storage_quota_{$tier}_gb"]} GB storage",
            $isFree ? "{$retention}-day cloud video retention" : "Up to {$retention} days cloud storage (keep forever with Google Drive/OneDrive)",
        ];

        return $isFree
            ? [...$features, 'SmartSplit reaction watermark']
            : [
                ...$features,
                'AI viral titles, curiosity hooks & hashtag generator',
                'No watermarks on exported clips & Reaction Studio',
                'Spread scheduling (1 clip/day drip on all 11 platforms)',
                'AI background removal in Reaction Studio',
                'Live multistreaming to 5 destinations + unified chat',
                'Logo & watermark remover (up to 4 regions)',
                'Priority queue processing',
            ];
    }

    /**
     * Create checkout session with Stripe or Paystack.
     *
     * @return array<string, mixed>
     */
    public function createCheckoutSession(
        User $user,
        string $gateway,
        string $period = 'monthly',
        ?string $successUrl = null,
        ?string $cancelUrl = null,
        ?string $currency = null
    ): array {
        $premiumPlan = Plan::where('slug', 'premium')->firstOrFail();
        $isYearly = $period === 'yearly';
        $amount = PlanPricing::amountFor($period);

        $reference = 'chk_'.strtolower($gateway).'_'.Str::random(20);

        if ($gateway === 'stripe') {
            $secretKey = config('services.stripe.secret');

            if (! empty($secretKey)) {
                try {
                    $response = Http::withToken($secretKey)
                        ->asForm()
                        ->post('https://api.stripe.com/v1/checkout/sessions', [
                            'customer_email' => $user->email,
                            'client_reference_id' => (string) $user->id,
                            'mode' => 'subscription',
                            'line_items' => [
                                [
                                    'price_data' => [
                                        'currency' => 'usd',
                                        'product_data' => [
                                            'name' => "SmartSplit Premium ({$period})",
                                            'description' => 'Unlimited AI clipping, multistreaming & scheduling',
                                        ],
                                        'unit_amount' => (int) round($amount * 100),
                                        'recurring' => [
                                            'interval' => $isYearly ? 'year' : 'month',
                                        ],
                                    ],
                                    'quantity' => 1,
                                ],
                            ],
                            'success_url' => $successUrl ?? url('/billing?success=1&session_id={CHECKOUT_SESSION_ID}'),
                            'cancel_url' => $cancelUrl ?? url('/billing?canceled=1'),
                            'metadata' => [
                                'user_id' => $user->id,
                                'plan_id' => $premiumPlan->id,
                                'period' => $period,
                            ],
                        ]);

                    if ($response->successful()) {
                        $json = $response->json();

                        return [
                            'gateway' => 'stripe',
                            'checkout_url' => $json['url'],
                            'session_id' => $json['id'],
                            'reference' => $reference,
                        ];
                    }
                } catch (\Throwable $e) {
                    Log::warning('Stripe API error: '.$e->getMessage().', falling back to mock session.');
                }
            }

            // Fallback mock session for local / testing environments
            PlanPricing::abortUnlessSimulatedCheckoutAllowed();

            return [
                'gateway' => 'stripe',
                'checkout_url' => url("/billing/checkout-mock?ref={$reference}&gateway=stripe&amount={$amount}&period={$period}"),
                'session_id' => $reference,
                'reference' => $reference,
            ];
        }

        if ($gateway === 'paystack') {
            $secretKey = config('services.paystack.secret_key');
            $paystackCurrency = $currency ? strtoupper($currency) : (config('services.paystack.currency') ?? 'NGN');

            // If charging in NGN and base plan price is in USD, calculate NGN equivalent
            $chargeAmount = $amount;
            if ($paystackCurrency === 'NGN') {
                $rate = (float) config('services.paystack.usd_to_ngn_rate', 1600);
                $chargeAmount = round($amount * $rate, 2);
            }

            $channels = config('services.paystack.channels', ['card', 'bank', 'ussd', 'qr', 'mobile_money', 'bank_transfer', 'eft']);

            if (! empty($secretKey)) {
                try {
                    $response = Http::withToken($secretKey)
                        ->post('https://api.paystack.co/transaction/initialize', [
                            'email' => $user->email,
                            'amount' => (int) round($chargeAmount * 100), // in kobo or cents
                            'currency' => $paystackCurrency,
                            'channels' => $channels,
                            'reference' => $reference,
                            'callback_url' => $successUrl ?? url('/billing?success=1'),
                            'metadata' => [
                                'user_id' => $user->id,
                                'plan_id' => $premiumPlan->id,
                                'period' => $period,
                                'currency' => $paystackCurrency,
                                'usd_amount' => $amount,
                                'charge_amount' => $chargeAmount,
                            ],
                        ]);

                    if ($response->successful()) {
                        $json = $response->json();

                        return [
                            'gateway' => 'paystack',
                            'checkout_url' => $json['data']['authorization_url'],
                            'reference' => $reference,
                            'currency' => $paystackCurrency,
                            'amount' => $chargeAmount,
                        ];
                    }
                } catch (\Throwable $e) {
                    Log::warning('Paystack API error: '.$e->getMessage().', falling back to mock session.');
                }
            }

            PlanPricing::abortUnlessSimulatedCheckoutAllowed();

            return [
                'gateway' => 'paystack',
                'checkout_url' => url("/billing/checkout-mock?ref={$reference}&gateway=paystack&amount={$chargeAmount}&currency={$paystackCurrency}&period={$period}"),
                'reference' => $reference,
                'currency' => $paystackCurrency,
                'amount' => $chargeAmount,
            ];
        }

        abort(400, 'Unsupported payment gateway.');
    }

    /**
     * Create customer portal session.
     *
     * @return array<string, string>
     */
    public function createCustomerPortalSession(User $user, ?string $returnUrl = null): array
    {
        $secretKey = config('services.stripe.secret');

        if (! empty($secretKey)) {
            try {
                // If user has a customer ID or subscription, initiate portal
                $response = Http::withToken($secretKey)
                    ->asForm()
                    ->post('https://api.stripe.com/v1/billing_portal/sessions', [
                        'return_url' => $returnUrl ?? url('/billing'),
                    ]);

                if ($response->successful()) {
                    return [
                        'portal_url' => $response->json()['url'],
                    ];
                }
            } catch (\Throwable $e) {
                Log::warning('Stripe Portal API error: '.$e->getMessage());
            }
        }

        return [
            'portal_url' => url('/billing?manage=1'),
        ];
    }

    /**
     * Cancel active subscription.
     */
    public function cancelSubscription(User $user): Subscription
    {
        /** @var Subscription|null $sub */
        $sub = $user->activeSubscription;
        if (! $sub instanceof Subscription) {
            abort(404, 'No active subscription found.');
        }

        $sub->status = 'cancelled';
        $sub->cancelled_at = now();
        $sub->ends_at = $sub->renews_at ?? now()->addMonth();
        $sub->save();

        return $sub;
    }

    /**
     * Handle Stripe Webhook.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function handleStripeWebhook(array $payload, ?string $sigHeader = null): array
    {
        $type = $payload['type'] ?? '';
        $data = $payload['data']['object'] ?? [];

        Log::info("Stripe webhook received: {$type}");

        if ($type === 'checkout.session.completed') {
            $userId = $data['client_reference_id'] ?? ($data['metadata']['user_id'] ?? null);
            $user = $userId ? User::find($userId) : null;

            if ($user) {
                $premiumPlan = Plan::where('slug', 'premium')->first();
                if ($premiumPlan) {
                    $user->plan_id = $premiumPlan->id;
                    $user->save();
                }

                $amount = isset($data['amount_total']) ? ((float) $data['amount_total']) / 100 : PlanPricing::monthly();
                $period = $data['metadata']['period'] ?? 'monthly';
                $reference = $data['id'] ?? ('sub_stripe_'.Str::random(12));

                $sub = Subscription::updateOrCreate(
                    ['gateway_reference' => $reference],
                    [
                        'user_id' => $user->id,
                        'plan_id' => $premiumPlan?->id ?? $user->plan_id,
                        'gateway' => 'stripe',
                        'status' => 'active',
                        'amount' => $amount,
                        'currency' => strtoupper($data['currency'] ?? 'USD'),
                        'period' => $period,
                        'renews_at' => $period === 'yearly' ? now()->addYear() : now()->addMonth(),
                    ]
                );

                Payment::create([
                    'user_id' => $user->id,
                    'subscription_id' => $sub->id,
                    'gateway' => 'stripe',
                    'gateway_reference' => 'ch_'.Str::random(16),
                    'status' => 'succeeded',
                    'amount' => $amount,
                    'currency' => strtoupper($data['currency'] ?? 'USD'),
                    'period' => $period,
                    'customer_name' => $data['customer_details']['name'] ?? $user->name,
                    'customer_email' => $data['customer_details']['email'] ?? $user->email,
                    'paid_at' => now(),
                ]);

                return ['handled' => true, 'type' => $type, 'user_id' => $user->id];
            }
        } elseif ($type === 'customer.subscription.deleted') {
            $ref = $data['id'] ?? null;
            if ($ref) {
                $sub = Subscription::where('gateway_reference', $ref)->first();
                if ($sub) {
                    $sub->status = 'cancelled';
                    $sub->cancelled_at = now();
                    $sub->ends_at = now();
                    $sub->save();

                    // Revert user to free plan
                    $freePlan = Plan::where('slug', 'free')->first();
                    if ($freePlan) {
                        $sub->user->plan_id = $freePlan->id;
                        $sub->user->save();
                    }

                    return ['handled' => true, 'type' => $type, 'subscription_id' => $sub->id];
                }
            }
        }

        return ['handled' => true, 'type' => $type];
    }

    /**
     * Handle Paystack Webhook.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function handlePaystackWebhook(array $payload, ?string $signature = null): array
    {
        $event = $payload['event'] ?? '';
        $data = $payload['data'] ?? [];

        Log::info("Paystack webhook received: {$event}");

        if ($event === 'charge.success') {
            $userId = $data['metadata']['user_id'] ?? null;
            $user = $userId ? User::find($userId) : User::where('email', $data['customer']['email'] ?? '')->first();

            if ($user) {
                $premiumPlan = Plan::where('slug', 'premium')->first();
                if ($premiumPlan) {
                    $user->plan_id = $premiumPlan->id;
                    $user->save();
                }

                $amount = isset($data['amount']) ? ((float) $data['amount']) / 100 : PlanPricing::monthly();
                $period = $data['metadata']['period'] ?? 'monthly';
                $reference = $data['reference'] ?? ('sub_paystack_'.Str::random(12));

                $sub = Subscription::updateOrCreate(
                    ['gateway_reference' => $reference],
                    [
                        'user_id' => $user->id,
                        'plan_id' => $premiumPlan?->id ?? $user->plan_id,
                        'gateway' => 'paystack',
                        'status' => 'active',
                        'amount' => $amount,
                        'currency' => strtoupper($data['currency'] ?? 'USD'),
                        'period' => $period,
                        'renews_at' => $period === 'yearly' ? now()->addYear() : now()->addMonth(),
                    ]
                );

                Payment::create([
                    'user_id' => $user->id,
                    'subscription_id' => $sub->id,
                    'gateway' => 'paystack',
                    'gateway_reference' => $data['reference'] ?? ('pstk_'.Str::random(16)),
                    'status' => 'succeeded',
                    'amount' => $amount,
                    'currency' => strtoupper($data['currency'] ?? 'USD'),
                    'period' => $period,
                    'customer_name' => $data['customer']['name'] ?? $user->name,
                    'customer_email' => $data['customer']['email'] ?? $user->email,
                    'paid_at' => now(),
                ]);

                return ['handled' => true, 'event' => $event, 'user_id' => $user->id];
            }
        } elseif ($event === 'subscription.disable') {
            $ref = $data['subscription_code'] ?? null;
            if ($ref) {
                $sub = Subscription::where('gateway_reference', $ref)->first();
                if ($sub) {
                    $sub->status = 'cancelled';
                    $sub->cancelled_at = now();
                    $sub->ends_at = now();
                    $sub->save();

                    $freePlan = Plan::where('slug', 'free')->first();
                    if ($freePlan) {
                        $sub->user->plan_id = $freePlan->id;
                        $sub->user->save();
                    }

                    return ['handled' => true, 'event' => $event, 'subscription_id' => $sub->id];
                }
            }
        }

        return ['handled' => true, 'event' => $event];
    }
}
