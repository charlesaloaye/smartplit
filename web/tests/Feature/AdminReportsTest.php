<?php

use App\Models\Plan;
use App\Models\Report;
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
    ]);

    $this->admin = User::create([
        'name' => 'Super Admin',
        'email' => 'admin@smartsplit.test',
        'password' => bcrypt('password'),
        'role' => 'owner',
        'status' => 'active',
        'two_factor_secret' => 'SECRET',
        'two_factor_confirmed_at' => now(),
    ]);

    $this->user = User::create([
        'name' => 'Offending User',
        'email' => 'baduser@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->freePlan->id,
        'status' => 'active',
    ]);
});

test('public user can submit a copyright or abuse report', function () {
    $response = $this->postJson('/api/reports', [
        'type' => 'copyright',
        'reporter_name' => 'Universal Music DMCA Agent',
        'reporter_email' => 'dmca@universalmusic.test',
        'url_or_user' => 'https://tiktok.com/@creator/video/12345',
        'reason' => 'Unauthorized use of copyrighted sound recording in split clips.',
    ]);

    $response->assertStatus(201)
        ->assertJsonStructure(['message', 'report_id']);

    $this->assertDatabaseHas('reports', [
        'reporter_email' => 'dmca@universalmusic.test',
        'type' => 'copyright',
        'status' => 'new',
    ]);
});

test('admin can list and filter reports', function () {
    Report::create([
        'type' => 'copyright',
        'reporter_name' => 'Sony Music',
        'reporter_email' => 'dmca@sony.test',
        'url_or_user' => 'https://youtube.com/watch?v=abc',
        'reason' => 'Copyrighted track.',
        'status' => 'new',
    ]);

    Report::create([
        'type' => 'abuse',
        'reporter_name' => 'Viewer',
        'reporter_email' => 'viewer@example.com',
        'url_or_user' => "user_id:{$this->user->id}",
        'reason' => 'Spam content and abusive comments.',
        'status' => 'in_review',
    ]);

    // Admin lists all
    $response = $this->actingAs($this->admin, 'sanctum')->getJson('/api/admin/reports');

    $response->assertStatus(200)
        ->assertJsonPath('counts.total', 2)
        ->assertJsonPath('counts.open', 2);

    // Filter by type
    $filterResponse = $this->actingAs($this->admin, 'sanctum')->getJson('/api/admin/reports?type=abuse');

    $filterResponse->assertStatus(200)
        ->assertJsonCount(1, 'reports.data')
        ->assertJsonPath('reports.data.0.type', 'abuse');
});

test('admin can moderate report and take suspension action', function () {
    $report = Report::create([
        'type' => 'abuse',
        'reporter_name' => 'Community Member',
        'reporter_email' => 'member@example.com',
        'url_or_user' => "user_id:{$this->user->id}",
        'reason' => 'Severe spam and harassment.',
        'status' => 'new',
    ]);

    $response = $this->actingAs($this->admin, 'sanctum')->patchJson("/api/admin/reports/{$report->id}", [
        'status' => 'resolved',
        'decision' => 'Violation of terms confirmed. Account suspended.',
        'take_action' => 'ban_user',
    ]);

    $response->assertStatus(200)
        ->assertJsonPath('report.status', 'resolved')
        ->assertJsonPath('report.decision', 'Violation of terms confirmed. Account suspended.');

    $this->user->refresh();
    expect($this->user->status)->toBe('suspended');
});

test('admin can view billing overview and update plan limits', function () {
    $overviewResponse = $this->actingAs($this->admin, 'sanctum')->getJson('/api/admin/billing');

    $overviewResponse->assertStatus(200)
        ->assertJsonStructure([
            'metrics' => ['mrr', 'subscribers', 'churn_rate', 'revenue_month'],
            'users_breakdown' => ['free', 'premium', 'total'],
            'plans',
            'recent_transactions',
        ]);

    // Update free plan downloads_per_day
    $updatePlanResponse = $this->actingAs($this->admin, 'sanctum')->patchJson("/api/admin/billing/plans/{$this->freePlan->id}", [
        'downloads_per_day' => 8,
    ]);

    $updatePlanResponse->assertStatus(200)
        ->assertJsonPath('plan.downloads_per_day', 8);

    $this->freePlan->refresh();
    expect($this->freePlan->downloads_per_day)->toBe(8);
});
