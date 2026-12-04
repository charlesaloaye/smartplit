<?php

namespace App\Http\Controllers\Api\V1;

use App\Billing\PlanPricing;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class PublicConfigController extends Controller
{
    /**
     * GET /config - prices and plan limits set by the admin, for the apps' public screens.
     */
    public function __invoke(): JsonResponse
    {
        $settings = SiteSetting::getAll();

        $limits = fn (string $tier, string $retentionKey): array => [
            'downloads_per_day' => (int) $settings["daily_download_limit_{$tier}"],
            'processing_minutes_per_month' => (int) $settings["monthly_processing_mins_{$tier}"],
            'max_upload_mb' => (int) $settings["max_upload_size_{$tier}_mb"],
            'storage_gb' => (int) $settings["storage_quota_{$tier}_gb"],
            'clip_retention_days' => (int) $settings[$retentionKey],
        ];

        return ApiResponse::success([
            'pricing' => [
                'currency' => 'USD',
                'premium_monthly' => PlanPricing::monthly(),
                'premium_yearly' => PlanPricing::yearly(),
                'premium_yearly_per_month' => round(PlanPricing::yearly() / 12, 2),
                'annual_discount_percent' => PlanPricing::annualDiscountPercent(),
            ],
            'plans' => [
                'free' => $limits('free', 'retention_free_clip_days'),
                'premium' => $limits('pro', 'retention_premium_clip_days'),
            ],
            'company' => [
                'name' => $settings['company_name'],
                'support_email' => $settings['support_email'],
                'copyright_email' => $settings['copyright_email'],
            ],
            'switches' => [
                'signups_enabled' => (bool) $settings['signups_enabled'],
                'ai_enabled' => (bool) $settings['ai_enabled'],
                'live_enabled' => (bool) $settings['live_enabled'],
                'maintenance_mode' => (bool) $settings['maintenance_mode'],
            ],
        ]);
    }
}
