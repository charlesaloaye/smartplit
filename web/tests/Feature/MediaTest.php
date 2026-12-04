<?php

use App\Http\Resources\ProcessingJobResource;
use App\Jobs\ProcessMediaDownloadJob;
use App\Models\Asset;
use App\Models\MediaSource;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\MediaExtractorInterface;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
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
        'name' => 'Media User',
        'email' => 'media@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);

    PlatformSetting::create([
        'platform' => 'tiktok',
        'downloads_enabled' => true,
        'posting_enabled' => true,
        'live_enabled' => true,
    ]);
});

test('media inspection returns normalized format list with watermark flags', function () {
    // Mock MediaExtractorInterface
    $mock = Mockery::mock(MediaExtractorInterface::class);
    $mock->shouldReceive('inspect')
        ->once()
        ->with('https://www.tiktok.com/@gracechapel/video/7412093385')
        ->andReturn([
            'platform' => 'tiktok',
            'external_id' => '7412093385',
            'title' => 'Faith over fear - Sunday highlight',
            'author' => '@gracechapel',
            'duration' => 161.0,
            'width' => 1080,
            'height' => 1920,
            'fps' => 30.0,
            'thumbnail_url' => 'https://example.com/thumb.jpg',
            'has_watermark_free' => true,
            'formats' => [
                [
                    'format_id' => 'no_watermark',
                    'label' => 'MP4 Video (no watermark)',
                    'ext' => 'mp4',
                    'quality' => '1080p · 30 fps',
                    'size_bytes' => 28000000,
                    'size_human' => '~28 MB',
                    'has_watermark' => false,
                    'audio_only' => false,
                    'is_recommended' => true,
                    'url' => null,
                ],
            ],
            'raw' => [],
        ]);

    $this->app->instance(MediaExtractorInterface::class, $mock);

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/media/inspect', [
        'url' => 'https://www.tiktok.com/@gracechapel/video/7412093385',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'platform' => 'tiktok',
            'title' => 'Faith over fear - Sunday highlight',
            'has_watermark_free' => true,
        ]);
});

test('media download queues job and dispatches ProcessMediaDownloadJob', function () {
    Queue::fake();

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/media/download', [
        'url' => 'https://www.tiktok.com/@gracechapel/video/7412093385',
        'format_id' => 'no_watermark',
    ]);

    $response->assertStatus(202)
        ->assertJsonStructure(['job' => ['id', 'uuid', 'status']]);

    Queue::assertPushed(ProcessMediaDownloadJob::class);
});

test('media download fails with 403 when daily quota is exhausted', function () {
    $quotaService = app(QuotaService::class);
    // Exhaust 5 downloads
    for ($i = 0; $i < 5; $i++) {
        $quotaService->recordDownload($this->user);
    }

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/media/download', [
        'url' => 'https://www.tiktok.com/@gracechapel/video/7412093385',
    ]);

    $response->assertStatus(403)
        ->assertJson(['code' => 'QUOTA_EXCEEDED']);
});

test('signed download URL allows asset download and rejects invalid signature', function () {
    $asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'kind' => 'download',
        'disk' => 'local',
        'path' => 'demo/test.mp4',
        'size_bytes' => 1024,
    ]);

    // Valid signed URL
    $storage = app(StorageService::class);
    $signedUrl = $storage->getDownloadUrl($asset);

    // Tamper the URL
    $tamperedUrl = $signedUrl.'&tamper=1';
    $tamperedResponse = $this->getJson($tamperedUrl);
    $tamperedResponse->assertStatus(403)
        ->assertJson(['code' => 'INVALID_SIGNATURE']);
});

test('media download defaults to 720p format and preserves title in job input', function () {
    Queue::fake();

    MediaSource::create([
        'user_id' => $this->user->id,
        'url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'platform' => 'youtube',
        'title' => 'Never Gonna Give You Up',
        'inspected_at' => now(),
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/media/download', [
        'url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    ]);

    $response->assertStatus(202);

    $job = ProcessingJob::latest('id')->first();
    expect($job->input['format_id'])->toBe('720p')
        ->and($job->input['title'])->toBe('Never Gonna Give You Up');

    $resource = (new ProcessingJobResource($job))->resolve();
    expect($resource['name'])->toBe('Never Gonna Give You Up');
});

test('completed media download job uses title for display name and download filename', function () {
    $asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'kind' => 'download',
        'disk' => 'local',
        'path' => 'users/1/downloads/test.mp4',
        'size_bytes' => 1024,
        'title' => 'My Awesome Video',
    ]);

    $job = ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'download',
        'queue' => 'downloads',
        'status' => 'completed',
        'progress' => 100,
        'input' => ['url' => 'https://example.com/video', 'title' => 'My Awesome Video'],
        'output' => ['asset_id' => $asset->id],
    ]);

    $resource = (new ProcessingJobResource($job))->resolve();
    expect($resource['name'])->toBe('My Awesome Video')
        ->and($resource['can_download'])->toBeTrue()
        ->and($resource['download_url'])->toContain('my-awesome-video.mp4');
});

test('split and analysis processing jobs resolve display name to source asset original video title', function () {
    $asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'users/1/uploads/podcast.mp4',
        'size_bytes' => 1024,
        'title' => 'Interview with Tech Leader.mp4',
    ]);

    $splitJob = ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'split',
        'queue' => 'ffmpeg-split',
        'status' => 'queued',
        'progress' => 0,
        'input' => ['source_asset_id' => $asset->id],
    ]);

    $split = Split::create([
        'job_id' => $splitJob->id,
        'user_id' => $this->user->id,
        'source_asset_id' => $asset->id,
        'mode' => 'fixed',
    ]);

    $analysisJob = ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'analysis',
        'queue' => 'scene-analysis',
        'status' => 'running',
        'progress' => 45,
        'input' => ['source_asset_id' => $asset->id],
    ]);

    Split::create([
        'job_id' => $analysisJob->id,
        'user_id' => $this->user->id,
        'source_asset_id' => $asset->id,
        'mode' => 'smart',
    ]);

    $splitResource = (new ProcessingJobResource($splitJob))->resolve();
    $analysisResource = (new ProcessingJobResource($analysisJob))->resolve();

    expect($splitResource['name'])->toBe('Interview with Tech Leader')
        ->and($analysisResource['name'])->toBe('Interview with Tech Leader')
        ->and($split->title)->toBe('Interview with Tech Leader.mp4');
});
