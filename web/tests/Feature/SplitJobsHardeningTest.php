<?php

use App\Jobs\ProcessReactionJob;
use App\Jobs\ProcessVideoSplitJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

function makeUser(string $email): User
{
    return User::create([
        'name' => 'Tester',
        'email' => $email,
        'password' => bcrypt('password'),
        'role' => 'user',
        'status' => 'active',
    ]);
}

function makeJob(User $user, string $type, string $status): ProcessingJob
{
    return ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $user->id,
        'type' => $type,
        'queue' => 'ffmpeg-split',
        'status' => $status,
        'progress' => 0,
    ]);
}

function makeOldAsset(User $user): Asset
{
    $asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $user->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/'.Str::random(8).'.mp4',
    ]);
    $asset->forceFill(['created_at' => now()->subDays(30)])->save();

    return $asset;
}

beforeEach(function () {
    $this->user = makeUser('owner@example.com');
    $this->other = makeUser('other@example.com');
});

test('file cleanup only deletes the signed-in user own files', function () {
    $mine = makeOldAsset($this->user);
    $theirs = makeOldAsset($this->other);

    $this->actingAs($this->user, 'sanctum')
        ->postJson('/api/files/cleanup', ['days' => 1])
        ->assertOk()
        ->assertJsonPath('deleted_count', 1);

    expect(Asset::find($mine->id))->toBeNull()
        ->and(Asset::find($theirs->id))->not->toBeNull();
});

test('retrying a reaction job dispatches the reaction worker', function () {
    Queue::fake();
    $job = makeJob($this->user, 'reaction', 'failed');

    $this->actingAs($this->user, 'sanctum')
        ->postJson("/api/jobs/{$job->uuid}/retry")
        ->assertOk();

    Queue::assertPushed(ProcessReactionJob::class);
    Queue::assertNotPushed(ProcessVideoSplitJob::class);
    expect($job->fresh()->status)->toBe('queued');
});

test('jobs that are not failed cannot be retried', function () {
    Queue::fake();
    $job = makeJob($this->user, 'split', 'completed');

    $this->actingAs($this->user, 'sanctum')
        ->postJson("/api/jobs/{$job->uuid}/retry")
        ->assertStatus(409)
        ->assertJsonPath('code', 'JOB_NOT_RETRYABLE');

    Queue::assertNothingPushed();
});

test('finished jobs cannot be cancelled', function () {
    $job = makeJob($this->user, 'split', 'completed');

    $this->actingAs($this->user, 'sanctum')
        ->deleteJson("/api/jobs/{$job->uuid}")
        ->assertStatus(409)
        ->assertJsonPath('code', 'JOB_NOT_CANCELLABLE');

    expect($job->fresh()->status)->toBe('completed');
});

test('users cannot read or change another user jobs, splits or clips', function () {
    $job = makeJob($this->other, 'split', 'failed');
    $split = Split::create([
        'job_id' => $job->id,
        'user_id' => $this->other->id,
        'source_asset_id' => makeOldAsset($this->other)->id,
        'mode' => 'fixed',
    ]);
    $clip = Clip::create([
        'split_id' => $split->id,
        'user_id' => $this->other->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 1000,
        'duration_ms' => 1000,
        'reason' => 'fixed',
    ]);

    $this->actingAs($this->user, 'sanctum');

    $this->getJson("/api/jobs/{$job->uuid}")->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');
    $this->postJson("/api/jobs/{$job->uuid}/retry")->assertForbidden();
    $this->deleteJson("/api/jobs/{$job->uuid}")->assertForbidden();
    $this->getJson("/api/splits/{$split->id}/clips")->assertForbidden();
    $this->getJson("/api/splits/{$split->id}/zip-url")->assertForbidden();
    $this->getJson("/api/clips/{$clip->id}")->assertForbidden();
    $this->patchJson("/api/clips/{$clip->id}", ['title' => 'Hacked'])->assertForbidden();

    expect($clip->fresh()->title)->not->toBe('Hacked');
});

test('clip list returns formatted duration and urls', function () {
    $job = makeJob($this->user, 'split', 'completed');
    $split = Split::create([
        'job_id' => $job->id,
        'user_id' => $this->user->id,
        'source_asset_id' => makeOldAsset($this->user)->id,
        'mode' => 'fixed',
    ]);
    Clip::create([
        'split_id' => $split->id,
        'user_id' => $this->user->id,
        'index' => 1,
        'start_ms' => 0,
        'end_ms' => 75000,
        'duration_ms' => 75000,
        'reason' => 'fixed',
    ]);

    $this->actingAs($this->user, 'sanctum')
        ->getJson('/api/clips')
        ->assertOk()
        ->assertJsonPath('clips.0.duration_formatted', '01:15')
        ->assertJsonStructure(['clips' => [['id', 'split_title', 'video_url', 'thumbnail_url', 'download_url']]]);
});
