<?php

namespace App\Billing;

use App\Models\Plan;
use App\Models\SiteSetting;

/**
 * Keeps the Free and Premium plan rows and the admin settings in step,
 * so a value changed on either admin page applies everywhere.
 */
class PlanSettingsSync
{
    /**
     * Plan column => settings key, per plan slug.
     *
     * @var array<string, array<string, string>>
     */
    protected const MAP = [
        'free' => [
            'downloads_per_day' => 'daily_download_limit_free',
            'processing_minutes_per_month' => 'monthly_processing_mins_free',
            'clip_retention_days' => 'retention_free_clip_days',
        ],
        'premium' => [
            'downloads_per_day' => 'daily_download_limit_pro',
            'processing_minutes_per_month' => 'monthly_processing_mins_pro',
            'clip_retention_days' => 'retention_premium_clip_days',
            'price' => 'price_pro_monthly',
        ],
    ];

    protected const UPLOAD_KEYS = [
        'free' => 'max_upload_size_free_mb',
        'premium' => 'max_upload_size_pro_mb',
    ];

    /**
     * Copy saved settings onto the plan rows.
     */
    public static function settingsToPlans(): void
    {
        $settings = SiteSetting::getAll();

        foreach (Plan::whereIn('slug', array_keys(self::MAP))->get() as $plan) {
            $values = [];
            foreach (self::MAP[$plan->slug] as $column => $key) {
                if (isset($settings[$key])) {
                    $values[$column] = $settings[$key];
                }
            }

            $uploadKey = self::UPLOAD_KEYS[$plan->slug];
            if (isset($settings[$uploadKey])) {
                $values['max_file_size_bytes'] = (int) $settings[$uploadKey] * 1024 * 1024;
            }

            $plan->update($values);
        }
    }

    /**
     * Copy a plan row's changed values into the settings.
     *
     * @param  array<string, mixed>  $changed
     */
    public static function planToSettings(Plan $plan, array $changed): void
    {
        $map = self::MAP[$plan->slug] ?? null;
        if ($map === null) {
            return;
        }

        foreach ($map as $column => $key) {
            if (array_key_exists($column, $changed)) {
                SiteSetting::set($key, $changed[$column]);
            }
        }

        if (array_key_exists('max_file_size_bytes', $changed)) {
            SiteSetting::set(self::UPLOAD_KEYS[$plan->slug], (int) round($changed['max_file_size_bytes'] / 1024 / 1024));
        }
    }
}
