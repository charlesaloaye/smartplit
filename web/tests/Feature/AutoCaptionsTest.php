<?php

use App\Models\Asset;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\CaptionService;
use App\Services\Media\FFmpegService;
use App\Services\QuotaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Ai\Responses\Data\Meta;
use Laravel\Ai\Responses\Data\TranscriptionSegment;
use Laravel\Ai\Responses\Data\TranscriptionUsage;
use Laravel\Ai\Responses\TranscriptionResponse;
use Laravel\Ai\Transcription;

uses(RefreshDatabase::class);

function captionsUser(int $aiMinutes = 60): User
{
    $plan = Plan::create([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 300,
        'ai_minutes_per_month' => $aiMinutes,
        'price' => 0.00,
    ]);

    return User::create([
        'name' => 'Captioner',
        'email' => 'captions@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);
}

function captionsAsset(User $user): Asset
{
    return Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $user->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/source.mp4',
        'duration' => 120.0,
        'size_bytes' => 1024,
    ]);
}

/**
 * Skips FFmpeg so the transcription flow can run without a real video.
 */
function captionServiceWithoutFfmpeg(): CaptionService
{
    return new class(app(FFmpegService::class), app(QuotaService::class)) extends CaptionService
    {
        protected function extractAudio(string $videoPath, string $outputPath, float $startSec, float $durationSec): void
        {
            file_put_contents($outputPath, 'audio');
        }
    };
}

function captionSplit(User $user): Split
{
    $job = ProcessingJob::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $user->id,
        'type' => 'split',
        'queue' => 'ffmpeg-split',
        'status' => 'running',
        'progress' => 0,
        'input' => [],
    ]);

    return Split::create([
        'job_id' => $job->id,
        'user_id' => $user->id,
        'source_asset_id' => captionsAsset($user)->id,
        'mode' => 'fixed',
        'frame' => 'original',
        'format' => 'mp4_1080p',
        'auto_captions' => true,
    ]);
}

test('captions are only accepted when speech-to-text is set up', function () {
    Queue::fake();
    config(['ai.providers.openai.key' => null]);
    $user = captionsUser();

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => captionsAsset($user)->id,
        'mode' => 'fixed',
        'auto_captions' => true,
    ])->assertStatus(422)->assertJsonValidationErrors('auto_captions');
});

test('captions need enough AI minutes', function () {
    Queue::fake();
    config(['ai.providers.openai.key' => 'test-key']);
    $user = captionsUser(aiMinutes: 1);

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => captionsAsset($user)->id,
        'mode' => 'fixed',
        'auto_captions' => true,
    ])->assertStatus(403)->assertJsonPath('code', 'QUOTA_EXCEEDED');
});

test('a split can ask for captions', function () {
    Queue::fake();
    config(['ai.providers.openai.key' => 'test-key']);
    $user = captionsUser();

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => captionsAsset($user)->id,
        'mode' => 'fixed',
        'auto_captions' => true,
    ])->assertStatus(202);

    expect(Split::firstOrFail()->auto_captions)->toBeTrue();
});

test('the source is transcribed once and AI minutes are recorded', function () {
    Transcription::fake([
        new TranscriptionResponse(
            'Hello there everyone. Welcome back.',
            new Collection([
                new TranscriptionSegment('Hello there everyone.', 'A', 0.5, 2.0),
                new TranscriptionSegment('Welcome back.', 'A', 2.5, 3.5),
            ]),
            new TranscriptionUsage,
            new Meta('openai', 'gpt-4o-transcribe-diarize'),
        ),
    ])->preventStrayTranscriptions();

    $user = captionsUser();
    $split = captionSplit($user);
    $service = captionServiceWithoutFfmpeg();

    $cues = $service->captionsFor($split, '/tmp/source.mp4', 90);
    $again = $service->captionsFor($split->refresh(), '/tmp/source.mp4', 90);

    expect($cues)->toBe([
        ['start' => 0.5, 'end' => 2.0, 'text' => 'Hello there everyone.'],
        ['start' => 2.5, 'end' => 3.5, 'text' => 'Welcome back.'],
    ])->and($again)->toEqual($cues)
        ->and(app(QuotaService::class)->getUsageSummary($user)['ai_minutes']['used'])->toBe(2.0);
});

test('a failed transcription leaves the clips without captions instead of failing', function () {
    Transcription::fake(fn () => throw new RuntimeException('Provider down'));

    $split = captionSplit(captionsUser());

    expect(captionServiceWithoutFfmpeg()->captionsFor($split, '/tmp/source.mp4', 30))->toBe([])
        ->and($split->refresh()->captions)->toBe([]);
});

test('long speech is broken into short cues', function () {
    $cues = app(CaptionService::class)->splitSegment('one two three four five six seven eight nine ten', 0, 5);

    expect($cues)->toHaveCount(2)
        ->and($cues[0])->toBe(['start' => 0.0, 'end' => 3.5, 'text' => 'one two three four five six seven'])
        ->and($cues[1])->toBe(['start' => 3.5, 'end' => 5.0, 'text' => 'eight nine ten']);
});

test('each clip gets only its own captions, timed from the clip start', function () {
    $cues = [
        ['start' => 1.0, 'end' => 3.0, 'text' => 'Before the clip'],
        ['start' => 59.0, 'end' => 61.5, 'text' => 'Across the cut'],
        ['start' => 70.0, 'end' => 72.25, 'text' => 'Inside the clip'],
    ];

    expect(app(CaptionService::class)->srtForClip($cues, 60, 120))->toBe(implode("\n", [
        '1',
        '00:00:00,000 --> 00:00:01,500',
        'Across the cut',
        '',
        '2',
        '00:00:10,000 --> 00:00:12,250',
        'Inside the clip',
        '',
    ]));
});

test('captions are styled for the clip frame', function () {
    $filter = app(FFmpegService::class)->subtitlesFilter('/tmp/my clips/a.srt', '9_16');

    expect($filter)->toStartWith("subtitles=filename='/tmp/my clips/a.srt':force_style='")
        ->toContain('MarginV=48');
});
