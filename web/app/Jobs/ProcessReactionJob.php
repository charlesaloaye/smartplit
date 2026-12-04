<?php

namespace App\Jobs;

use App\Events\JobProgressed;
use App\Models\ProcessingJob;
use App\Models\Reaction;
use App\Models\User;
use App\Services\Media\FFmpegService;
use App\Services\Media\MediaExtractorInterface;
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

class ProcessReactionJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 600;

    public function __construct(public ProcessingJob $processingJob)
    {
        $this->onQueue('ffmpeg-split');
    }

    public function handle(
        FFmpegService $ffmpeg,
        StorageService $storage,
        QuotaService $quota,
        MediaExtractorInterface $extractor
    ): void {
        $job = $this->processingJob;
        $user = $job->user;
        if (! ($user instanceof User)) {
            throw new Exception("User not found for job {$job->id}");
        }

        $job->refresh();
        if ($job->status === 'cancelled') {
            return;
        }

        $job->update([
            'status' => 'running',
            'started_at' => now(),
            'progress' => 10,
            'stage_label' => 'Preparing video tracks for composition',
        ]);
        event(new JobProgressed($job));

        $reaction = Reaction::where('job_id', $job->id)->first();
        if (! $reaction) {
            throw new Exception("Reaction record not found for job {$job->id}");
        }

        $sourceAsset = $reaction->sourceAsset ?: ($reaction->sourceClip?->asset ?: $reaction->sourceClip?->split?->sourceAsset);
        $recordingAsset = $reaction->recordingAsset;

        if (! $sourceAsset && ! empty($job->input['source_url'])) {
            $job->update([
                'progress' => 15,
                'stage_label' => 'Downloading source video from link',
            ]);
            $tempPath = storage_path('app/temp/download_reaction_'.$job->uuid.'.mp4');
            $download = $extractor->download($job->input['source_url'], null, $tempPath);
            $filePath = $download['path'];
            $probe = $ffmpeg->probe($filePath);

            $plan = $user->plan;
            $retentionHours = $plan ? $plan->temporary_file_retention_hours : 24;
            $expiresAt = now()->addHours($retentionHours);

            $sourceAsset = $storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $filePath,
                kind: 'download',
                mime: $download['mime'],
                expiresAt: $expiresAt,
                duration: $probe['duration'],
                width: $probe['width'],
                height: $probe['height']
            );
            @unlink($filePath);
            $reaction->update(['source_asset_id' => $sourceAsset->id]);
        }

        if (! $sourceAsset || ! $recordingAsset) {
            throw new Exception('Missing source or reaction recording video asset.');
        }

        $workSourcePath = storage_path('app/temp/source_react_'.$job->uuid.'.mp4');
        $workRecordPath = storage_path('app/temp/record_react_'.$job->uuid.'.mp4');
        $workOutputPath = storage_path('app/temp/out_react_'.$job->uuid.'.mp4');

        $tempDir = dirname($workSourcePath);
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        // Copy source video to local work file
        $sourceStream = Storage::disk($sourceAsset->disk)->readStream($sourceAsset->path);
        if ($sourceStream) {
            file_put_contents($workSourcePath, stream_get_contents($sourceStream));
        }

        // Copy reaction recording to local work file
        $recordStream = Storage::disk($recordingAsset->disk)->readStream($recordingAsset->path);
        if ($recordStream) {
            file_put_contents($workRecordPath, stream_get_contents($recordStream));
        }

        $chargedMinutes = (int) ceil(((float) ($sourceAsset->duration ?: 60)) / 60);

        try {
            $job->update([
                'progress' => 35,
                'stage_label' => 'Composing reaction video and mixing audio',
            ]);
            event(new JobProgressed($job));

            $plan = $user->plan;
            $addWatermark = (bool) ($plan?->reaction_watermark ?? true);

            $ffmpeg->composeReaction(
                sourceClipPath: $workSourcePath,
                recordingPath: $workRecordPath,
                outputPath: $workOutputPath,
                layout: $reaction->layout,
                bubbleCorner: $reaction->bubble_corner,
                offsetMs: $reaction->offset_ms,
                ducking: $reaction->ducking,
                addWatermark: $addWatermark
            );

            $job->update([
                'progress' => 85,
                'stage_label' => 'Uploading composed reaction video',
            ]);
            event(new JobProgressed($job));

            $probe = $ffmpeg->probe($workOutputPath);
            $retentionHours = $plan ? $plan->temporary_file_retention_hours : 24;

            $outputAsset = $storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $workOutputPath,
                kind: 'reaction',
                mime: 'video/mp4',
                expiresAt: now()->addHours($retentionHours),
                duration: $probe['duration'],
                width: $probe['width'],
                height: $probe['height']
            );

            $reaction->update([
                'output_asset_id' => $outputAsset->id,
            ]);

            @unlink($workSourcePath);
            @unlink($workRecordPath);
            @unlink($workOutputPath);

            $job->update([
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => 'Reaction video ready',
                'finished_at' => now(),
                'output' => [
                    'reaction_id' => $reaction->id,
                    'asset_id' => $outputAsset->id,
                    'duration' => $probe['duration'],
                ],
            ]);
            event(new JobProgressed($job));
        } catch (Throwable $e) {
            @unlink($workSourcePath);
            @unlink($workRecordPath);
            @unlink($workOutputPath);

            $quota->refundProcessingMinutes($user, $chargedMinutes);

            $job->update([
                'status' => 'failed',
                'progress' => 0,
                'stage_label' => 'Failed',
                'error_code' => 'REACTION_COMPOSITION_FAILED',
                'error_message' => $e->getMessage(),
                'finished_at' => now(),
            ]);
            event(new JobProgressed($job));

            throw $e;
        }
    }
}
