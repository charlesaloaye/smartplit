<?php

namespace App\Jobs\Projects;

use App\Events\ProjectProgress;
use App\Models\Project;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class FrameClipsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public Project $project)
    {
        $this->onQueue('media');
    }

    public function handle(): void
    {
        $this->project->refresh();
        if ($this->project->status === 'failed') {
            return;
        }

        $this->project->update([
            'stage' => 'framing',
            'progress' => 70,
        ]);

        $isVertical = (bool) ($this->project->settings['options']['vertical'] ?? true);

        // Update clips with crop metadata
        foreach ($this->project->clips as $clip) {
            $crop = $isVertical
                ? [
                    'mode' => 'center_fallback',
                    'x_center' => 0.5,
                    'path' => [
                        ['t_ms' => 0, 'x' => 0.5],
                        ['t_ms' => (int) ($clip->duration_ms / 2), 'x' => 0.5],
                        ['t_ms' => $clip->duration_ms, 'x' => 0.5],
                    ],
                ]
                : ['mode' => 'original', 'x_center' => 0.5];

            $clip->update([
                'crop' => $crop,
                'aspect' => $isVertical ? '9:16' : '16:9',
            ]);
        }

        event(new ProjectProgress($this->project));
    }
}
