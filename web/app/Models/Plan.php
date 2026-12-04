<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'is_active',
        'downloads_per_day',
        'max_file_size_bytes',
        'processing_minutes_per_month',
        'ai_minutes_per_month',
        'clip_retention_days',
        'temp_file_retention_hours',
        'connected_accounts_limit',
        'scheduling_allowed',
        'background_removal_allowed',
        'reaction_watermark',
        'max_live_stream_hours',
        'price',
        'currency',
        'billing_period',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'downloads_per_day' => 'integer',
            'max_file_size_bytes' => 'integer',
            'processing_minutes_per_month' => 'integer',
            'ai_minutes_per_month' => 'integer',
            'clip_retention_days' => 'integer',
            'temp_file_retention_hours' => 'integer',
            'connected_accounts_limit' => 'integer',
            'scheduling_allowed' => 'boolean',
            'background_removal_allowed' => 'boolean',
            'reaction_watermark' => 'boolean',
            'max_live_stream_hours' => 'integer',
            'price' => 'decimal:2',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function isFree(): bool
    {
        return $this->slug === 'free';
    }

    public function isPremium(): bool
    {
        return $this->slug === 'premium';
    }

    public function getMaxFileSizeMbAttribute(): int
    {
        return (int) round($this->max_file_size_bytes / (1024 * 1024));
    }

    public function getTemporaryFileRetentionHoursAttribute(): int
    {
        return $this->temp_file_retention_hours;
    }

    public function getReactionWatermarkOnExportAttribute(): bool
    {
        return $this->reaction_watermark;
    }
}
