<?php

namespace App\Jobs\Projects;

use App\Events\ProjectProgress;
use App\Models\Clip;
use App\Models\Project;
use App\Services\Splitting\FixedSplitter;
use App\Services\Splitting\SmartSplitter;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class FindHighlightsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public Project $project)
    {
        $this->onQueue('media');
    }

    public function handle(FixedSplitter $fixedSplitter, SmartSplitter $smartSplitter): void
    {
        $this->project->refresh();
        if ($this->project->status === 'failed') {
            return;
        }

        $this->project->update([
            'stage' => 'finding_highlights',
            'progress' => 55,
        ]);

        $settings = $this->project->settings ?? [];
        $mode = $settings['mode'] ?? 'smart';
        $duration = (float) ($this->project->source_duration_seconds ?: 60.0);

        if ($mode === 'fixed') {
            $fixedSeconds = (int) ($settings['fixed_seconds'] ?? 30);
            $rawClips = $fixedSplitter->split(
                totalDuration: $duration,
                fixedSeconds: $fixedSeconds,
                pauses: $settings['pauses'] ?? []
            );
        } else {
            $smartSettings = $settings['smart'] ?? [];
            $minSec = (int) ($smartSettings['min_seconds'] ?? 15);
            $maxSec = (int) ($smartSettings['max_seconds'] ?? 90);
            $targetCount = isset($smartSettings['target_count']) ? (int) $smartSettings['target_count'] : null;

            $transcript = $this->project->transcript;
            $words = $transcript?->words ?? [];

            $rawClips = $smartSplitter->split(
                totalDuration: $duration,
                minSeconds: $minSec,
                maxSeconds: $maxSec,
                targetCount: $targetCount,
                sceneChanges: $settings['scene_changes'] ?? [],
                pauses: $settings['pauses'] ?? [],
                sentences: $settings['sentences'] ?? [],
                speechPeaks: $settings['speech_peaks'] ?? [],
                words: $words
            );
        }

        // Delete any existing clips for idempotency / re-run
        $this->project->clips()->delete();

        $rawSourceTitle = $this->project->title ?: 'Video';
        $baseVideoTitle = trim((string) preg_replace('/\.(mp4|mov|avi|mkv|webm)$/i', '', $rawSourceTitle));
        $baseVideoTitle = trim((string) preg_replace('/\s*[-–—]?\s*part\s*\d+$/i', '', $baseVideoTitle)) ?: 'Video';

        foreach ($rawClips as $c) {
            Clip::create([
                'project_id' => $this->project->id,
                'user_id' => $this->project->user_id,
                'index' => $c['index'],
                'start_ms' => $c['start_ms'],
                'end_ms' => $c['end_ms'],
                'duration_ms' => $c['duration_ms'],
                'score' => $c['score'] ?? 80.0,
                'reason' => $c['reason'] ?? 'fixed',
                'title' => "{$baseVideoTitle} Part {$c['index']}",
                'title_source' => 'user',
                'aspect' => ($settings['options']['vertical'] ?? true) ? '9:16' : '16:9',
                'render_status' => 'pending',
                'selected' => true,
            ]);
        }

        $this->project->update([
            'clip_count' => count($rawClips),
        ]);

        event(new ProjectProgress($this->project));
    }
}
