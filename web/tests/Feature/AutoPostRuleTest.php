<?php

namespace Tests\Feature;

use App\Jobs\ProcessVideoSplitJob;
use App\Models\Asset;
use App\Models\AutoPostRule;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\ScheduledPost;
use App\Models\SocialAccount;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\FFmpegService;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Mockery;
use Tests\TestCase;

class AutoPostRuleTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        // Posting only goes to platforms whose app keys are set.
        config(['services.tiktok.client_key' => 'test-key', 'services.tiktok.client_secret' => 'test-secret']);

        $this->user = User::factory()->create(['status' => 'active']);
    }

    public function test_user_can_get_default_auto_post_rule(): void
    {
        $response = $this->actingAs($this->user)->getJson('/api/autopost-rules');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'rule' => [
                'user_id',
                'enabled',
                'accounts',
                'pace',
                'time_local',
                'timezone',
                'require_approval',
                'only_selected',
            ],
        ]);
    }

    public function test_user_can_update_auto_post_rule(): void
    {
        $response = $this->actingAs($this->user)->patchJson('/api/autopost-rules', [
            'enabled' => true,
            'accounts' => ['tiktok', 'youtube'],
            'pace' => 'two_a_day',
            'time_local' => '19:00',
            'require_approval' => false,
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('auto_post_rules', [
            'user_id' => $this->user->id,
            'enabled' => true,
            'pace' => 'two_a_day',
            'time_local' => '19:00',
            'require_approval' => false,
        ]);
    }

    public function test_split_completion_triggers_auto_post_scheduling_when_enabled(): void
    {
        // 1. Setup user plan and active social account
        $plan = Plan::create([
            'name' => 'Free',
            'slug' => 'free',
            'downloads_per_day' => 5,
            'processing_minutes_per_month' => 60,
        ]);
        $this->user->update(['plan_id' => $plan->id]);

        SocialAccount::create([
            'user_id' => $this->user->id,
            'platform' => 'tiktok',
            'external_account_id' => 'tt_999',
            'display_name' => '@creator',
            'access_token' => 'tok',
            'status' => 'connected',
        ]);

        // 2. Enable AutoPostRule
        AutoPostRule::create([
            'user_id' => $this->user->id,
            'enabled' => true,
            'accounts' => ['tiktok'],
            'pace' => 'all_at_once',
            'time_local' => '18:00',
            'require_approval' => false,
        ]);

        // 3. Setup asset, job, split
        Storage::fake('local');
        Storage::disk('local')->put('uploads/test.mp4', 'fake mp4 data for testing');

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
            'status' => 'queued',
            'progress' => 0,
        ]);

        $split = Split::create([
            'job_id' => $job->id,
            'user_id' => $this->user->id,
            'source_asset_id' => $asset->id,
            'mode' => 'fixed',
            'clip_length' => 30,
        ]);

        // Mock FFmpegService
        $mockFfmpeg = Mockery::mock(FFmpegService::class);
        $mockFfmpeg->shouldReceive('probe')->andReturn(['duration' => 60.0, 'width' => 1080, 'height' => 1920]);
        $mockFfmpeg->shouldReceive('cutClip')->andReturn(true);
        $mockFfmpeg->shouldReceive('generateThumbnail')->andReturn(true);
        $this->app->instance(FFmpegService::class, $mockFfmpeg);

        // Mock StorageService
        $dummyAsset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $this->user->id,
            'kind' => 'clip',
            'disk' => 'local',
            'path' => 'clips/dummy.mp4',
            'mime' => 'video/mp4',
            'size_bytes' => 500000,
            'duration' => 30.0,
        ]);

        $mockStorage = Mockery::mock(StorageService::class);
        $mockStorage->shouldReceive('storeLocalFileAsAsset')->andReturn($dummyAsset);
        $this->app->instance(StorageService::class, $mockStorage);

        // Execute split job
        $splitJob = new ProcessVideoSplitJob($job);
        $splitJob->handle($mockFfmpeg, $mockStorage, app(QuotaService::class));

        // Assert job completed
        $this->assertEquals('completed', $job->fresh()->status);

        // Assert ScheduledPost was automatically created by auto-post rule
        $this->assertDatabaseHas('scheduled_posts', [
            'user_id' => $this->user->id,
        ]);
        $this->assertGreaterThan(0, ScheduledPost::where('user_id', $this->user->id)->count());
    }
}
