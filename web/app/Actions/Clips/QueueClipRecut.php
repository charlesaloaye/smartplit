<?php

namespace App\Actions\Clips;

use App\Jobs\RecutClipJob;
use App\Models\Clip;

class QueueClipRecut
{
    /**
     * Mark a split clip as rendering and queue a new cut for its current trim points.
     * Clips without a source split (project clips) are left alone.
     */
    public function execute(Clip $clip): void
    {
        if (! $clip->split_id) {
            return;
        }

        $clip->update([
            'duration_ms' => max(0, $clip->end_ms - $clip->start_ms),
            'render_status' => 'rendering',
        ]);

        RecutClipJob::dispatch($clip, $clip->start_ms, $clip->end_ms);
    }
}
