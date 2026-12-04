<?php

namespace App\Jobs;

use App\Events\JobProgressed;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\CaptionService;
use App\Services\Media\FFmpegService;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
use Exception;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Throwable;

class AnalyzeScenesJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 600;

    public function __construct(public ProcessingJob $processingJob)
    {
        $this->onQueue('scene-analysis');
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
            'progress' => 10,
            'stage_label' => 'Starting scene & audio analysis',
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

        if ($sourceAsset->disk === 'local') {
            $stream = Storage::disk('local')->readStream($sourceAsset->path);
            if ($stream) {
                file_put_contents($workSourcePath, stream_get_contents($stream));
            }
        } else {
            $stream = Storage::disk($sourceAsset->disk)->readStream($sourceAsset->path);
            if ($stream) {
                file_put_contents($workSourcePath, stream_get_contents($stream));
            }
        }

        if (! file_exists($workSourcePath) || filesize($workSourcePath) === 0) {
            throw new Exception('Unable to load source video file from storage.');
        }

        try {
            if ($sourceDuration <= 0) {
                $probe = $ffmpeg->probe($workSourcePath);
                $sourceDuration = $probe['duration'];
            }

            // 1. Detect scenes
            $job->update([
                'progress' => 20,
                'stage_label' => 'Detecting visual scene changes',
            ]);
            event(new JobProgressed($job));

            $sceneCuts = $ffmpeg->detectSceneChanges($workSourcePath);

            // 2. Detect audio silences
            $job->update([
                'progress' => 35,
                'stage_label' => 'Detecting speech pauses and silence',
            ]);
            event(new JobProgressed($job));

            $silences = $ffmpeg->detectSilences($workSourcePath);

            // 3. Combine into candidate highlight segments
            $job->update([
                'progress' => 50,
                'stage_label' => 'Scoring and ranking smart highlights',
            ]);
            event(new JobProgressed($job));

            $minLen = (float) ($split->min_len ?: 15);
            $maxLen = (float) ($split->max_len ?: 60);
            $maxClips = (int) ($split->max_clips ?: 5);

            $candidates = [];

            // Combine scene cuts and silence timestamps
            $timestamps = [0.0];
            foreach ($sceneCuts as $sc) {
                $timestamps[] = $sc;
            }
            foreach ($silences as $sil) {
                $timestamps[] = ($sil['start'] + $sil['end']) / 2.0;
            }
            $timestamps[] = $sourceDuration;
            sort($timestamps);
            $timestamps = array_values(array_unique(array_filter($timestamps, fn ($t) => $t <= $sourceDuration)));

            // Form valid candidate intervals between minLen and maxLen
            for ($i = 0; $i < count($timestamps) - 1; $i++) {
                $start = $timestamps[$i];
                for ($j = $i + 1; $j < count($timestamps); $j++) {
                    $end = $timestamps[$j];
                    $len = $end - $start;

                    if ($len >= $minLen && $len <= $maxLen) {
                        // Check if end is closer to scene or silence
                        $isScene = false;
                        foreach ($sceneCuts as $sc) {
                            if (abs($sc - $end) < 1.0) {
                                $isScene = true;
                                break;
                            }
                        }

                        $candidates[] = [
                            'start' => $start,
                            'end' => $end,
                            'duration' => $len,
                            'reason' => $isScene ? 'scene' : 'pause',
                            'score' => $len + ($isScene ? 10 : 5), // basic heuristic score
                        ];
                    }
                }
            }

            // Fallback if no candidate met strict min/max
            if (empty($candidates)) {
                $clipLen = min($maxLen, max($minLen, $sourceDuration / 2));
                $candidates[] = [
                    'start' => 0.0,
                    'end' => min($sourceDuration, $clipLen),
                    'duration' => min($sourceDuration, $clipLen),
                    'reason' => 'scene',
                    'score' => 10,
                ];
            }

            // Sort by score descending and take non-overlapping top clips
            usort($candidates, fn ($a, $b) => $b['score'] <=> $a['score']);

            $chosen = [];
            foreach ($candidates as $cand) {
                $overlap = false;
                foreach ($chosen as $c) {
                    if (max($cand['start'], $c['start']) < min($cand['end'], $c['end'])) {
                        $overlap = true;
                        break;
                    }
                }
                if (! $overlap) {
                    $chosen[] = $cand;
                }
                if (count($chosen) >= $maxClips) {
                    break;
                }
            }

            // Sort chronologically
            usort($chosen, fn ($a, $b) => $a['start'] <=> $b['start']);

            $plan = $user->plan;
            $clipRetentionDays = $plan ? $plan->clip_retention_days : 7;
            $expiresAt = now()->addDays($clipRetentionDays);

            $captions = app(CaptionService::class);
            if ($split->auto_captions) {
                $job->update(['progress' => 55, 'stage_label' => 'Writing captions']);
                event(new JobProgressed($job));
            }
            $cues = $captions->captionsFor($split, $workSourcePath, $sourceDuration);

            $job->update([
                'progress' => 60,
                'stage_label' => 'Rendering '.count($chosen).' highlight clips',
            ]);
            event(new JobProgressed($job));

            $generatedClips = [];
            $totalChosen = count($chosen);

            foreach ($chosen as $idx => $cut) {
                $clipIndex = $idx + 1;
                $startSec = $cut['start'];
                $endSec = $cut['end'];
                $durationSec = max(1.0, $endSec - $startSec);

                $clipOutLocal = storage_path("app/temp/smart_{$job->uuid}_{$clipIndex}.mp4");
                $thumbOutLocal = storage_path("app/temp/smart_thumb_{$job->uuid}_{$clipIndex}.jpg");
                $subtitlesLocal = $captions->writeClipSubtitles($cues, $startSec, $endSec);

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

                $progressPercent = 60 + (int) round((($idx + 1) / $totalChosen) * 35);
                $job->update([
                    'progress' => $progressPercent,
                    'stage_label' => "Rendered highlight {$clipIndex} of {$totalChosen}",
                ]);
                event(new JobProgressed($job));
            }

            @unlink($workSourcePath);

            $job->update([
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => "Analysis complete ({$totalChosen} highlights created)",
                'finished_at' => now(),
                'output' => [
                    'split_id' => $split->id,
                    'clip_count' => $totalChosen,
                    'clip_ids' => $generatedClips,
                ],
            ]);
            event(new JobProgressed($job));
        } catch (Throwable $e) {
            @unlink($workSourcePath);
            $quota->refundProcessingMinutes($user, $chargedMinutes);
            $job->update([
                'status' => 'failed',
                'progress' => 0,
                'stage_label' => 'Failed',
                'error_code' => 'ANALYSIS_FAILED',
                'error_message' => $e->getMessage(),
                'finished_at' => now(),
            ]);
            event(new JobProgressed($job));
            throw $e;
        }
    }
}
