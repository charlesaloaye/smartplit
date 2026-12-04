<?php

namespace App\Billing;

use App\Models\UsageEvent;
use App\Models\User;
use Illuminate\Support\Str;

class UsageMeter
{
    /**
     * Reserve usage when a job starts.
     */
    public static function reserve(
        User $user,
        string $metric,
        float $amount,
        ?string $referenceId = null,
        ?int $projectId = null
    ): UsageEvent {
        $referenceId = $referenceId ?: (string) Str::ulid();

        return UsageEvent::create([
            'user_id' => $user->id,
            'metric' => $metric,
            'amount' => $amount,
            'reference_id' => $referenceId,
            'project_id' => $projectId,
            'status' => 'reserved',
            'occurred_at' => now(),
        ]);
    }

    /**
     * Settle usage when a job completes successfully.
     */
    public static function settle(string $referenceId, ?float $finalAmount = null): void
    {
        $event = UsageEvent::where('reference_id', $referenceId)
            ->where('status', 'reserved')
            ->first();

        if ($event) {
            $updates = ['status' => 'settled'];
            if ($finalAmount !== null) {
                $updates['amount'] = $finalAmount;
            }
            $event->update($updates);
        }
    }

    /**
     * Refund usage when a job fails or is cancelled, so failed jobs do not cost the user.
     */
    public static function refund(string $referenceId): void
    {
        UsageEvent::where('reference_id', $referenceId)
            ->where('status', 'reserved')
            ->update(['status' => 'refunded']);
    }

    /**
     * Record settled usage immediately (for instant operations like downloads).
     */
    public static function record(
        User $user,
        string $metric,
        float $amount,
        ?int $projectId = null,
        ?string $referenceId = null
    ): UsageEvent {
        return UsageEvent::create([
            'user_id' => $user->id,
            'metric' => $metric,
            'amount' => $amount,
            'reference_id' => $referenceId,
            'project_id' => $projectId,
            'status' => 'settled',
            'occurred_at' => now(),
        ]);
    }
}
