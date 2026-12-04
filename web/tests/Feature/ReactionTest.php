<?php

namespace Tests\Feature;

use App\Jobs\ProcessReactionJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\Reaction;
use App\Models\Split;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class ReactionTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected Asset $sourceAsset;

    protected Asset $recordAsset;

    protected function setUp(): void
    {
        parent::setUp();

        $freePlan = Plan::create([
            'name' => 'Free',
            'slug' => 'free',
            'daily_downloads_limit' => 3,
            'monthly_processing_minutes' => 30,
            'max_video_length_seconds' => 300,
            'storage_limit_bytes' => 1073741824,
            'features' => [],
        ]);

        $this->user = User::factory()->create([
            'plan_id' => $freePlan->id,
            'status' => 'active',
        ]);

        $this->sourceAsset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'kind' => 'upload',
            'disk' => 'local',
            'path' => 'uploads/source.mp4',
            'mime' => 'video/mp4',
            'size_bytes' => 2048000,
            'duration' => 60.0,
        ]);

        $this->recordAsset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'kind' => 'upload',
            'disk' => 'local',
            'path' => 'uploads/reaction.mp4',
            'mime' => 'video/mp4',
            'size_bytes' => 2048000,
            'duration' => 60.0,
        ]);
    }

    public function test_user_can_queue_reaction_composition(): void
    {
        Queue::fake([ProcessReactionJob::class]);

        $response = $this->actingAs($this->user)->postJson('/api/reactions', [
            'source_asset_id' => $this->sourceAsset->id,
            'recording_asset_id' => $this->recordAsset->id,
            'layout' => 'split', // alias for stacked
            'bubble_corner' => 'br',
            'ducking' => true,
        ]);

        $response->assertStatus(202);
        $response->assertJsonStructure([
            'message',
            'reaction' => ['id', 'layout', 'bubble_corner', 'ducking'],
            'job' => ['id', 'uuid', 'status'],
        ]);

        $this->assertDatabaseHas('reactions', [
            'user_id' => $this->user->id,
            'layout' => 'stacked',
            'bubble_corner' => 'bottom_right',
            'ducking' => true,
        ]);

        Queue::assertPushedOn('ffmpeg-split', ProcessReactionJob::class);
    }

    public function test_background_removal_requires_premium_plan(): void
    {
        $response = $this->actingAs($this->user)->postJson('/api/reactions', [
            'source_asset_id' => $this->sourceAsset->id,
            'recording_asset_id' => $this->recordAsset->id,
            'layout' => 'pip',
            'background_removed' => true,
        ]);

        $response->assertStatus(403);
        $response->assertJsonPath('code', 'PLAN_UPGRADE_REQUIRED');
    }

    public function test_user_can_view_reaction_and_download_asset(): void
    {
        $outputAsset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'kind' => 'reaction',
            'disk' => 'local',
            'path' => 'reactions/final.mp4',
            'mime' => 'video/mp4',
            'size_bytes' => 4096000,
            'duration' => 60.0,
        ]);

        $reaction = Reaction::create([
            'user_id' => $this->user->id,
            'source_asset_id' => $this->sourceAsset->id,
            'recording_asset_id' => $this->recordAsset->id,
            'output_asset_id' => $outputAsset->id,
            'layout' => 'stacked',
            'ducking' => true,
        ]);

        $response = $this->actingAs($this->user)->getJson("/api/reactions/{$reaction->id}");
        $response->assertStatus(200);
        $this->assertNotNull($response->json('video_url'));

        $downloadRes = $this->actingAs($this->user)->getJson("/api/reactions/{$reaction->id}/download");
        $downloadRes->assertStatus(200);
        $downloadRes->assertJsonStructure(['download_url', 'filename']);
    }

    public function test_user_can_queue_reaction_with_source_url(): void
    {
        Queue::fake([ProcessReactionJob::class]);

        $response = $this->actingAs($this->user)->postJson('/api/reactions', [
            'source_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            'recording_asset_id' => $this->recordAsset->id,
            'layout' => 'pip',
            'bubble_corner' => 'tr',
        ]);

        $response->assertStatus(202);
        $response->assertJsonStructure([
            'message',
            'reaction' => ['id', 'layout', 'bubble_corner'],
            'job' => ['id', 'uuid', 'status'],
        ]);

        $this->assertDatabaseHas('reactions', [
            'user_id' => $this->user->id,
            'layout' => 'bubble',
            'bubble_corner' => 'top_right',
            'source_asset_id' => null,
            'source_clip_id' => null,
        ]);

        Queue::assertPushedOn('ffmpeg-split', ProcessReactionJob::class);
    }

    public function test_user_can_queue_reaction_with_source_clip_id(): void
    {
        Queue::fake([ProcessReactionJob::class]);

        $job = ProcessingJob::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'type' => 'split',
            'queue' => 'ffmpeg-split',
            'status' => 'completed',
        ]);

        $split = Split::create([
            'job_id' => $job->id,
            'user_id' => $this->user->id,
            'source_asset_id' => $this->sourceAsset->id,
            'mode' => 'fixed',
            'clip_length' => 30,
            'status' => 'completed',
        ]);

        $clip = Clip::create([
            'user_id' => $this->user->id,
            'split_id' => $split->id,
            'asset_id' => $this->sourceAsset->id,
            'index' => 1,
            'start_ms' => 0,
            'end_ms' => 30000,
            'duration_ms' => 30000,
            'title' => 'Test Highlight Clip',
        ]);

        $response = $this->actingAs($this->user)->postJson('/api/reactions', [
            'source_clip_id' => $clip->id,
            'recording_asset_id' => $this->recordAsset->id,
            'layout' => 'split',
        ]);

        $response->assertStatus(202);
        $this->assertDatabaseHas('reactions', [
            'user_id' => $this->user->id,
            'source_clip_id' => $clip->id,
        ]);

        // Verify clips can be retrieved via /api/clips
        $clipsRes = $this->actingAs($this->user)->getJson('/api/clips');
        $clipsRes->assertStatus(200);
        $clipsRes->assertJsonStructure(['clips']);
        $this->assertNotEmpty($clipsRes->json('clips'));
        $this->assertEquals($clip->id, $clipsRes->json('clips.0.id'));
    }
}
