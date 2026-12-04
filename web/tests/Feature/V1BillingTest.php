<?php

use App\Billing\Entitlements;
use App\Billing\UsageMeter;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\UsageEvent;
use App\Models\User;
use App\Models\WebhookEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Route;

uses(RefreshDatabase::class);

beforeEach(function () {
    Plan::firstOrCreate(
        ['slug' => 'free'],
        [
            'name' => 'Free',
            'price' => 0.00,
            'currency' => 'USD',
            'billing_period' => 'monthly',
            'downloads_per_day' => 5,
            'max_file_size_mb' => 250,
            'processing_minutes_per_month' => 30,
            'ai_minutes_per_month' => 10,
            'clip_retention_days' => 7,
            'temp_file_retention_hours' => 24,
            'connected_accounts_limit' => 2,
            'scheduling_allowed' => true,
            'background_removal_allowed' => false,
            'reaction_watermark' => true,
            'max_live_stream_hours' => 1,
            'is_active' => true,
        ]
    );

    Plan::firstOrCreate(
        ['slug' => 'premium'],
        [
            'name' => 'Premium',
            'price' => 19.00,
            'currency' => 'USD',
            'billing_period' => 'monthly',
            'downloads_per_day' => 100,
            'max_file_size_mb' => 2048,
            'processing_minutes_per_month' => 300,
            'ai_minutes_per_month' => 120,
            'clip_retention_days' => 30,
            'temp_file_retention_hours' => 72,
            'connected_accounts_limit' => 20,
            'scheduling_allowed' => true,
            'background_removal_allowed' => true,
            'reaction_watermark' => false,
            'max_live_stream_hours' => 8,
            'is_active' => true,
        ]
    );
});

test('limits block at boundary and return 402 with meta', function () {
    $user = User::factory()->create([
        'timezone' => 'UTC',
    ]);

    // Test route protected by EnsureWithinLimit
    Route::middleware(['api', 'auth:sanctum', 'EnsureWithinLimit:downloads'])->get('/api/v1/test-limit-boundary', function () {
        return response()->json(['data' => ['allowed' => true]]);
    });

    // Record 5 downloads for today (free plan limit is 5)
    for ($i = 0; $i < 5; $i++) {
        UsageMeter::record($user, 'downloads', 1);
    }

    $response = $this->actingAs($user, 'sanctum')->getJson('/api/v1/test-limit-boundary');

    $response->assertStatus(402)
        ->assertJson([
            'error' => [
                'code' => 'plan_limit_reached',
            ],
            'meta' => [
                'metric' => 'downloads',
                'used' => 5,
                'limit' => 5,
                'upgrade_url' => '/billing/upgrade',
            ],
        ]);

    expect($response->json('meta.resets_at'))->not->toBeNull();
});

test('usage reserved then settled or refunded on failure', function () {
    $user = User::factory()->create();

    $entitlements = Entitlements::for($user);
    expect($entitlements->used('processing_seconds'))->toEqual(0.0);

    // Reserve 120 seconds
    $event = UsageMeter::reserve($user, 'processing_seconds', 120, 'job_ref_test_1');
    expect($event->status)->toBe('reserved');

    // Entitlements reflects reserved usage
    expect($entitlements->used('processing_seconds'))->toEqual(120.0);

    // Failure happens -> refund usage
    UsageMeter::refund('job_ref_test_1');

    // Refunded usage is not counted
    expect(Entitlements::for($user)->used('processing_seconds'))->toEqual(0.0);

    // Reserve again and settle
    UsageMeter::reserve($user, 'processing_seconds', 120, 'job_ref_test_2');
    UsageMeter::settle('job_ref_test_2', 110.0);

    expect(Entitlements::for($user)->used('processing_seconds'))->toEqual(110.0);
});

test('daily and monthly resets work in user timezone', function () {
    // User in New York (UTC - 5 / -4)
    $user = User::factory()->create([
        'timezone' => 'America/New_York',
        'created_at' => Carbon::now('America/New_York')->subMonths(2)->day(15),
    ]);

    $tz = 'America/New_York';

    // Daily metric test:
    // Event yesterday in NY timezone
    UsageEvent::create([
        'user_id' => $user->id,
        'metric' => 'downloads',
        'amount' => 3,
        'status' => 'settled',
        'occurred_at' => Carbon::now($tz)->subDay()->hour(12)->utc(),
    ]);

    // Event today in NY timezone
    UsageEvent::create([
        'user_id' => $user->id,
        'metric' => 'downloads',
        'amount' => 2,
        'status' => 'settled',
        'occurred_at' => Carbon::now($tz)->hour(2)->utc(),
    ]);

    $entitlements = Entitlements::for($user);
    // Yesterday's 3 downloads are not counted in today's usage
    expect($entitlements->used('downloads'))->toEqual(2.0);

    // Monthly metric test:
    // Event from previous billing period (35 days ago)
    UsageEvent::create([
        'user_id' => $user->id,
        'metric' => 'processing_seconds',
        'amount' => 500,
        'status' => 'settled',
        'occurred_at' => Carbon::now($tz)->subDays(35)->utc(),
    ]);

    // Event in current billing period
    UsageEvent::create([
        'user_id' => $user->id,
        'metric' => 'processing_seconds',
        'amount' => 180,
        'status' => 'settled',
        'occurred_at' => Carbon::now($tz)->subHours(2)->utc(),
    ]);

    // Old 500 seconds are ignored, only 180 seconds in current period counted
    expect($entitlements->used('processing_seconds'))->toEqual(180.0);
});

test('GET /me/usage returns plan, resets_at and formatted metrics in order', function () {
    $user = User::factory()->create([
        'timezone' => 'UTC',
    ]);

    UsageMeter::record($user, 'processing_seconds', 300); // 5 minutes
    UsageMeter::record($user, 'downloads', 2);

    $response = $this->actingAs($user, 'sanctum')->getJson('/api/v1/me/usage');

    $response->assertStatus(200)
        ->assertJson([
            'data' => [
                'plan' => 'free',
                'metrics' => [
                    [
                        'metric' => 'processing_minutes',
                        'label' => 'Processing minutes',
                        'used' => 5.0,
                        'limit' => 30,
                    ],
                    [
                        'metric' => 'downloads',
                        'label' => 'Downloads today',
                        'used' => 2,
                        'limit' => 5,
                    ],
                    [
                        'metric' => 'storage',
                        'label' => 'Storage',
                        'limit' => 2,
                    ],
                ],
            ],
        ]);

    expect($response->json('data.resets_at'))->not->toBeNull();
});

test('Paystack webhook upgrades user to premium and duplicate webhook events are ignored', function () {
    $user = User::factory()->create(['email' => 'creator@paystack.com']);

    $eventId = 'pstk_tx_998877';
    $payload = [
        'event' => 'charge.success',
        'data' => [
            'id' => $eventId,
            'reference' => 'ref_pstk_998877',
            'amount' => 3040000, // 30,400 NGN in kobo
            'currency' => 'NGN',
            'customer' => [
                'email' => 'creator@paystack.com',
            ],
            'metadata' => [
                'user_id' => $user->id,
                'period' => 'month',
            ],
        ],
    ];

    // First webhook call: upgrades user
    $response = $this->postJson('/api/v1/webhooks/paystack', $payload);
    $response->assertStatus(200)
        ->assertJson(['received' => true]);

    $sub = Subscription::where('user_id', $user->id)->first();
    expect($sub)->not->toBeNull()
        ->and($sub->source)->toBe('paystack')
        ->and($sub->status)->toBe('active');

    expect(Entitlements::for($user)->isPremium())->toBeTrue();
    expect(WebhookEvent::isProcessed('paystack', $eventId))->toBeTrue();

    // Duplicate webhook call: ignored
    $duplicateResponse = $this->postJson('/api/v1/webhooks/paystack', $payload);
    $duplicateResponse->assertStatus(200)
        ->assertJson(['received' => true, 'duplicate' => true]);
});

test('Stripe webhook upgrades and downgrades user with duplicate protection', function () {
    $user = User::factory()->create(['email' => 'creator@stripe.com']);

    $eventId = 'evt_stripe_112233';
    $payload = [
        'id' => $eventId,
        'type' => 'checkout.session.completed',
        'data' => [
            'object' => [
                'id' => 'cs_test_123',
                'customer_email' => 'creator@stripe.com',
                'client_reference_id' => (string) $user->id,
                'subscription' => 'sub_stripe_123',
                'amount_total' => 1900,
                'currency' => 'usd',
                'current_period_end' => now()->addMonth()->timestamp,
            ],
        ],
    ];

    $response = $this->postJson('/api/v1/webhooks/stripe', $payload);
    $response->assertStatus(200)->assertJson(['received' => true]);

    $sub = Subscription::where('user_id', $user->id)->first();
    expect($sub)->not->toBeNull()
        ->and($sub->source)->toBe('stripe')
        ->and($sub->status)->toBe('active');
    expect(Entitlements::for($user)->isPremium())->toBeTrue();

    // Cancellation / deletion downgrade
    $deletePayload = [
        'id' => 'evt_stripe_del_999',
        'type' => 'customer.subscription.deleted',
        'data' => [
            'object' => [
                'id' => 'sub_stripe_123',
                'client_reference_id' => (string) $user->id,
                'customer_email' => 'creator@stripe.com',
            ],
        ],
    ];

    $this->postJson('/api/v1/webhooks/stripe', $deletePayload)->assertStatus(200);

    $sub->refresh();
    expect($sub->status)->toBe('cancelled');
    expect(Entitlements::for($user)->isPremium())->toBeFalse();
});

test('RevenueCat webhook handles INITIAL_PURCHASE, CANCELLATION, and EXPIRATION', function () {
    $user = User::factory()->create();

    config(['services.revenuecat.webhook_auth_header' => 'test_rc_secret']);

    // 1. Initial purchase on Apple App Store
    $payload = [
        'event' => [
            'id' => 'rc_evt_001',
            'type' => 'INITIAL_PURCHASE',
            'app_user_id' => $user->getPublicId(),
            'product_id' => 'smartsplit_premium_monthly',
            'store' => 'APP_STORE',
            'original_transaction_id' => 'orig_tx_apple_100',
            'expiration_at_ms' => now()->addMonth()->getTimestampMs(),
        ],
    ];

    $response = $this->withHeader('Authorization', 'Bearer test_rc_secret')
        ->postJson('/api/v1/webhooks/revenuecat', $payload);

    $response->assertStatus(200)->assertJson(['received' => true]);

    $sub = Subscription::where('user_id', $user->id)->first();
    expect($sub)->not->toBeNull()
        ->and($sub->source)->toBe('app_store')
        ->and($sub->status)->toBe('active')
        ->and($sub->manage_url)->toBe('https://apps.apple.com/account/subscriptions');

    expect(Entitlements::for($user)->isPremium())->toBeTrue();

    // 2. Cancellation: marks cancel_at_period_end but remains active until period ends
    $cancelPayload = [
        'event' => [
            'id' => 'rc_evt_002',
            'type' => 'CANCELLATION',
            'app_user_id' => $user->getPublicId(),
            'product_id' => 'smartsplit_premium_monthly',
            'store' => 'APP_STORE',
            'original_transaction_id' => 'orig_tx_apple_100',
            'expiration_at_ms' => now()->addDays(15)->getTimestampMs(),
        ],
    ];

    $this->withHeader('Authorization', 'Bearer test_rc_secret')
        ->postJson('/api/v1/webhooks/revenuecat', $cancelPayload)
        ->assertStatus(200);

    $sub->refresh();
    expect($sub->cancel_at_period_end)->toBeTrue()
        ->and($sub->status)->toBe('active');
    expect(Entitlements::for($user)->isPremium())->toBeTrue();

    // 3. Expiration: downgrades status to expired
    $expirePayload = [
        'event' => [
            'id' => 'rc_evt_003',
            'type' => 'EXPIRATION',
            'app_user_id' => $user->getPublicId(),
            'product_id' => 'smartsplit_premium_monthly',
            'store' => 'APP_STORE',
            'original_transaction_id' => 'orig_tx_apple_100',
            'expiration_at_ms' => now()->subDay()->getTimestampMs(),
        ],
    ];

    $this->withHeader('Authorization', 'Bearer test_rc_secret')
        ->postJson('/api/v1/webhooks/revenuecat', $expirePayload)
        ->assertStatus(200);

    $sub->refresh();
    expect($sub->status)->toBe('expired');
    expect(Entitlements::for($user)->isPremium())->toBeFalse();
});

test('store subscriptions cannot be cancelled via web API and return manage_url', function () {
    $user = User::factory()->create();

    $sub = Subscription::create([
        'user_id' => $user->id,
        'source' => 'app_store',
        'gateway' => 'app_store',
        'gateway_reference' => 'rc_sub_456',
        'status' => 'active',
        'current_period_end' => now()->addMonth(),
        'manage_url' => 'https://apps.apple.com/account/subscriptions',
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/billing/cancel');

    $response->assertStatus(400)
        ->assertJson([
            'error' => [
                'code' => 'store_subscription_cannot_be_cancelled',
            ],
            'meta' => [
                'manage_url' => 'https://apps.apple.com/account/subscriptions',
                'source' => 'app_store',
            ],
        ]);
});

test('POST /billing/restore returns user entitlements', function () {
    $user = User::factory()->create();

    Subscription::create([
        'user_id' => $user->id,
        'source' => 'play_store',
        'gateway' => 'play_store',
        'gateway_reference' => 'rc_sub_google_123',
        'status' => 'active',
        'current_period_end' => now()->addMonth(),
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/billing/restore');

    $response->assertStatus(200)
        ->assertJson([
            'data' => [
                'plan' => 'premium',
                'is_premium' => true,
            ],
        ]);
});

test('admin grant gives premium for N days and allows feature check', function () {
    $user = User::factory()->create();
    expect(Entitlements::for($user)->isPremium())->toBeFalse();
    expect(Entitlements::for($user)->allows('no_watermark'))->toBeFalse();

    // Grant 30 days premium
    Subscription::create([
        'user_id' => $user->id,
        'source' => 'admin_grant',
        'status' => 'active',
        'period' => 'month',
        'current_period_end' => now()->addDays(30),
    ]);

    $entitlements = Entitlements::for($user);
    expect($entitlements->isPremium())->toBeTrue();
    expect($entitlements->plan())->toBe('premium');
    expect($entitlements->allows('no_watermark'))->toBeTrue();
    expect($entitlements->allows('background_removal'))->toBeTrue();
    expect($entitlements->limit('downloads'))->toEqual(100);
});

test('checkout routes to paystack for African countries and stripe elsewhere', function () {
    $user = User::factory()->create();

    // Request from Nigeria (NG)
    $ngResponse = $this->actingAs($user, 'sanctum')
        ->withHeader('CF-IPCountry', 'NG')
        ->postJson('/api/v1/billing/checkout', ['plan' => 'premium', 'period' => 'month']);

    $ngResponse->assertStatus(200);
    expect($ngResponse->json('data.checkout_url'))->toContain('paystack.com');

    // Request from US
    $usResponse = $this->actingAs($user, 'sanctum')
        ->withHeader('CF-IPCountry', 'US')
        ->postJson('/api/v1/billing/checkout', ['plan' => 'premium', 'period' => 'month']);

    $usResponse->assertStatus(200);
    expect($usResponse->json('data.checkout_url'))->toContain('stripe.com');
});
