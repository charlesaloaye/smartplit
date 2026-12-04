<?php

use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\SiteSetting;
use App\Models\UsageCounter;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Activitylog\Models\Activity;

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
    ]);

    $this->admin = User::create([
        'name' => 'Admin Owner',
        'email' => 'admin@smartsplit.test',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
        'two_factor_secret' => 'SECRET',
        'two_factor_confirmed_at' => now(),
    ]);

    $this->regularUser = User::create([
        'name' => 'Regular User',
        'email' => 'regular@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->freePlan->id,
        'role' => 'user',
        'status' => 'active',
    ]);
});

test('regular user cannot access admin routes', function () {
    $response = $this->actingAs($this->regularUser, 'sanctum')->getJson('/api/admin/overview');
    $response->assertStatus(403);
});

test('admin can view admin overview with kpis, jobs per day, and platform health', function () {
    $response = $this->actingAs($this->admin, 'sanctum')->getJson('/api/admin/overview');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'kpis' => ['new_signups_7d', 'premium_subscribers', 'failed_jobs_24h'],
            'jobs_per_day' => ['total_week', 'days'],
            'needs_attention',
            'platform_health',
            'queue_depth',
        ]);
});

test('admin can change user plan and action is recorded in audit log', function () {
    $response = $this->actingAs($this->admin, 'sanctum')->patchJson("/api/admin/users/{$this->regularUser->id}/plan", [
        'plan_id' => $this->premiumPlan->id,
    ]);

    $response->assertStatus(200);
    expect($this->regularUser->fresh()->plan_id)->toBe($this->premiumPlan->id);

    // Verify activity log
    $lastLog = Activity::whereNotNull('causer_id')->latest()->first();
    expect($lastLog)->not->toBeNull()
        ->and($lastLog->causer_id)->toBe($this->admin->id);
});

test('admin can reset user quota and suspend user', function () {
    UsageCounter::create([
        'user_id' => $this->regularUser->id,
        'metric' => 'downloads',
        'period_start' => now()->toDateString(),
        'value' => 5,
    ]);

    $resetResponse = $this->actingAs($this->admin, 'sanctum')->postJson("/api/admin/users/{$this->regularUser->id}/reset-quota");
    $resetResponse->assertStatus(200);

    expect(UsageCounter::where('user_id', $this->regularUser->id)->count())->toBe(0);

    $suspendResponse = $this->actingAs($this->admin, 'sanctum')->patchJson("/api/admin/users/{$this->regularUser->id}/status", [
        'status' => 'suspended',
    ]);
    $suspendResponse->assertStatus(200);
    expect($this->regularUser->fresh()->status)->toBe('suspended');
});

test('admin can pause and resume queues', function () {
    $pauseResponse = $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/jobs/pause', [
        'queue' => 'downloads',
    ]);
    $pauseResponse->assertStatus(200);

    $resumeResponse = $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/jobs/resume', [
        'queue' => 'downloads',
    ]);
    $resumeResponse->assertStatus(200);
});

test('admin can update platform settings switches', function () {
    $platform = PlatformSetting::create([
        'platform' => 'tiktok',
        'downloads_enabled' => true,
        'posting_enabled' => true,
        'live_enabled' => true,
    ]);

    $response = $this->actingAs($this->admin, 'sanctum')->patchJson('/api/admin/platforms/tiktok', [
        'downloads_enabled' => false,
        'notes' => 'Temporarily disabled for TikTok API maintenance',
    ]);

    $response->assertStatus(200);
    expect($platform->fresh()->downloads_enabled)->toBeFalse();
});

test('public can retrieve system configuration and placeholders', function () {
    $response = $this->getJson('/api/config');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'settings' => [
                'company_name',
                'company_registered_address',
                'company_city_country',
                'contact_email',
                'support_email',
                'partners_email',
                'copyright_email',
                'payment_methods',
                'retention_temporary_hours',
                'retention_free_clip_days',
                'retention_premium_clip_days',
                'price_pro_monthly',
                'price_team_monthly',
            ],
        ]);

    // Until the admin fills them in, company details stay as clear placeholders.
    expect($response->json('settings.company_name'))->toBe('[COMPANY NAME]')
        ->and($response->json('settings.contact_email'))->toBe('[CONTACT EMAIL]')
        ->and($response->json('settings.support_email'))->toBe('[SUPPORT EMAIL]')
        ->and($response->json('settings.partners_email'))->toBe('[PARTNERS EMAIL]')
        ->and($response->json('settings.copyright_email'))->toBe('[COPYRIGHT EMAIL]');
});

test('admin can view and update system and placeholder settings', function () {
    $getResponse = $this->actingAs($this->admin, 'sanctum')->getJson('/api/admin/settings');
    $getResponse->assertStatus(200)
        ->assertJsonStructure([
            'settings',
            'admin_team',
            'audit_logs',
        ]);

    $patchResponse = $this->actingAs($this->admin, 'sanctum')->patchJson('/api/admin/settings', [
        'company_name' => 'SmartSplit Global Inc.',
        'company_registered_address' => '500 Tech Plaza',
        'contact_email' => 'team@domain.com',
        'support_email' => 'help@domain.com',
        'partners_email' => 'biz@domain.com',
        'copyright_email' => 'legal@domain.com',
        'retention_free_clip_days' => 14,
        'price_pro_monthly' => 25,
        'maintenance_mode' => false,
    ]);

    $patchResponse->assertStatus(200)
        ->assertJsonPath('settings.company_name', 'SmartSplit Global Inc.')
        ->assertJsonPath('settings.contact_email', 'team@domain.com')
        ->assertJsonPath('settings.support_email', 'help@domain.com')
        ->assertJsonPath('settings.partners_email', 'biz@domain.com')
        ->assertJsonPath('settings.copyright_email', 'legal@domain.com')
        ->assertJsonPath('settings.retention_free_clip_days', 14)
        ->assertJsonPath('settings.price_pro_monthly', 25);

    expect(SiteSetting::get('company_name'))->toBe('SmartSplit Global Inc.')
        ->and(SiteSetting::get('contact_email'))->toBe('team@domain.com')
        ->and(SiteSetting::get('support_email'))->toBe('help@domain.com')
        ->and(SiteSetting::get('partners_email'))->toBe('biz@domain.com')
        ->and(SiteSetting::get('copyright_email'))->toBe('legal@domain.com');
});
