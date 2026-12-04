<?php

use App\Models\Payment;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->freePlan = Plan::create([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 30,
        'ai_minutes_per_month' => 10,
        'price' => 0.00,
        'currency' => 'USD',
    ]);

    $this->premiumPlan = Plan::create([
        'name' => 'Premium',
        'slug' => 'premium',
        'is_active' => true,
        'downloads_per_day' => 50,
        'max_file_size_bytes' => 2097152000,
        'processing_minutes_per_month' => 300,
        'ai_minutes_per_month' => 120,
        'price' => 29.00,
        'currency' => 'USD',
    ]);

    $this->user = User::create([
        'name' => 'Pastor David',
        'email' => 'david@gracechurch.test',
        'password' => bcrypt('password'),
        'plan_id' => $this->freePlan->id,
        'status' => 'active',
    ]);
});

test('guest can list public plans and pricing', function () {
    SiteSetting::set('price_pro_monthly', 29);

    $response = $this->getJson('/api/billing/plans');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'plans' => [
                '*' => [
                    'id',
                    'name',
                    'slug',
                    'tagline',
                    'pricing' => ['monthly', 'yearly'],
                    'limits',
                    'features',
                ],
            ],
        ]);

    $plans = collect($response->json('plans'));
    $free = $plans->firstWhere('slug', 'free');
    $premium = $plans->firstWhere('slug', 'premium');

    expect($free['name'])->toBe('Free')
        ->and($premium['name'])->toBe('Premium')
        ->and($premium['pricing']['monthly']['amount'])->toEqual(29);
});

test('user can get current subscription and payment history', function () {
    Subscription::create([
        'user_id' => $this->user->id,
        'plan_id' => $this->premiumPlan->id,
        'gateway' => 'stripe',
        'gateway_reference' => 'sub_stripe_123',
        'status' => 'active',
        'amount' => 29.00,
        'currency' => 'USD',
        'period' => 'monthly',
        'renews_at' => now()->addMonth(),
    ]);

    Payment::create([
        'user_id' => $this->user->id,
        'gateway' => 'stripe',
        'gateway_reference' => 'ch_123',
        'status' => 'succeeded',
        'amount' => 29.00,
        'currency' => 'USD',
        'paid_at' => now(),
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->getJson('/api/billing/subscription');

    $response->assertStatus(200)
        ->assertJsonPath('subscription.gateway', 'stripe')
        ->assertJsonPath('subscription.status', 'active')
        ->assertJsonCount(1, 'payments');
});

test('billing gateway is resolved based on location', function () {
    // US visitor -> Stripe
    $usResponse = $this->withHeaders(['CF-IPCountry' => 'US'])->getJson('/api/billing/gateway');
    $usResponse->assertStatus(200)
        ->assertJsonPath('gateway', 'stripe')
        ->assertJsonPath('is_africa', false)
        ->assertJsonPath('country', 'US');

    // African visitor (Nigeria) -> Paystack
    $ngResponse = $this->withHeaders(['CF-IPCountry' => 'NG'])->getJson('/api/billing/gateway');
    $ngResponse->assertStatus(200)
        ->assertJsonPath('gateway', 'paystack')
        ->assertJsonPath('is_africa', true)
        ->assertJsonPath('country', 'NG');

    // African visitor (Kenya via Timezone) -> Paystack
    $keResponse = $this->withHeaders(['X-Timezone' => 'Africa/Nairobi'])->getJson('/api/billing/gateway');
    $keResponse->assertStatus(200)
        ->assertJsonPath('gateway', 'paystack')
        ->assertJsonPath('is_africa', true);
});

test('checkout routes to paystack only when location is africa', function () {
    // 1. Non-African user (US) -> strictly routed to Stripe
    $stripeResponse = $this->actingAs($this->user, 'sanctum')
        ->withHeaders(['CF-IPCountry' => 'US'])
        ->postJson('/api/billing/checkout', [
            'period' => 'monthly',
        ]);

    $stripeResponse->assertStatus(200)
        ->assertJsonPath('gateway', 'stripe')
        ->assertJsonStructure(['checkout_url', 'reference']);

    // 2. African user (Nigeria) -> strictly routed to Paystack
    $paystackResponse = $this->actingAs($this->user, 'sanctum')
        ->withHeaders(['CF-IPCountry' => 'NG'])
        ->postJson('/api/billing/checkout', [
            'period' => 'yearly',
            'currency' => 'NGN',
        ]);

    $paystackResponse->assertStatus(200)
        ->assertJsonPath('gateway', 'paystack')
        ->assertJsonPath('currency', 'NGN')
        ->assertJsonStructure(['checkout_url', 'reference', 'currency', 'amount']);

    // 3. User requesting paystack from non-African location (e.g. UK) -> automatically routed to Stripe
    $ukResponse = $this->actingAs($this->user, 'sanctum')
        ->withHeaders(['CF-IPCountry' => 'GB'])
        ->postJson('/api/billing/checkout', [
            'gateway' => 'paystack',
            'period' => 'monthly',
        ]);

    $ukResponse->assertStatus(200)
        ->assertJsonPath('gateway', 'stripe');
});

test('user can get customer portal session', function () {
    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/billing/portal');

    $response->assertStatus(200)
        ->assertJsonStructure(['portal_url']);
});

test('stripe webhook upgrades user to premium and records payment', function () {
    $payload = [
        'type' => 'checkout.session.completed',
        'data' => [
            'object' => [
                'id' => 'cs_test_abc123',
                'client_reference_id' => (string) $this->user->id,
                'amount_total' => 2900,
                'currency' => 'usd',
                'customer_details' => [
                    'name' => 'Pastor David',
                    'email' => 'david@gracechurch.test',
                ],
                'metadata' => [
                    'user_id' => $this->user->id,
                    'period' => 'monthly',
                ],
            ],
        ],
    ];

    $response = $this->postJson('/api/webhooks/stripe', $payload);

    $response->assertStatus(200)
        ->assertJsonPath('handled', true);

    $this->user->refresh();
    expect($this->user->plan_id)->toBe($this->premiumPlan->id);

    $this->assertDatabaseHas('subscriptions', [
        'user_id' => $this->user->id,
        'gateway' => 'stripe',
        'status' => 'active',
    ]);

    $this->assertDatabaseHas('payments', [
        'user_id' => $this->user->id,
        'gateway' => 'stripe',
        'status' => 'succeeded',
        'amount' => 29.00,
    ]);
});

test('paystack webhook upgrades user to premium and records payment', function () {
    $payload = [
        'event' => 'charge.success',
        'data' => [
            'reference' => 'pstk_test_charge_999',
            'amount' => 29000, // 290.00 yearly in kobo/cents
            'currency' => 'USD',
            'customer' => [
                'name' => 'Pastor David',
                'email' => 'david@gracechurch.test',
            ],
            'metadata' => [
                'user_id' => $this->user->id,
                'period' => 'yearly',
            ],
        ],
    ];

    $response = $this->postJson('/api/webhooks/paystack', $payload);

    $response->assertStatus(200)
        ->assertJsonPath('handled', true);

    $this->user->refresh();
    expect($this->user->plan_id)->toBe($this->premiumPlan->id);

    $this->assertDatabaseHas('subscriptions', [
        'user_id' => $this->user->id,
        'gateway' => 'paystack',
        'status' => 'active',
        'period' => 'yearly',
    ]);
});

test('user can cancel active subscription', function () {
    Subscription::create([
        'user_id' => $this->user->id,
        'plan_id' => $this->premiumPlan->id,
        'gateway' => 'stripe',
        'gateway_reference' => 'sub_cancel_me',
        'status' => 'active',
        'amount' => 29.00,
        'currency' => 'USD',
        'period' => 'monthly',
        'renews_at' => now()->addDays(20),
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/billing/cancel');

    $response->assertStatus(200)
        ->assertJsonPath('subscription.status', 'cancelled');

    $this->assertDatabaseHas('subscriptions', [
        'user_id' => $this->user->id,
        'status' => 'cancelled',
    ]);
});
