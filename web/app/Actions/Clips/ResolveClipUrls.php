<?php

namespace App\Actions\Clips;

use App\Models\Asset;
use App\Models\Clip;
use App\Services\Storage\StorageService;
use App\Support\TemporaryUrl;
use Illuminate\Support\Str;

class ResolveClipUrls
{
    public function __construct(protected StorageService $storage) {}

    /**
     * @return array{video_url: ?string, thumbnail_url: ?string, download_url: ?string}
     */
    public function execute(Clip $clip): array
    {
        $videoUrl = $this->videoUrl($clip);

        $clipFilename = $clip->title ? (Str::slug($clip->title) ?: "clip_{$clip->index}").'.mp4' : "clip_{$clip->index}.mp4";

        return [
            'video_url' => $videoUrl,
            'thumbnail_url' => $this->thumbnailUrl($clip),
            'download_url' => $clip->asset instanceof Asset
                ? $this->storage->getDownloadUrl($clip->asset, 120, $clipFilename)
                : $videoUrl,
        ];
    }

    public function thumbnailUrl(Clip $clip): ?string
    {
        if ($clip->thumbnailAsset instanceof Asset) {
            return $clip->thumbnailAsset->thumbnail_url ?: $this->storage->getStreamUrl($clip->thumbnailAsset);
        }

        if ($clip->asset instanceof Asset && $clip->asset->thumbnail_url) {
            return $clip->asset->thumbnail_url;
        }

        if ($clip->thumbnail_key) {
            return TemporaryUrl::for($clip->thumbnail_key, 60);
        }

        return $this->legacyLocalUrl($clip, 'thumbnail.jpg');
    }

    public function videoUrl(Clip $clip): ?string
    {
        if ($clip->asset instanceof Asset) {
            return $this->storage->getStreamUrl($clip->asset);
        }

        if ($clip->render_key) {
            return TemporaryUrl::for($clip->render_key, 60);
        }

        return $this->legacyLocalUrl($clip, 'video.mp4');
    }

    protected function legacyLocalUrl(Clip $clip, string $file): ?string
    {
        $ulid = $clip->getPublicId();

        if ($ulid && file_exists(storage_path("app/private/clips/{$ulid}/{$file}"))) {
            return TemporaryUrl::for("clips/{$ulid}/{$file}", 60);
        }

        return null;
    }
}
