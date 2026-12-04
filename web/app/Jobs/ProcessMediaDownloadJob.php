<?php

namespace App\Jobs;

use App\Events\JobProgressed;
use App\Models\MediaSource;
use App\Models\ProcessingJob;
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
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProcessMediaDownloadJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $timeout = 360;

    public array $backoff = [10, 30, 60];

    public function __construct(public ProcessingJob $processingJob)
    {
        $this->onQueue('downloads');
    }

    public function handle(
        MediaExtractorInterface $extractor,
        FFmpegService $ffmpeg,
        StorageService $storage,
        QuotaService $quota
    ): void {
        $job = $this->processingJob;
        $user = $job->user;
        if (! ($user instanceof User)) {
            throw new Exception("User not found for job {$job->id}");
        }

        // Check if job was cancelled
        $job->refresh();
        if ($job->status === 'cancelled') {
            return;
        }

        $job->update([
            'status' => 'running',
            'started_at' => now(),
            'progress' => 10,
            'stage_label' => 'Connecting to media source',
        ]);
        event(new JobProgressed($job));

        $input = is_array($job->input) ? $job->input : [];
        $url = is_string($input['url'] ?? null) ? $input['url'] : '';
        $formatId = is_string($input['format_id'] ?? null) ? $input['format_id'] : null;

        if (empty($input['title']) && ! empty($url)) {
            $sourceTitle = MediaSource::where('url', $url)->value('title');
            if ($sourceTitle) {
                $input['title'] = $sourceTitle;
                $job->update(['input' => $input]);
            }
        }

        $tempPath = storage_path('app/temp/download_'.$job->uuid.'.mp4');
        $tempDir = dirname($tempPath);
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        try {
            $job->update([
                'progress' => 25,
                'stage_label' => 'Downloading media',
            ]);
            event(new JobProgressed($job));

            $downloadResult = $extractor->download($url, $formatId, $tempPath, function (int $percent, string $stage) use ($job) {
                // Map 0-100% download to 25-75% total job progress
                $jobProgress = 25 + (int) round(($percent / 100) * 50);
                $job->update([
                    'progress' => $jobProgress,
                    'stage_label' => $stage,
                ]);
                event(new JobProgressed($job));
            });

            $filePath = $downloadResult['path'];

            $job->update([
                'progress' => 80,
                'stage_label' => 'Inspecting downloaded media',
            ]);
            event(new JobProgressed($job));

            $probe = $ffmpeg->probe($filePath);

            $job->update([
                'progress' => 90,
                'stage_label' => 'Storing media asset',
            ]);
            event(new JobProgressed($job));

            $plan = $user->plan;
            $retentionHours = $plan ? $plan->temporary_file_retention_hours : 24;
            $expiresAt = now()->addHours($retentionHours);

            $mediaSource = MediaSource::where('user_id', $user->id)
                ->where('url', $url)
                ->first();
            $title = $input['title'] ?? $mediaSource?->title;
            if (! $title) {
                try {
                    $inspection = $extractor->inspect($url);
                    $title = $inspection['title'] ?? null;
                } catch (Throwable) {
                    // Fallback to basename
                }
            }
            $title = $title ?: basename($filePath);

            $asset = $storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $filePath,
                kind: 'download',
                mime: $downloadResult['mime'],
                expiresAt: $expiresAt,
                duration: $probe['duration'],
                width: $probe['width'],
                height: $probe['height'],
                title: $title
            );

            // Generate thumbnail immediately
            $thumbRelPath = "users/{$user->id}/thumbnails/{$asset->uuid}.jpg";
            $thumbFullPath = Storage::disk($asset->disk)->path($thumbRelPath);
            $thumbDir = dirname($thumbFullPath);
            if (! File::isDirectory($thumbDir)) {
                File::makeDirectory($thumbDir, 0755, true);
            }

            try {
                $duration = (float) ($probe['duration'] ?? 2.0);
                $timestamp = min(2.0, max(0.1, $duration / 2));
                $ffmpeg->generateThumbnail($filePath, $timestamp, $thumbFullPath);
                $asset->update(['thumbnail_path' => $thumbRelPath]);
            } catch (Throwable $e) {
                Log::warning('Immediate thumbnail generation failed: '.$e->getMessage());
            }

            // Count download towards daily quota on success
            $quota->recordDownload($user);

            // Remove temp file
            @unlink($filePath);

            $updatedInput = is_array($job->input) ? $job->input : [];
            $updatedInput['title'] = $title;

            $job->update([
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => 'Download complete',
                'finished_at' => now(),
                'input' => $updatedInput,
                'output' => [
                    'asset_id' => $asset->id,
                    'asset_uuid' => $asset->uuid,
                    'title' => $title,
                    'duration' => $probe['duration'],
                    'width' => $probe['width'],
                    'height' => $probe['height'],
                    'size_bytes' => $asset->size_bytes,
                ],
            ]);
            event(new JobProgressed($job));
        } catch (Throwable $e) {
            $this->failJob($job, $e);
            throw $e;
        }
    }

    protected function failJob(ProcessingJob $job, Throwable $e): void
    {
        $errorCode = 'DOWNLOAD_FAILED';
        $message = $e->getMessage();

        if (str_contains($message, '403')) {
            $errorCode = 'SOURCE_FORBIDDEN';
            $message = 'Source returned 403 Forbidden';
        } elseif (str_contains($message, 'private')) {
            $errorCode = 'PRIVATE_MEDIA';
            $message = 'Media is private or restricted';
        } elseif (str_contains($message, 'DRM')) {
            $errorCode = 'DRM_PROTECTED';
            $message = 'Media is DRM protected';
        } elseif (str_contains($message, 'Out of memory')) {
            $errorCode = 'OUT_OF_MEMORY';
            $message = 'Out of memory while downloading';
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
