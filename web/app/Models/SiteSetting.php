<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class SiteSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'value',
        'description',
    ];

    public const CACHE_KEY = 'site_settings:all';

    protected static function booted(): void
    {
        static::saved(fn () => static::flushCache());
        static::deleted(fn () => static::flushCache());
    }

    /**
     * Forget cached settings and the plan limits built from them.
     */
    public static function flushCache(): void
    {
        Cache::forget(static::CACHE_KEY);
        Cache::forget('entitlements:limits:free');
        Cache::forget('entitlements:limits:premium');
    }

    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    /**
     * Default values for all system settings and placeholders.
     *
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        return [
            // Company & Branding Placeholders
            'company_name' => '[COMPANY NAME]',
            'company_registered_address' => '[COMPANY ADDRESS]',
            'company_city_country' => '[CITY, COUNTRY]',
            'company_copyright_notice' => '[COMPANY NAME]. Only download media you own or have permission to use.',
            'contact_email' => '[CONTACT EMAIL]',
            'support_email' => '[SUPPORT EMAIL]',
            'partners_email' => '[PARTNERS EMAIL]',
            'copyright_email' => '[COPYRIGHT EMAIL]',
            'contact_reply_days' => 2,
            'payment_methods' => 'Visa, Mastercard, Verve, Paystack, Bank Transfer, USSD, Mobile Money, Apple Pay, Google Pay',

            // Files & Retention Limits
            'retention_temporary_hours' => 24,
            'retention_free_clip_days' => (int) config('plans.free.storage_retention_days', 2),
            'retention_premium_clip_days' => (int) config('plans.premium.storage_retention_days', 5),
            'max_upload_size_free_mb' => (int) config('plans.free.max_file_mb', 250),
            'max_upload_size_pro_mb' => (int) config('plans.premium.max_file_mb', 2048),
            'max_upload_size_team_mb' => 5120,
            'cleanup_schedule' => 'Every hour',
            'max_livestream_hours' => 4,

            // User Quotas & Tier Limits
            'daily_download_limit_free' => (int) config('plans.free.downloads_day', 5),
            'daily_download_limit_pro' => (int) config('plans.premium.downloads_day', 100),
            'daily_split_limit_free' => 20,
            'daily_split_limit_pro' => 100,
            'monthly_processing_mins_free' => (int) config('plans.free.processing_minutes_month', 30),
            'monthly_processing_mins_pro' => (int) config('plans.premium.processing_minutes_month', 300),
            'monthly_processing_mins_team' => 1200,
            'storage_quota_free_gb' => (int) config('plans.free.storage_gb', 2),
            'storage_quota_pro_gb' => (int) config('plans.premium.storage_gb', 50),
            'storage_quota_team_gb' => 250,

            // Pricing & Billing
            'price_pro_monthly' => round((int) config('plans.premium.price_monthly', 999) / 100, 2),
            'price_team_monthly' => 49,
            'annual_discount_percent' => 30,

            // Security & Expirations
            'password_reset_expiry_minutes' => 60,
            'two_factor_required_admins' => true,

            // Site Switches
            'maintenance_mode' => false,
            'signups_enabled' => true,
            'ai_enabled' => true,
            'live_enabled' => true,
        ];
    }

    /**
     * Get all settings merged with system defaults.
     *
     * @return array<string, mixed>
     */
    public static function getAll(): array
    {
        /** @var array<string, mixed> $stored */
        $stored = Cache::rememberForever(static::CACHE_KEY, fn () => static::all()->pluck('value', 'key')->toArray());

        return array_merge(static::defaults(), $stored);
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return static::getAll()[$key] ?? $default;
    }

    public static function set(string $key, mixed $value, ?string $description = null): self
    {
        /** @var self $setting */
        $setting = static::updateOrCreate(
            ['key' => $key],
            ['value' => $value, 'description' => $description]
        );

        return $setting;
    }
}
