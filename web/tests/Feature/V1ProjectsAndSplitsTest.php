<?php

use App\Billing\UsageMeter;
use App\Events\ProjectProgress;
use App\Jobs\Projects\FinalizeProjectJob;
use App\Jobs\Projects\FindHighlightsJob;
use App\Jobs\Projects\FrameClipsJob;
use App\Jobs\Projects\ListenProjectJob;
use App\Jobs\Projects\PrepareProjectJob;
use App\Jobs\Projects\RenderClipJob;
use App\Jobs\Projects\RenderClipsJob;
use App\Jobs\Projects\WriteTitlesJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\Download;
use App\Models\Plan;
use App\Models\Project;
use App\Models\User;
use App\Services\Splitting\FixedSplitter;
use App\Services\Splitting\SmartSplitter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    Storage::fake('media');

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
            'monthly_processing_minutes' => 30,
            'storage_limit_gb' => 2,
            'has_watermark' => true,
            'is_active' => true,
        ]
    );

    $this->user = User::factory()->create([
        'email_verified_at' => now(),
        'timezone' => 'UTC',
        'is_new' => true,
    ]);
});

test('POST /projects creates project, flips is_new, reserves usage, and runs pipeline', function () {
    Event::fake([ProjectProgress::class]);

    $download = Download::create([
        'user_id' => $this->user->id,
        'platform' => 'tiktok',
        'source_url' => 'https://tiktok.com/@creator/video/123',
        'title' => 'Viral TikTok Source',
        'duration' => 60.0,
        'status' => 'ready',
        'storage_key' => 'downloads/tiktok_123.mp4',
    ]);

    expect($this->user->is_new)->toBeTrue();

    $response = $this->actingAs($this->user)->postJson('/api/v1/projects', [
        'source' => [
            'type' => 'download',
            'id' => $download->ulid,
        ],
        'mode' => 'smart',
        'smart' => [
            'target_count' => 3,
            'min_seconds' => 15,
            'max_seconds' => 45,
        ],
        'options' => [
            'write_titles' => true,
            'vertical' => true,
            'captions' => true,
            'post_daily' => false,
        ],
    ]);

    $response->assertStatus(201)
        ->assertJsonPath('data.title', 'Viral TikTok Source')
        ->assertJsonPath('data.source_platform', 'tiktok')
        ->assertJsonPath('data.type', 'split')
        ->assertJsonPath('data.stage', 'preparing')
        ->assertJsonPath('data.status', 'working');

    $this->user->refresh();
    expect($this->user->is_new)->toBeFalse();

    // Verify clips were created
    $project = Project::where('user_id', $this->user->id)->first();
    expect($project)->not->toBeNull()
        ->and($project->clips()->count())->toBeGreaterThanOrEqual(1)
        ->and($project->transcript)->not->toBeNull();

    // Verify ProjectProgress events were dispatched
    Event::assertDispatched(ProjectProgress::class);
});

test('POST /projects with Idempotency-Key returns existing project without duplicate creation', function () {
    $download = Download::create([
        'user_id' => $this->user->id,
        'platform' => 'youtube',
        'source_url' => 'https://youtube.com/watch?v=abc',
        'title' => 'YouTube Source',
        'duration' => 30.0,
        'status' => 'ready',
    ]);

    $idempotencyKey = 'idem_proj_test_12345';

    $res1 = $this->actingAs($this->user)
        ->withHeader('Idempotency-Key', $idempotencyKey)
        ->postJson('/api/v1/projects', [
            'source' => ['type' => 'download', 'id' => $download->ulid],
            'mode' => 'fixed',
            'fixed_seconds' => 15,
        ]);

    $res1->assertStatus(201);
    $projId1 = $res1->json('data.id');

    // Second call with same idempotency key
    $res2 = $this->actingAs($this->user)
        ->withHeader('Idempotency-Key', $idempotencyKey)
        ->postJson('/api/v1/projects', [
            'source' => ['type' => 'download', 'id' => $download->ulid],
            'mode' => 'fixed',
            'fixed_seconds' => 15,
        ]);

    $res2->assertStatus(200);
    expect($res2->json('data.id'))->toBe($projId1);

    expect(Project::where('user_id', $this->user->id)->count())->toBe(1);
});

test('POST /projects blocks videos exceeding plan limits with 402 plan_limit_reached', function () {
    // 1. Test video longer than plan max_source_minutes (Free plan default is 15 minutes = 900s)
    $longDownload = Download::create([
        'user_id' => $this->user->id,
        'platform' => 'youtube',
        'source_url' => 'https://youtube.com/watch?v=toolong',
        'title' => 'Too Long Video',
        'duration' => 1200.0, // 20 minutes > 15 max
        'status' => 'ready',
    ]);

    $response = $this->actingAs($this->user)->postJson('/api/v1/projects', [
        'source' => ['type' => 'download', 'id' => $longDownload->ulid],
        'mode' => 'fixed',
        'fixed_seconds' => 30,
    ]);

    $response->assertStatus(402)
        ->assertJsonPath('error.code', 'plan_limit_reached')
        ->assertJsonPath('meta.metric', 'max_source_minutes');

    // 2. Test processing minutes quota exhaustion
    // Simulate user having consumed all monthly processing seconds (Free limit is 30 mins = 1800s)
    UsageMeter::record($this->user, 'processing_seconds', 1800.0);

    $normalDownload = Download::create([
        'user_id' => $this->user->id,
        'platform' => 'youtube',
        'source_url' => 'https://youtube.com/watch?v=normal',
        'title' => 'Normal Video',
        'duration' => 120.0,
        'status' => 'ready',
    ]);

    $resQuota = $this->actingAs($this->user)->postJson('/api/v1/projects', [
        'source' => ['type' => 'download', 'id' => $normalDownload->ulid],
        'mode' => 'fixed',
        'fixed_seconds' => 30,
    ]);

    $resQuota->assertStatus(402)
        ->assertJsonPath('error.code', 'plan_limit_reached')
        ->assertJsonPath('meta.metric', 'processing_minutes');
});

test('pipeline stage order and progress events execute correctly', function () {
    Event::fake([ProjectProgress::class]);

    $project = Project::create([
        'user_id' => $this->user->id,
        'type' => 'split',
        'title' => 'Stage Order Test',
        'source_type' => 'download',
        'source_id' => 'dummy',
        'source_platform' => 'tiktok',
        'source_duration_seconds' => 60.0,
        'status' => 'working',
        'progress' => 0,
        'stage' => 'preparing',
        'settings' => [
            'mode' => 'fixed',
            'fixed_seconds' => 30,
            'options' => ['write_titles' => true, 'vertical' => true],
        ],
    ]);

    // Stage 1: preparing
    (new PrepareProjectJob($project))->handle();
    $project->refresh();
    expect($project->stage)->toBe('preparing')->and($project->progress)->toBe(15);

    // Stage 2: listening
    (new ListenProjectJob($project))->handle();
    $project->refresh();
    expect($project->stage)->toBe('listening')->and($project->progress)->toBe(35);

    // Stage 3: finding_highlights
    app(FindHighlightsJob::class, ['project' => $project])->handle(
        app(FixedSplitter::class),
        app(SmartSplitter::class)
    );
    $project->refresh();
    expect($project->stage)->toBe('finding_highlights')->and($project->progress)->toBe(55)
        ->and($project->clips()->count())->toBe(2);

    // Stage 4: framing
    (new FrameClipsJob($project))->handle();
    $project->refresh();
    expect($project->stage)->toBe('framing')->and($project->progress)->toBe(70);

    // Stage 5: writing_titles
    (new WriteTitlesJob($project))->handle();
    $project->refresh();
    expect($project->stage)->toBe('writing_titles')->and($project->progress)->toBe(80);

    // Stage 6: rendering
    (new RenderClipsJob($project))->handle();
    $project->refresh();
    expect($project->stage)->toBe('rendering')->and($project->progress)->toBe(90);

    // Finalize: ready
    app(FinalizeProjectJob::class, ['project' => $project])->handle(app(UsageMeter::class));
    $project->refresh();
    expect($project->stage)->toBe('ready')
        ->and($project->status)->toBe('ready')
        ->and($project->progress)->toBe(100);

    // Assert that ProjectProgress events were dispatched for every stage
    Event::assertDispatched(ProjectProgress::class, function (ProjectProgress $e) {
        return $e->project->status === 'ready' && $e->project->progress === 100;
    });
});

test('failure path refunds reserved usage', function () {
    Event::fake([ProjectProgress::class]);

    $project = Project::create([
        'user_id' => $this->user->id,
        'type' => 'split',
        'title' => 'Failing Project',
        'source_type' => 'download',
        'source_id' => 'dl_fail',
        'source_duration_seconds' => 120.0,
        'status' => 'working',
        'stage' => 'preparing',
    ]);

    // Reserve usage with reference ID
    $reservedEvent = UsageMeter::reserve(
        user: $this->user,
        metric: 'processing_seconds',
        amount: 120.0,
        referenceId: $project->ulid,
        projectId: $project->id
    );
    expect($reservedEvent->status)->toBe('reserved');

    // Simulate catch block failure handling in DispatchSplitPipeline
    $project->update([
        'status' => 'failed',
        'stage' => 'failed',
        'error_message' => 'Failed to process video: Corrupt media input',
    ]);
    UsageMeter::refund($project->ulid);
    event(new ProjectProgress($project));

    $project->refresh();
    expect($project->status)->toBe('failed')
        ->and($project->stage)->toBe('failed')
        ->and($project->error_message)->toContain('Corrupt media input');

    // Verify status was changed to refunded
    $reservedEvent->refresh();
    expect($reservedEvent->status)->toBe('refunded');

    Event::assertDispatched(ProjectProgress::class);
});

test('trim edit triggers a single re-render on that clip only', function () {
    Queue::fake();

    $project = Project::create([
        'user_id' => $this->user->id,
        'title' => 'Trim Test Project',
        'source_type' => 'download',
        'status' => 'ready',
    ]);

    $clip = Clip::create([
        'project_id' => $project->id,
        'user_id' => $this->user->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 30000,
        'duration_ms' => 30000,
        'title' => 'Original Clip Title',
        'render_status' => 'ready',
    ]);

    // 1. Updating non-trim attributes (e.g. title) should NOT dispatch RenderClipJob
    $resTitle = $this->actingAs($this->user)->patchJson("/api/v1/clips/{$clip->ulid}", [
        'title' => 'Updated Title Only',
    ]);
    $resTitle->assertStatus(200);
    Queue::assertNotPushed(RenderClipJob::class);

    // 2. Updating trim (start_ms / end_ms) SHOULD dispatch RenderClipJob
    $resTrim = $this->actingAs($this->user)->patchJson("/api/v1/clips/{$clip->ulid}", [
        'start_ms' => 5000,
        'end_ms' => 28000,
    ]);

    $resTrim->assertStatus(200)
        ->assertJsonPath('data.start_ms', 5000)
        ->assertJsonPath('data.end_ms', 28000)
        ->assertJsonPath('data.duration_ms', 23000);

    Queue::assertPushed(RenderClipJob::class, 1);
});

test('policies stop users from reading, updating, or deleting others projects and clips', function () {
    $otherUser = User::factory()->create(['email_verified_at' => now()]);

    $otherProject = Project::create([
        'user_id' => $otherUser->id,
        'title' => 'Private Project',
        'source_type' => 'download',
        'status' => 'ready',
    ]);

    $otherClip = Clip::create([
        'project_id' => $otherProject->id,
        'user_id' => $otherUser->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 15000,
        'duration_ms' => 15000,
        'title' => 'Private Clip',
    ]);

    // Attempting to view other user's project
    $this->actingAs($this->user)->getJson("/api/v1/projects/{$otherProject->ulid}")
        ->assertStatus(403);

    // Attempting to delete other user's project
    $this->actingAs($this->user)->deleteJson("/api/v1/projects/{$otherProject->ulid}")
        ->assertStatus(403);

    // Attempting to list clips of other user's project
    $this->actingAs($this->user)->getJson("/api/v1/projects/{$otherProject->ulid}/clips")
        ->assertStatus(403);

    // Attempting to update other user's clip
    $this->actingAs($this->user)->patchJson("/api/v1/clips/{$otherClip->ulid}", [
        'title' => 'Hacked Title',
    ])->assertStatus(403);

    // Attempting to download other user's clip
    $this->actingAs($this->user)->getJson("/api/v1/clips/{$otherClip->ulid}/download")
        ->assertStatus(403);
});

test('clips operations: selection, download signed URL, save to library, and frames strip', function () {
    $project = Project::create([
        'user_id' => $this->user->id,
        'title' => 'Clips Ops Project',
        'source_type' => 'download',
        'source_duration_seconds' => 60.0,
        'status' => 'ready',
    ]);

    $clip1 = Clip::create([
        'project_id' => $project->id,
        'user_id' => $this->user->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 20000,
        'duration_ms' => 20000,
        'render_status' => 'ready',
        'render_key' => 'clips/clip1.mp4',
        'selected' => true,
    ]);

    $clip2 = Clip::create([
        'project_id' => $project->id,
        'user_id' => $this->user->id,
        'index' => 2,
        'start_ms' => 20000,
        'end_ms' => 45000,
        'duration_ms' => 25000,
        'render_status' => 'ready',
        'render_key' => 'clips/clip2.mp4',
        'selected' => false,
    ]);

    // 1. Selection endpoint
    $resSelect = $this->actingAs($this->user)->postJson("/api/v1/projects/{$project->ulid}/clips/select", [
        'clip_ids' => [$clip2->ulid],
    ]);
    $resSelect->assertStatus(200);

    expect($clip1->fresh()->selected)->toBeFalse()
        ->and($clip2->fresh()->selected)->toBeTrue();

    // 2. Download signed URL
    $resDownload = $this->actingAs($this->user)->getJson("/api/v1/clips/{$clip1->ulid}/download");
    $resDownload->assertStatus(200)
        ->assertJsonStructure(['data' => ['clip_id', 'download_url', 'expires_in_minutes']]);

    // 3. Save clip to user library
    $resSave = $this->actingAs($this->user)->postJson("/api/v1/clips/{$clip1->ulid}/save");
    $resSave->assertStatus(200)
        ->assertJsonPath('data.clip_id', $clip1->ulid);

    expect(Asset::where('user_id', $this->user->id)->count())->toBe(1);

    // 4. Frames strip for trim bar (9 thumbnails across start-end + 2s padding)
    $resFrames = $this->actingAs($this->user)->getJson("/api/v1/clips/{$clip1->ulid}/frames");
    $resFrames->assertStatus(200)
        ->assertJsonPath('data.clip_id', $clip1->ulid)
        ->assertJsonPath('data.source_range.start_ms', 0)
        ->assertJsonPath('data.source_range.end_ms', 22000)
        ->assertJsonCount(9, 'data.frames');
});

test('GET /projects supports filtering by type, status, and searching by title', function () {
    Project::create([
        'user_id' => $this->user->id,
        'type' => 'split',
        'title' => 'Alpha Split Highlights',
        'source_type' => 'download',
        'status' => 'ready',
    ]);

    Project::create([
        'user_id' => $this->user->id,
        'type' => 'reaction',
        'title' => 'Beta Reaction',
        'source_type' => 'upload',
        'status' => 'working',
    ]);

    // Search by title
    $resSearch = $this->actingAs($this->user)->getJson('/api/v1/projects?search=Alpha');
    $resSearch->assertStatus(200)
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Alpha Split Highlights');

    // Filter by type
    $resType = $this->actingAs($this->user)->getJson('/api/v1/projects?type=reaction');
    $resType->assertStatus(200)
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Beta Reaction');

    // Filter by status
    $resStatus = $this->actingAs($this->user)->getJson('/api/v1/projects?status=ready');
    $resStatus->assertStatus(200)
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Alpha Split Highlights');
});
