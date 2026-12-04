<?php

namespace App\Http\Controllers\Api\V1;

use App\Billing\Entitlements;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Asset;
use App\Models\MediaSource;
use App\Models\User;
use App\Support\TemporaryUrl;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

class UploadController extends Controller
{
    /**
     * POST /uploads/initiate
     */
    public function initiate(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'filename' => ['required', 'string', 'max:255'],
            'size' => ['required', 'integer', 'min:1'],
            'mime' => ['required', 'string'],
        ]);

        $entitlements = Entitlements::for($user);
        $maxFileMb = (int) $entitlements->limit('max_file_mb');
        $maxFileBytes = $maxFileMb * 1024 * 1024;

        if ($validated['size'] > $maxFileBytes) {
            return ApiResponse::error(
                code: 'file_too_large',
                message: "File exceeds your plan limit of {$maxFileMb}MB.",
                meta: [
                    'limit_mb' => $maxFileMb,
                    'file_size_bytes' => $validated['size'],
                ],
                status: 402
            );
        }

        $uploadId = (string) Str::ulid();
        $ext = pathinfo($validated['filename'], PATHINFO_EXTENSION) ?: 'mp4';
        $storageKey = "uploads/{$user->id}/{$uploadId}.{$ext}";

        // Store upload intent in cache for 2 hours
        cache()->put("upload:{$uploadId}", [
            'user_id' => $user->id,
            'filename' => $validated['filename'],
            'size' => $validated['size'],
            'mime' => $validated['mime'],
            'storage_key' => $storageKey,
        ], 7200);

        // Pre-signed URL or upload endpoint
        $uploadUrl = url("/api/v1/uploads/{$uploadId}/file");

        return ApiResponse::success([
            'upload_id' => $uploadId,
            'storage_key' => $storageKey,
            'upload_url' => $uploadUrl,
            'max_file_mb' => $maxFileMb,
        ]);
    }

    /**
     * PUT/POST /uploads/{id}/file
     */
    public function uploadFile(Request $request, string $id): JsonResponse
    {
        $cached = cache()->get("upload:{$id}");
        if (! $cached) {
            return ApiResponse::error('not_found', 'Upload session expired or not found.', status: 404);
        }

        $storageKey = $cached['storage_key'];
        $content = $request->getContent();

        if (empty($content) && $request->hasFile('file')) {
            $content = file_get_contents($request->file('file')->getRealPath());
        }

        Storage::disk('media')->put($storageKey, (string) $content);

        return ApiResponse::success(['uploaded' => true]);
    }

    /**
     * POST /uploads/{id}/complete
     */
    public function complete(Request $request, string $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $cached = cache()->get("upload:{$id}");
        if (! $cached || $cached['user_id'] !== $user->id) {
            return ApiResponse::error('not_found', 'Upload session expired or not found.', status: 404);
        }

        $storageKey = $cached['storage_key'];
        $mediaDisk = Storage::disk('media');

        $duration = 0.0;
        $width = 1080;
        $height = 1920;
        $fileSize = $cached['size'];

        // If local disk, probe with ffprobe
        $localPath = $mediaDisk->path($storageKey);
        if (File::exists($localPath)) {
            $fileSize = File::size($localPath);
            $ffprobeBin = config('services.ffprobe.bin', 'ffprobe');
            $probeCmd = [
                $ffprobeBin,
                '-v', 'quiet',
                '-print_format', 'json',
                '-show_format',
                '-show_streams',
                $localPath,
            ];
            $process = new Process($probeCmd);
            $process->setTimeout(30);
            $process->run();
            if ($process->isSuccessful()) {
                $probeData = json_decode($process->getOutput(), true);
                if (is_array($probeData)) {
                    $duration = (float) ($probeData['format']['duration'] ?? 0);
                    foreach ($probeData['streams'] ?? [] as $stream) {
                        if (($stream['codec_type'] ?? '') === 'video') {
                            $width = (int) ($stream['width'] ?? $width);
                            $height = (int) ($stream['height'] ?? $height);
                            break;
                        }
                    }
                }
            }
        }

        // Create Asset
        $asset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'title' => $cached['filename'] ?? null,
            'user_id' => $user->id,
            'kind' => 'upload',
            'disk' => 'media',
            'path' => $storageKey,
            'mime' => $cached['mime'],
            'size_bytes' => $fileSize,
            'duration' => $duration,
            'width' => $width,
            'height' => $height,
        ]);

        // Create MediaSource for the split pipeline
        $source = MediaSource::create([
            'user_id' => $user->id,
            'url' => TemporaryUrl::for($storageKey, 60),
            'platform' => 'upload',
            'title' => $cached['filename'],
            'duration' => $duration,
            'width' => $width,
            'height' => $height,
            'inspected_at' => now(),
        ]);

        cache()->forget("upload:{$id}");

        return ApiResponse::success([
            'asset_id' => $asset->id,
            'source_id' => $source->id,
            'filename' => $cached['filename'],
            'duration' => $duration,
            'size_bytes' => $fileSize,
        ]);
    }
}
