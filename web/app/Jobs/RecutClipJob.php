<?php

namespace App\Jobs;

use App\Models\Asset;
use App\Models\Clip;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\CaptionService;
use App\Services\Media\FFmpegService;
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

/**
 * Re-cuts a split clip from its source video after the user changes the trim points,
 * then swaps the clip's video and thumbnail assets for the new ones.
 */
class RecutClipJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 300;

    /** @var array<int, int> */
    public array $backoff = [15, 60];

    public function __construct(public Clip $clip, public int $startMs, public int $endMs)
    {
        $this->onQueue('ffmpeg-split');
    }

    public function handle(FFmpegService $ffmpeg, StorageService $storage): void
    {
        $clip = $this->clip->refresh();

        // A newer trim was saved after this job was queued - its own job will do the cut.
        if ($clip->start_ms !== $this->startMs || $clip->end_ms !== $this->endMs) {
            return;
        }

        $split = $clip->split;
        $sourceAsset = $split instanceof Split ? $split->sourceAsset : null;
        $user = $clip->user;

        if (! ($sourceAsset instanceof Asset) || ! ($user instanceof User)) {
            throw new Exception("Source video missing for clip {$clip->id}");
        }

        $token = $clip->id.'_'.uniqid();
        $workSourcePath = storage_path("app/temp/recut_source_{$token}.mp4");
        $clipOutLocal = storage_path("app/temp/recut_clip_{$token}.mp4");
        $thumbOutLocal = storage_path("app/temp/recut_thumb_{$token}.jpg");

        if (! File::isDirectory(dirname($workSourcePath))) {
            File::makeDirectory(dirname($workSourcePath), 0755, true);
        }

        try {
            $disk = Storage::disk($sourceAsset->disk);
            if (! $disk->exists($sourceAsset->path)) {
                throw new Exception('Source video has expired.');
            }
            file_put_contents($workSourcePath, $disk->get($sourceAsset->path));

            $durationSec = max(1.0, ($this->endMs - $this->startMs) / 1000);
            $subtitlesLocal = app(CaptionService::class)->writeClipSubtitles(
                $split->captions ?? [],
                $this->startMs / 1000,
                $this->endMs / 1000,
            );

            $ffmpeg->cutClip(
                sourcePath: $workSourcePath,
                startSec: $this->startMs / 1000,
                durationSec: $durationSec,
                outputPath: $clipOutLocal,
                frame: $split->frame ?? 'original',
                format: $split->format ?? 'mp4_1080p',
                logoRegions: $split->logo_regions ?? [],
                addWatermark: (bool) $split->add_watermark,
                subtitlesPath: $subtitlesLocal
            );
            if ($subtitlesLocal) {
                @unlink($subtitlesLocal);
            }

            $ffmpeg->generateThumbnail(
                sourcePath: $clipOutLocal,
                timestampSec: $durationSec / 2.0,
                outputThumbPath: $thumbOutLocal
            );

            $expiresAt = $clip->asset?->expires_at;

            $clipAsset = $storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $clipOutLocal,
                kind: 'clip',
                mime: 'video/mp4',
                expiresAt: $expiresAt,
                duration: $durationSec
            );

            $thumbAsset = $storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $thumbOutLocal,
                kind: 'thumbnail',
                mime: 'image/jpeg',
                expiresAt: $expiresAt
            );

            $oldClipAsset = $clip->asset;
            $oldThumbAsset = $clip->thumbnailAsset;

            $clip->update([
                'asset_id' => $clipAsset->id,
                'thumbnail_asset_id' => $thumbAsset->id,
                'render_status' => 'ready',
            ]);

            if ($oldClipAsset instanceof Asset) {
                $storage->deleteAsset($oldClipAsset);
            }
            if ($oldThumbAsset instanceof Asset) {
                $storage->deleteAsset($oldThumbAsset);
            }
        } finally {
            @unlink($workSourcePath);
            @unlink($clipOutLocal);
            @unlink($thumbOutLocal);
        }
    }

    public function failed(?Throwable $e): void
    {
        Log::warning("Re-cut failed for clip {$this->clip->id}: ".($e?->getMessage() ?? 'unknown error'));

        $this->clip->refresh()->update(['render_status' => 'failed']);
    }
}
