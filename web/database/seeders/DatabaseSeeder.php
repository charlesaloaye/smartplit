<?php

namespace Database\Seeders;

use App\Billing\PlanSettingsSync;
use App\Models\AdminNote;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\MediaSource;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\ProcessingJob;
use App\Models\Report;
use App\Models\SiteSetting;
use App\Models\Split;
use App\Models\UsageCounter;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Spatie Roles
        $ownerRole = Role::firstOrCreate(['name' => 'owner', 'guard_name' => 'web']);
        $supportRole = Role::firstOrCreate(['name' => 'support', 'guard_name' => 'web']);
        $moderatorRole = Role::firstOrCreate(['name' => 'moderator', 'guard_name' => 'web']);
        $userRole = Role::firstOrCreate(['name' => 'user', 'guard_name' => 'web']);

        // 2. Plans
        $freePlan = Plan::firstOrCreate(
            ['slug' => 'free'],
            [
                'name' => 'Free',
                'is_active' => true,
                'downloads_per_day' => 5,
                'max_file_size_bytes' => 104857600, // 100MB
                'processing_minutes_per_month' => 30,
                'ai_minutes_per_month' => 0,
                'clip_retention_days' => 2,
                'temp_file_retention_hours' => 24,
                'connected_accounts_limit' => 3,
                'scheduling_allowed' => false,
                'background_removal_allowed' => false,
                'reaction_watermark' => true,
                'max_live_stream_hours' => 1,
                'price' => 0.00,
                'currency' => 'USD',
                'billing_period' => 'monthly',
            ]
        );

        $premiumPlan = Plan::firstOrCreate(
            ['slug' => 'premium'],
            [
                'name' => 'Premium',
                'is_active' => true,
                'downloads_per_day' => 50,
                'max_file_size_bytes' => 2097152000, // 2GB
                'processing_minutes_per_month' => 300,
                'ai_minutes_per_month' => 120,
                'clip_retention_days' => 5,
                'temp_file_retention_hours' => 72,
                'connected_accounts_limit' => 25,
                'scheduling_allowed' => true,
                'background_removal_allowed' => true,
                'reaction_watermark' => false,
                'max_live_stream_hours' => 8,
                'price' => 9.99,
                'currency' => 'USD',
                'billing_period' => 'monthly',
            ]
        );

        // 3. Platform Settings (all 11 platforms)
        $platforms = [
            'tiktok' => 'TikTok',
            'instagram' => 'Instagram',
            'youtube' => 'YouTube',
            'facebook' => 'Facebook',
            'x' => 'X',
            'snapchat' => 'Snapchat',
            'pinterest' => 'Pinterest',
            'linkedin' => 'LinkedIn',
            'threads' => 'Threads',
            'reddit' => 'Reddit',
            'vimeo' => 'Vimeo',
        ];

        $big4 = ['youtube', 'tiktok', 'instagram', 'facebook'];
        foreach ($platforms as $key => $name) {
            $isBig4 = in_array($key, $big4);
            PlatformSetting::firstOrCreate(
                ['platform' => $key],
                [
                    'downloads_enabled' => true,
                    'posting_enabled' => $isBig4,
                    'live_enabled' => $isBig4,
                    'notes' => $isBig4
                        ? 'Core video platform: downloads, posting, and live streaming active.'
                        : 'Downloads active; account posting toggled off by administrator.',
                ]
            );
        }

        // 4. Site Settings
        $this->seedSetting('maintenance_mode', false, 'Pauses new job creation while allowing existing jobs to complete.');
        $this->seedSetting('signups_enabled', true, 'Allows new user registrations.');
        $this->seedSetting('ai_enabled', true, 'Enables AI clip transcription and catchy title generation.');
        $this->seedSetting('live_enabled', true, 'Enables MediaMTX multistreaming.');
        $this->seedSetting('retention_temporary_hours', 24, 'Hours before temporary downloaded or uploaded files are pruned.');
        $this->seedSetting('retention_free_clip_days', 7, 'Days to retain clips on Free plan.');
        $this->seedSetting('retention_premium_clip_days', 30, 'Days to retain clips on Premium plan.');
        $this->seedSetting('company_name', '[COMPANY NAME]', 'Legal entity name used across policies and footers.');
        $this->seedSetting('company_registered_address', '[COMPANY ADDRESS]', 'Registered headquarters address.');
        $this->seedSetting('company_city_country', '[CITY, COUNTRY]', 'Registered city, state, zip and country.');
        $this->seedSetting('company_copyright_notice', '[COMPANY NAME]. Only download media you own or have permission to use.', 'Public copyright notice.');
        $this->seedSetting('contact_email', '[CONTACT EMAIL]', 'Primary public contact email address.');
        $this->seedSetting('support_email', '[SUPPORT EMAIL]', 'Support inquiries email address.');
        $this->seedSetting('partners_email', '[PARTNERS EMAIL]', 'Partnerships inquiries email address.');
        $this->seedSetting('copyright_email', '[COPYRIGHT EMAIL]', 'Copyright and DMCA requests email address.');
        $this->seedSetting('payment_methods', 'Visa, Mastercard, Verve, Paystack, Bank Transfer, USSD, Mobile Money, Apple Pay, Google Pay', 'Accepted payment methods across Stripe and Paystack.');

        PlanSettingsSync::settingsToPlans();

        // Demo accounts and sample data are for local and test machines only.
        if (! app()->environment('local', 'testing')) {
            return;
        }

        // 5. Seed Test Users (Admins, Support, Moderator, Regular and Pro Users)
        $this->call(UserSeeder::class);

        $admin = User::where('email', 'admin@smartsplit.test')->first();
        $user = User::where('email', 'creator@example.com')->first();

        // 6. Set demo usage counters for Grace Chapel matching JobsPage
        UsageCounter::updateOrCreate(
            [
                'user_id' => $user->id,
                'metric' => 'downloads',
                'period_start' => now()->toDateString(),
            ],
            ['value' => 3]
        );
        UsageCounter::updateOrCreate(
            [
                'user_id' => $user->id,
                'metric' => 'processing_minutes',
                'period_start' => now()->startOfMonth()->toDateString(),
            ],
            ['value' => 18.0]
        );
        UsageCounter::updateOrCreate(
            [
                'user_id' => $user->id,
                'metric' => 'ai_minutes',
                'period_start' => now()->startOfMonth()->toDateString(),
            ],
            ['value' => 3.5]
        );
        UsageCounter::updateOrCreate(
            [
                'user_id' => $user->id,
                'metric' => 'storage_bytes',
                'period_start' => now()->startOfMonth()->toDateString(),
            ],
            ['value' => 2576980377] // ~2.4 GB
        );

        // 7. Demo Assets, Media Source & Jobs (only seeded when SEED_DEMO_DATA=true)
        if (env('SEED_DEMO_DATA', false) && ProcessingJob::where('user_id', $user->id)->count() === 0) {
            $sourceAsset = Asset::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'kind' => 'download',
                'disk' => 'local',
                'path' => 'demo/sunday_service.mp4',
                'mime' => 'video/mp4',
                'size_bytes' => 150000000,
                'duration' => 161.0, // 2:41
                'width' => 1080,
                'height' => 1920,
                'expires_at' => now()->addDays(7),
            ]);

            MediaSource::create([
                'user_id' => $user->id,
                'url' => 'https://www.tiktok.com/@gracechapel/video/7412093385',
                'platform' => 'tiktok',
                'external_id' => '7412093385',
                'title' => 'Faith over fear - Sunday highlight',
                'author' => '@gracechapel',
                'duration' => 161.0,
                'width' => 1080,
                'height' => 1920,
                'fps' => 30.0,
                'thumbnail_path' => 'demo/tiktok_thumb.jpg',
                'inspected_at' => now(),
            ]);

            // 8. Demo Jobs matching the 6 jobs on JobsPage (2 processing, 3 completed, 1 failed)
            // Job 1 (Completed Split with clips)
            $completedSplitJob = ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'split',
                'queue' => 'ffmpeg-split',
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => 'Splitting complete (3 clips created)',
                'input' => ['title' => 'Sunday Sermon Part 1'],
                'output' => ['clip_count' => 3],
                'started_at' => now()->subHours(2),
                'finished_at' => now()->subHours(2)->addMinutes(3),
            ]);

            $split = Split::create([
                'job_id' => $completedSplitJob->id,
                'user_id' => $user->id,
                'source_asset_id' => $sourceAsset->id,
                'mode' => 'fixed',
                'clip_length' => 45,
                'snap_to_pause' => true,
                'frame' => '9_16',
                'format' => 'mp4_1080p',
            ]);

            // 3 clips for split
            for ($i = 1; $i <= 3; $i++) {
                $clipAsset = Asset::create([
                    'uuid' => (string) Str::uuid(),
                    'user_id' => $user->id,
                    'kind' => 'clip',
                    'disk' => 'local',
                    'path' => "demo/clip_{$i}.mp4",
                    'mime' => 'video/mp4',
                    'size_bytes' => 18000000,
                    'duration' => 45.0,
                    'width' => 1080,
                    'height' => 1920,
                    'expires_at' => now()->addDays(7),
                ]);

                Clip::create([
                    'split_id' => $split->id,
                    'user_id' => $user->id,
                    'index' => $i,
                    'start_ms' => ($i - 1) * 45000,
                    'end_ms' => $i * 45000,
                    'duration_ms' => 45000,
                    'reason' => $i === 2 ? 'pause' : 'scene',
                    'asset_id' => $clipAsset->id,
                    'selected' => true,
                    'title' => "The power of faith - Part {$i}",
                    'hashtags' => ['#faith', '#inspiration', '#sundayservice'],
                    'title_alternatives' => [
                        "Overcoming Fear Today ({$i})",
                        'Never Give Up: Sunday Words',
                        'A Word for Your Heart',
                    ],
                ]);
            }

            // Job 2 (Completed Download)
            ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'download',
                'queue' => 'downloads',
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => 'Download complete',
                'input' => ['title' => 'TikTok: Faith over fear'],
                'started_at' => now()->subHours(4),
                'finished_at' => now()->subHours(4)->addSeconds(45),
            ]);

            // Job 3 (Completed Analysis)
            ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'analysis',
                'queue' => 'scene-analysis',
                'status' => 'completed',
                'progress' => 100,
                'stage_label' => 'Highlights detected (4 clips created)',
                'input' => ['title' => 'Youth Conference Highlights'],
                'started_at' => now()->subDays(1),
                'finished_at' => now()->subDays(1)->addMinutes(4),
            ]);

            // Job 4 (Processing Split: 65%)
            ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'split',
                'queue' => 'ffmpeg-split',
                'status' => 'running',
                'progress' => 65,
                'stage_label' => 'Encoding clip 3 of 5',
                'input' => ['title' => 'Worship Night Live Cut'],
                'started_at' => now()->subMinutes(3),
            ]);

            // Job 5 (Processing Download: 30%)
            ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'download',
                'queue' => 'downloads',
                'status' => 'running',
                'progress' => 30,
                'stage_label' => 'Downloading media from YouTube',
                'input' => ['title' => 'Full Service Video Stream'],
                'started_at' => now()->subMinutes(1),
            ]);

            // Job 6 (Failed Split)
            ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'split',
                'queue' => 'ffmpeg-split',
                'status' => 'failed',
                'progress' => 0,
                'stage_label' => 'Failed',
                'error_code' => 'OUT_OF_MEMORY',
                'error_message' => 'Out of memory during encoding',
                'input' => ['title' => 'Archive Recording 2024'],
                'started_at' => now()->subHours(8),
                'finished_at' => now()->subHours(8)->addMinutes(1),
            ]);
        }

        // 9. Demo Reports
        Report::firstOrCreate(
            ['reason' => 'Unauthorized broadcast of copyrighted soundtrack in clips.'],
            [
                'type' => 'copyright',
                'reporter_name' => 'Atlantic Records DMCA Agent',
                'reporter_email' => 'dmca@atlanticrecords.example',
                'url_or_user' => 'https://tiktok.com/@example/video/123456789',
                'status' => 'new',
            ]
        );

        Report::firstOrCreate(
            ['reason' => 'Spamming social account connections with automated bots.'],
            [
                'type' => 'abuse',
                'reporter_name' => 'Community Member',
                'reporter_email' => 'user@example.com',
                'url_or_user' => 'user_id:99',
                'status' => 'in_review',
            ]
        );

        // 10. Admin Notes
        AdminNote::firstOrCreate(
            [
                'admin_id' => $admin->id,
                'user_id' => $user->id,
            ],
            [
                'note' => 'User contacted support asking for YouTube live streaming setup assistance. Advised on requirements.',
            ]
        );
    }

    /**
     * Store a default setting without overwriting a value the admin already saved.
     */
    protected function seedSetting(string $key, mixed $value, string $description): void
    {
        SiteSetting::firstOrCreate(['key' => $key], ['value' => $value, 'description' => $description]);
    }
}
