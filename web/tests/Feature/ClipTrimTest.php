<?php

use App\Jobs\RecutClipJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\FFmpegService;
use App\Services\Storage\StorageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    $plan = Plan::create([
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
        'name' => 'Trimmer',
        'email' => 'trimmer@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);

    $this->makeAsset = fn (string $kind, string $path, ?float $duration = null): Asset => Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'kind' => $kind,
        'disk' => 'local',
        'path' => $path,
        'duration' => $duration,
        'size_bytes' => 1000,
    ]);

    $this->source = ($this->makeAsset)('upload', 'demo/source.mp4', 120.0);

    $job = ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $this->user->id,
        'type' => 'split',
        'queue' => 'ffmpeg-split',
        'status' => 'completed',
        'progress' => 100,
    ]);

    $this->split = Split::create([
        'job_id' => $job->id,
        'user_id' => $this->user->id,
        'source_asset_id' => $this->source->id,
        'mode' => 'fixed',
    ]);

    $this->clip = Clip::create([
        'split_id' => $this->split->id,
        'user_id' => $this->user->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 30000,
        'duration_ms' => 30000,
        'reason' => 'fixed',
        'title' => 'Clip 1',
        'asset_id' => ($this->makeAsset)('clip', 'clips/old.mp4', 30.0)->id,
    ]);
});

test('clips list includes the source duration and render status', function () {
    $this->actingAs($this->user, 'sanctum')
        ->getJson("/api/splits/{$this->split->id}/clips")
        ->assertOk()
        ->assertJsonPath('source_duration_ms', 120000)
        ->assertJsonStructure(['clips' => [['render_status']]]);
});

test('saving new trim points queues a re-cut of the clip', function () {
    Queue::fake();

    $this->actingAs($this->user, 'sanctum')
        ->patchJson("/api/clips/{$this->clip->id}", ['start_ms' => 5000, 'end_ms' => 25000])
        ->assertOk();

    $clip = $this->clip->fresh();
    expect($clip->start_ms)->toBe(5000)
        ->and($clip->end_ms)->toBe(25000)
        ->and($clip->duration_ms)->toBe(20000)
        ->and($clip->render_status)->toBe('rendering');

    Queue::assertPushed(RecutClipJob::class, fn (RecutClipJob $job) => $job->startMs === 5000 && $job->endMs === 25000);
});

test('updating only the title does not queue a re-cut', function () {
    Queue::fake();

    $this->actingAs($this->user, 'sanctum')
        ->patchJson("/api/clips/{$this->clip->id}", ['title' => 'New title'])
        ->assertOk();

    Queue::assertNotPushed(RecutClipJob::class);
});

test('trim cannot end past the end of the source video', function () {
    Queue::fake();

    $this->actingAs($this->user, 'sanctum')
        ->patchJson("/api/clips/{$this->clip->id}", ['start_ms' => 0, 'end_ms' => 130000])
        ->assertStatus(422)
        ->assertJsonValidationErrors('end_ms');

    Queue::assertNotPushed(RecutClipJob::class);
});

test('another user cannot trim the clip', function () {
    Queue::fake();

    $other = User::create([
        'name' => 'Other',
        'email' => 'other@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->user->plan_id,
        'role' => 'user',
        'status' => 'active',
    ]);

    $this->actingAs($other, 'sanctum')
        ->patchJson("/api/clips/{$this->clip->id}", ['start_ms' => 5000, 'end_ms' => 25000])
        ->assertForbidden();

    Queue::assertNotPushed(RecutClipJob::class);
});

test('re-cut job swaps in the new clip file and marks it ready', function () {
    Storage::fake('local');
    Storage::disk('local')->put('demo/source.mp4', 'source-bytes');

    $this->clip->update(['start_ms' => 5000, 'end_ms' => 25000, 'render_status' => 'rendering']);
    $oldAssetId = $this->clip->asset_id;
    $newClipAsset = ($this->makeAsset)('clip', 'clips/new.mp4', 20.0);
    $newThumbAsset = ($this->makeAsset)('thumbnail', 'thumbs/new.jpg');

    $ffmpeg = Mockery::mock(FFmpegService::class);
    $ffmpeg->shouldReceive('cutClip')->once()->withArgs(fn (...$args) => $args[1] === 5.0 && $args[2] === 20.0);
    $ffmpeg->shouldReceive('generateThumbnail')->once();

    $storage = Mockery::mock(StorageService::class);
    $storage->shouldReceive('storeLocalFileAsAsset')->twice()->andReturn($newClipAsset, $newThumbAsset);
    $storage->shouldReceive('deleteAsset')->once();

    (new RecutClipJob($this->clip, 5000, 25000))->handle($ffmpeg, $storage);

    $clip = $this->clip->fresh();
    expect($clip->render_status)->toBe('ready')
        ->and($clip->asset_id)->toBe($newClipAsset->id)
        ->and($clip->asset_id)->not->toBe($oldAssetId)
        ->and($clip->thumbnail_asset_id)->toBe($newThumbAsset->id);
});

test('re-cut job skips when a newer trim was saved', function () {
    $this->clip->update(['start_ms' => 8000, 'end_ms' => 20000]);

    $ffmpeg = Mockery::mock(FFmpegService::class);
    $ffmpeg->shouldNotReceive('cutClip');

    (new RecutClipJob($this->clip, 5000, 25000))->handle($ffmpeg, Mockery::mock(StorageService::class));

    expect($this->clip->fresh()->start_ms)->toBe(8000);
});

test('failed re-cut marks the clip as failed', function () {
    $this->clip->update(['render_status' => 'rendering']);

    (new RecutClipJob($this->clip, 0, 30000))->failed(new Exception('boom'));

    expect($this->clip->fresh()->render_status)->toBe('failed');
});
