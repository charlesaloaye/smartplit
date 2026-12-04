<?php

namespace App\Services\Storage;

use App\Models\Asset;
use App\Models\User;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class StorageService
{
    /**
     * Store a local file as an Asset record in storage.
     */
    public function storeLocalFileAsAsset(
        User $user,
        string $localFilePath,
        string $kind,
        ?string $mime = null,
        ?\DateTimeInterface $expiresAt = null,
        ?float $duration = null,
        ?int $width = null,
        ?int $height = null,
        ?string $title = null,
        ?string $thumbnailPath = null
    ): Asset {
        $disk = config('filesystems.default', 'local');
        $extension = pathinfo($localFilePath, PATHINFO_EXTENSION) ?: 'mp4';
        $filename = (string) Str::uuid().'.'.$extension;
        $storagePath = "users/{$user->id}/{$kind}s/{$filename}";

        $sizeBytes = file_exists($localFilePath) ? filesize($localFilePath) : 0;
        $checksum = file_exists($localFilePath) ? md5_file($localFilePath) : null;
        $detectedMime = $mime ?: (file_exists($localFilePath) ? mime_content_type($localFilePath) : 'video/mp4');

        if ($disk === 'local') {
            Storage::disk('local')->put($storagePath, file_get_contents($localFilePath));
        } else {
            Storage::disk($disk)->put($storagePath, fopen($localFilePath, 'r+'), 'private');
        }

        return Asset::create([
            'uuid' => (string) Str::uuid(),
            'title' => $title,
            'user_id' => $user->id,
            'kind' => $kind,
            'disk' => $disk,
            'path' => $storagePath,
            'thumbnail_path' => $thumbnailPath,
            'mime' => $detectedMime ?: 'application/octet-stream',
            'size_bytes' => $sizeBytes ?: 0,
            'duration' => $duration,
            'width' => $width,
            'height' => $height,
            'checksum' => $checksum,
            'expires_at' => $expiresAt,
        ]);
    }

    /**
     * Generate a signed temporary streaming/preview URL for an asset (inline Content-Disposition).
     */
    public function getStreamUrl(Asset $asset, int $expirationMinutes = 180): string
    {
        $disk = $asset->disk;

        if ($disk !== 'local') {
            try {
                return Storage::disk($disk)->temporaryUrl(
                    $asset->path,
                    now()->addMinutes($expirationMinutes),
                    ['ResponseContentDisposition' => 'inline']
                );
            } catch (\Throwable $e) {
                // Fall back to signed local API route
            }
        }

        return URL::temporarySignedRoute(
            'api.assets.download',
            now()->addMinutes($expirationMinutes),
            ['uuid' => $asset->uuid, 'stream' => '1'],
            false
        );
    }

    /**
     * A full, signed URL another service (such as Instagram or Facebook) can fetch the file from.
     */
    public function getPublicFetchUrl(Asset $asset, int $expirationMinutes = 180): string
    {
        if ($asset->disk !== 'local') {
            try {
                return Storage::disk($asset->disk)->temporaryUrl($asset->path, now()->addMinutes($expirationMinutes));
            } catch (\Throwable) {
                // Fall back to the signed app route below
            }
        }

        return URL::temporarySignedRoute(
            'api.assets.download',
            now()->addMinutes($expirationMinutes),
            ['uuid' => $asset->uuid, 'stream' => '1'],
        );
    }

    /**
     * Generate a signed temporary download URL for an asset (forced attachment download).
     */
    public function getDownloadUrl(Asset $asset, int $expirationMinutes = 120, ?string $filename = null): string
    {
        $disk = $asset->disk;
        $fn = $filename ?: basename($asset->path);

        // If S3 or R2 supports temporaryUrl
        if ($disk !== 'local') {
            try {
                return Storage::disk($disk)->temporaryUrl(
                    $asset->path,
                    now()->addMinutes($expirationMinutes),
                    ['ResponseContentDisposition' => 'attachment; filename="'.$fn.'"']
                );
            } catch (\Throwable $e) {
                // Fall back to signed local API route
            }
        }

        $params = [
            'uuid' => $asset->uuid,
            'download' => '1',
        ];
        if ($filename) {
            $params['filename'] = $filename;
        }

        // Return signed relative Laravel route for local or fallback (works seamlessly with Vite proxy & host variants)
        return URL::temporarySignedRoute(
            'api.assets.download',
            now()->addMinutes($expirationMinutes),
            $params,
            false
        );
    }

    /**
     * Delete an asset physically and soft-delete/delete its record.
     */
    public function deleteAsset(Asset $asset): bool
    {
        try {
            Storage::disk($asset->disk)->delete($asset->path);
        } catch (\Throwable $e) {
            // Ignore if already deleted
        }

        return (bool) $asset->delete();
    }

    /**
     * Run cleanup on expired assets and temporary files. When a user is
     * given, only that user's assets are removed and shared temp files stay.
     *
     * @return int count of deleted assets
     */
    public function cleanupExpired(?int $olderThanDays = null, ?User $user = null): int
    {
        $query = Asset::query()->when($user, fn ($q) => $q->where('user_id', $user?->id));

        if ($olderThanDays !== null) {
            $query->where('created_at', '<=', now()->subDays($olderThanDays));
        } else {
            $query->whereNotNull('expires_at')
                ->where('expires_at', '<=', now());
        }

        $assets = $query->limit(500)->get();
        $count = 0;

        foreach ($assets as $asset) {
            $this->deleteAsset($asset);
            $count++;
        }

        // Also clean up local temp working directory
        $tempDir = storage_path('app/temp');
        if ($user === null && File::isDirectory($tempDir)) {
            $files = File::files($tempDir);
            $cutoff = time() - (24 * 3600); // older than 24 hours
            foreach ($files as $file) {
                if ($file->getMTime() < $cutoff) {
                    @unlink($file->getRealPath());
                }
            }
        }

        return $count;
    }
}
