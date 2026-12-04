<?php

namespace App\Services;

use App\Billing\Entitlements;
use App\Models\Plan;
use App\Models\UsageCounter;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class QuotaService
{
    /**
     * Check if user has downloads remaining today.
     */
    public function canDownload(User $user): bool
    {
        $plan = $user->plan ?? Plan::where('slug', 'free')->first();
        if (! $plan) {
            return false;
        }

        $limit = $plan->downloads_per_day;
        if ($limit === null || $limit < 0) {
            return true; // unlimited
        }

        $today = now()->toDateString();
        $counter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'downloads')
            ->whereDate('period_start', $today)
            ->first();

        $used = $counter ? (int) $counter->value : 0;

        return $used < $limit;
    }

    /**
     * Increment download count for today with row locking.
     */
    public function recordDownload(User $user): void
    {
        $today = now()->toDateString();

        DB::transaction(function () use ($user, $today) {
            $counter = UsageCounter::where('user_id', $user->id)
                ->where('metric', 'downloads')
                ->whereDate('period_start', $today)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                UsageCounter::create([
                    'user_id' => $user->id,
                    'metric' => 'downloads',
                    'period_start' => $today,
                    'value' => 1,
                ]);
            } else {
                $counter->value += 1;
                $counter->save();
            }
        });
    }

    /**
     * Check if user has enough processing minutes for this month.
     */
    public function canProcessMinutes(User $user, float $minutes): bool
    {
        $plan = $user->plan ?? Plan::where('slug', 'free')->first();
        if (! $plan) {
            return false;
        }

        $limit = $plan->processing_minutes_per_month;
        if ($limit === null || $limit < 0) {
            return true; // unlimited
        }

        $monthStart = now()->startOfMonth()->toDateString();
        $counter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'processing_minutes')
            ->whereDate('period_start', $monthStart)
            ->first();

        $used = $counter ? (float) $counter->value : 0.0;

        return ($used + $minutes) <= $limit;
    }

    /**
     * Reserve processing minutes from monthly quota with row locking.
     */
    public function reserveProcessingMinutes(User $user, float $minutes): void
    {
        $monthStart = now()->startOfMonth()->toDateString();

        DB::transaction(function () use ($user, $monthStart, $minutes) {
            $counter = UsageCounter::where('user_id', $user->id)
                ->where('metric', 'processing_minutes')
                ->whereDate('period_start', $monthStart)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                UsageCounter::create([
                    'user_id' => $user->id,
                    'metric' => 'processing_minutes',
                    'period_start' => $monthStart,
                    'value' => $minutes,
                ]);
            } else {
                $counter->value += $minutes;
                $counter->save();
            }
        });
    }

    /**
     * Refund processing minutes if job failed due to system error.
     */
    public function refundProcessingMinutes(User $user, float $minutes): void
    {
        $monthStart = now()->startOfMonth()->toDateString();

        DB::transaction(function () use ($user, $monthStart, $minutes) {
            $counter = UsageCounter::where('user_id', $user->id)
                ->where('metric', 'processing_minutes')
                ->whereDate('period_start', $monthStart)
                ->lockForUpdate()
                ->first();

            if ($counter) {
                $counter->value = max(0.0, (float) $counter->value - $minutes);
                $counter->save();
            }
        });
    }

    /**
     * Check if user has AI minutes left this month.
     */
    public function canUseAiMinutes(User $user, float $minutes): bool
    {
        $plan = $user->plan ?? Plan::where('slug', 'free')->first();
        if (! $plan) {
            return false;
        }

        $limit = $plan->ai_minutes_per_month;
        if ($limit === null || $limit < 0) {
            return true;
        }

        $monthStart = now()->startOfMonth()->toDateString();
        $counter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'ai_minutes')
            ->whereDate('period_start', $monthStart)
            ->first();

        $used = $counter ? (float) $counter->value : 0.0;

        return ($used + $minutes) <= $limit;
    }

    /**
     * Record AI minutes with row locking.
     */
    public function recordAiMinutes(User $user, float $minutes): void
    {
        $monthStart = now()->startOfMonth()->toDateString();

        DB::transaction(function () use ($user, $monthStart, $minutes) {
            $counter = UsageCounter::where('user_id', $user->id)
                ->where('metric', 'ai_minutes')
                ->whereDate('period_start', $monthStart)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                UsageCounter::create([
                    'user_id' => $user->id,
                    'metric' => 'ai_minutes',
                    'period_start' => $monthStart,
                    'value' => $minutes,
                ]);
            } else {
                $counter->value += $minutes;
                $counter->save();
            }
        });
    }

    /**
     * Check if user can start a live stream based on monthly live stream hours limit.
     */
    public function canLiveStream(User $user): bool
    {
        $plan = $user->plan ?? Plan::where('slug', 'free')->first();
        if (! $plan) {
            return false;
        }

        $limitHours = $plan->max_live_stream_hours ?? 1;
        if ($limitHours <= 0) {
            return false;
        }

        $monthStart = now()->startOfMonth()->toDateString();
        $counter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'live_stream_minutes')
            ->whereDate('period_start', $monthStart)
            ->first();

        $usedMinutes = $counter ? (float) $counter->value : 0.0;

        return ($usedMinutes / 60.0) < $limitHours;
    }

    /**
     * Record live stream duration in minutes.
     */
    public function recordLiveStreamMinutes(User $user, float $minutes): void
    {
        $monthStart = now()->startOfMonth()->toDateString();

        DB::transaction(function () use ($user, $monthStart, $minutes) {
            $counter = UsageCounter::where('user_id', $user->id)
                ->where('metric', 'live_stream_minutes')
                ->whereDate('period_start', $monthStart)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                UsageCounter::create([
                    'user_id' => $user->id,
                    'metric' => 'live_stream_minutes',
                    'period_start' => $monthStart,
                    'value' => $minutes,
                ]);
            } else {
                $counter->value += $minutes;
                $counter->save();
            }
        });
    }

    /**
     * Record or update current storage bytes.
     */
    public function updateStorageBytes(User $user, int $bytesDelta): void
    {
        $monthStart = now()->startOfMonth()->toDateString();

        DB::transaction(function () use ($user, $monthStart, $bytesDelta) {
            $counter = UsageCounter::where('user_id', $user->id)
                ->where('metric', 'storage_bytes')
                ->whereDate('period_start', $monthStart)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                UsageCounter::create([
                    'user_id' => $user->id,
                    'metric' => 'storage_bytes',
                    'period_start' => $monthStart,
                    'value' => max(0, $bytesDelta),
                ]);
            } else {
                $counter->value = max(0, (float) $counter->value + $bytesDelta);
                $counter->save();
            }
        });
    }

    /**
     * Get a comprehensive usage summary matching the frontend design.
     */
    public function getUsageSummary(User $user): array
    {
        $plan = $user->plan ?? Plan::where('slug', 'free')->first();
        $today = now()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();

        $downloadsCounter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'downloads')
            ->whereDate('period_start', $today)
            ->first();

        $processingCounter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'processing_minutes')
            ->whereDate('period_start', $monthStart)
            ->first();

        $aiCounter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'ai_minutes')
            ->whereDate('period_start', $monthStart)
            ->first();

        $storageCounter = UsageCounter::where('user_id', $user->id)
            ->where('metric', 'storage_bytes')
            ->whereDate('period_start', $monthStart)
            ->first();

        $downloadsUsed = $downloadsCounter ? (int) $downloadsCounter->value : 0;
        $downloadsLimit = $plan ? $plan->downloads_per_day : 5;

        $processingUsed = $processingCounter ? round((float) $processingCounter->value, 1) : 0.0;
        $processingLimit = $plan ? $plan->processing_minutes_per_month : 30;

        $aiUsed = $aiCounter ? round((float) $aiCounter->value, 1) : 0.0;
        $aiLimit = $plan ? $plan->ai_minutes_per_month : 10;

        $storageBytesUsed = $storageCounter ? (int) $storageCounter->value : 0;
        $storageGbUsed = round($storageBytesUsed / (1024 * 1024 * 1024), 2);
        $storageGbLimit = $plan ? 5 : 5; // Free 5GB, Premium 50GB

        return [
            'plan' => [
                'id' => $plan?->id,
                'name' => $plan?->name ?? 'Free',
                'slug' => $plan?->slug ?? 'free',
                'price' => $plan?->price ?? 0,
                'currency' => $plan?->currency ?? 'USD',
                'billing_period' => $plan?->billing_period ?? 'month',
                'clip_retention_days' => $plan?->clip_retention_days ?? 7,
                'temporary_file_retention_hours' => $plan?->temporary_file_retention_hours ?? 24,
                'connected_accounts_limit' => $plan?->connected_accounts_limit ?? 3,
                'scheduling_allowed' => $plan?->scheduling_allowed ?? false,
                'reaction_watermark_on_export' => $plan?->reaction_watermark_on_export ?? true,
                'background_removal_allowed' => $plan?->background_removal_allowed ?? false,
                'logo_removal_allowed' => Entitlements::for($user)->allows('logo_removal'),
                'ai_voiceover_allowed' => Entitlements::for($user)->allows('ai_voiceover') || $user->isAdmin(),
                'clip_watermark' => Entitlements::for($user)->allows('clip_watermark'),
                'auto_captions_available' => filled(config('ai.providers.openai.key')),
                'max_live_stream_hours' => $plan?->max_live_stream_hours ?? 1,
            ],
            'downloads' => [
                'used' => $downloadsUsed,
                'limit' => $downloadsLimit,
                'remaining' => max(0, $downloadsLimit - $downloadsUsed),
                'percent' => $downloadsLimit > 0 ? min(100, round(($downloadsUsed / $downloadsLimit) * 100)) : 0,
                'label' => sprintf('%d of %d', $downloadsUsed, $downloadsLimit),
            ],
            'processing_minutes' => [
                'used' => $processingUsed,
                'limit' => $processingLimit,
                'remaining' => max(0.0, round($processingLimit - $processingUsed, 1)),
                'percent' => $processingLimit > 0 ? min(100, round(($processingUsed / $processingLimit) * 100)) : 0,
                'label' => sprintf('%.1f of %d this month', $processingUsed, $processingLimit),
            ],
            'storage' => [
                'used_bytes' => $storageBytesUsed,
                'used_gb' => $storageGbUsed,
                'limit_gb' => $storageGbLimit,
                'percent' => $storageGbLimit > 0 ? min(100, round(($storageGbUsed / $storageGbLimit) * 100)) : 0,
                'label' => sprintf('%.1f GB of %d GB', $storageGbUsed, $storageGbLimit),
            ],
            'ai_minutes' => [
                'used' => $aiUsed,
                'limit' => $aiLimit,
                'remaining' => max(0.0, round($aiLimit - $aiUsed, 1)),
                'percent' => $aiLimit > 0 ? min(100, round(($aiUsed / $aiLimit) * 100)) : 0,
                'label' => sprintf('%.1f min left', max(0.0, round($aiLimit - $aiUsed, 1))),
            ],
        ];
    }
}
