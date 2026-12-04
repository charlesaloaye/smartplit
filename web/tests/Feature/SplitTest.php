<?php

use App\Jobs\ProcessVideoSplitJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\QuotaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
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
        'name' => 'Splitter',
        'email' => 'splitter@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);

    $this->asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/source.mp4',
        'duration' => 180.0, // 3 minutes
        'size_bytes' => 20480000,
    ]);
});

test('user can submit split job and processing minutes are reserved', function () {
    Queue::fake();

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => $this->asset->id,
        'mode' => 'fixed',
        'clip_length' => 60,
        'snap_to_pause' => true,
        'frame' => '9_16',
        'format' => 'mp4_1080p',
    ]);

    $response->assertStatus(202)
        ->assertJsonStructure(['job' => ['id', 'uuid', 'status'], 'split']);

    Queue::assertPushed(ProcessVideoSplitJob::class);

    // 3 minutes must be reserved in usage counters
    $usage = app(QuotaService::class)->getUsageSummary($this->user);
    expect($usage['processing_minutes']['used'])->toBe(3.0);
});

test('user cannot process video that exceeds remaining monthly minutes', function () {
    // Reserve 29 minutes so only 1 minute is left
    app(QuotaService::class)->reserveProcessingMinutes($this->user, 29);

    // Video is 3 minutes (180s)
    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => $this->asset->id,
        'mode' => 'fixed',
        'clip_length' => 60,
    ]);

    $response->assertStatus(403)
        ->assertJson(['code' => 'QUOTA_EXCEEDED']);
});

test('user cannot split another user asset', function () {
    $otherUser = User::create([
        'name' => 'Stranger',
        'email' => 'stranger@example.com',
        'password' => bcrypt('password'),
        'role' => 'user',
        'status' => 'active',
    ]);

    $otherAsset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $otherUser->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/other.mp4',
        'duration' => 60.0,
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => $otherAsset->id,
        'mode' => 'fixed',
    ]);

    $response->assertStatus(403);
});

test('jobs list returns status counts and filtered jobs', function () {
    ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'split',
        'queue' => 'ffmpeg-split',
        'status' => 'completed',
        'progress' => 100,
    ]);

    ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'download',
        'queue' => 'downloads',
        'status' => 'running',
        'progress' => 45,
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->getJson('/api/jobs');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'counts' => ['all', 'processing', 'completed', 'failed'],
            'usage',
            'jobs',
        ]);
});

test('user can fetch clips for split and update clip title', function () {
    $job = ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'split',
        'queue' => 'ffmpeg-split',
        'status' => 'completed',
        'progress' => 100,
    ]);

    $split = Split::create([
        'job_id' => $job->id,
        'user_id' => $this->user->id,
        'source_asset_id' => $this->asset->id,
        'mode' => 'fixed',
    ]);

    $clip = Clip::create([
        'split_id' => $split->id,
        'user_id' => $this->user->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 30000,
        'duration_ms' => 30000,
        'reason' => 'fixed',
        'title' => 'Original Title',
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->getJson("/api/splits/{$split->id}/clips");
    $response->assertStatus(200)
        ->assertJsonStructure(['split', 'clips']);

    $patchResponse = $this->actingAs($this->user, 'sanctum')->patchJson("/api/clips/{$clip->id}", [
        'title' => 'Updated Catchy Clip Title',
        'selected' => true,
    ]);

    $patchResponse->assertStatus(200)
        ->assertJsonPath('clip.title', 'Updated Catchy Clip Title');
});
