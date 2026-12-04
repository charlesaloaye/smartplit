<?php

use App\Jobs\CheckPublishStatusJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\ScheduledPost;
use App\Models\SocialAccount;
use App\Models\Split;
use App\Models\User;
use App\Services\Social\PublisherService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    config([
        'services.youtube.client_id' => 'google-id', 'services.youtube.client_secret' => 'google-secret',
        'services.tiktok.client_key' => 'tt-key', 'services.tiktok.client_secret' => 'tt-secret',
        'services.instagram.client_id' => 'ig-id', 'services.instagram.client_secret' => 'ig-secret',
        'services.facebook.client_id' => 'fb-id', 'services.facebook.client_secret' => 'fb-secret',
        'app.mobile_callback_url' => 'smartsplit://connections',
        'app.frontend_url' => 'https://app.example.com',
    ]);

    Storage::fake('local');
    Storage::disk('local')->put('clips/clip.mp4', str_repeat('v', 2048));

    $this->user = User::factory()->create(['status' => 'active']);
    $asset = Asset::create([
        'uuid' => (string) Str::uuid(), 'user_id' => $this->user->id, 'kind' => 'clip', 'disk' => 'local',
        'path' => 'clips/clip.mp4', 'mime' => 'video/mp4', 'size_bytes' => 2048, 'duration' => 30.0,
    ]);
    $job = ProcessingJob::create(['user_id' => $this->user->id, 'type' => 'split', 'queue' => 'ffmpeg-split', 'status' => 'completed', 'progress' => 100]);
    $split = Split::create(['job_id' => $job->id, 'user_id' => $this->user->id, 'source_asset_id' => $asset->id, 'mode' => 'fixed']);
    $this->clip = Clip::create([
        'split_id' => $split->id, 'user_id' => $this->user->id, 'index' => 1, 'start_ms' => 0, 'end_ms' => 30000,
        'duration_ms' => 30000, 'reason' => 'fixed', 'asset_id' => $asset->id, 'title' => 'Big moment',
    ]);
});

function connectedAccount(User $user, string $platform, array $extra = []): SocialAccount
{
    return SocialAccount::create([
        'user_id' => $user->id, 'platform' => $platform, 'external_account_id' => "{$platform}-1",
        'display_name' => "@{$platform}", 'access_token' => 'access-1', 'refresh_token' => 'refresh-1',
        'token_expires_at' => now()->addHour(), 'status' => 'connected', ...$extra,
    ]);
}

function postFor(User $user, Clip $clip, SocialAccount $account): ScheduledPost
{
    return ScheduledPost::create([
        'user_id' => $user->id, 'clip_id' => $clip->id, 'social_account_id' => $account->id,
        'caption' => 'Big moment #faith', 'scheduled_for' => now(), 'status' => 'scheduled',
    ]);
}

test('platforms without a real integration are shown as coming soon and cannot be used', function () {
    $platforms = collect($this->actingAs($this->user)->getJson('/api/connections')->json('platforms'))->keyBy('key');

    expect($platforms['x']['coming_soon'])->toBeTrue()
        ->and($platforms['x']['can_connect'])->toBeFalse()
        ->and($platforms['youtube']['coming_soon'])->toBeFalse()
        ->and($platforms['youtube']['can_connect'])->toBeTrue();

    $this->getJson('/api/connections/x/redirect')->assertStatus(409)->assertJsonPath('code', 'COMING_SOON');

    connectedAccount($this->user, 'x');
    $this->postJson('/api/publish', ['clip_ids' => [$this->clip->id], 'platforms' => ['x'], 'when' => 'now'])
        ->assertStatus(400)
        ->assertJsonPath('message', 'Posting to the selected platforms is coming soon.');
});

test('a platform without app keys cannot be connected yet', function () {
    config(['services.youtube.client_id' => null]);

    $this->actingAs($this->user)->getJson('/api/connections/youtube/redirect')
        ->assertStatus(409)
        ->assertJsonPath('code', 'OAUTH_REDIRECT_FAILED');
});

test('signing in to youtube from the app saves the channel and returns to the app', function () {
    Http::fake([
        'oauth2.googleapis.com/token' => Http::response(['access_token' => 'ya29.real', 'refresh_token' => '1//refresh', 'expires_in' => 3599, 'scope' => 'https://www.googleapis.com/auth/youtube.upload']),
        'www.googleapis.com/youtube/v3/channels*' => Http::response(['items' => [['id' => 'UC123', 'snippet' => ['title' => 'Grace Chapel']]]]),
    ]);

    $url = $this->actingAs($this->user)->getJson('/api/connections/youtube/redirect?client=mobile')->assertOk()->json('authorization_url');
    parse_str((string) parse_url($url, PHP_URL_QUERY), $query);

    expect($query['redirect_uri'])->toBe(url('/api/connections/youtube/callback'))
        ->and($query['access_type'])->toBe('offline');

    $this->app['auth']->forgetGuards();
    $this->get("/api/connections/youtube/callback?code=abc&state={$query['state']}")
        ->assertRedirect('smartsplit://connections?connected=youtube');

    $account = SocialAccount::where('user_id', $this->user->id)->where('platform', 'youtube')->sole();
    expect($account->display_name)->toBe('Grace Chapel')
        ->and($account->external_account_id)->toBe('UC123')
        ->and($account->access_token)->toBe('ya29.real')
        ->and($account->refresh_token)->toBe('1//refresh')
        ->and(DB::table('social_accounts')->value('access_token'))->not->toBe('ya29.real');

    // The state works once only.
    $this->get("/api/connections/youtube/callback?code=abc&state={$query['state']}")
        ->assertRedirectContains('error=');
});

test('a callback with an unknown state connects nothing', function () {
    Http::fake();

    $this->get('/api/connections/tiktok/callback?code=abc&state=forged')
        ->assertRedirectContains('https://app.example.com/app/connections?platform=tiktok&error=');

    expect(SocialAccount::count())->toBe(0);
    Http::assertNothingSent();
});

test('simulated accounts cannot be created on a live server', function () {
    app()->detectEnvironment(fn () => 'production');

    $this->actingAs($this->user)->postJson('/api/connections/tiktok/callback', ['display_name' => '@fake'])
        ->assertStatus(400);

    expect(SocialAccount::count())->toBe(0);
});

test('posting to youtube uploads the clip and stores the video id', function () {
    Http::fake([
        'www.googleapis.com/upload/youtube/v3/videos*' => Http::response('', 200, ['Location' => 'https://upload.example/session-1']),
        'upload.example/session-1' => Http::response(['id' => 'vid_987'], 201),
    ]);
    $post = postFor($this->user, $this->clip, connectedAccount($this->user, 'youtube'));

    expect(app(PublisherService::class)->publishPost($post))->toBeTrue();

    expect($post->fresh())
        ->status->toBe('posted')
        ->platform_post_id->toBe('vid_987')
        ->posted_at->not->toBeNull();

    Http::assertSent(fn ($request) => $request->url() === 'https://upload.example/session-1' && $request->body() === str_repeat('v', 2048));
    Http::assertSent(fn ($request) => str_contains($request->url(), 'uploadType=resumable')
        && str_contains($request['snippet']['title'], '#Shorts')
        && $request->header('X-Upload-Content-Length')[0] === '2048');
});

test('posting to tiktok uploads the file, then the follow-up marks it posted', function () {
    Queue::fake([CheckPublishStatusJob::class]);
    Http::fake([
        'open.tiktokapis.com/v2/post/publish/creator_info/query/' => Http::response(['data' => ['privacy_level_options' => ['SELF_ONLY', 'PUBLIC_TO_EVERYONE'], 'creator_username' => 'grace'], 'error' => ['code' => 'ok']]),
        'open.tiktokapis.com/v2/post/publish/video/init/' => Http::response(['data' => ['publish_id' => 'v_pub_1', 'upload_url' => 'https://upload.tiktok.example/u1'], 'error' => ['code' => 'ok']]),
        'upload.tiktok.example/*' => Http::response('', 201),
        'open.tiktokapis.com/v2/post/publish/status/fetch/' => Http::response(['data' => ['status' => 'PUBLISH_COMPLETE', 'publicaly_available_post_id' => [7350001]], 'error' => ['code' => 'ok']]),
    ]);
    $post = postFor($this->user, $this->clip, connectedAccount($this->user, 'tiktok'));
    $publisher = app(PublisherService::class);

    $publisher->publishPost($post);

    expect($post->fresh()->status)->toBe('processing');
    Queue::assertPushed(CheckPublishStatusJob::class);
    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/video/init/')
        && $request['post_info']['privacy_level'] === 'PUBLIC_TO_EVERYONE'
        && $request['source_info']['video_size'] === 2048
        && $request['source_info']['chunk_size'] === 2048
        && $request['source_info']['total_chunk_count'] === 1);
    Http::assertSent(fn ($request) => $request->hasHeader('Content-Range', 'bytes 0-2047/2048'));

    (new CheckPublishStatusJob($post->fresh()))->handle($publisher);

    expect($post->fresh())->status->toBe('posted')->platform_post_id->toBe('7350001');
});

test('posting to instagram creates a reel container and publishes it once ready', function () {
    Queue::fake([CheckPublishStatusJob::class]);
    Http::fake([
        'graph.instagram.com/v26.0/instagram-1/media' => Http::response(['id' => 'container_1']),
        'graph.instagram.com/v26.0/container_1*' => Http::response(['status_code' => 'FINISHED']),
        'graph.instagram.com/v26.0/instagram-1/media_publish' => Http::response(['id' => 'ig_media_9']),
    ]);
    $post = postFor($this->user, $this->clip, connectedAccount($this->user, 'instagram'));
    $publisher = app(PublisherService::class);

    $publisher->publishPost($post);
    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/media')
        && $request['media_type'] === 'REELS'
        && str_starts_with($request['video_url'], 'http'));

    $publisher->checkPostStatus($post->fresh());

    expect($post->fresh())->status->toBe('posted')->platform_post_id->toBe('ig_media_9');
});

test('posting to facebook sends the page a link to the clip', function () {
    Http::fake(['graph-video.facebook.com/v26.0/facebook-1/videos' => Http::response(['id' => 'fb_vid_5'])]);
    $post = postFor($this->user, $this->clip, connectedAccount($this->user, 'facebook', ['token_expires_at' => null, 'refresh_token' => null]));

    app(PublisherService::class)->publishPost($post);

    expect($post->fresh())->status->toBe('posted')->platform_post_id->toBe('fb_vid_5');
    Http::assertSent(fn ($request) => $request['access_token'] === 'access-1' && str_contains($request['file_url'], '/api/assets/'));
});

test('an expiring tiktok token is refreshed before posting', function () {
    Queue::fake([CheckPublishStatusJob::class]);
    Http::fake([
        'open.tiktokapis.com/v2/oauth/token/' => Http::response(['access_token' => 'access-2', 'refresh_token' => 'refresh-2', 'expires_in' => 86400, 'open_id' => 'tiktok-1', 'scope' => 'video.publish']),
        'open.tiktokapis.com/v2/post/publish/creator_info/query/' => Http::response(['data' => ['privacy_level_options' => ['SELF_ONLY']], 'error' => ['code' => 'ok']]),
        'open.tiktokapis.com/v2/post/publish/video/init/' => Http::response(['data' => ['publish_id' => 'p1', 'upload_url' => 'https://upload.tiktok.example/u2'], 'error' => ['code' => 'ok']]),
        'upload.tiktok.example/*' => Http::response('', 201),
    ]);
    $account = connectedAccount($this->user, 'tiktok', ['token_expires_at' => now()->addMinute()]);

    app(PublisherService::class)->publishPost(postFor($this->user, $this->clip, $account));

    expect($account->fresh())->access_token->toBe('access-2')->refresh_token->toBe('refresh-2');
    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/video/init/') && $request->hasHeader('Authorization', 'Bearer access-2'));
});

test('a revoked token marks the account for reconnecting and fails the post', function () {
    Http::fake(['graph-video.facebook.com/*' => Http::response(['error' => ['message' => 'Session has expired']], 401)]);
    $account = connectedAccount($this->user, 'facebook', ['token_expires_at' => null]);
    $post = postFor($this->user, $this->clip, $account);

    expect(app(PublisherService::class)->publishPost($post))->toBeFalse();

    expect($account->fresh()->status)->toBe('needs_reconnect')
        ->and($post->fresh()->status)->toBe('failed')
        ->and($post->fresh()->error_message)->toContain('Session has expired')
        ->and($post->fresh()->error_message)->not->toContain('access-1');
});

test('going live is coming soon until restreaming is built', function () {
    config(['platforms.live_restreaming' => false]);

    $this->actingAs($this->user)->postJson('/api/live/start', ['title' => 'Sunday service'])
        ->assertStatus(409)
        ->assertJsonPath('code', 'COMING_SOON');
});

test('clips can be posted by their public id, and other users clips are ignored', function () {
    Queue::fake();
    connectedAccount($this->user, 'youtube');
    $stranger = User::factory()->create();
    $theirClip = $this->clip->replicate()->fill(['user_id' => $stranger->id, 'ulid' => (string) Str::ulid()]);
    $theirClip->save();

    $this->actingAs($this->user)->postJson('/api/publish', [
        'clip_ids' => [$this->clip->getPublicId(), $theirClip->getPublicId()],
        'platforms' => ['youtube'],
        'when' => 'now',
    ])->assertStatus(201)->assertJsonPath('post_count', 1);

    expect(ScheduledPost::sole()->clip_id)->toBe($this->clip->id);
});
