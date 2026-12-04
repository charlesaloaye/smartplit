<?php

namespace App\Billing;

use App\Models\SiteSetting;
use App\Models\Subscription;
use App\Models\UsageEvent;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

class Entitlements
{
    protected ?string $resolvedPlan = null;

    /**
     * @var array<string, mixed>|null
     */
    protected ?array $resolvedLimits = null;

    public function __construct(public User $user) {}

    public static function for(User $user): self
    {
        return new self($user);
    }

    /**
     * Determine plan: 'free' | 'premium'.
     * A user is Premium if ANY active subscription grants it:
     * web (Paystack or Stripe) or app store (via RevenueCat) or admin_grant.
     */
    public function plan(): string
    {
        if ($this->resolvedPlan !== null) {
            return $this->resolvedPlan;
        }

        // Direct plan relationship if already set to premium
        if ($this->user->plan && strtolower($this->user->plan->slug) === 'premium') {
            return $this->resolvedPlan = 'premium';
        }

        // Check active subscriptions
        $hasActiveSub = $this->user->subscriptions()
            ->where('status', 'active')
            ->where(function ($query) {
                $query->whereIn('source', ['paystack', 'stripe', 'app_store', 'play_store', 'admin_grant', 'revenuecat'])
                    ->orWhereIn('gateway', ['paystack', 'stripe', 'app_store', 'play_store', 'admin_grant', 'revenuecat']);
            })
            ->where(function ($query) {
                $query->whereNull('current_period_end')
                    ->orWhere('current_period_end', '>', now());
            })
            ->exists();

        if ($hasActiveSub) {
            return $this->resolvedPlan = 'premium';
        }

        return $this->resolvedPlan = 'free';
    }

    public function isPremium(): bool
    {
        return $this->plan() === 'premium';
    }

    /**
     * Returns every limit from config/plans.php (overridable from admin settings, cached).
     *
     * @return array<string, mixed>
     */
    public function limits(): array
    {
        if ($this->resolvedLimits !== null) {
            return $this->resolvedLimits;
        }

        $plan = $this->plan();
        $cacheKey = "entitlements:limits:{$plan}";

        return $this->resolvedLimits = Cache::remember($cacheKey, 300, function () use ($plan) {
            /** @var array<string, mixed> $baseLimits */
            $baseLimits = config("plans.{$plan}", []);

            // Admin settings override the config defaults
            try {
                $settings = SiteSetting::getAll();
                $tier = $plan === 'free' ? 'free' : 'pro';
                $overrides = [
                    'downloads_day' => "daily_download_limit_{$tier}",
                    'processing_minutes_month' => "monthly_processing_mins_{$tier}",
                    'max_file_mb' => "max_upload_size_{$tier}_mb",
                    'storage_gb' => "storage_quota_{$tier}_gb",
                    'storage_retention_days' => $plan === 'free' ? 'retention_free_clip_days' : 'retention_premium_clip_days',
                ];

                foreach ($overrides as $limit => $key) {
                    if (isset($settings[$key])) {
                        $baseLimits[$limit] = (int) $settings[$key];
                    }
                }

                $baseLimits['price_monthly'] = $plan === 'free' ? 0 : (int) round(PlanPricing::monthly() * 100);
            } catch (\Throwable) {
                // Table might not be ready or empty; fallback to base limits
            }

            return $baseLimits;
        });
    }

    /**
     * Get numeric or boolean limit for a given metric.
     */
    public function limit(string $metric): mixed
    {
        $limits = $this->limits();

        return match ($metric) {
            'processing_seconds' => ((int) ($limits['processing_minutes_month'] ?? 30)) * 60,
            'processing_minutes' => (int) ($limits['processing_minutes_month'] ?? 30),
            'downloads', 'downloads_day' => (int) ($limits['downloads_day'] ?? 5),
            'storage_bytes' => ((int) ($limits['storage_gb'] ?? 2)) * 1024 * 1024 * 1024,
            'storage_gb' => (int) ($limits['storage_gb'] ?? 2),
            'posts_scheduled', 'scheduled_posts_active' => (int) ($limits['scheduled_posts_active'] ?? 3),
            'live_destinations' => (int) ($limits['live_destinations'] ?? 1),
            'max_file_mb' => (int) ($limits['max_file_mb'] ?? 250),
            'max_source_minutes' => (int) ($limits['max_source_minutes'] ?? 15),
            default => $limits[$metric] ?? null,
        };
    }

    /**
     * Calculate current usage for the given metric.
     */
    public function used(string $metric): float
    {
        $tz = $this->user->timezone ?? 'UTC';

        return match ($metric) {
            'processing_seconds' => $this->getMonthlyUsageSum('processing_seconds'),
            'processing_minutes' => round($this->getMonthlyUsageSum('processing_seconds') / 60, 2),
            'downloads', 'downloads_day' => $this->getDailyUsageSum('downloads'),
            'storage_bytes' => (float) $this->user->assets()->sum('size_bytes'),
            'storage_gb' => round(((float) $this->user->assets()->sum('size_bytes')) / (1024 * 1024 * 1024), 2),
            'posts_scheduled', 'scheduled_posts_active' => (float) $this->user->scheduledPosts()->where('status', 'scheduled')->count(),
            'live_destinations' => (float) $this->user->streamDestinations()->where('is_active', true)->count(),
            default => (float) UsageEvent::where('user_id', $this->user->id)
                ->where('metric', $metric)
                ->activeUsage()
                ->sum('amount'),
        };
    }

    public function remaining(string $metric): float
    {
        $limit = $this->limit($metric);
        if (! is_numeric($limit)) {
            return 0.0;
        }

        return max(0.0, (float) $limit - $this->used($metric));
    }

    /**
     * Check if a feature is allowed.
     */
    public function allows(string $feature): bool
    {
        $limits = $this->limits();

        return match ($feature) {
            'no_watermark' => ! (bool) ($limits['reaction_watermark'] ?? true),
            'watermark' => (bool) ($limits['reaction_watermark'] ?? true),
            'batch_split' => (bool) ($limits['batch_split'] ?? false),
            'logo_removal' => (bool) ($limits['logo_removal'] ?? false),
            'clip_watermark' => (bool) ($limits['clip_watermark'] ?? ! $this->isPremium()),
            'ai_voiceover' => (bool) ($limits['ai_voiceover'] ?? $this->isPremium()),
            'background_removal' => $this->isPremium(),
            'spread_scheduling' => $this->isPremium(),
            'custom_rtmp' => $this->isPremium(),
            default => (bool) ($limits[$feature] ?? false),
        };
    }

    /**
     * Resets at timestamp for a metric.
     */
    public function resetsAt(string $metric): Carbon
    {
        $tz = $this->user->timezone ?? 'UTC';

        if (in_array($metric, ['downloads', 'downloads_day'], true)) {
            // Daily metric resets at midnight in user's timezone
            return Carbon::now($tz)->endOfDay()->addSecond()->utc();
        }

        // Monthly metrics reset on user's billing anchor day
        return $this->getMonthlyPeriodEnd()->utc();
    }

    /**
     * Calculate monthly billing period start.
     */
    public function getMonthlyPeriodStart(): Carbon
    {
        $tz = $this->user->timezone ?? 'UTC';
        $now = Carbon::now($tz);
        $anchorDay = $this->getBillingAnchorDay();

        $targetDay = min($anchorDay, (int) $now->daysInMonth);
        $thisMonthAnchor = $now->copy()->day($targetDay)->startOfDay();

        if ($now->gte($thisMonthAnchor)) {
            return $thisMonthAnchor;
        }

        $prevMonth = $now->copy()->subMonthNoOverflow();
        $prevTargetDay = min($anchorDay, (int) $prevMonth->daysInMonth);

        return $prevMonth->day($prevTargetDay)->startOfDay();
    }

    /**
     * Calculate monthly billing period end (next reset).
     */
    public function getMonthlyPeriodEnd(): Carbon
    {
        $tz = $this->user->timezone ?? 'UTC';
        $now = Carbon::now($tz);
        $anchorDay = $this->getBillingAnchorDay();

        $targetDay = min($anchorDay, (int) $now->daysInMonth);
        $thisMonthAnchor = $now->copy()->day($targetDay)->startOfDay();

        if ($now->lt($thisMonthAnchor)) {
            return $thisMonthAnchor;
        }

        $nextMonth = $now->copy()->addMonthNoOverflow();
        $nextTargetDay = min($anchorDay, (int) $nextMonth->daysInMonth);

        return $nextMonth->day($nextTargetDay)->startOfDay();
    }

    protected function getBillingAnchorDay(): int
    {
        /** @var Subscription|null $sub */
        $sub = $this->user->subscriptions()
            ->where('status', 'active')
            ->latest('created_at')
            ->first();

        if ($sub && $sub->current_period_end) {
            return (int) $sub->current_period_end->day;
        }

        if ($sub && $sub->created_at) {
            return (int) $sub->created_at->day;
        }

        return (int) ($this->user->created_at?->day ?? 1);
    }

    protected function getDailyUsageSum(string $metric): float
    {
        $tz = $this->user->timezone ?? 'UTC';
        $dayStartUtc = Carbon::now($tz)->startOfDay()->utc();

        return (float) UsageEvent::where('user_id', $this->user->id)
            ->where('metric', $metric)
            ->activeUsage()
            ->where('occurred_at', '>=', $dayStartUtc)
            ->sum('amount');
    }

    protected function getMonthlyUsageSum(string $metric): float
    {
        $periodStartUtc = $this->getMonthlyPeriodStart()->utc();

        return (float) UsageEvent::where('user_id', $this->user->id)
            ->where('metric', $metric)
            ->activeUsage()
            ->where('occurred_at', '>=', $periodStartUtc)
            ->sum('amount');
    }

    /**
     * GET /me/usage payload:
     * plan, resets_at, and each metric {label, used, limit, pct} in the order the apps show them:
     * processing minutes, downloads today, storage.
     *
     * @return array<string, mixed>
     */
    public function getUsageOverview(): array
    {
        $plan = $this->plan();
        $resetsAt = $this->resetsAt('processing_seconds')->toIso8601String();

        $processingUsedSec = $this->used('processing_seconds');
        $processingLimitMin = (int) $this->limit('processing_minutes');
        $processingLimitSec = $processingLimitMin * 60;
        $processingPct = $processingLimitSec > 0
            ? min(100, round(($processingUsedSec / $processingLimitSec) * 100))
            : 0;

        $downloadsUsed = (int) $this->used('downloads');
        $downloadsLimit = (int) $this->limit('downloads');
        $downloadsPct = $downloadsLimit > 0
            ? min(100, round(($downloadsUsed / $downloadsLimit) * 100))
            : 0;

        $storageBytes = (int) $this->used('storage_bytes');
        $storageGbLimit = (int) $this->limit('storage_gb');
        $storageBytesLimit = $storageGbLimit * 1024 * 1024 * 1024;
        $storagePct = $storageBytesLimit > 0
            ? min(100, round(($storageBytes / $storageBytesLimit) * 100))
            : 0;

        return [
            'plan' => $plan,
            'resets_at' => $resetsAt,
            'metrics' => [
                [
                    'metric' => 'processing_minutes',
                    'label' => 'Processing minutes',
                    'used' => round($processingUsedSec / 60, 1),
                    'limit' => $processingLimitMin,
                    'pct' => (int) $processingPct,
                    'unit' => 'min',
                    'resets_at' => $this->resetsAt('processing_seconds')->toIso8601String(),
                ],
                [
                    'metric' => 'downloads',
                    'label' => 'Downloads today',
                    'used' => $downloadsUsed,
                    'limit' => $downloadsLimit,
                    'pct' => (int) $downloadsPct,
                    'unit' => 'downloads',
                    'resets_at' => $this->resetsAt('downloads')->toIso8601String(),
                ],
                [
                    'metric' => 'storage',
                    'label' => 'Storage',
                    'used' => round($storageBytes / (1024 * 1024 * 1024), 2),
                    'limit' => $storageGbLimit,
                    'pct' => (int) $storagePct,
                    'unit' => 'GB',
                    'resets_at' => null,
                ],
            ],
        ];
    }
}
