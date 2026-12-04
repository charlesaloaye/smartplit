<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AutoPostRule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AutoPostRuleController extends Controller
{
    /**
     * Get user's auto-post configuration.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $rule = AutoPostRule::firstOrCreate(
            ['user_id' => $user->id],
            [
                'enabled' => false,
                'accounts' => ['tiktok', 'instagram', 'youtube'],
                'pace' => 'one_a_day',
                'time_local' => '18:00',
                'timezone' => 'UTC',
                'require_approval' => true,
                'only_selected' => true,
            ]
        );

        return response()->json([
            'rule' => $rule,
        ]);
    }

    /**
     * Update auto-post rule.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'enabled' => ['sometimes', 'boolean'],
            'accounts' => ['sometimes', 'array'],
            'pace' => ['sometimes', 'string', 'in:one_a_day,two_a_day,all_at_once'],
            'time_local' => ['sometimes', 'string'],
            'timezone' => ['sometimes', 'string'],
            'require_approval' => ['sometimes', 'boolean'],
            'only_selected' => ['sometimes', 'boolean'],
        ]);

        $rule = AutoPostRule::updateOrCreate(
            ['user_id' => $user->id],
            $validated
        );

        return response()->json([
            'message' => 'Auto-post rule updated successfully.',
            'rule' => $rule,
        ]);
    }
}
