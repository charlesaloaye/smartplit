<?php

namespace App\Billing\Gateways;

use App\Models\Subscription;
use App\Models\User;

interface PaymentGateway
{
    /**
     * Create checkout session and return hosted checkout URL.
     */
    public function createCheckoutSession(User $user, string $plan = 'premium', string $period = 'month'): string;

    /**
     * Cancel subscription at period end.
     */
    public function cancelSubscription(Subscription $subscription): void;

    /**
     * Resume a cancelled subscription before period ends.
     */
    public function resumeSubscription(Subscription $subscription): void;

    /**
     * Get receipts / invoice history for the user.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getReceipts(User $user): array;

    /**
     * Verify incoming webhook signature.
     */
    public function verifyWebhookSignature(string $payload, string $signature): bool;
}
