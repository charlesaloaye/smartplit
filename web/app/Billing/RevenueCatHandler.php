<?php

namespace App\Billing;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Models\WebhookEvent;
use Illuminate\Support\Carbon;

class RevenueCatHandler
{
    /**
     * Handle incoming RevenueCat webhook payload.
     *
     * @param  array<string, mixed>  $payload
     */
    public function handle(array $payload): ?Subscription
    {
        /** @var array<string, mixed> $event */
        $event = $payload['event'] ?? $payload;
        $eventId = (string) ($event['id'] ?? $event['transaction_id'] ?? uniqid('rc_evt_'));
        $eventType = (string) ($event['type'] ?? 'INITIAL_PURCHASE');

        // Check idempotency
        if (WebhookEvent::isProcessed('revenuecat', $eventId)) {
            return null;
        }

        $appUserId = (string) ($event['app_user_id'] ?? '');
        $user = User::where('ulid', $appUserId)
            ->orWhere('id', is_numeric($appUserId) ? (int) $appUserId : 0)
            ->first();

        if (! $user) {
            // Record processed event to avoid retries
            WebhookEvent::create([
                'gateway' => 'revenuecat',
                'event_id' => $eventId,
                'event_type' => $eventType,
                'payload' => $payload,
                'processed_at' => now(),
            ]);

            return null;
        }

        $store = strtoupper((string) ($event['store'] ?? 'APP_STORE'));
        $source = match ($store) {
            'PLAY_STORE', 'PLAYSTORE' => 'play_store',
            default => 'app_store',
        };

        $manageUrl = $source === 'play_store'
            ? 'https://play.google.com/store/account/subscriptions'
            : 'https://apps.apple.com/account/subscriptions';

        $externalId = (string) ($event['original_transaction_id'] ?? $event['transaction_id'] ?? $eventId);
        $productId = (string) ($event['product_id'] ?? 'smartsplit_premium_monthly');
        $period = str_contains(strtolower($productId), 'year') ? 'year' : 'month';

        $expirationMs = $event['expiration_at_ms'] ?? null;
        $currentPeriodEnd = $expirationMs ? Carbon::createFromTimestampMs((int) $expirationMs) : now()->addMonth();

        $purchasedMs = $event['purchased_at_ms'] ?? null;
        $originalPurchaseDate = $purchasedMs ? Carbon::createFromTimestampMs((int) $purchasedMs) : now();

        $status = match ($eventType) {
            'EXPIRATION' => 'expired',
            'BILLING_ISSUE' => 'past_due',
            default => 'active',
        };

        $cancelAtPeriodEnd = in_array($eventType, ['CANCELLATION', 'EXPIRATION'], true);

        // Find or create subscription
        $subscription = Subscription::where('user_id', $user->id)
            ->where(function ($q) use ($externalId, $source) {
                $q->where('external_id', $externalId)
                    ->orWhere('gateway_reference', $externalId)
                    ->orWhere('source', $source);
            })
            ->first();

        $premiumPlan = Plan::where('slug', 'premium')->first();

        $data = [
            'user_id' => $user->id,
            'plan_id' => $premiumPlan?->id,
            'gateway' => $source,
            'source' => $source,
            'product' => $productId,
            'external_id' => $externalId,
            'gateway_reference' => $externalId,
            'period' => $period,
            'status' => $status,
            'current_period_end' => $currentPeriodEnd,
            'cancel_at_period_end' => $cancelAtPeriodEnd,
            'manage_url' => $manageUrl,
            'original_purchase_date' => $originalPurchaseDate,
        ];

        if ($eventType === 'CANCELLATION') {
            $data['cancelled_at'] = now();
        }

        if ($subscription) {
            $subscription->update($data);
        } else {
            $subscription = Subscription::create($data);
        }

        // If TRANSFER event with transferred_to, reassign
        if ($eventType === 'TRANSFER' && ! empty($event['transferred_to'])) {
            $newAppUserId = (string) ($event['transferred_to'][0] ?? '');
            $newUser = User::where('ulid', $newAppUserId)
                ->orWhere('id', is_numeric($newAppUserId) ? (int) $newAppUserId : 0)
                ->first();
            if ($newUser) {
                $subscription->update(['user_id' => $newUser->id]);
            }
        }

        // Record webhook idempotency
        WebhookEvent::create([
            'gateway' => 'revenuecat',
            'event_id' => $eventId,
            'event_type' => $eventType,
            'payload' => $payload,
            'processed_at' => now(),
        ]);

        return $subscription;
    }

    /**
     * Verify RevenueCat authorization header.
     */
    public function verifyAuthHeader(?string $header): bool
    {
        $expected = (string) config('services.revenuecat.webhook_auth_header');
        if (empty($expected)) {
            // Unsigned webhooks are only accepted on local and test machines.
            return app()->environment('local', 'testing');
        }

        if (! $header) {
            return false;
        }

        $cleanHeader = str_replace('Bearer ', '', $header);

        return hash_equals($expected, $cleanHeader) || hash_equals($expected, $header);
    }
}
