<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Services\Media\FFmpegService;
use App\Services\Storage\StorageService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class UploadController extends Controller
{
    public function __construct(
        protected FFmpegService $ffmpeg,
        protected StorageService $storage
    ) {}

    /**
     * Handle multipart direct video upload.
     */
    public function upload(Request $request): JsonResponse
    {
        $user = $request->user();
        $plan = $user?->plan;
        $maxMb = ($plan && $plan->max_file_size_mb) ? (int) $plan->max_file_size_mb : 500;
        $maxKb = $maxMb * 1024;

        $file = $request->file('video') ?: $request->file('file');
        if (! $file || ! $file->isValid()) {
            return response()->json([
                'message' => 'Upload failed or file was invalid.',
                'code' => 'UPLOAD_FAILED',
                'errors' => ['video' => ['File upload was incomplete or missing.']],
            ], 422);
        }

        $request->validate([
            'video' => ['nullable', 'file', 'max:'.$maxKb, 'mimetypes:video/mp4,video/quicktime,video/webm'],
            'file' => ['nullable', 'file', 'max:'.$maxKb, 'mimetypes:video/mp4,video/quicktime,video/webm'],
        ]);

        $localTempPath = $file->getRealPath();

        try {
            // Verify video structure with FFprobe
            $probe = $this->ffmpeg->probe($localTempPath);
        } catch (Exception $e) {
            return response()->json([
                'message' => 'The uploaded file is not a valid or readable video.',
                'code' => 'INVALID_VIDEO',
                'errors' => ['video' => [$e->getMessage()]],
            ], 422);
        }

        // Store asset
        $retentionHours = $plan ? $plan->temporary_file_retention_hours : 24;
        $expiresAt = now()->addHours($retentionHours);
        $clientOriginalName = $file->getClientOriginalName() ?: 'Uploaded Video.mp4';

        $asset = $this->storage->storeLocalFileAsAsset(
            user: $user,
            localFilePath: $localTempPath,
            kind: 'upload',
            mime: $file->getMimeType() ?: 'video/mp4',
            expiresAt: $expiresAt,
            duration: $probe['duration'],
            width: $probe['width'],
            height: $probe['height'],
            title: $clientOriginalName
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
            $this->ffmpeg->generateThumbnail($localTempPath, $timestamp, $thumbFullPath);
            $asset->update(['thumbnail_path' => $thumbRelPath]);
        } catch (\Throwable $e) {
            Log::warning('Immediate thumbnail generation failed: '.$e->getMessage());
        }

        $thumbnailUrl = route('api.assets.thumbnail', ['uuid' => $asset->uuid], false);

        return response()->json([
            'message' => 'Video uploaded and verified successfully.',
            'asset' => [
                'id' => $asset->id,
                'uuid' => $asset->uuid,
                'title' => $clientOriginalName,
                'kind' => $asset->kind,
                'thumbnail_url' => $thumbnailUrl,
                'duration' => $probe['duration'],
                'duration_formatted' => sprintf('%02d:%02d', floor($probe['duration'] / 60), floor($probe['duration'] % 60)),
                'width' => $probe['width'],
                'height' => $probe['height'],
                'size_bytes' => $asset->size_bytes,
                'size_human' => round($asset->size_bytes / (1024 * 1024), 1).' MB',
                'expires_at' => $asset->expires_at ? Carbon::parse($asset->expires_at)->toISOString() : null,
            ],
        ], 201);
    }
}
