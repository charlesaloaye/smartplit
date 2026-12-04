<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Clip;
use App\Services\AI\AiVoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AiVoiceController extends Controller
{
    public function __construct(
        protected AiVoiceService $voiceService
    ) {}

    /**
     * Get the human-like voice catalog, styles, vocal tags, and recent voiceovers.
     */
    public function catalog(Request $request): JsonResponse
    {
        return response()->json($this->voiceService->getCatalog($request->user()));
    }

    /**
     * Rewrite a written script into natural spoken creator delivery with breaths, pauses, and vocal bursts.
     */
    public function humanize(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'max:2500'],
            'style' => ['sometimes', 'string', 'max:64'],
        ]);

        try {
            $result = $this->voiceService->humanizeScript(
                $request->user(),
                $validated['text'],
                $validated['style'] ?? 'conversational'
            );

            return response()->json([
                'message' => 'Script humanized with natural breaths, pauses, and vocal inflection.',
                ...$result,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'AI_VOICE_PRO_REQUIRED',
                'errors' => (object) [],
            ], 403);
        }
    }

    /**
     * Design a custom voice persona from a natural-language description (Gemini 3.8 Flash TTS Voice Design).
     */
    public function designVoice(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:80'],
            'gender' => ['required', 'string', 'in:female,male,neutral'],
            'language_code' => ['sometimes', 'string', 'max:16'],
            'prompt' => ['required', 'string', 'min:10', 'max:500'],
        ]);

        try {
            $voice = $this->voiceService->designVoice($request->user(), $validated);

            return response()->json([
                'message' => "Custom voice persona \"{$validated['display_name']}\" created.",
                'voice' => $voice,
            ], 201);
        } catch (Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'AI_VOICE_DESIGN_FAILED',
                'errors' => (object) [],
            ], 403);
        }
    }

    /**
     * Synthesize human-like speech audio (and optional reaction studio video take).
     */
    public function synthesize(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'max:2500'],
            'voice' => ['sometimes', 'string', 'max:120'],
            'style' => ['sometimes', 'string', 'max:64'],
            'custom_style' => ['sometimes', 'nullable', 'string', 'max:300'],
            'humanize' => ['sometimes', 'boolean'],
            'for_reaction' => ['sometimes', 'boolean'],
            'title' => ['sometimes', 'nullable', 'string', 'max:150'],
        ]);

        try {
            $result = $this->voiceService->synthesize($request->user(), $validated);

            return response()->json([
                'message' => 'Human-like voiceover synthesized.',
                ...$result,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'AI_VOICE_SYNTHESIS_FAILED',
                'errors' => (object) [],
            ], 403);
        }
    }

    /**
     * Mix a synthesized or existing human voiceover directly into a Clip with studio audio ducking.
     */
    public function applyToClip(Request $request, int $id): JsonResponse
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
            'voiceover_asset_id' => ['required_without:text', 'nullable', 'integer', 'exists:assets,id'],
            'text' => ['required_without:voiceover_asset_id', 'nullable', 'string', 'max:2500'],
            'voice' => ['sometimes', 'string', 'max:120'],
            'style' => ['sometimes', 'string', 'max:64'],
            'humanize' => ['sometimes', 'boolean'],
            'offset_sec' => ['sometimes', 'numeric', 'min:0', 'max:600'],
            'ducking' => ['sometimes', 'boolean'],
            'voice_volume' => ['sometimes', 'numeric', 'min:0.2', 'max:2.5'],
            'original_volume' => ['sometimes', 'numeric', 'min:0', 'max:2.0'],
        ]);

        try {
            $result = $this->voiceService->applyToClip($clip, $user, $validated);

            return response()->json([
                'message' => 'Human voiceover mixed into clip with audio ducking.',
                ...$result,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'CLIP_VOICEOVER_FAILED',
                'errors' => (object) [],
            ], 403);
        }
    }
}
