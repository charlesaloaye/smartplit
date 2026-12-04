<?php

namespace App\Http\Resources;

use App\Actions\Jobs\ResolveJobLinks;
use App\Models\Asset;
use App\Models\MediaSource;
use App\Models\ProcessingJob;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProcessingJob
 */
class ProcessingJobResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $name = $this->displayName();
        $links = app(ResolveJobLinks::class)->execute($this->resource, $name);

        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'name' => $name,
            'type' => ucfirst(str_replace('_', ' ', $this->type)),
            'queue' => $this->queue,
            'status' => $this->status,
            'progress' => $this->progress,
            'stage_label' => $this->stage_label,
            'error_code' => $this->error_code,
            'error_message' => $this->error_message,
            'started_at' => $this->started_at?->diffForHumans(),
            'finished_at' => $this->finished_at?->diffForHumans(),
            ...$links,
            'can_retry' => $this->status === 'failed',
            'can_cancel' => in_array($this->status, ['queued', 'running'], true),
            'split_id' => $this->split?->id,
        ];
    }

    protected function displayName(): string
    {
        $clean = function (?string $raw): ?string {
            if (! is_string($raw) || trim($raw) === '') {
                return null;
            }
            $t = preg_replace('/\.(mp4|mov|avi|mkv|webm)$/i', '', trim($raw));
            $t = preg_replace('/\s*#\d+$/', '', (string) $t);
            $t = trim((string) $t);

            return $t !== '' ? $t : null;
        };

        $title = is_array($this->input) ? ($this->input['title'] ?? null) : null;
        if ($cleaned = $clean(is_string($title) ? $title : null)) {
            return $cleaned;
        }

        if ($this->type === 'download') {
            $output = is_array($this->output) ? $this->output : [];
            if (! empty($output['title']) && ($cleaned = $clean($output['title']))) {
                return $cleaned;
            }

            if (! empty($output['asset_id'])) {
                $asset = Asset::find($output['asset_id']);
                if ($cleaned = $clean($asset?->title)) {
                    return $cleaned;
                }
            }

            if (! empty($output['asset_uuid'])) {
                $assetTitle = Asset::where('uuid', $output['asset_uuid'])->value('title');
                if ($cleaned = $clean($assetTitle)) {
                    return $cleaned;
                }
            }

            $url = is_array($this->input) ? ($this->input['url'] ?? null) : null;
            if ($url) {
                $sourceTitle = MediaSource::where('url', $url)->value('title');
                if ($cleaned = $clean($sourceTitle)) {
                    return $cleaned;
                }
            }
        }

        if (in_array($this->type, ['split', 'analysis', 'reaction'], true)) {
            if ($cleaned = $clean($this->split?->sourceAsset?->title)) {
                return $cleaned;
            }

            $sourceAssetId = is_array($this->input) ? ($this->input['source_asset_id'] ?? null) : null;
            if ($sourceAssetId) {
                $asset = Asset::find($sourceAssetId);
                if ($cleaned = $clean($asset?->title)) {
                    return $cleaned;
                }
            }

            $output = is_array($this->output) ? $this->output : [];
            if (! empty($output['title']) && ($cleaned = $clean($output['title']))) {
                return $cleaned;
            }
        }

        return match ($this->type) {
            'reaction' => 'Reaction Video',
            'split' => 'Split Video',
            'download' => 'Media Download',
            'analysis' => 'Scene Analysis',
            default => ucfirst(str_replace('_', ' ', $this->type)).' Job',
        };
    }
}
