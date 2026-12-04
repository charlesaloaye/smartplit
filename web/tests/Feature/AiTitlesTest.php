<?php

namespace Tests\Feature;

use App\Jobs\GenerateAiTitlesJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\UsageCounter;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class AiTitlesTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected Clip $clip;

    protected Split $split;

    protected function setUp(): void
    {
        parent::setUp();

        $freePlan = Plan::create([
            'name' => 'Free',
            'slug' => 'free',
            'downloads_per_day' => 3,
            'processing_minutes_per_month' => 30,
            'ai_minutes_per_month' => 5,
        ]);

        $this->user = User::factory()->create([
            'plan_id' => $freePlan->id,
            'status' => 'active',
        ]);

        $asset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'kind' => 'upload',
            'disk' => 'local',
            'path' => 'uploads/test.mp4',
            'mime' => 'video/mp4',
            'size_bytes' => 1024000,
            'duration' => 60.0,
        ]);

        $job = ProcessingJob::create([
            'user_id' => $this->user->id,
            'type' => 'split',
            'queue' => 'ffmpeg-split',
            'status' => 'completed',
            'progress' => 100,
        ]);

        $this->split = Split::create([
            'job_id' => $job->id,
            'user_id' => $this->user->id,
            'source_asset_id' => $asset->id,
            'mode' => 'fixed',
            'clip_length' => 30,
        ]);

        $this->clip = Clip::create([
            'split_id' => $this->split->id,
            'user_id' => $this->user->id,
            'index' => 1,
            'start_ms' => 0,
            'end_ms' => 30000,
            'duration_ms' => 30000,
            'reason' => 'Fixed interval',
            'asset_id' => $asset->id,
            'selected' => true,
            'title' => 'Breakthrough in Faith',
        ]);
    }

    public function test_user_can_generate_ai_titles_for_clip(): void
    {
        $response = $this->actingAs($this->user)->postJson("/api/clips/{$this->clip->id}/ai-titles", [
            'style' => 'faith',
            'topic' => 'Faith Breakthrough',
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'message',
            'clip' => ['id', 'title', 'title_alternatives', 'hashtags'],
            'ai' => ['title', 'title_alternatives', 'hashtags', 'virality_score', 'virality_reason'],
        ]);

        $this->clip->refresh();
        $this->assertNotEmpty($this->clip->title);
        $this->assertNotEmpty($this->clip->title_alternatives);
        $this->assertNotEmpty($this->clip->hashtags);
    }

    public function test_ai_minutes_quota_is_enforced(): void
    {
        // Consume all 5 free AI minutes
        UsageCounter::create([
            'user_id' => $this->user->id,
            'metric' => 'ai_minutes',
            'period_start' => now()->startOfMonth()->toDateString(),
            'value' => 5,
        ]);

        $response = $this->actingAs($this->user)->postJson("/api/clips/{$this->clip->id}/ai-titles", [
            'style' => 'curiosity',
        ]);

        $response->assertStatus(403);
        $response->assertJsonPath('code', 'AI_QUOTA_OR_GENERATION_FAILED');
    }

    public function test_batch_ai_titles_queues_job_on_ai_titles_queue(): void
    {
        Queue::fake([GenerateAiTitlesJob::class]);

        $response = $this->actingAs($this->user)->postJson("/api/splits/{$this->split->id}/ai-titles", [
            'style' => 'shock',
        ]);

        $response->assertStatus(202);
        Queue::assertPushedOn('ai-titles', GenerateAiTitlesJob::class);
    }
}
