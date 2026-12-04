<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\Report;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminReportsController extends Controller
{
    /**
     * List copyright and abuse reports.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Report::with('handler')->latest();

        if ($request->filled('type') && in_array($request->query('type'), ['copyright', 'abuse'])) {
            $query->where('type', $request->query('type'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $reports = $query->paginate(20);

        $counts = [
            'total' => Report::count(),
            'open' => Report::whereIn('status', ['new', 'in_review'])->count(),
            'copyright' => Report::where('type', 'copyright')->whereIn('status', ['new', 'in_review'])->count(),
            'abuse' => Report::where('type', 'abuse')->whereIn('status', ['new', 'in_review'])->count(),
            'resolved' => Report::where('status', 'resolved')->count(),
        ];

        return response()->json([
            'counts' => $counts,
            'reports' => $reports,
        ]);
    }

    /**
     * Show a single report.
     */
    public function show(int $id): JsonResponse
    {
        $report = Report::with('handler')->findOrFail($id);

        return response()->json([
            'report' => $report,
        ]);
    }

    /**
     * Update/moderate a report.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $report = Report::findOrFail($id);
        $user = $request->user();

        $validated = $request->validate([
            'status' => 'required|string|in:new,in_review,resolved,rejected',
            'decision' => 'nullable|string|max:2000',
            'take_action' => 'nullable|string|in:none,remove_asset,ban_user',
        ]);

        $report->status = $validated['status'];
        if (isset($validated['decision'])) {
            $report->decision = $validated['decision'];
        }
        $report->handled_by = $user?->id;

        if (in_array($validated['status'], ['resolved', 'rejected'])) {
            $report->resolved_at = now();
        }

        // Apply moderation action if specified
        $actionTaken = null;
        if (! empty($validated['take_action']) && $validated['take_action'] !== 'none') {
            if ($validated['take_action'] === 'ban_user') {
                // If url_or_user has user_id or email
                if (preg_match('/user_id:(\d+)/', $report->url_or_user, $matches)) {
                    $targetUser = User::find((int) $matches[1]);
                    if ($targetUser) {
                        $targetUser->status = 'suspended';
                        $targetUser->tokens()->delete();
                        $targetUser->save();
                        $actionTaken = "User #{$targetUser->id} suspended.";
                    }
                }
            } elseif ($validated['take_action'] === 'remove_asset') {
                if (preg_match('/asset_id:(\d+)/', $report->url_or_user, $matches)) {
                    $asset = Asset::find((int) $matches[1]);
                    if ($asset) {
                        $asset->delete();
                        $actionTaken = "Asset #{$asset->id} deleted.";
                    }
                }
            }
        }

        $report->save();

        return response()->json([
            'report' => $report->fresh()->load('handler'),
            'action_taken' => $actionTaken,
            'message' => 'Report updated successfully.',
        ]);
    }
}
