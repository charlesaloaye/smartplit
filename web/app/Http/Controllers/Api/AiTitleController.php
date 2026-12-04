<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateAiTitlesJob;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Services\AI\AiTitleService;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiTitleController extends Controller
{
    public function __construct(
        protected AiTitleService $aiTitleService,
        protected QuotaService $quotaService
    ) {}

    /**
     * Generate catchy AI title and virality recommendations for a single clip.
     */
    public function generateForClip(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $clip = Clip::findOrFail($id);

        if ($clip->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        $validated = $request->validate([
            'style' => ['sometimes', 'string', 'in:curiosity,direct,faith,shock'],
            'topic' => ['sometimes', 'string', 'max:255'],
            'custom_prompt' => ['sometimes', 'string', 'max:500'],
        ]);

        try {
            $result = $this->aiTitleService->generateForClip($clip, $user, $validated);

            return response()->json([
                'message' => 'AI titles generated successfully.',
                'clip' => $clip->fresh(),
                'ai' => $result,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'AI_QUOTA_OR_GENERATION_FAILED',
                'errors' => (object) [],
            ], 403);
        }
    }

    /**
     * Queue batch AI title generation for all clips in a split.
     */
    public function batchForSplit(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $split = Split::with('clips')->findOrFail($id);

        if ($split->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        $clipIds = $split->clips->pluck('id')->all();
        if (empty($clipIds)) {
            return response()->json([
                'message' => 'No clips found in this split.',
                'code' => 'NO_CLIPS_FOUND',
                'errors' => (object) [],
            ], 400);
        }

        $count = count($clipIds);
        if (! $this->quotaService->canUseAiMinutes($user, $count)) {
            return response()->json([
                'message' => 'AI title generation is exclusive to SmartSplit Pro. Upgrade to get 120 AI minutes.',
                'code' => 'QUOTA_EXCEEDED',
                'errors' => (object) [],
            ], 403);
        }

        $style = $request->input('style', 'curiosity');

        $job = ProcessingJob::create([
            'user_id' => $user->id,
            'type' => 'ai_titles',
            'queue' => 'ai-titles',
            'status' => 'queued',
            'progress' => 0,
            'stage_label' => "Queued AI title generation for {$count} clips",
            'input' => [
                'split_id' => $split->id,
                'clip_ids' => $clipIds,
                'style' => $style,
            ],
        ]);

        GenerateAiTitlesJob::dispatch($job);

        return response()->json([
            'message' => "AI title generation job queued for {$count} clips.",
            'job' => $job,
        ], 202);
    }
}
