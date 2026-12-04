<?php

namespace App\Services\Media;

interface MediaExtractorInterface
{
    /**
     * Inspect a media URL and return normalised metadata and format options.
     *
     * @return array{
     *     platform: string,
     *     external_id: string|null,
     *     title: string,
     *     author: string|null,
     *     duration: float,
     *     width: int|null,
     *     height: int|null,
     *     fps: float|null,
     *     thumbnail_url: string|null,
     *     has_watermark_free: bool,
     *     formats: array<int, array{
     *         format_id: string,
     *         label: string,
     *         ext: string,
     *         quality: string,
     *         size_bytes: int|null,
     *         size_human: string,
     *         has_watermark: bool,
     *         audio_only: bool,
     *         is_recommended: bool,
     *         url: string|null
     *     }>,
     *     raw: array<string, mixed>
     * }
     */
    public function inspect(string $url): array;

    /**
     * Download a media file given a URL and target format to a local path.
     *
     * @param  callable|null  $progressCallback  callable(int $percent, string $stage): void
     * @return array{
     *     path: string,
     *     size_bytes: int,
     *     mime: string,
     *     duration: float|null,
     *     width: int|null,
     *     height: int|null
     * }
     */
    public function download(string $url, ?string $formatId, string $destinationPath, ?callable $progressCallback = null): array;
}
