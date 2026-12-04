<?php

namespace App\Actions\Jobs;

use App\Models\ProcessingJob;

class CancelProcessingJob
{
    /**
     * Mark a queued or running job as cancelled.
     */
    public function execute(ProcessingJob $job): bool
    {
        if (! in_array($job->status, ['queued', 'running'], true)) {
            return false;
        }

        $job->update([
            'status' => 'cancelled',
            'stage_label' => 'Cancelled by user',
            'finished_at' => now(),
        ]);

        return true;
    }
}
