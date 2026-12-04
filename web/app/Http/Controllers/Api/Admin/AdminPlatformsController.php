<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPlatformsController extends Controller
{
    /**
     * List all platform settings and switches.
     */
    public function index(): JsonResponse
    {
        $platforms = PlatformSetting::all();

        return response()->json([
            'platforms' => $platforms,
        ]);
    }

    /**
     * Update platform switches (downloads_enabled, posting_enabled, live_enabled, notes).
     */
    public function update(Request $request, string $platform): JsonResponse
    {
        $setting = PlatformSetting::where('platform', $platform)->firstOrFail();

        $validated = $request->validate([
            'downloads_enabled' => ['sometimes', 'boolean'],
            'posting_enabled' => ['sometimes', 'boolean'],
            'live_enabled' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $setting->update($validated);

        activity()
            ->causedBy($request->user())
            ->performedOn($setting)
            ->withProperties($validated)
            ->log("Updated platform settings for {$platform}");

        return response()->json([
            'message' => "Platform settings for {$platform} updated.",
            'platform' => $setting,
        ]);
    }
}
