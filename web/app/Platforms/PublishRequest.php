<?php

namespace App\Platforms;

/**
 * One clip to post. Adapters read the file from the disk, or hand the
 * platform the signed URL when the platform fetches videos itself.
 */
final readonly class PublishRequest
{
    public function __construct(
        public string $disk,
        public string $path,
        public int $sizeBytes,
        public string $mime,
        public string $publicUrl,
        public string $title,
        public string $caption,
    ) {}
}
