<?php

namespace App\Actions\Splits;

use App\Models\Asset;
use App\Models\Clip;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use ZipArchive;

class BuildClipsZip
{
    /**
     * Write the clips' video files into a temporary ZIP and return its path,
     * or null when none of the files exist anymore.
     *
     * @param  Collection<int, Clip>  $clips
     *
     * @throws RuntimeException
     */
    public function execute(Collection $clips): ?string
    {
        $tempZipPath = tempnam(sys_get_temp_dir(), 'ss_zip_').'.zip';

        $zip = new ZipArchive;
        if ($zip->open($tempZipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Could not create zip archive.');
        }

        $added = 0;
        foreach ($clips as $clip) {
            if (! ($clip->asset instanceof Asset)) {
                continue;
            }

            $disk = Storage::disk($clip->asset->disk);
            if (! $disk->exists($clip->asset->path)) {
                continue;
            }

            $titleSlug = Str::slug($clip->title ?: "clip_{$clip->index}");
            $entryName = sprintf('clip_%02d_%s.mp4', $clip->index, substr($titleSlug, 0, 40));

            if ($clip->asset->disk === 'local') {
                $zip->addFile($disk->path($clip->asset->path), $entryName);
            } else {
                $zip->addFromString($entryName, (string) $disk->get($clip->asset->path));
            }

            $added++;
        }

        $zip->close();

        if ($added === 0) {
            @unlink($tempZipPath);

            return null;
        }

        return $tempZipPath;
    }
}
