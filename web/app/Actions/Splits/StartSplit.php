<?php

namespace App\Actions\Splits;

use App\Billing\Entitlements;
use App\Exceptions\PlanLimitReachedException;
use App\Exceptions\QuotaExceededException;
use App\Jobs\AnalyzeScenesJob;
use App\Jobs\ProcessVideoSplitJob;
use App\Models\Asset;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Models\User;
use App\Services\QuotaService;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StartSplit
{
    public function __construct(protected QuotaService $quotaService) {}

    /**
     * Reserve processing minutes, create the job and split, and queue the work.
     *
     * @param  array<string, mixed>  $options
     * @return array{job: ProcessingJob, split: Split}
     *
     * @throws QuotaExceededException
     */
    public function execute(User $user, Asset $sourceAsset, array $options): array
    {
        $logoRegions = array_values($options['logo_regions'] ?? []);
        $entitlements = Entitlements::for($user);

        if ($logoRegions !== [] && ! $entitlements->allows('logo_removal')) {
            throw new PlanLimitReachedException(
                message: 'Logo removal is a Premium feature. Upgrade to use it.',
                limit: 'premium',
                meta: ['feature' => 'logo_removal', 'upgrade_url' => '/billing/upgrade'],
            );
        }

        $duration = (float) ($sourceAsset->duration ?: 60);
        $minutesNeeded = ceil($duration / 60);

        if (! $this->quotaService->canProcessMinutes($user, $minutesNeeded)) {
            $limit = $user->plan->processing_minutes_per_month ?? config('plans.free.processing_minutes_month');

            throw new QuotaExceededException(
                "You do not have enough processing minutes left this month for this {$minutesNeeded}-minute video. Upgrade to Premium for higher limits.",
                "Monthly processing quota of {$limit} minutes exceeded.",
            );
        }

        $autoCaptions = (bool) ($options['auto_captions'] ?? false);

        if ($autoCaptions && ! filled(config('ai.providers.openai.key'))) {
            throw ValidationException::withMessages(['auto_captions' => 'Auto captions are not set up yet. Try again later.']);
        }

        if ($autoCaptions && ! $this->quotaService->canUseAiMinutes($user, $minutesNeeded)) {
            throw new QuotaExceededException(
                "You do not have enough AI minutes left this month to caption this {$minutesNeeded}-minute video. Turn off captions or upgrade to Premium.",
                'Monthly AI minutes exceeded.',
            );
        }

        $this->quotaService->reserveProcessingMinutes($user, $minutesNeeded);

        $isSmart = $options['mode'] === 'smart';

        $rawTitle = $options['title'] ?? $sourceAsset->title;
        if (! empty($rawTitle)) {
            $cleanTitle = preg_replace('/\.(mp4|mov|avi|mkv|webm)$/i', '', trim($rawTitle));
            $cleanTitle = preg_replace('/\s*#\d+$/', '', $cleanTitle);
            $options['title'] = trim($cleanTitle) ?: null;
        }

        $job = ProcessingJob::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $user->id,
            'type' => $isSmart ? 'analysis' : 'split',
            'queue' => $isSmart ? 'scene-analysis' : 'ffmpeg-split',
            'status' => 'queued',
            'progress' => 0,
            'stage_label' => 'Queued for processing',
            'input' => $options,
        ]);

        $split = Split::create([
            'job_id' => $job->id,
            'user_id' => $user->id,
            'source_asset_id' => $sourceAsset->id,
            'mode' => $options['mode'],
            'clip_length' => $options['clip_length'] ?? 60,
            'snap_to_pause' => $options['snap_to_pause'] ?? false,
            'keep_last_short' => $options['keep_last_short'] ?? true,
            'min_len' => $options['min_len'] ?? 15,
            'max_len' => $options['max_len'] ?? 60,
            'max_clips' => $options['max_clips'] ?? 5,
            'frame' => $options['frame'] ?? 'original',
            'format' => $options['format'] ?? 'mp4_720p',
            'logo_regions' => $logoRegions ?: null,
            'rights_confirmed_at' => $logoRegions ? now() : null,
            'add_watermark' => $entitlements->allows('clip_watermark'),
            'auto_captions' => $autoCaptions,
        ]);

        if ($isSmart) {
            AnalyzeScenesJob::dispatch($job);
        } else {
            ProcessVideoSplitJob::dispatch($job);
        }

        return ['job' => $job, 'split' => $split];
    }
}
