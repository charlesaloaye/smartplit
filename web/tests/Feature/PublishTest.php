<?php

namespace Tests\Feature;

use App\Jobs\PublishClipJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\ScheduledPost;
use App\Models\SocialAccount;
use App\Models\Split;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class PublishTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected Clip $clip;

    protected SocialAccount $tiktokAccount;

    protected function setUp(): void
    {
        parent::setUp();

        // Posting only goes to platforms whose app keys are set.
        config(['services.tiktok.client_key' => 'test-key', 'services.tiktok.client_secret' => 'test-secret']);

        $this->user = User::factory()->create(['status' => 'active']);

        $asset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'kind' => 'clip',
            'disk' => 'local',
            'path' => 'clips/clip_1.mp4',
            'mime' => 'video/mp4',
            'size_bytes' => 1048576,
            'duration' => 30.0,
        ]);

        $job = ProcessingJob::create([
            'user_id' => $this->user->id,
            'type' => 'split',
            'queue' => 'ffmpeg-split',
            'status' => 'completed',
            'progress' => 100,
        ]);

        $split = Split::create([
            'job_id' => $job->id,
            'user_id' => $this->user->id,
            'source_asset_id' => $asset->id,
            'mode' => 'fixed',
            'clip_length' => 30,
        ]);

        $this->clip = Clip::create([
            'split_id' => $split->id,
            'user_id' => $this->user->id,
            'index' => 1,
            'start_ms' => 0,
            'end_ms' => 30000,
            'duration_ms' => 30000,
            'reason' => 'Fixed interval',
            'asset_id' => $asset->id,
            'selected' => true,
            'title' => 'Sunday Sermon Highlight',
            'hashtags' => ['faith', 'church'],
        ]);

        $this->tiktokAccount = SocialAccount::create([
            'user_id' => $this->user->id,
            'platform' => 'tiktok',
            'external_account_id' => 'tt_123',
            'display_name' => '@gracechapel',
            'access_token' => 'token_secret',
            'status' => 'connected',
        ]);
    }

    public function test_user_can_publish_now(): void
    {
        Queue::fake([PublishClipJob::class]);

        $response = $this->actingAs($this->user)->postJson('/api/publish', [
            'clip_ids' => [$this->clip->id],
            'platforms' => ['tiktok'],
            'when' => 'now',
        ]);

        $response->assertStatus(201);
        $response->assertJsonPath('post_count', 1);

        Queue::assertPushedOn('publish', PublishClipJob::class);
    }

    public function test_user_can_schedule_posts_for_later(): void
    {
        Queue::fake([PublishClipJob::class]);

        $futureDate = now()->addDays(2)->format('Y-m-d H:i:s');

        $response = $this->actingAs($this->user)->postJson('/api/publish', [
            'clip_ids' => [$this->clip->id],
            'platforms' => ['tiktok'],
            'when' => 'later',
            'custom_scheduled_at' => $futureDate,
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('scheduled_posts', [
            'user_id' => $this->user->id,
            'clip_id' => $this->clip->id,
            'status' => 'scheduled',
        ]);

        // When scheduled for later, should NOT push immediately to queue
        Queue::assertNotPushed(PublishClipJob::class);
    }

    public function test_user_can_spread_posts_over_days(): void
    {
        $response = $this->actingAs($this->user)->postJson('/api/publish', [
            'clip_ids' => [$this->clip->id],
            'platforms' => ['tiktok'],
            'when' => 'spread',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('scheduled_posts', [
            'user_id' => $this->user->id,
            'clip_id' => $this->clip->id,
            'status' => 'scheduled',
        ]);
    }

    public function test_user_can_cancel_scheduled_post(): void
    {
        $post = ScheduledPost::create([
            'user_id' => $this->user->id,
            'clip_id' => $this->clip->id,
            'social_account_id' => $this->tiktokAccount->id,
            'scheduled_for' => now()->addDays(3),
            'status' => 'scheduled',
        ]);

        $response = $this->actingAs($this->user)->deleteJson("/api/publish/scheduled/{$post->id}");

        $response->assertStatus(200);
        $this->assertDatabaseMissing('scheduled_posts', [
            'id' => $post->id,
        ]);
    }

    public function test_publish_due_posts_command_dispatches_ready_posts(): void
    {
        Queue::fake([PublishClipJob::class]);

        $duePost = ScheduledPost::create([
            'user_id' => $this->user->id,
            'clip_id' => $this->clip->id,
            'social_account_id' => $this->tiktokAccount->id,
            'scheduled_for' => now()->subMinutes(5),
            'status' => 'scheduled',
        ]);

        $futurePost = ScheduledPost::create([
            'user_id' => $this->user->id,
            'clip_id' => $this->clip->id,
            'social_account_id' => $this->tiktokAccount->id,
            'scheduled_for' => now()->addHours(2),
            'status' => 'scheduled',
        ]);

        $this->artisan('smartsplit:publish-due-posts')
            ->expectsOutputToContain('Found 1 scheduled post(s) ready for publishing.')
            ->assertExitCode(0);

        Queue::assertPushed(PublishClipJob::class, 1);
        $this->assertEquals('queued', $duePost->fresh()->status);
        $this->assertEquals('scheduled', $futurePost->fresh()->status);
    }
}
