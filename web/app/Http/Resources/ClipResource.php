<?php

namespace App\Http\Resources;

use App\Actions\Clips\ResolveClipUrls;
use App\Models\Clip;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Clip
 */
class ClipResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $seconds = intdiv((int) $this->duration_ms, 1000);

        return [
            'id' => $this->id,
            'split_id' => $this->split_id,
            'split_title' => $this->whenLoaded('split', fn () => $this->split->title ?? "Split #{$this->split_id}"),
            'index' => $this->index,
            'start_ms' => $this->start_ms,
            'end_ms' => $this->end_ms,
            'duration_ms' => $this->duration_ms,
            'duration_formatted' => sprintf('%02d:%02d', intdiv($seconds, 60), $seconds % 60),
            'reason' => $this->reason,
            'selected' => $this->selected,
            'render_status' => $this->render_status,
            'title' => $this->title,
            'hashtags' => $this->hashtags ?? [],
            'title_alternatives' => $this->title_alternatives ?? [],
            ...app(ResolveClipUrls::class)->execute($this->resource),
        ];
    }
}
