<?php

namespace App\Jobs\Projects;

use App\Billing\UsageMeter;
use App\Events\ProjectProgress;
use App\Models\Project;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class FinalizeProjectJob implements ShouldQueue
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

        $firstClip = $this->project->clips()->first();

        $this->project->update([
            'status' => 'ready',
            'stage' => 'ready',
            'progress' => 100,
            'thumbnail_key' => $firstClip?->thumbnail_key,
        ]);

        // Settle usage with reference ID
        $duration = (float) ($this->project->source_duration_seconds ?: 60.0);
        UsageMeter::settle($this->project->ulid, $duration);

        event(new ProjectProgress($this->project));
    }
}
