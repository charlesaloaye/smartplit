<?php

use App\Billing\Entitlements;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->freePlan = Plan::create(['name' => 'Free', 'slug' => 'free', 'is_active' => true, 'price' => 0, 'downloads_per_day' => 5, 'processing_minutes_per_month' => 30]);
    $this->premiumPlan = Plan::create(['name' => 'Premium', 'slug' => 'premium', 'is_active' => true, 'price' => 29, 'downloads_per_day' => 50, 'processing_minutes_per_month' => 300]);

    $this->admin = User::create([
        'name' => 'Admin Owner',
        'email' => 'owner@example.com',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
        'two_factor_secret' => 'SECRET',
        'two_factor_confirmed_at' => now(),
    ]);
});

test('prices and limits the admin saves apply everywhere straight away', function () {
    $user = User::create(['name' => 'Free User', 'email' => 'free@example.com', 'password' => bcrypt('password'), 'plan_id' => $this->freePlan->id, 'role' => 'user', 'status' => 'active']);

    // Warm the limits cache first, so the test proves saving clears it.
    expect(Entitlements::for($user)->limit('downloads'))->toBe(5);

    $this->actingAs($this->admin, 'sanctum')->patchJson('/api/admin/settings', [
        'price_pro_monthly' => 25,
        'annual_discount_percent' => 20,
        'daily_download_limit_free' => 8,
        'storage_quota_free_gb' => 3,
        'monthly_processing_mins_pro' => 500,
    ])->assertOk();

    expect(Entitlements::for($user)->limit('downloads'))->toBe(8)
        ->and(Entitlements::for($user)->limit('storage_gb'))->toBe(3)
        ->and($this->premiumPlan->fresh()->price)->toEqual(25)
        ->and($this->premiumPlan->fresh()->processing_minutes_per_month)->toBe(500)
        ->and($this->freePlan->fresh()->downloads_per_day)->toBe(8);

    $this->getJson('/api/v1/config')
        ->assertOk()
        ->assertJsonPath('data.pricing.premium_monthly', 25)
        ->assertJsonPath('data.pricing.premium_yearly', 240)
        ->assertJsonPath('data.pricing.annual_discount_percent', 20)
        ->assertJsonPath('data.plans.free.downloads_per_day', 8);

    $premium = collect($this->getJson('/api/billing/plans')->json('plans'))->firstWhere('slug', 'premium');
    expect($premium['pricing']['monthly']['amount'])->toEqual(25)
        ->and($premium['pricing']['yearly']['amount'])->toEqual(240)
        ->and($premium['features'])->toContain('500 processing minutes a month');
});

test('changing a plan on the billing page updates the matching setting', function () {
    $this->actingAs($this->admin, 'sanctum')
        ->patchJson("/api/admin/billing/plans/{$this->premiumPlan->id}", ['price' => 15, 'downloads_per_day' => 70])
        ->assertOk();

    expect(SiteSetting::get('price_pro_monthly'))->toEqual(15)
        ->and(SiteSetting::get('daily_download_limit_pro'))->toEqual(70);
});

test('checkout charges the admin price for the chosen period', function () {
    SiteSetting::set('price_pro_monthly', 10);
    SiteSetting::set('annual_discount_percent', 25);
    $user = User::create(['name' => 'Buyer', 'email' => 'buyer@example.com', 'password' => bcrypt('password'), 'plan_id' => $this->freePlan->id, 'role' => 'user', 'status' => 'active']);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/billing/checkout', ['gateway' => 'paystack', 'period' => 'yearly', 'currency' => 'USD', 'country' => 'NG'])
        ->assertOk()
        ->assertJsonPath('amount', 90);
});

test('unsigned payment webhooks are rejected on a live server', function () {
    app()->detectEnvironment(fn () => 'production');
    config(['services.stripe.webhook_secret' => null, 'services.paystack.secret_key' => null, 'services.paystack.webhook_secret' => null, 'services.revenuecat.webhook_auth_header' => null]);

    $user = User::create(['name' => 'Target', 'email' => 'target@example.com', 'password' => bcrypt('password'), 'plan_id' => $this->freePlan->id, 'role' => 'user', 'status' => 'active']);
    $fakeEvent = ['type' => 'checkout.session.completed', 'data' => ['object' => ['client_reference_id' => (string) $user->id, 'amount_total' => 2900]]];

    $this->postJson('/api/webhooks/stripe', $fakeEvent)->assertStatus(400);
    $this->postJson('/api/webhooks/paystack', ['event' => 'charge.success', 'data' => ['metadata' => ['user_id' => $user->id]]])->assertStatus(400);
    $this->postJson('/api/v1/webhooks/stripe', $fakeEvent)->assertStatus(400);
    $this->postJson('/api/v1/webhooks/revenuecat', ['event' => []])->assertStatus(401);

    expect($user->fresh()->plan_id)->toBe($this->freePlan->id);
});

test('checkout without payment keys fails clearly on a live server', function () {
    app()->detectEnvironment(fn () => 'production');
    config(['services.stripe.secret' => null]);
    $user = User::create(['name' => 'Buyer', 'email' => 'buyer2@example.com', 'password' => bcrypt('password'), 'plan_id' => $this->freePlan->id, 'role' => 'user', 'status' => 'active']);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/billing/checkout', ['gateway' => 'stripe'])
        ->assertStatus(503);
});

test('seeding a live server creates no demo accounts and keeps admin values', function () {
    SiteSetting::set('company_name', 'Real Company Ltd');
    $this->premiumPlan->update(['downloads_per_day' => 77]);
    SiteSetting::set('daily_download_limit_pro', 77);

    app()->detectEnvironment(fn () => 'production');
    $this->seed(DatabaseSeeder::class);

    expect(User::where('email', 'admin@smartsplit.test')->exists())->toBeFalse()
        ->and(User::where('email', 'creator@example.com')->exists())->toBeFalse()
        ->and(SiteSetting::get('company_name'))->toBe('Real Company Ltd')
        ->and($this->premiumPlan->fresh()->downloads_per_day)->toBe(77);
});
