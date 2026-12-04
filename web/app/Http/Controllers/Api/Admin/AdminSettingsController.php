<?php

namespace App\Http\Controllers\Api\Admin;

use App\Billing\PlanSettingsSync;
use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Spatie\Activitylog\Models\Activity;

class AdminSettingsController extends Controller
{
    /**
     * Get system settings, admin team members, and audit log.
     */
    public function index(): JsonResponse
    {
        $settings = SiteSetting::getAll();

        $adminTeam = User::whereIn('role', ['owner', 'support', 'moderator'])
            ->get(['id', 'name', 'email', 'role', 'status', 'two_factor_confirmed_at', 'last_login_at']);

        $auditLogs = [];
        $activities = Activity::with('causer')->latest()->limit(50)->get();
        foreach ($activities as $log) {
            $auditLogs[] = [
                'id' => $log->id,
                'description' => $log->description,
                'causer_name' => $log->causer?->name ?? 'System',
                'causer_email' => $log->causer?->email,
                'properties' => $log->properties,
                'created_at' => $log->created_at ? Carbon::parse($log->created_at)->diffForHumans() : '',
            ];
        }

        return response()->json([
            'settings' => $settings,
            'admin_team' => $adminTeam,
            'audit_logs' => $auditLogs,
        ]);
    }

    /**
     * Update system settings.
     */
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            // Site switches
            'maintenance_mode' => ['sometimes', 'boolean'],
            'signups_enabled' => ['sometimes', 'boolean'],
            'ai_enabled' => ['sometimes', 'boolean'],
            'live_enabled' => ['sometimes', 'boolean'],

            // Company & Branding Placeholders
            'company_name' => ['sometimes', 'string', 'max:255'],
            'company_registered_address' => ['sometimes', 'string', 'max:255'],
            'company_city_country' => ['sometimes', 'string', 'max:255'],
            'company_copyright_notice' => ['sometimes', 'string', 'max:500'],
            'contact_email' => ['sometimes', 'email', 'max:255'],
            'support_email' => ['sometimes', 'email', 'max:255'],
            'partners_email' => ['sometimes', 'email', 'max:255'],
            'copyright_email' => ['sometimes', 'email', 'max:255'],
            'contact_reply_days' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'payment_methods' => ['sometimes', 'string', 'max:500'],

            // Files & Limits
            'retention_temporary_hours' => ['sometimes', 'integer', 'min:1'],
            'retention_free_clip_days' => ['sometimes', 'integer', 'min:1'],
            'retention_premium_clip_days' => ['sometimes', 'integer', 'min:1'],
            'max_upload_size_free_mb' => ['sometimes', 'integer', 'min:1'],
            'max_upload_size_pro_mb' => ['sometimes', 'integer', 'min:1'],
            'max_upload_size_team_mb' => ['sometimes', 'integer', 'min:1'],
            'cleanup_schedule' => ['sometimes', 'string', 'max:100'],
            'max_livestream_hours' => ['sometimes', 'integer', 'min:1', 'max:48'],

            // User Quotas
            'daily_download_limit_free' => ['sometimes', 'integer', 'min:0'],
            'daily_download_limit_pro' => ['sometimes', 'integer', 'min:0'],
            'daily_split_limit_free' => ['sometimes', 'integer', 'min:0'],
            'daily_split_limit_pro' => ['sometimes', 'integer', 'min:0'],
            'monthly_processing_mins_free' => ['sometimes', 'integer', 'min:0'],
            'monthly_processing_mins_pro' => ['sometimes', 'integer', 'min:0'],
            'monthly_processing_mins_team' => ['sometimes', 'integer', 'min:0'],
            'storage_quota_free_gb' => ['sometimes', 'integer', 'min:0'],
            'storage_quota_pro_gb' => ['sometimes', 'integer', 'min:0'],
            'storage_quota_team_gb' => ['sometimes', 'integer', 'min:0'],

            // Pricing
            'price_pro_monthly' => ['sometimes', 'numeric', 'min:0'],
            'price_team_monthly' => ['sometimes', 'numeric', 'min:0'],
            'annual_discount_percent' => ['sometimes', 'integer', 'min:0', 'max:100'],

            // Security
            'password_reset_expiry_minutes' => ['sometimes', 'integer', 'min:5', 'max:1440'],
            'two_factor_required_admins' => ['sometimes', 'boolean'],
        ]);

        foreach ($validated as $key => $value) {
            SiteSetting::set($key, $value);
        }

        PlanSettingsSync::settingsToPlans();

        activity()
            ->causedBy($request->user())
            ->withProperties($validated)
            ->log('Updated system settings');

        return response()->json([
            'message' => 'Settings updated successfully.',
            'settings' => SiteSetting::getAll(),
        ]);
    }

    /**
     * Invite or create a new staff member.
     */
    public function inviteStaff(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'unique:users,email'],
            'role' => ['required', 'in:owner,support,moderator'],
        ]);

        $randomPassword = Str::random(16);
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($randomPassword),
            'role' => $validated['role'],
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        activity()
            ->causedBy($request->user())
            ->performedOn($user)
            ->log("Invited new staff member {$user->email} with role {$user->role}");

        return response()->json([
            'message' => "Staff member {$user->name} created.",
            'user' => $user,
            'temporary_password' => $randomPassword,
        ], 201);
    }
}
