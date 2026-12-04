<?php

namespace App\Http\Middleware;

use App\Billing\Entitlements;
use App\Exceptions\PlanLimitReachedException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWithinLimit
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string $metric, ?string $amount = null): Response
    {
        $user = $request->user();
        if (! $user) {
            return $next($request);
        }

        $entitlements = Entitlements::for($user);
        $requiredAmount = $amount !== null ? (float) $amount : 1.0;

        $remaining = $entitlements->remaining($metric);
        $limit = $entitlements->limit($metric);
        $used = $entitlements->used($metric);

        if ($limit !== null && is_numeric($limit) && $remaining < $requiredAmount) {
            $metricLabel = str_replace(['_', '-'], ' ', $metric);
            $resetsAt = $entitlements->resetsAt($metric);

            throw new PlanLimitReachedException(
                message: "You have reached your {$metricLabel} limit for your current plan. Please upgrade to continue.",
                limit: (string) $limit,
                upgradeUrl: '/billing/upgrade',
                meta: [
                    'metric' => $metric,
                    'used' => $used,
                    'limit' => $limit,
                    'resets_at' => $resetsAt->toIso8601String(),
                    'upgrade_url' => '/billing/upgrade',
                ]
            );
        }

        return $next($request);
    }
}
