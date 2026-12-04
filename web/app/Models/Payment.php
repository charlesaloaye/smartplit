<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $subscription_id
 * @property string $gateway
 * @property string $gateway_reference
 * @property string $status
 * @property string $amount
 * @property string $currency
 * @property string|null $period
 * @property string|null $failure_reason
 * @property string|null $customer_name
 * @property string|null $customer_email
 * @property Carbon|null $paid_at
 * @property-read User $user
 * @property-read Subscription|null $subscription
 */
class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'subscription_id',
        'gateway',
        'gateway_reference',
        'status',
        'amount',
        'currency',
        'period',
        'failure_reason',
        'customer_name',
        'customer_email',
        'paid_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_at' => 'datetime',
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
     * @return BelongsTo<Subscription, $this>
     */
    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }
}
