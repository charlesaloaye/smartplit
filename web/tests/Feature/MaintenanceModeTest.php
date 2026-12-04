<?php

use App\Models\Asset;
use App\Models\Plan;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->plan = Plan::create([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 30,
        'ai_minutes_per_month' => 10,
        'price' => 0.00,
    ]);

    $this->user = User::create([
        'name' => 'Regular User',
        'email' => 'regular@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);

    $this->admin = User::create([
        'name' => 'Admin User',
        'email' => 'admin@smartsplit.test',
        'password' => bcrypt('password'),
        'plan_id' => $this->plan->id,
        'role' => 'owner',
        'status' => 'active',
        'two_factor_secret' => 'SECRET',
        'two_factor_confirmed_at' => now(),
    ]);

    $this->asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/test.mp4',
        'duration' => 60.0,
    ]);
});

test('maintenance mode blocks new jobs for regular users with 503', function () {
    SiteSetting::set('maintenance_mode', true);

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => $this->asset->id,
        'mode' => 'fixed',
    ]);

    $response->assertStatus(503)
        ->assertJson([
            'code' => 'MAINTENANCE_MODE',
        ]);
});

test('admin can bypass maintenance mode', function () {
    SiteSetting::set('maintenance_mode', true);

    $adminAsset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->admin->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/admin.mp4',
        'duration' => 60.0,
    ]);

    $response = $this->actingAs($this->admin, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => $adminAsset->id,
        'mode' => 'fixed',
    ]);

    // Admin request proceeds beyond maintenance middleware
    expect($response->status())->not->toBe(503);
});
