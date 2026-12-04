<?php

namespace App\Actions\Jobs;

use App\Models\Asset;
use App\Models\ProcessingJob;
use App\Models\Reaction;
use App\Services\Storage\StorageService;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class ResolveJobLinks
{
    public function __construct(protected StorageService $storage) {}

    /**
     * Build the open, preview and download links for a completed job.
     *
     * @return array{can_download: bool, download_url: ?string, can_open: bool, open_url: ?string, preview_url: ?string, thumbnail_url: ?string}
     */
    public function execute(ProcessingJob $job, string $name): array
    {
        $links = [
            'can_download' => false,
            'download_url' => null,
            'can_open' => false,
            'open_url' => null,
            'preview_url' => null,
            'thumbnail_url' => null,
        ];

        if ($job->status !== 'completed') {
            return $links;
        }

        if (in_array($job->type, ['split', 'analysis'], true)) {
            $split = $job->split;
            $links['can_open'] = true;
            $links['open_url'] = $split ? "/app/clips?split_id={$split->id}" : '/app/clips';

            if ($split && $split->clips()->exists()) {
                $links['can_download'] = true;
                $links['download_url'] = URL::temporarySignedRoute(
                    'api.splits.download_zip',
                    now()->addMinutes(120),
                    ['id' => $split->id],
                    false
                );
            }

            return $links;
        }

        $asset = in_array($job->type, ['reaction', 'download'], true) ? $this->outputAsset($job) : null;
        if (! $asset) {
            return $links;
        }

        $fileSlug = Str::slug($name) ?: "{$job->type}_{$job->id}";
        $previewUrl = $this->storage->getStreamUrl($asset, 180);

        return [
            'can_download' => true,
            'download_url' => $this->storage->getDownloadUrl($asset, 180, $fileSlug.'.mp4'),
            'can_open' => true,
            'open_url' => $previewUrl,
            'preview_url' => $previewUrl,
            'thumbnail_url' => $asset->thumbnail_url,
        ];
    }

    protected function outputAsset(ProcessingJob $job): ?Asset
    {
        $output = is_array($job->output) ? $job->output : [];
        $asset = isset($output['asset_id']) ? Asset::find($output['asset_id']) : null;

        if (! $asset && $job->type === 'reaction') {
            $asset = Reaction::where('job_id', $job->id)->first()?->outputAsset;
        }

        if (! $asset && $job->type === 'download' && ! empty($output['asset_uuid'])) {
            $asset = Asset::where('uuid', $output['asset_uuid'])->first();
        }

        return $asset instanceof Asset ? $asset : null;
    }
}
