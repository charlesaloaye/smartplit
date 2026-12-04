<?php

namespace App\Actions\Jobs;

use App\Jobs\AnalyzeScenesJob;
use App\Jobs\ProcessMediaDownloadJob;
use App\Jobs\ProcessReactionJob;
use App\Jobs\ProcessVideoSplitJob;
use App\Models\ProcessingJob;

class RetryProcessingJob
{
    /**
     * Re-queue a failed job on the worker that matches its type.
     */
    public function execute(ProcessingJob $job): bool
    {
        if (! in_array($job->status, ['failed', 'cancelled'], true)) {
            return false;
        }

        $job->update([
            'status' => 'queued',
            'progress' => 0,
            'stage_label' => 'Retrying job',
            'error_code' => null,
            'error_message' => null,
            'finished_at' => null,
            'attempts' => $job->attempts + 1,
        ]);

        match ($job->type) {
            'download' => ProcessMediaDownloadJob::dispatch($job),
            'analysis' => AnalyzeScenesJob::dispatch($job),
            'reaction' => ProcessReactionJob::dispatch($job),
            default => ProcessVideoSplitJob::dispatch($job),
        };

        return true;
    }
}
