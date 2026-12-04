<?php

use App\Models\Plan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    Plan::create([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 30,
        'ai_minutes_per_month' => 10,
        'clip_retention_days' => 7,
        'temp_file_retention_hours' => 24,
        'connected_accounts_limit' => 3,
        'price' => 0.00,
    ]);
});

test('user can register with compliance agreement and is assigned free plan', function () {
    $response = $this->postJson('/api/auth/register', [
        'name' => 'Jane Creator',
        'email' => 'jane@example.com',
        'password' => 'SecurePassword123!',
        'agree' => true,
    ]);

    $response->assertStatus(201)
        ->assertJsonStructure([
            'token',
            'user' => ['id', 'name', 'email', 'role'],
            'message',
        ]);

    $user = User::where('email', 'jane@example.com')->first();
    expect($user)->not->toBeNull()
        ->and($user->plan)->not->toBeNull()
        ->and($user->plan->slug)->toBe('free')
        ->and($user->agreed_at)->not->toBeNull()
        ->and($user->agreed_ip)->toBe('127.0.0.1');
});

test('user can login and get sanctum token', function () {
    $user = User::create([
        'name' => 'Test User',
        'email' => 'login@example.com',
        'password' => Hash::make('SecretPass123!'),
        'role' => 'user',
        'status' => 'active',
        'agreed_at' => now(),
    ]);

    $response = $this->postJson('/api/auth/login', [
        'email' => 'login@example.com',
        'password' => 'SecretPass123!',
    ]);

    $response->assertStatus(200)
        ->assertJsonStructure(['token', 'user']);
});

test('suspended user is blocked from logging in', function () {
    User::create([
        'name' => 'Suspended User',
        'email' => 'suspended@example.com',
        'password' => Hash::make('SecretPass123!'),
        'role' => 'user',
        'status' => 'suspended',
    ]);

    $response = $this->postJson('/api/auth/login', [
        'email' => 'suspended@example.com',
        'password' => 'SecretPass123!',
    ]);

    $response->assertStatus(403)
        ->assertJson(['code' => 'ACCOUNT_SUSPENDED']);
});

test('authenticated user can fetch me, plan, and usage', function () {
    $freePlan = Plan::where('slug', 'free')->first();
    $user = User::create([
        'name' => 'Active Creator',
        'email' => 'active@example.com',
        'password' => Hash::make('SecretPass123!'),
        'plan_id' => $freePlan->id,
        'role' => 'user',
        'status' => 'active',
    ]);

    $response = $this->actingAs($user, 'sanctum')->getJson('/api/me');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'id',
            'name',
            'email',
            'role',
            'status',
            'plan',
            'usage' => [
                'downloads',
                'processing_minutes',
                'storage',
                'ai_minutes',
            ],
        ]);
});
