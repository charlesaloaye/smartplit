<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\AnalyzeScenesJob;
use App\Jobs\ProcessMediaDownloadJob;
use App\Jobs\ProcessVideoSplitJob;
use App\Models\ProcessingJob;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;

class AdminJobsController extends Controller
{
    /**
     * Get queue stats and jobs list.
     */
    public function index(Request $request): JsonResponse
    {
        $queueNames = ['downloads', 'ffmpeg-split', 'scene-analysis', 'ai-titles', 'publish', 'live-recording'];
        $queueStats = [];

        foreach ($queueNames as $q) {
            $waiting = ProcessingJob::where('queue', $q)->where('status', 'queued')->count();
            $running = ProcessingJob::where('queue', $q)->where('status', 'running')->count();
            $isPaused = Cache::get("queue_paused_{$q}", false);

            $queueStats[] = [
                'name' => $q,
                'waiting' => $waiting,
                'running' => $running,
                'paused' => $isPaused,
                'avg_wait' => '6s',
                'description' => $this->getQueueDescription($q),
            ];
        }

        $query = ProcessingJob::with('user');

        if ($queue = $request->query('queue')) {
            $query->where('queue', $queue);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $jobs = $query->latest()->paginate(25);

        return response()->json([
            'queues' => $queueStats,
            'jobs' => $jobs,
        ]);
    }

    /**
     * Pause a specific queue or all queues.
     */
    public function pauseQueue(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'queue' => ['nullable', 'string'],
        ]);

        $queue = $validated['queue'] ?? 'all';

        if ($queue === 'all') {
            $queueNames = ['downloads', 'ffmpeg-split', 'scene-analysis', 'ai-titles', 'publish', 'live-recording'];
            foreach ($queueNames as $q) {
                Cache::put("queue_paused_{$q}", true, now()->addDays(7));
            }
            Artisan::call('horizon:pause');
            activity()->causedBy($request->user())->log('Paused all queues');

            return response()->json(['message' => 'All queues paused.']);
        }

        Cache::put("queue_paused_{$queue}", true, now()->addDays(7));
        activity()->causedBy($request->user())->log("Paused queue {$queue}");

        return response()->json(['message' => "Queue {$queue} paused."]);
    }

    /**
     * Resume a specific queue or all queues.
     */
    public function resumeQueue(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'queue' => ['nullable', 'string'],
        ]);

        $queue = $validated['queue'] ?? 'all';

        if ($queue === 'all') {
            $queueNames = ['downloads', 'ffmpeg-split', 'scene-analysis', 'ai-titles', 'publish', 'live-recording'];
            foreach ($queueNames as $q) {
                Cache::forget("queue_paused_{$q}");
            }
            Artisan::call('horizon:continue');
            activity()->causedBy($request->user())->log('Resumed all queues');

            return response()->json(['message' => 'All queues resumed.']);
        }

        Cache::forget("queue_paused_{$queue}");
        activity()->causedBy($request->user())->log("Resumed queue {$queue}");

        return response()->json(['message' => "Queue {$queue} resumed."]);
    }

    /**
     * Restart queue workers.
     */
    public function restartWorkers(Request $request): JsonResponse
    {
        Artisan::call('queue:restart');
        activity()->causedBy($request->user())->log('Triggered queue worker restart');

        return response()->json(['message' => 'Queue workers restart signal broadcasted.']);
    }

    /**
     * Retry all failed jobs.
     */
    public function retryAllFailed(Request $request): JsonResponse
    {
        $failedJobs = ProcessingJob::where('status', 'failed')->get();
        $count = 0;

        foreach ($failedJobs as $job) {
            $job->update([
                'status' => 'queued',
                'progress' => 0,
                'stage_label' => 'Retrying job',
                'error_code' => null,
                'error_message' => null,
            ]);

            if ($job->type === 'download') {
                ProcessMediaDownloadJob::dispatch($job);
            } elseif ($job->type === 'analysis') {
                AnalyzeScenesJob::dispatch($job);
            } else {
                ProcessVideoSplitJob::dispatch($job);
            }
            $count++;
        }

        activity()->causedBy($request->user())->log("Retried all failed jobs ({$count} jobs)");

        return response()->json([
            'message' => "Queued {$count} failed jobs for retry.",
            'retried_count' => $count,
        ]);
    }

    protected function getQueueDescription(string $q): string
    {
        return match ($q) {
            'downloads' => 'Social media video and audio downloads via yt-dlp',
            'ffmpeg-split' => 'Fixed-interval video cuts and framing with FFmpeg',
            'scene-analysis' => 'Smart highlight detection via scene & silence signals',
            'ai-titles' => 'Clip transcription and catchy title generation via LLM',
            'publish' => 'Social media post publishing & scheduling',
            'live-recording' => 'MediaMTX live stream recordings & muxing',
            default => 'General queue',
        };
    }
}
