<?php

namespace App\Jobs\Projects;

use App\Events\ProjectProgress;
use App\Models\Project;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class RenderClipsJob implements ShouldQueue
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
            'stage' => 'rendering',
            'progress' => 90,
        ]);

        foreach ($this->project->clips as $clip) {
            (new RenderClipJob($clip))->handle();
        }

        event(new ProjectProgress($this->project));
    }
}
