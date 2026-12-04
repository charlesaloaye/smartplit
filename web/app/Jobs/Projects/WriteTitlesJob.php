<?php

namespace App\Jobs\Projects;

use App\Events\ProjectProgress;
use App\Models\Project;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class WriteTitlesJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public Project $project)
    {
        $this->onQueue('ai');
    }

    public function handle(): void
    {
        $this->project->refresh();
        if ($this->project->status === 'failed') {
            return;
        }

        $this->project->update([
            'stage' => 'writing_titles',
            'progress' => 80,
        ]);

        foreach ($this->project->clips as $clip) {
            $clip->update([
                'title' => 'Unbelievable Moment in '.$this->project->title.' #'.$clip->index,
                'title_source' => 'ai',
                'hashtags' => ['#viral', '#trending', '#smartsplit', '#highlights'],
            ]);
        }

        event(new ProjectProgress($this->project));
    }
}
