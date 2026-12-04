<?php

namespace App\Actions\Projects;

use App\Billing\UsageMeter;
use App\Events\ProjectProgress;
use App\Jobs\Projects\FinalizeProjectJob;
use App\Jobs\Projects\FindHighlightsJob;
use App\Jobs\Projects\FrameClipsJob;
use App\Jobs\Projects\ListenProjectJob;
use App\Jobs\Projects\PrepareProjectJob;
use App\Jobs\Projects\RenderClipsJob;
use App\Jobs\Projects\WriteTitlesJob;
use App\Models\Project;
use Illuminate\Support\Facades\Bus;
use Throwable;

class DispatchSplitPipeline
{
    public function execute(Project $project): void
    {
        $writeTitles = (bool) ($project->settings['options']['write_titles'] ?? false);

        $jobs = [
            new PrepareProjectJob($project),
            new ListenProjectJob($project),
            new FindHighlightsJob($project),
            new FrameClipsJob($project),
        ];

        if ($writeTitles) {
            $jobs[] = new WriteTitlesJob($project);
        }

        $jobs[] = new RenderClipsJob($project);
        $jobs[] = new FinalizeProjectJob($project);

        Bus::chain($jobs)->catch(function (Throwable $e) use ($project) {
            $project->refresh();
            $project->update([
                'status' => 'failed',
                'stage' => 'failed',
                'error_message' => 'Failed to process video: '.$e->getMessage(),
            ]);

            // Refund reserved usage on failure
            UsageMeter::refund($project->ulid);

            event(new ProjectProgress($project));
        })->dispatch();
    }
}
