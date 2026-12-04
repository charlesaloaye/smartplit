<?php

namespace App\Actions\Clips;

use App\Models\Clip;
use App\Models\User;
use App\Services\Storage\StorageService;

class StoreClipThumbnail
{
    public function __construct(protected StorageService $storage) {}

    /**
     * Save a base64 data URL image as the clip's custom thumbnail.
     */
    public function execute(User $user, Clip $clip, string $dataUrl): void
    {
        if (! str_starts_with($dataUrl, 'data:image/')) {
            return;
        }

        $commaPos = strpos($dataUrl, ',');
        $decoded = $commaPos === false ? false : base64_decode(substr($dataUrl, $commaPos + 1), true);

        if ($decoded === false || @getimagesizefromstring($decoded) === false) {
            return;
        }

        $tmpFile = tempnam(sys_get_temp_dir(), 'clip_thumb_').'.jpg';
        file_put_contents($tmpFile, $decoded);

        try {
            $thumbAsset = $this->storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $tmpFile,
                kind: 'thumbnail',
                mime: 'image/jpeg',
                expiresAt: now()->addDays(30)
            );
        } finally {
            @unlink($tmpFile);
        }

        $clip->thumbnail_asset_id = $thumbAsset->id;
    }
}
