<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use App\Models\ProcessingJob;
use App\Models\Report;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminOverviewController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        // 1. KPIs
        $newSignups7d = User::where('created_at', '>=', now()->subDays(7))->count();
        $prevSignups7d = User::whereBetween('created_at', [now()->subDays(14), now()->subDays(7)])->count();
        $signupGrowthPct = $prevSignups7d > 0 ? round((($newSignups7d - $prevSignups7d) / $prevSignups7d) * 100) : 0;

        $premiumUsers = User::whereHas('plan', fn ($q) => $q->where('slug', 'premium'))->count();
        $newPremiumThisWeek = User::whereHas('plan', fn ($q) => $q->where('slug', 'premium'))
            ->where('updated_at', '>=', now()->subDays(7))
            ->count();

        $totalJobs24h = ProcessingJob::where('created_at', '>=', now()->subHours(24))->count();
        $failedJobs24h = ProcessingJob::where('created_at', '>=', now()->subHours(24))
            ->where('status', 'failed')
            ->count();
        $failureRate = $totalJobs24h > 0 ? round(($failedJobs24h / $totalJobs24h) * 100, 1) : 0.0;

        // 2. Jobs per day this week
        $days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        $jobsPerDay = [];
        $totalJobsThisWeek = 0;

        foreach ($days as $idx => $dayName) {
            $date = now()->startOfWeek()->addDays($idx)->toDateString();
            $count = ProcessingJob::whereDate('created_at', $date)->count();
            $jobsPerDay[] = [
                'day' => $dayName,
                'count' => $count,
                'label' => number_format($count),
            ];
            $totalJobsThisWeek += $count;
        }

        // 3. Needs attention
        $needsAttention = [];

        $openReports = Report::where('status', 'new')->count();
        if ($openReports > 0) {
            $needsAttention[] = [
                'type' => 'copyright',
                'title' => "{$openReports} new copyright/abuse notices pending review",
                'action_label' => 'Open reports',
                'action_url' => '/admin/reports',
            ];
        }

        $tokensNeedingReconnect = SocialAccount::where('status', 'needs_reconnect')->count();
        if ($tokensNeedingReconnect > 0) {
            $needsAttention[] = [
                'type' => 'token',
                'title' => "{$tokensNeedingReconnect} connected account tokens need reconnection",
                'action_label' => 'View accounts',
                'action_url' => '/admin/users',
            ];
        }

        if ($failureRate > 1.0) {
            $needsAttention[] = [
                'type' => 'jobs_spike',
                'title' => "Failed jobs rate at {$failureRate}% is above target (1%)",
                'action_label' => 'Inspect queue',
                'action_url' => '/admin/jobs',
            ];
        }

        // 4. Platform health
        $platforms = [];
        foreach (config()->array('platforms.platforms') as $key => $platform) {
            $platforms[$key] = is_array($platform) && isset($platform['name']) ? (string) $platform['name'] : (string) $key;
        }

        $platformHealth = [];
        foreach ($platforms as $key => $name) {
            $setting = PlatformSetting::where('platform', $key)->first();
            $downloadsOn = $setting ? (bool) $setting->downloads_enabled : true;
            $postingOn = $setting ? (bool) $setting->posting_enabled : true;
            $liveOn = $setting ? (bool) $setting->live_enabled : true;

            $status = ($downloadsOn && $postingOn) ? 'Operational' : 'Degraded';

            $platformHealth[] = [
                'key' => $key,
                'name' => $name,
                'status' => $status,
                'success_rate' => null,
                'downloads_enabled' => $downloadsOn,
                'posting_enabled' => $postingOn,
                'live_enabled' => $liveOn,
            ];
        }

        // 5. Queue depth for Horizon queues
        $queueNames = ['downloads', 'ffmpeg-split', 'scene-analysis', 'ai-titles', 'publish', 'live-recording'];
        $queueDepth = [];

        foreach ($queueNames as $q) {
            $waiting = ProcessingJob::where('queue', $q)->where('status', 'queued')->count();
            $running = ProcessingJob::where('queue', $q)->where('status', 'running')->count();

            $waits = ProcessingJob::where('queue', $q)
                ->whereNotNull('started_at')
                ->where('created_at', '>=', now()->subHours(24))
                ->get(['created_at', 'started_at'])
                ->map(fn (ProcessingJob $job) => max(0, $job->started_at?->diffInSeconds($job->created_at, true) ?? 0));

            $queueDepth[] = [
                'queue' => $q,
                'waiting' => $waiting,
                'running' => $running,
                'avg_wait' => $waits->isEmpty() ? null : round((float) $waits->avg()).'s',
            ];
        }

        return response()->json([
            'kpis' => [
                'new_signups_7d' => [
                    'value' => number_format($newSignups7d),
                    'change' => $signupGrowthPct >= 0 ? "Up {$signupGrowthPct}%" : 'Down '.abs($signupGrowthPct).'%',
                    'positive' => $signupGrowthPct >= 0,
                ],
                'premium_subscribers' => [
                    'value' => number_format($premiumUsers),
                    'change' => "{$newPremiumThisWeek} new this week",
                    'positive' => true,
                ],
                'failed_jobs_24h' => [
                    'value' => "{$failureRate}%",
                    'change' => $failureRate > 1.0 ? 'Above the 1% target' : 'Within target',
                    'positive' => $failureRate <= 1.0,
                ],
            ],
            'jobs_per_day' => [
                'total_week' => number_format($totalJobsThisWeek),
                'days' => $jobsPerDay,
            ],
            'needs_attention' => $needsAttention,
            'platform_health' => $platformHealth,
            'queue_depth' => $queueDepth,
        ]);
    }
}
