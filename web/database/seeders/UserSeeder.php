<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * Seeds admin test login data and regular user test login data.
     */
    public function run(): void
    {
        // These accounts share a known password, so never create them on a live server.
        if (! app()->environment('local', 'testing')) {
            return;
        }

        // 1. Ensure Spatie Roles exist
        $ownerRole = Role::firstOrCreate(['name' => 'owner', 'guard_name' => 'web']);
        $supportRole = Role::firstOrCreate(['name' => 'support', 'guard_name' => 'web']);
        $moderatorRole = Role::firstOrCreate(['name' => 'moderator', 'guard_name' => 'web']);
        $userRole = Role::firstOrCreate(['name' => 'user', 'guard_name' => 'web']);

        // 2. Ensure Plans exist
        $freePlan = Plan::firstOrCreate(
            ['slug' => 'free'],
            [
                'name' => 'Free',
                'is_active' => true,
                'downloads_per_day' => 5,
                'max_file_size_bytes' => 104857600, // 100MB
                'processing_minutes_per_month' => 30,
                'ai_minutes_per_month' => 10,
                'clip_retention_days' => 7,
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
                'clip_retention_days' => 30,
                'temp_file_retention_hours' => 72,
                'connected_accounts_limit' => 25,
                'scheduling_allowed' => true,
                'background_removal_allowed' => true,
                'reaction_watermark' => false,
                'max_live_stream_hours' => 8,
                'price' => 29.00,
                'currency' => 'USD',
                'billing_period' => 'monthly',
            ]
        );

        // Standard test password for all seed accounts
        $password = Hash::make('Password123!');

        // -------------------------------------------------------------
        // ADMIN ACCOUNTS (Staff / Owner / Support / Moderator)
        // -------------------------------------------------------------
        $admins = [
            [
                'name' => 'Owner Admin',
                'email' => 'admin@smartsplit.test',
                'role' => 'owner',
                'plan_id' => $premiumPlan->id,
            ],
            [
                'name' => 'Admin User',
                'email' => 'admin@example.com',
                'role' => 'owner',
                'plan_id' => $premiumPlan->id,
            ],
            [
                'name' => 'Support Agent',
                'email' => 'support@smartsplit.test',
                'role' => 'support',
                'plan_id' => $premiumPlan->id,
            ],
            [
                'name' => 'Content Moderator',
                'email' => 'moderator@smartsplit.test',
                'role' => 'moderator',
                'plan_id' => $premiumPlan->id,
            ],
        ];

        foreach ($admins as $adminData) {
            $admin = User::updateOrCreate(
                ['email' => $adminData['email']],
                [
                    'name' => $adminData['name'],
                    'password' => $password,
                    'plan_id' => $adminData['plan_id'],
                    'role' => $adminData['role'],
                    'status' => 'active',
                    'two_factor_secret' => encrypt('JBSWY3DPEHPK3PXP'),
                    'two_factor_recovery_codes' => encrypt(json_encode(['code1', 'code2', 'code3'])),
                    'two_factor_confirmed_at' => now(),
                    'email_verified_at' => now(),
                    'agreed_at' => now(),
                    'agreed_ip' => '127.0.0.1',
                    'last_login_at' => now(),
                    'last_login_ip' => '127.0.0.1',
                ]
            );
            $admin->syncRoles([$adminData['role']]);
        }

        // -------------------------------------------------------------
        // REGULAR USER ACCOUNTS (Free, Creator, Pro)
        // -------------------------------------------------------------
        $users = [
            [
                'name' => 'Grace Chapel',
                'email' => 'creator@example.com',
                'role' => 'user',
                'plan_id' => $freePlan->id,
            ],
            [
                'name' => 'Test User',
                'email' => 'user@smartsplit.test',
                'role' => 'user',
                'plan_id' => $freePlan->id,
            ],
            [
                'name' => 'Example User',
                'email' => 'user@example.com',
                'role' => 'user',
                'plan_id' => $freePlan->id,
            ],
            [
                'name' => 'Pro Creator',
                'email' => 'pro@smartsplit.test',
                'role' => 'user',
                'plan_id' => $premiumPlan->id,
            ],
        ];

        foreach ($users as $userData) {
            $user = User::updateOrCreate(
                ['email' => $userData['email']],
                [
                    'name' => $userData['name'],
                    'password' => $password,
                    'plan_id' => $userData['plan_id'],
                    'role' => $userData['role'],
                    'status' => 'active',
                    'email_verified_at' => now(),
                    'agreed_at' => now(),
                    'agreed_ip' => '127.0.0.1',
                    'last_login_at' => now(),
                    'last_login_ip' => '127.0.0.1',
                ]
            );
            $user->syncRoles([$userData['role']]);
        }
    }
}
