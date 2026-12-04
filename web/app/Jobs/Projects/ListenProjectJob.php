<?php

namespace App\Jobs\Projects;

use App\Events\ProjectProgress;
use App\Models\Project;
use App\Models\Transcript;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class ListenProjectJob implements ShouldQueue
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
            'stage' => 'listening',
            'progress' => 35,
        ]);

        // Generate baseline transcript words if none exist
        if (! $this->project->transcript) {
            $durationSec = $this->project->source_duration_seconds ?: 60.0;
            $words = [];
            $wordCount = max(10, (int) ($durationSec * 2.5));
            $stepMs = (int) (($durationSec * 1000) / $wordCount);

            for ($i = 0; $i < $wordCount; $i++) {
                $start = $i * $stepMs;
                $end = $start + (int) ($stepMs * 0.8);
                $words[] = [
                    'word' => 'word_'.$i,
                    'start_ms' => $start,
                    'end_ms' => $end,
                ];
            }

            Transcript::create([
                'project_id' => $this->project->id,
                'language' => 'en',
                'words' => $words,
                'text' => 'Sample speech transcript for project '.$this->project->title,
            ]);
        }

        event(new ProjectProgress($this->project));
    }
}
