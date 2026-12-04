<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Plan Limits & Entitlements
    |--------------------------------------------------------------------------
    |
    | Limits for Free and Premium tiers. Values are read from environment
    | variables with defaults, and can be overridden by admin settings in DB.
    |
    */

    'free' => [
        'name' => 'Free',
        'price_monthly' => (int) env('PLAN_FREE_PRICE_MONTHLY', 0),
        'processing_minutes_month' => (int) env('PLAN_FREE_PROCESSING_MINUTES_MONTH', 30),
        'downloads_day' => (int) env('PLAN_FREE_DOWNLOADS_DAY', 5),
        'max_file_mb' => (int) env('PLAN_FREE_MAX_FILE_MB', 250),
        'max_source_minutes' => (int) env('PLAN_FREE_MAX_SOURCE_MINUTES', 15),
        'storage_gb' => (int) env('PLAN_FREE_STORAGE_GB', 2),
        'storage_retention_days' => (int) env('PLAN_FREE_RETENTION_DAYS', 2),
        'scheduled_posts_active' => (int) env('PLAN_FREE_SCHEDULED_POSTS_ACTIVE', 3),
        'connected_accounts' => (int) env('PLAN_FREE_CONNECTED_ACCOUNTS', 2),
        'live_destinations' => (int) env('PLAN_FREE_LIVE_DESTINATIONS', 1),
        'reaction_watermark' => (bool) env('PLAN_FREE_REACTION_WATERMARK', true),
        'batch_split' => (bool) env('PLAN_FREE_BATCH_SPLIT', false),
        'logo_removal' => (bool) env('PLAN_FREE_LOGO_REMOVAL', false),
        'clip_watermark' => (bool) env('PLAN_FREE_CLIP_WATERMARK', true),
        'ai_voiceover' => (bool) env('PLAN_FREE_AI_VOICEOVER', false),
    ],

    'premium' => [
        'name' => 'Premium',
        'price_monthly' => (int) env('PLAN_PREMIUM_PRICE_MONTHLY', 999), // minor units or USD cents ($9.99)
        'processing_minutes_month' => (int) env('PLAN_PREMIUM_PROCESSING_MINUTES_MONTH', 300),
        'downloads_day' => (int) env('PLAN_PREMIUM_DOWNLOADS_DAY', 100),
        'max_file_mb' => (int) env('PLAN_PREMIUM_MAX_FILE_MB', 2048),
        'max_source_minutes' => (int) env('PLAN_PREMIUM_MAX_SOURCE_MINUTES', 180),
        'storage_gb' => (int) env('PLAN_PREMIUM_STORAGE_GB', 50),
        'storage_retention_days' => (int) env('PLAN_PREMIUM_RETENTION_DAYS', 5),
        'scheduled_posts_active' => (int) env('PLAN_PREMIUM_SCHEDULED_POSTS_ACTIVE', 50),
        'connected_accounts' => (int) env('PLAN_PREMIUM_CONNECTED_ACCOUNTS', 20),
        'live_destinations' => (int) env('PLAN_PREMIUM_LIVE_DESTINATIONS', 5),
        'reaction_watermark' => (bool) env('PLAN_PREMIUM_REACTION_WATERMARK', false),
        'batch_split' => (bool) env('PLAN_PREMIUM_BATCH_SPLIT', true),
        'logo_removal' => (bool) env('PLAN_PREMIUM_LOGO_REMOVAL', true),
        'clip_watermark' => (bool) env('PLAN_PREMIUM_CLIP_WATERMARK', false),
        'ai_voiceover' => (bool) env('PLAN_PREMIUM_AI_VOICEOVER', true),
    ],
];
