<?php

use App\Models\Plan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use PragmaRX\Google2FA\Google2FA;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->plan = Plan::create([
        'name' => 'Premium',
        'slug' => 'premium',
        'is_active' => true,
        'downloads_per_day' => 50,
        'max_file_size_bytes' => 2097152000,
        'processing_minutes_per_month' => 300,
        'ai_minutes_per_month' => 120,
        'price' => 29.00,
    ]);

    // Admin user with confirmed 2FA
    $this->adminSecret = 'JBSWY3DPEHPK3PXP';
    $this->admin = User::create([
        'name' => 'Security Admin',
        'email' => 'admin-2fa@smartsplit.test',
        'password' => Hash::make('AdminSecure123!'),
        'role' => 'owner',
        'status' => 'active',
        'two_factor_secret' => encrypt($this->adminSecret),
        'two_factor_recovery_codes' => encrypt(json_encode(['emergency1', 'emergency2'])),
        'two_factor_confirmed_at' => now(),
    ]);
});

test('admin with 2fa enabled receives provisional 2fa-pending token on login', function () {
    $response = $this->postJson('/api/auth/login', [
        'email' => 'admin-2fa@smartsplit.test',
        'password' => 'AdminSecure123!',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'two_factor' => true,
            'user' => [
                'email' => 'admin-2fa@smartsplit.test',
                'is_admin' => true,
                'two_factor_enabled' => true,
                'two_factor_pending' => true,
            ],
        ]);

    $token = $response->json('token');
    expect($token)->not->toBeNull();
});

test('admin with provisional 2fa-pending token is blocked from admin routes', function () {
    $loginRes = $this->postJson('/api/auth/login', [
        'email' => 'admin-2fa@smartsplit.test',
        'password' => 'AdminSecure123!',
    ]);

    $token = $loginRes->json('token');

    $adminRes = $this->withHeader('Authorization', "Bearer {$token}")
        ->getJson('/api/admin/overview');

    $adminRes->assertStatus(403)
        ->assertJson(['code' => 'TWO_FACTOR_REQUIRED']);
});

test('admin can verify 2fa using TOTP code and gain full admin access', function () {
    $loginRes = $this->postJson('/api/auth/login', [
        'email' => 'admin-2fa@smartsplit.test',
        'password' => 'AdminSecure123!',
    ]);

    $pendingToken = $loginRes->json('token');

    // Generate valid TOTP for secret
    $g2fa = new Google2FA;
    $totp = $g2fa->getCurrentOtp($this->adminSecret);

    $verifyRes = $this->withHeader('Authorization', "Bearer {$pendingToken}")
        ->postJson('/api/auth/2fa/verify', [
            'code' => $totp,
        ]);

    $verifyRes->assertStatus(200)
        ->assertJson([
            'user' => [
                'email' => 'admin-2fa@smartsplit.test',
                'is_admin' => true,
                'two_factor_pending' => false,
            ],
        ]);

    $fullToken = $verifyRes->json('token');
    expect($fullToken)->not->toBeNull()
        ->and($fullToken)->not->toBe($pendingToken);

    // Reset cached guard state between requests in feature test
    $this->app['auth']->forgetGuards();

    // Full token can access admin overview
    $overviewRes = $this->withHeader('Authorization', "Bearer {$fullToken}")
        ->getJson('/api/admin/overview');

    $overviewRes->assertStatus(200)
        ->assertJsonStructure(['kpis', 'platform_health']);
});

test('admin can verify 2fa using emergency recovery code', function () {
    $loginRes = $this->postJson('/api/auth/login', [
        'email' => 'admin-2fa@smartsplit.test',
        'password' => 'AdminSecure123!',
    ]);

    $pendingToken = $loginRes->json('token');

    $verifyRes = $this->withHeader('Authorization', "Bearer {$pendingToken}")
        ->postJson('/api/auth/2fa/verify', [
            'recovery_code' => 'emergency1',
        ]);

    $verifyRes->assertStatus(200)
        ->assertJson([
            'user' => [
                'email' => 'admin-2fa@smartsplit.test',
                'is_admin' => true,
                'two_factor_pending' => false,
            ],
        ]);

    // Verify recovery code was consumed
    $freshAdmin = $this->admin->fresh();
    expect($freshAdmin->recoveryCodes())->not->toContain('emergency1');
});

test('invalid 2fa verification code is rejected with validation error', function () {
    $loginRes = $this->postJson('/api/auth/login', [
        'email' => 'admin-2fa@smartsplit.test',
        'password' => 'AdminSecure123!',
    ]);

    $pendingToken = $loginRes->json('token');

    $verifyRes = $this->withHeader('Authorization', "Bearer {$pendingToken}")
        ->postJson('/api/auth/2fa/verify', [
            'code' => '999999',
        ]);

    $verifyRes->assertStatus(422)
        ->assertJsonValidationErrors(['code']);
});
