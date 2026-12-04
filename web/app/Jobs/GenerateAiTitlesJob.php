<?php

namespace App\Jobs;

use App\Events\JobProgressed;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\User;
use App\Services\AI\AiTitleService;
use Exception;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

class GenerateAiTitlesJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 180;

    public function __construct(public ProcessingJob $processingJob)
    {
        $this->onQueue('ai-titles');
    }

    public function handle(AiTitleService $aiService): void
    {
        $job = $this->processingJob;
        $user = $job->user;
        if (! ($user instanceof User)) {
            throw new Exception("User not found for job {$job->id}");
        }

        $job->refresh();
        if ($job->status === 'cancelled') {
            return;
        }

        $job->update([
            'status' => 'running',
            'started_at' => now(),
            'progress' => 15,
            'stage_label' => 'Analyzing clip content for hooks',
        ]);
        event(new JobProgressed($job));

        $input = is_array($job->input) ? $job->input : [];
        $clipIds = (array) ($input['clip_ids'] ?? []);
        $style = (string) ($input['style'] ?? 'curiosity');

        if (empty($clipIds)) {
            throw new Exception('No clip IDs provided for AI title generation');
        }

        try {
            $clips = Clip::whereIn('id', $clipIds)->where('user_id', $user->id)->get();
            $totalClips = $clips->count();
            $processedCount = 0;
            $results = [];

            foreach ($clips as $clip) {
                $generated = $aiService->generateForClip($clip, $user, ['style' => $style]);
                $results[] = [
                    'clip_id' => $clip->id,
                    'title' => $generated['title'],
                    'virality_score' => $generated['virality_score'],
                ];
                $processedCount++;

                $progress = 15 + (int) round(($processedCount / $totalClips) * 80);
                $job->update([
                    'progress' => $progress,
                    'stage_label' => "Generated title for clip {$processedCount} of {$totalClips}",
                ]);
                event(new JobProgressed($job));
            }

            $job->update([
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => 'AI titles ready',
                'finished_at' => now(),
                'output' => [
                    'count' => $totalClips,
                    'titles' => $results,
                ],
            ]);
            event(new JobProgressed($job));
        } catch (Throwable $e) {
            $job->update([
                'status' => 'failed',
                'progress' => 0,
                'stage_label' => 'Failed',
                'error_code' => 'AI_TITLE_GENERATION_FAILED',
                'error_message' => $e->getMessage(),
                'finished_at' => now(),
            ]);
            event(new JobProgressed($job));
            throw $e;
        }
    }
}
