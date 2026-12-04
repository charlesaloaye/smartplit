<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $plan_id
 * @property string|null $gateway
 * @property string|null $gateway_reference
 * @property string|null $source
 * @property string|null $product
 * @property string $status
 * @property string|null $amount
 * @property string $currency
 * @property string $period
 * @property Carbon|null $current_period_end
 * @property bool $cancel_at_period_end
 * @property string|null $external_id
 * @property string|null $manage_url
 * @property Carbon|null $original_purchase_date
 * @property Carbon|null $renews_at
 * @property Carbon|null $cancelled_at
 * @property Carbon|null $ends_at
 * @property-read User $user
 * @property-read Plan|null $plan
 */
class Subscription extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'plan_id',
        'gateway',
        'gateway_reference',
        'source',
        'product',
        'status',
        'amount',
        'currency',
        'period',
        'current_period_end',
        'cancel_at_period_end',
        'external_id',
        'manage_url',
        'original_purchase_date',
        'renews_at',
        'cancelled_at',
        'ends_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'cancel_at_period_end' => 'boolean',
            'current_period_end' => 'datetime',
            'original_purchase_date' => 'datetime',
            'renews_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function isActive(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        $periodEnd = $this->current_period_end ?? $this->ends_at ?? $this->renews_at;
        if ($periodEnd && $periodEnd->isPast()) {
            return false;
        }

        return true;
    }

    public function isStoreSubscription(): bool
    {
        return in_array($this->source, ['app_store', 'play_store', 'revenuecat'], true)
            || in_array($this->gateway, ['app_store', 'play_store', 'revenuecat'], true);
    }
}
