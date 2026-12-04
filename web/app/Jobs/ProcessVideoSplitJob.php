<?php

namespace App\Jobs;

use App\Events\JobProgressed;
use App\Models\AutoPostRule;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\CaptionService;
use App\Services\Media\FFmpegService;
use App\Services\QuotaService;
use App\Services\Social\PublisherService;
use App\Services\Storage\StorageService;
use Exception;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProcessVideoSplitJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 600;

    public array $backoff = [30, 90];

    public function __construct(public ProcessingJob $processingJob)
    {
        $this->onQueue('ffmpeg-split');
    }

    public function handle(
        FFmpegService $ffmpeg,
        StorageService $storage,
        QuotaService $quota
    ): void {
        $job = $this->processingJob;
        $job->refresh();

        if ($job->status === 'cancelled') {
            return;
        }

        $job->update([
            'status' => 'running',
            'started_at' => now(),
            'progress' => 5,
            'stage_label' => 'Preparing video for splitting',
        ]);
        event(new JobProgressed($job));

        $split = Split::where('job_id', $job->id)->first();
        if (! $split) {
            throw new Exception("Split record missing for job {$job->id}");
        }

        $sourceAsset = $split->sourceAsset;
        $user = $job->user;
        if (! ($user instanceof User)) {
            throw new Exception("User not found for job {$job->id}");
        }
        $sourceDuration = (float) ($sourceAsset->duration ?: 0);
        $chargedMinutes = (int) ceil($sourceDuration / 60);

        // Fetch source video to local work file
        $workSourcePath = storage_path('app/temp/source_'.$job->uuid.'.mp4');
        $tempDir = dirname($workSourcePath);
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        $disk = Storage::disk($sourceAsset->disk);
        if ($disk->exists($sourceAsset->path)) {
            $stream = $disk->readStream($sourceAsset->path);
            if ($stream) {
                file_put_contents($workSourcePath, stream_get_contents($stream));
            }
            if (! file_exists($workSourcePath) || filesize($workSourcePath) === 0) {
                file_put_contents($workSourcePath, $disk->get($sourceAsset->path));
            }
        }

        if (! file_exists($workSourcePath) || filesize($workSourcePath) === 0) {
            throw new Exception('Unable to load source video file from storage.');
        }

        try {
            // If duration was unknown, probe now
            if ($sourceDuration <= 0) {
                $probe = $ffmpeg->probe($workSourcePath);
                $sourceDuration = $probe['duration'];
                $sourceAsset->update([
                    'duration' => $sourceDuration,
                    'width' => $probe['width'],
                    'height' => $probe['height'],
                ]);
            }

            $silences = [];
            if ($split->snap_to_pause) {
                $job->update([
                    'progress' => 15,
                    'stage_label' => 'Analyzing audio for natural pauses',
                ]);
                event(new JobProgressed($job));

                $silences = $ffmpeg->detectSilences($workSourcePath);
            }

            // Calculate cut intervals
            $clipLength = (float) ($split->clip_length ?: 60);
            $cutPoints = [];
            $currentTime = 0.0;

            while ($currentTime < $sourceDuration) {
                $targetNext = $currentTime + $clipLength;
                if ($targetNext >= $sourceDuration) {
                    // Last segment
                    $remaining = $sourceDuration - $currentTime;
                    if ($remaining < 5.0 && ! empty($cutPoints) && ! $split->keep_last_short) {
                        // Append to previous clip
                        $cutPoints[count($cutPoints) - 1]['end'] = $sourceDuration;
                    } else {
                        $cutPoints[] = [
                            'start' => $currentTime,
                            'end' => $sourceDuration,
                            'reason' => 'fixed',
                        ];
                    }
                    break;
                }

                $cutEnd = $targetNext;
                $reason = 'fixed';
                if ($split->snap_to_pause && ! empty($silences)) {
                    $snapped = $ffmpeg->snapToSilence($targetNext, $silences, 3.0);
                    if (abs($snapped - $targetNext) > 0.1 && $snapped > $currentTime + 5.0 && $snapped < $sourceDuration) {
                        $cutEnd = $snapped;
                        $reason = 'pause';
                    }
                }

                $cutPoints[] = [
                    'start' => $currentTime,
                    'end' => $cutEnd,
                    'reason' => $reason,
                ];

                $currentTime = $cutEnd;
            }

            $totalClips = count($cutPoints);
            $plan = $user->plan;
            $clipRetentionDays = $plan ? $plan->clip_retention_days : 7;
            $expiresAt = now()->addDays($clipRetentionDays);

            $captions = app(CaptionService::class);
            if ($split->auto_captions) {
                $job->update(['progress' => 25, 'stage_label' => 'Writing captions']);
                event(new JobProgressed($job));
            }
            $cues = $captions->captionsFor($split, $workSourcePath, $sourceDuration);

            $job->update([
                'progress' => 30,
                'stage_label' => "Cutting {$totalClips} clips",
            ]);
            event(new JobProgressed($job));

            $generatedClips = [];

            foreach ($cutPoints as $idx => $cut) {
                $clipIndex = $idx + 1;
                $startSec = $cut['start'];
                $endSec = $cut['end'];
                $durationSec = max(1.0, $endSec - $startSec);

                $clipOutLocal = storage_path("app/temp/clip_{$job->uuid}_{$clipIndex}.mp4");
                $thumbOutLocal = storage_path("app/temp/thumb_{$job->uuid}_{$clipIndex}.jpg");
                $subtitlesLocal = $captions->writeClipSubtitles($cues, $startSec, $endSec);

                // Cut video with accurate seeking and framing
                $ffmpeg->cutClip(
                    sourcePath: $workSourcePath,
                    startSec: $startSec,
                    durationSec: $durationSec,
                    outputPath: $clipOutLocal,
                    frame: $split->frame,
                    format: $split->format,
                    logoRegions: $split->logo_regions ?? [],
                    addWatermark: (bool) $split->add_watermark,
                    subtitlesPath: $subtitlesLocal
                );
                if ($subtitlesLocal) {
                    @unlink($subtitlesLocal);
                }

                // Generate thumbnail at clip midpoint
                $midpoint = $durationSec / 2.0;
                $ffmpeg->generateThumbnail(
                    sourcePath: $clipOutLocal,
                    timestampSec: $midpoint,
                    outputThumbPath: $thumbOutLocal
                );

                $rawSourceTitle = $sourceAsset?->title ?: 'Video';
                $baseVideoTitle = trim((string) preg_replace('/\.(mp4|mov|avi|mkv|webm)$/i', '', $rawSourceTitle));
                $baseVideoTitle = trim((string) preg_replace('/\s*[-–—]?\s*part\s*\d+$/i', '', $baseVideoTitle)) ?: 'Video';
                $clipTitle = "{$baseVideoTitle} Part {$clipIndex}";

                // Store clip and thumbnail in storage
                $clipAsset = $storage->storeLocalFileAsAsset(
                    user: $user,
                    localFilePath: $clipOutLocal,
                    kind: 'clip',
                    mime: 'video/mp4',
                    expiresAt: $expiresAt,
                    duration: $durationSec,
                    title: $clipTitle
                );

                $thumbAsset = $storage->storeLocalFileAsAsset(
                    user: $user,
                    localFilePath: $thumbOutLocal,
                    kind: 'thumbnail',
                    mime: 'image/jpeg',
                    expiresAt: $expiresAt,
                    title: "{$clipTitle} Thumbnail"
                );

                @unlink($clipOutLocal);
                @unlink($thumbOutLocal);

                // Create Clip DB entry
                $clipRecord = Clip::create([
                    'split_id' => $split->id,
                    'user_id' => $user->id,
                    'index' => $clipIndex,
                    'start_ms' => (int) round($startSec * 1000),
                    'end_ms' => (int) round($endSec * 1000),
                    'duration_ms' => (int) round($durationSec * 1000),
                    'reason' => $cut['reason'],
                    'asset_id' => $clipAsset->id,
                    'thumbnail_asset_id' => $thumbAsset->id,
                    'selected' => true,
                    'title' => $clipTitle,
                ]);

                $generatedClips[] = $clipRecord->id;

                // Update progress incrementally
                $progressPercent = 30 + (int) round((($idx + 1) / $totalClips) * 65);
                $job->update([
                    'progress' => $progressPercent,
                    'stage_label' => "Processed clip {$clipIndex} of {$totalClips}",
                ]);
                event(new JobProgressed($job));
            }

            // Cleanup local work source
            @unlink($workSourcePath);

            $job->update([
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => "Splitting complete ({$totalClips} clips created)",
                'finished_at' => now(),
                'output' => [
                    'split_id' => $split->id,
                    'clip_count' => $totalClips,
                    'clip_ids' => $generatedClips,
                ],
            ]);
            event(new JobProgressed($job));

            // Evaluate creator Auto-Post rules if active
            $autoPostRule = AutoPostRule::where('user_id', $user->id)
                ->where('enabled', true)
                ->first();

            if ($autoPostRule && ! empty($generatedClips)) {
                try {
                    $publisher = app(PublisherService::class);
                    $whenStrategy = $autoPostRule->pace === 'all_at_once' ? 'now' : 'spread';
                    $publisher->scheduleBatch(
                        user: $user,
                        clipIds: $generatedClips,
                        platformKeys: $autoPostRule->accounts ?: ['tiktok', 'instagram', 'youtube'],
                        when: $whenStrategy,
                        options: [
                            'time' => $autoPostRule->time_local,
                        ]
                    );
                    Log::info("Auto-post executed for user #{$user->id} on split #{$split->id} with {$totalClips} clips.");
                } catch (Throwable $autoPostEx) {
                    Log::warning("Auto-post after split #{$split->id} skipped: ".$autoPostEx->getMessage());
                }
            }
        } catch (Throwable $e) {
            @unlink($workSourcePath);

            // Refund reserved processing minutes on server failure
            $quota->refundProcessingMinutes($user, $chargedMinutes);

            $this->failJob($job, $e);
            throw $e;
        }
    }

    protected function failJob(ProcessingJob $job, Throwable $e): void
    {
        $errorCode = 'SPLIT_FAILED';
        $message = $e->getMessage();

        if (str_contains($message, 'Out of memory')) {
            $errorCode = 'OUT_OF_MEMORY';
            $message = 'Out of memory during encoding';
        }

        $job->update([
            'status' => 'failed',
            'progress' => 0,
            'stage_label' => 'Failed',
            'error_code' => $errorCode,
            'error_message' => $message,
            'finished_at' => now(),
        ]);
        event(new JobProgressed($job));
    }
}
