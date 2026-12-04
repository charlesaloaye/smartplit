<?php

namespace App\Support;

use DateTimeInterface;
use Illuminate\Support\Facades\Storage;
use Throwable;

class TemporaryUrl
{
    /**
     * Generate a signed temporary URL for a storage key on the media disk.
     * Default duration is 30 minutes.
     *
     * Note: Originals on Free plan are deleted after [N] days (lifecycle retention).
     */
    public static function for(string $path, int|DateTimeInterface $minutes = 30, string $disk = 'media'): string
    {
        $expiration = is_int($minutes) ? now()->addMinutes($minutes) : $minutes;

        try {
            return Storage::disk($disk)->temporaryUrl($path, $expiration);
        } catch (Throwable) {
            $ts = $expiration instanceof DateTimeInterface ? $expiration->getTimestamp() : now()->addMinutes(30)->timestamp;

            return config('app.url', 'http://localhost').'/media-file/'.ltrim($path, '/').'?expiration='.$ts;
        }
    }
}
