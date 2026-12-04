<?php

use App\Models\LiveStream;
use App\Models\Plan;
use App\Models\SocialAccount;
use App\Models\UsageCounter;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;

uses(RefreshDatabase::class);

beforeEach(function () {
    config(['platforms.live_restreaming' => true]);
    Queue::fake();

    $this->freePlan = Plan::create([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 30,
        'ai_minutes_per_month' => 10,
        'max_live_stream_hours' => 1,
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
        'max_live_stream_hours' => 8,
        'price' => 29.00,
    ]);

    $this->user = User::create([
        'name' => 'Grace Chapel',
        'email' => 'creator@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->freePlan->id,
        'status' => 'active',
    ]);
});

test('user can list destinations with computed eligibility states', function () {
    // Add a social account that is ready
    SocialAccount::create([
        'user_id' => $this->user->id,
        'platform' => 'tiktok',
        'external_account_id' => 'tt_123',
        'display_name' => '@gracechapel',
        'access_token' => 'token',
        'live_status' => 'allowed',
        'can_post' => true,
    ]);

    // Add a social account that is pending
    SocialAccount::create([
        'user_id' => $this->user->id,
        'platform' => 'youtube',
        'external_account_id' => 'yt_123',
        'display_name' => 'Grace Chapel YouTube',
        'access_token' => 'token',
        'live_status' => 'pending',
        'can_post' => true,
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->getJson('/api/live/destinations');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'destinations',
            'ready_count',
            'total_count',
        ]);

    $dests = collect($response->json('destinations'));

    $tiktok = $dests->firstWhere('id', 'tiktok');
    expect($tiktok['state'])->toBe('ready')
        ->and($tiktok['connected'])->toBeTrue();

    $youtube = $dests->firstWhere('id', 'youtube');
    expect($youtube['state'])->toBe('pending')
        ->and($youtube['chip'])->toBe('Waiting on YouTube');

    $x = $dests->firstWhere('id', 'x');
    expect($x['state'])->toBe('disconnected')
        ->and($x['chip'])->toBe('Not connected');
});

test('user can add and delete custom rtmp stream destination', function () {
    $addResponse = $this->actingAs($this->user, 'sanctum')->postJson('/api/live/destinations/custom', [
        'name' => 'Church Streaming Server',
        'server_url' => 'rtmp://stream.gracechapel.org/live',
        'stream_key' => 'secret_stream_key_99',
    ]);

    $addResponse->assertStatus(201)
        ->assertJsonPath('destination.name', 'Church Streaming Server');

    $destId = $addResponse->json('destination.id');
    $this->assertDatabaseHas('stream_destinations', [
        'id' => $destId,
        'name' => 'Church Streaming Server',
    ]);

    // Delete custom destination
    $deleteResponse = $this->actingAs($this->user, 'sanctum')->deleteJson("/api/live/destinations/custom/{$destId}");
    $deleteResponse->assertStatus(200);

    $this->assertDatabaseMissing('stream_destinations', [
        'id' => $destId,
    ]);
});

test('user can start and stop live stream with clip after live enabled', function () {
    $startResponse = $this->actingAs($this->user, 'sanctum')->postJson('/api/live/start', [
        'title' => 'Sunday Service Live',
        'scene' => 'cam',
        'clip_after' => true,
    ]);

    $startResponse->assertStatus(201)
        ->assertJsonStructure([
            'stream' => ['id', 'title', 'status', 'ingest_key'],
            'rtmp_ingest_url',
            'stream_key',
            'full_rtmp_url',
            'webrtc_preview_url',
            'hls_url',
        ]);

    $streamId = $startResponse->json('stream.id');

    // Check current live status
    $currentResponse = $this->actingAs($this->user, 'sanctum')->getJson('/api/live/current');
    $currentResponse->assertStatus(200)
        ->assertJsonPath('is_live', true)
        ->assertJsonPath('stream.id', $streamId);

    // Stop stream
    $stopResponse = $this->actingAs($this->user, 'sanctum')->postJson('/api/live/stop', [
        'stream_id' => $streamId,
    ]);

    $stopResponse->assertStatus(200)
        ->assertJsonPath('stream.status', 'ended')
        ->assertJsonStructure([
            'stream',
            'duration_minutes',
            'recording_asset',
            'split_job',
        ]);

    $this->assertDatabaseHas('live_streams', [
        'id' => $streamId,
        'status' => 'ended',
    ]);

    // Check recording asset created
    $recordingAssetId = $stopResponse->json('recording_asset.id');
    $this->assertDatabaseHas('assets', [
        'id' => $recordingAssetId,
        'kind' => 'live_recording',
    ]);
});

test('user live streaming quota is enforced', function () {
    // Record 60 minutes for this month (Free plan limit is 1 hour = 60 minutes)
    UsageCounter::create([
        'user_id' => $this->user->id,
        'metric' => 'live_stream_minutes',
        'period_start' => now()->startOfMonth()->toDateString(),
        'value' => 60.0,
    ]);

    $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/live/start', [
        'title' => 'Attempt over quota stream',
    ]);

    $response->assertStatus(403);
});

test('user can send and retrieve live chat messages', function () {
    $stream = LiveStream::create([
        'user_id' => $this->user->id,
        'title' => 'Live Chat Test Stream',
        'status' => 'live',
        'scene' => 'cam',
        'ingest_key' => 'ss_live_chat_test',
        'started_at' => now(),
    ]);

    // Post a chat message
    $postResponse = $this->actingAs($this->user, 'sanctum')->postJson('/api/live/chat', [
        'stream_id' => $stream->id,
        'platform' => 'youtube',
        'author' => 'Sarah M.',
        'body' => 'Watching live from Texas!',
    ]);

    $postResponse->assertStatus(201)
        ->assertJsonPath('message.author', 'Sarah M.')
        ->assertJsonPath('message.body', 'Watching live from Texas!');

    // Retrieve chat feed
    $feedResponse = $this->actingAs($this->user, 'sanctum')->getJson("/api/live/chat?stream_id={$stream->id}");

    $feedResponse->assertStatus(200)
        ->assertJsonPath('total', 1)
        ->assertJsonPath('messages.0.author', 'Sarah M.')
        ->assertJsonPath('messages.0.platform', 'youtube')
        ->assertJsonPath('messages.0.initial', 'Y');
});
