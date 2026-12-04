<?php

use App\Billing\UsageMeter;
use App\Events\DownloadProgress;
use App\Jobs\Downloads\DownloadMedia;
use App\Links\PlatformDetector;
use App\Links\YtDlpInspector;
use App\Models\BlockedSource;
use App\Models\Download;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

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
            'max_file_mb' => 250,
            'max_source_minutes' => 15,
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
            'max_file_mb' => 2048,
            'max_source_minutes' => 180,
            'is_active' => true,
        ]
    );
});

test('PlatformDetector detects all 11 platforms, shortlinks, share text, and strips tracking', function () {
    $samples = [
        'tiktok' => 'Check this out: https://www.tiktok.com/@user/video/7123456789012345678?is_from_webapp=1 wow',
        'tiktok_short' => 'vm.tiktok.com/ZM8abc123/',
        'instagram' => 'https://instagram.com/reel/C3x9z_ABC/?igshid=YmMyMTA2M2Y=',
        'youtube' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=tracking123',
        'youtube_shorts' => 'https://youtube.com/shorts/abc123xyz',
        'youtube_shortlink' => 'https://youtu.be/dQw4w9WgXcQ?t=10',
        'facebook' => 'https://www.facebook.com/watch/?v=123456789&fbclid=abc',
        'facebook_short' => 'https://fb.watch/abc123xyz/',
        'x' => 'https://twitter.com/user/status/1234567890123456789?s=20',
        'snapchat' => 'https://www.snapchat.com/spotlight/W7_ED1YX',
        'pinterest' => 'https://www.pinterest.com/pin/1234567890/?sender=abc',
        'pinterest_short' => 'https://pin.it/abc123xyz',
        'linkedin' => 'https://www.linkedin.com/posts/activity-1234567890123456789-abcd',
        'threads' => 'https://www.threads.net/@creator/post/C3x9z_ABC',
        'reddit' => 'https://www.reddit.com/r/funny/comments/123456/title/?utm_source=share',
        'reddit_short' => 'https://redd.it/123456',
        'vimeo' => 'https://vimeo.com/123456789',
    ];

    foreach ($samples as $key => $sample) {
        $detected = PlatformDetector::detect($sample);
        expect($detected)->not->toBeNull(message: "Failed to detect: {$key} ({$sample})");
        expect($detected->canonicalUrl)->not->toContain('utm_source');
        expect($detected->canonicalUrl)->not->toContain('igshid');
        expect($detected->canonicalUrl)->not->toContain('fbclid');
    }

    // Invalid non-url text
    expect(PlatformDetector::detect('hello world without link'))->toBeNull();
});

test('YtDlpInspector maps all errors to exact Prompt 4 reasons and messages', function () {
    $inspector = new YtDlpInspector;

    $matrix = [
        'ERROR: Private video. Sign in if you have been granted access' => [
            'reason' => 'private',
            'message' => 'This video is private',
        ],
        'ERROR: Video unavailable. This video has been removed by the uploader' => [
            'reason' => 'removed',
            'message' => 'Removed or unavailable',
        ],
        'ERROR: Sign in to confirm your age. This video may be inappropriate for some users' => [
            'reason' => 'age',
            'message' => 'Age-restricted',
        ],
        'ERROR: The uploader has not made this video available in your country' => [
            'reason' => 'geo_blocked',
            'message' => 'This video is not available in our region',
        ],
        'ERROR: This live stream recording is not available. The event will begin shortly' => [
            'reason' => 'live_in_progress',
            'message' => 'This live stream is still in progress',
        ],
        'ERROR: HTTP Error 429: Too Many Requests' => [
            'reason' => 'rate_limited',
            'message' => 'Too many requests to this platform. Please try again shortly',
        ],
        'ERROR: Unsupported URL: https://example.com/not-video' => [
            'reason' => 'unsupported',
            'message' => 'Not a video link',
        ],
    ];

    foreach ($matrix as $errorString => $expected) {
        $result = $inspector->mapErrorToReason($errorString, 'youtube');
        expect($result['ok'])->toBeFalse()
            ->and($result['reason'])->toBe($expected['reason'])
            ->and($result['message'])->toBe($expected['message']);
    }
});

test('POST /links/inspect returns normalized format and respects blocked sources', function () {
    $user = User::factory()->create();

    // 1. Successful inspect via fake
    YtDlpInspector::fake(function ($url) {
        return [
            'ok' => true,
            'platform' => 'tiktok',
            'canonical_url' => $url,
            'title' => 'Viral Split Video',
            'author' => '@creator',
            'duration_seconds' => 42.0,
            'width' => 1080,
            'height' => 1920,
            'thumbnail_url' => 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe',
            'formats' => [
                [
                    'id' => '1080',
                    'label' => 'MP4 - 1080p',
                    'note' => 'HD',
                    'size_bytes' => 15000000,
                    'watermark_free' => true,
                ],
            ],
        ];
    });

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/links/inspect', [
        'url' => 'https://www.tiktok.com/@creator/video/7123456789012345678',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'data' => [
                'ok' => true,
                'platform' => 'tiktok',
                'title' => 'Viral Split Video',
                'author' => '@creator',
                'duration_seconds' => 42.0,
            ],
        ]);

    // 2. Blocked source check (takedown)
    Cache::flush();
    YtDlpInspector::fake(null);

    BlockedSource::create([
        'platform' => 'tiktok',
        'canonical_url' => 'https://tiktok.com/@creator/video/7123456789012345678',
        'reason' => 'copyright_takedown',
    ]);

    $blockedResponse = $this->actingAs($user, 'sanctum')->postJson('/api/v1/links/inspect', [
        'url' => 'https://www.tiktok.com/@creator/video/7123456789012345678',
    ]);

    $blockedResponse->assertStatus(200)
        ->assertJson([
            'data' => [
                'ok' => false,
                'reason' => 'removed',
                'message' => 'Removed or unavailable',
            ],
        ]);
});

test('inspect blocks video longer than plan max source minutes with too_long reason', function () {
    $user = User::factory()->create(); // Free user: max 15 minutes = 900 seconds

    YtDlpInspector::fake(function ($url) {
        return [
            'ok' => true,
            'platform' => 'youtube',
            'canonical_url' => $url,
            'title' => 'Long Documentary',
            'author' => '@filmmaker',
            'duration_seconds' => 1200.0, // 20 minutes (exceeds 15 min free limit)
            'width' => 1920,
            'height' => 1080,
            'thumbnail_url' => 'https://example.com/thumb.jpg',
            'formats' => [],
        ];
    });

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/links/inspect', [
        'url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'data' => [
                'ok' => false,
                'reason' => 'too_long',
                'message' => 'This video exceeds your plan maximum duration limit.',
                'meta' => [
                    'limit' => 15,
                ],
            ],
        ]);
});

test('POST /downloads queues job, supports Idempotency-Key, and enforces daily limits', function () {
    Queue::fake();

    $user = User::factory()->create(['email_verified_at' => now()]);

    // 1. Create download
    $response = $this->actingAs($user, 'sanctum')
        ->withHeader('Idempotency-Key', 'idemp_key_001')
        ->postJson('/api/v1/downloads', [
            'url' => 'https://www.tiktok.com/@creator/video/7123456789012345678',
            'format_id' => '1080',
        ]);

    $response->assertStatus(201)
        ->assertJson([
            'data' => [
                'platform' => 'tiktok',
                'status' => 'queued',
                'format' => '1080',
            ],
        ]);

    Queue::assertPushed(DownloadMedia::class);

    // 2. Duplicate Idempotency-Key returns existing record without re-queuing
    $duplicateResponse = $this->actingAs($user, 'sanctum')
        ->withHeader('Idempotency-Key', 'idemp_key_001')
        ->postJson('/api/v1/downloads', [
            'url' => 'https://www.tiktok.com/@creator/video/7123456789012345678',
        ]);

    $duplicateResponse->assertStatus(200)
        ->assertJson([
            'data' => [
                'id' => $response->json('data.id'),
            ],
        ]);

    Queue::assertPushed(DownloadMedia::class, 1);

    // 3. Daily download limit blocks when boundary is reached
    for ($i = 0; $i < 5; $i++) {
        UsageMeter::record($user, 'downloads', 1);
    }

    $limitResponse = $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/downloads', [
            'url' => 'https://www.tiktok.com/@creator/video/999999999',
        ]);

    $limitResponse->assertStatus(402)
        ->assertJson([
            'error' => [
                'code' => 'plan_limit_reached',
            ],
            'meta' => [
                'metric' => 'downloads',
            ],
        ]);
});

test('DownloadMedia happy path dispatches progress events, updates status, and records usage', function () {
    Event::fake([DownloadProgress::class]);

    $user = User::factory()->create(['email_verified_at' => now()]);

    $download = Download::create([
        'user_id' => $user->id,
        'platform' => 'tiktok',
        'source_url' => 'https://tiktok.com/@creator/video/123456',
        'status' => 'queued',
    ]);

    // Setup fake runner for DownloadMedia
    DownloadMedia::fake(function ($d) {
        return true;
    });

    $job = new DownloadMedia($download);
    $job->handle();

    $download->refresh();
    expect($download->status)->toBe('ready')
        ->and($download->progress)->toBe(100)
        ->and($download->storage_key)->not->toBeNull();

    Event::assertDispatched(DownloadProgress::class);

    // Usage recorded
    expect($user->usageEvents()->where('metric', 'downloads')->count())->toBe(1);
});

test('GET /downloads/{id} returns 30-minute signed file_url when ready and DELETE works', function () {
    Storage::fake('media');

    $user = User::factory()->create();

    Storage::disk('media')->put('downloads/test_sub/media.mp4', 'dummy video content');

    $download = Download::create([
        'user_id' => $user->id,
        'platform' => 'tiktok',
        'source_url' => 'https://tiktok.com/@creator/video/123456',
        'status' => 'ready',
        'storage_key' => 'downloads/test_sub/media.mp4',
    ]);

    $response = $this->actingAs($user, 'sanctum')->getJson("/api/v1/downloads/{$download->getPublicId()}");

    $response->assertStatus(200);
    $fileUrl = $response->json('data.file_url');
    expect($fileUrl)->not->toBeNull()
        ->and($fileUrl)->toContain('expiration=');

    // Delete download
    $deleteResponse = $this->actingAs($user, 'sanctum')->deleteJson("/api/v1/downloads/{$download->getPublicId()}");
    $deleteResponse->assertStatus(200);

    expect(Download::find($download->id))->toBeNull();
    expect(Download::withTrashed()->find($download->id))->not->toBeNull();
});

test('direct upload flow initiates with size cap and completes to asset', function () {
    Storage::fake('media');

    $user = User::factory()->create();

    // 1. Initiate upload exceeding plan limit (600MB exceeds default 500MB free limit)
    $tooLargeResponse = $this->actingAs($user, 'sanctum')->postJson('/api/v1/uploads/initiate', [
        'filename' => 'huge_video.mp4',
        'size' => 600 * 1024 * 1024, // 600MB
        'mime' => 'video/mp4',
    ]);
    $tooLargeResponse->assertStatus(402)
        ->assertJson([
            'error' => [
                'code' => 'file_too_large',
            ],
        ]);

    // 2. Initiate valid upload
    $initResponse = $this->actingAs($user, 'sanctum')->postJson('/api/v1/uploads/initiate', [
        'filename' => 'my_clip.mp4',
        'size' => 15 * 1024 * 1024, // 15MB
        'mime' => 'video/mp4',
    ]);

    $initResponse->assertStatus(200);
    $uploadId = $initResponse->json('data.upload_id');
    expect($uploadId)->not->toBeNull();

    // 3. Upload file content
    $uploadFileResponse = $this->actingAs($user, 'sanctum')
        ->call('POST', "/api/v1/uploads/{$uploadId}/file", [], [], [], [], 'fake video stream content');
    $uploadFileResponse->assertStatus(200);

    // 4. Complete upload
    $completeResponse = $this->actingAs($user, 'sanctum')->postJson("/api/v1/uploads/{$uploadId}/complete");
    $completeResponse->assertStatus(200)
        ->assertJson([
            'data' => [
                'filename' => 'my_clip.mp4',
            ],
        ]);

    expect($completeResponse->json('data.asset_id'))->not->toBeNull();
    expect($completeResponse->json('data.source_id'))->not->toBeNull();
});
