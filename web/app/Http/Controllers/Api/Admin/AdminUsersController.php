<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminNote;
use App\Models\Plan;
use App\Models\UsageCounter;
use App\Models\User;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUsersController extends Controller
{
    public function __construct(protected QuotaService $quotaService) {}

    /**
     * List all users with filtering and sorting.
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::with('plan');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($role = $request->query('role')) {
            $query->where('role', $role);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($planSlug = $request->query('plan')) {
            $query->whereHas('plan', fn ($q) => $q->where('slug', $planSlug));
        }

        $users = $query->latest()->paginate(20);

        return response()->json($users);
    }

    /**
     * Show single user details with usage and notes.
     */
    public function show(int $id): JsonResponse
    {
        $user = User::with(['plan', 'adminNotes.admin'])->findOrFail($id);
        $usage = $this->quotaService->getUsageSummary($user);

        $recentJobs = $user->processingJobs()->latest()->limit(10)->get();
        $recentClips = $user->clips()->latest()->limit(10)->get();

        return response()->json([
            'user' => $user,
            'plan' => $user->plan,
            'usage' => $usage,
            'jobs' => $recentJobs,
            'clips' => $recentClips,
            'notes' => $user->adminNotes,
        ]);
    }

    /**
     * Change user's plan.
     */
    public function changePlan(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $validated = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
        ]);

        $oldPlan = $user->plan?->name ?? 'None';
        $newPlan = Plan::findOrFail($validated['plan_id']);

        $user->update(['plan_id' => $newPlan->id]);

        activity()
            ->causedBy($request->user())
            ->performedOn($user)
            ->withProperties(['old_plan' => $oldPlan, 'new_plan' => $newPlan->name])
            ->log("Changed user plan from {$oldPlan} to {$newPlan->name}");

        return response()->json([
            'message' => "User plan updated to {$newPlan->name}.",
            'user' => $user->load('plan'),
        ]);
    }

    /**
     * Reset user usage quota.
     */
    public function resetQuota(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        UsageCounter::where('user_id', $user->id)->delete();

        activity()
            ->causedBy($request->user())
            ->performedOn($user)
            ->log("Reset all usage counters and quotas for user {$user->email}");

        return response()->json([
            'message' => "Usage quota reset successfully for {$user->name}.",
            'usage' => $this->quotaService->getUsageSummary($user),
        ]);
    }

    /**
     * Suspend or activate user.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $validated = $request->validate([
            'status' => ['required', 'in:active,suspended,past_due,unverified'],
        ]);

        $oldStatus = $user->status;
        $newStatus = $validated['status'];

        $user->update(['status' => $newStatus]);

        activity()
            ->causedBy($request->user())
            ->performedOn($user)
            ->withProperties(['old_status' => $oldStatus, 'new_status' => $newStatus])
            ->log("Changed user status from {$oldStatus} to {$newStatus}");

        return response()->json([
            'message' => "User status updated to {$newStatus}.",
            'user' => $user,
        ]);
    }

    /**
     * Sign in as user (impersonation), time-limited and logged.
     */
    public function impersonate(Request $request, int $id): JsonResponse
    {
        $admin = $request->user();
        $targetUser = User::findOrFail($id);

        activity()
            ->causedBy($admin)
            ->performedOn($targetUser)
            ->log("Admin {$admin->email} initiated temporary impersonation of user {$targetUser->email}");

        // Create a short-lived impersonation token (valid 2 hours)
        $token = $targetUser->createToken('impersonation', ['*'], now()->addHours(2))->plainTextToken;

        return response()->json([
            'message' => "Impersonating user {$targetUser->name}.",
            'impersonation_token' => $token,
            'user' => [
                'id' => $targetUser->id,
                'name' => $targetUser->name,
                'email' => $targetUser->email,
            ],
        ]);
    }

    /**
     * Add staff note to user.
     */
    public function addNote(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $validated = $request->validate([
            'note' => ['required', 'string', 'max:1000'],
        ]);

        $note = AdminNote::create([
            'admin_id' => $request->user()->id,
            'user_id' => $user->id,
            'note' => $validated['note'],
        ]);

        activity()
            ->causedBy($request->user())
            ->performedOn($user)
            ->log("Added staff note to user {$user->email}");

        return response()->json([
            'message' => 'Staff note added.',
            'note' => $note->load('admin'),
        ], 201);
    }
}
