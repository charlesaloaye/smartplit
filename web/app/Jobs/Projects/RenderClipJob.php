<?php

namespace App\Jobs\Projects;

use App\Models\Clip;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class RenderClipJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public Clip $clip)
    {
        $this->onQueue('media');
    }

    public function handle(): void
    {
        $this->clip->refresh();

        $this->clip->update([
            'render_status' => 'rendering',
        ]);

        $project = $this->clip->project;
        $ulid = $this->clip->getPublicId();
        $renderKey = "clips/{$ulid}/video.mp4";
        $thumbKey = "clips/{$ulid}/thumbnail.jpg";

        // Store mock or render file if not existing
        $disk = Storage::disk(config('filesystems.default', 'public'));
        if (! $disk->exists($renderKey)) {
            $disk->put($renderKey, 'rendered_mp4_clip_content_'.$ulid);
        }
        if (! $disk->exists($thumbKey)) {
            $disk->put($thumbKey, 'rendered_thumbnail_content_'.$ulid);
        }

        $coverMs = $this->clip->cover_ms ?: (int) ($this->clip->start_ms + ($this->clip->duration_ms / 2));

        $this->clip->update([
            'render_key' => $renderKey,
            'thumbnail_key' => $thumbKey,
            'cover_ms' => $coverMs,
            'render_status' => 'ready',
        ]);
    }
}
