<?php

namespace App\Http\Controllers\Api\Admin;

use App\Billing\PlanSettingsSync;
use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBillingController extends Controller
{
    /**
     * Get billing overview, MRR, churn, and recent transactions.
     */
    public function overview(Request $request): JsonResponse
    {
        // 1. Calculate MRR
        $activeSubs = Subscription::where('status', 'active')->get();
        $calculatedMrr = 0.0;
        foreach ($activeSubs as $sub) {
            $amount = (float) $sub->amount;
            if ($sub->period === 'yearly') {
                $calculatedMrr += round($amount / 12, 2);
            } else {
                $calculatedMrr += $amount;
            }
        }
        $mrr = $calculatedMrr;

        // 2. Active Subscribers & Churn
        $activeSubscribersCount = $activeSubs->count();
        $newSubscribersThisMonth = Subscription::where('status', 'active')
            ->where('created_at', '>=', now()->startOfMonth())
            ->count();
        $cancelledLast30d = Subscription::where('status', 'cancelled')
            ->where('cancelled_at', '>=', now()->subDays(30))
            ->count();
        $churnRate = $activeSubscribersCount > 0 ? round(($cancelledLast30d / $activeSubscribersCount) * 100, 1) : 0.0;

        // 3. Revenue
        $revenueThisMonth = (float) Payment::where('status', 'succeeded')
            ->where('created_at', '>=', now()->startOfMonth())
            ->sum('amount');
        $revenueLastMonth = (float) Payment::where('status', 'succeeded')
            ->whereBetween('created_at', [now()->subMonthNoOverflow()->startOfMonth(), now()->startOfMonth()])
            ->sum('amount');
        $revenueGrowth = $revenueLastMonth > 0
            ? round((($revenueThisMonth - $revenueLastMonth) / $revenueLastMonth) * 100, 1)
            : null;

        // 4. Plans Breakdown
        $freeCount = User::whereHas('plan', fn ($q) => $q->where('slug', 'free'))->count();
        $premiumCount = User::whereHas('plan', fn ($q) => $q->where('slug', 'premium'))->count();

        $plans = Plan::all();

        // 5. Recent Payments / Transactions
        $recentPayments = Payment::with('user')
            ->latest()
            ->limit(20)
            ->get()
            ->map(function (Payment $p) {
                $customerName = $p->customer_name;
                if ($customerName === null || $customerName === '') {
                    $customerName = $p->user->name;
                }

                $customerEmail = $p->customer_email;
                if ($customerEmail === null || $customerEmail === '') {
                    $customerEmail = $p->user->email;
                }

                return [
                    'id' => $p->id,
                    'customer_name' => $customerName,
                    'customer_email' => $customerEmail,
                    'amount' => (float) $p->amount,
                    'currency' => $p->currency,
                    'gateway' => $p->gateway,
                    'gateway_reference' => $p->gateway_reference,
                    'status' => $p->status,
                    'period' => $p->period ?? 'monthly',
                    'paid_at' => $p->paid_at ? $p->paid_at->format('M d, Y H:i') : $p->created_at->format('M d, Y H:i'),
                ];
            });

        return response()->json([
            'metrics' => [
                'mrr' => [
                    'value' => '$'.number_format($mrr, 0),
                    'raw' => $mrr,
                    'growth' => $revenueGrowth === null ? 'No revenue last month' : sprintf('%+.1f%% from last month', $revenueGrowth),
                ],
                'subscribers' => [
                    'value' => number_format($activeSubscribersCount),
                    'raw' => $activeSubscribersCount,
                    'change' => "+{$newSubscribersThisMonth} this month",
                ],
                'churn_rate' => [
                    'value' => "{$churnRate}%",
                    'raw' => $churnRate,
                    'label' => "Churn {$churnRate}% in the last 30 days",
                ],
                'revenue_month' => [
                    'value' => '$'.number_format($revenueThisMonth, 0),
                    'raw' => $revenueThisMonth,
                ],
            ],
            'users_breakdown' => [
                'free' => $freeCount,
                'premium' => $premiumCount,
                'total' => $freeCount + $premiumCount,
            ],
            'plans' => $plans,
            'recent_transactions' => $recentPayments,
        ]);
    }

    /**
     * Update plan limits and pricing.
     */
    public function updatePlan(Request $request, int $id): JsonResponse
    {
        $plan = Plan::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:100',
            'is_active' => 'sometimes|boolean',
            'downloads_per_day' => 'sometimes|integer|min:-1',
            'max_file_size_bytes' => 'sometimes|integer|min:0',
            'processing_minutes_per_month' => 'sometimes|integer|min:-1',
            'ai_minutes_per_month' => 'sometimes|integer|min:-1',
            'clip_retention_days' => 'sometimes|integer|min:1',
            'temp_file_retention_hours' => 'sometimes|integer|min:1',
            'connected_accounts_limit' => 'sometimes|integer|min:0',
            'scheduling_allowed' => 'sometimes|boolean',
            'background_removal_allowed' => 'sometimes|boolean',
            'reaction_watermark' => 'sometimes|boolean',
            'max_live_stream_hours' => 'sometimes|integer|min:0',
            'price' => 'sometimes|numeric|min:0',
            'currency' => 'sometimes|string|size:3',
        ]);

        $plan->update($validated);
        PlanSettingsSync::planToSettings($plan, $validated);

        return response()->json([
            'plan' => $plan,
            'message' => 'Plan limits updated successfully.',
        ]);
    }
}
