<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessReactionJob;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\Reaction;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReactionController extends Controller
{
    public function __construct(
        protected QuotaService $quotaService,
        protected StorageService $storageService
    ) {}

    /**
     * Create and queue a new reaction composition.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'source_asset_id' => ['required_without_all:source_clip_id,source_url', 'nullable', 'integer', 'exists:assets,id'],
            'source_clip_id' => ['required_without_all:source_asset_id,source_url', 'nullable', 'integer', 'exists:clips,id'],
            'source_url' => ['required_without_all:source_asset_id,source_clip_id', 'nullable', 'string', 'url'],
            'recording_asset_id' => ['required', 'integer', 'exists:assets,id'],
            'layout' => ['required', 'string', 'in:stacked,bubble,side,split,pip,bubble_horizontal,bubble_landscape,bubble_vertical'],
            'bubble_corner' => ['sometimes', 'string', 'in:bottom_right,bottom_left,top_right,top_left,br,bl,tr,tl'],
            'offset_ms' => ['sometimes', 'integer'],
            'ducking' => ['sometimes', 'boolean'],
            'face_centre' => ['sometimes', 'boolean'],
            'background_removed' => ['sometimes', 'boolean'],
        ]);

        // Map layout aliases (e.g. split -> stacked, pip -> bubble)
        $layout = match ($validated['layout']) {
            'split' => 'stacked',
            'pip', 'bubble_vertical' => 'bubble',
            'bubble_landscape' => 'bubble_horizontal',
            default => $validated['layout'],
        };

        // Map corner aliases (e.g. br -> bottom_right)
        $corner = match ($validated['bubble_corner'] ?? 'bottom_right') {
            'br' => 'bottom_right',
            'bl' => 'bottom_left',
            'tr' => 'top_right',
            'tl' => 'top_left',
            default => $validated['bubble_corner'] ?? 'bottom_right',
        };

        $sourceAsset = null;
        if (! empty($validated['source_clip_id'])) {
            $clip = Clip::with(['asset', 'split.sourceAsset'])->findOrFail($validated['source_clip_id']);
            if ($clip->user_id !== $user->id && ! $user->isAdmin()) {
                return response()->json([
                    'message' => 'Unauthorized source clip.',
                    'code' => 'FORBIDDEN',
                    'errors' => (object) [],
                ], 403);
            }
            $sourceAsset = $clip->asset ?: $clip->split?->sourceAsset;
        } elseif (! empty($validated['source_asset_id'])) {
            $sourceAsset = Asset::findOrFail($validated['source_asset_id']);
        }

        $recordingAsset = Asset::findOrFail($validated['recording_asset_id']);

        if (! $sourceAsset && empty($validated['source_url'])) {
            return response()->json([
                'message' => 'Source video asset not found.',
                'code' => 'ASSET_NOT_FOUND',
                'errors' => (object) [],
            ], 404);
        }

        // Verify assets belong to user or are system assets
        if ($sourceAsset && $sourceAsset->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized source asset.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        if ($recordingAsset->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized reaction recording asset.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        // Calculate minutes to charge based on source video length
        $sourceDuration = (float) ($sourceAsset?->duration ?: 60);
        $minutesNeeded = (int) ceil($sourceDuration / 60);

        if (! $this->quotaService->canProcessMinutes($user, $minutesNeeded)) {
            return response()->json([
                'message' => "Insufficient monthly processing minutes. Requires {$minutesNeeded} minutes.",
                'code' => 'QUOTA_EXCEEDED',
                'errors' => (object) [],
            ], 403);
        }

        // Check premium requirements for background removal
        $backgroundRemoved = (bool) ($validated['background_removed'] ?? false);
        if ($backgroundRemoved && ! $user->isPremium()) {
            return response()->json([
                'message' => 'Background removal is a Premium feature.',
                'code' => 'PLAN_UPGRADE_REQUIRED',
                'errors' => (object) [],
            ], 403);
        }

        $this->quotaService->reserveProcessingMinutes($user, $minutesNeeded);

        $sourceClip = ! empty($validated['source_clip_id'])
            ? Clip::find($validated['source_clip_id'])
            : null;
        $title = $sourceClip?->title ? ('Reaction: '.$sourceClip->title) : 'Reaction Video';
        $title = preg_replace('/\s*#\d+/', '', $title);

        $job = ProcessingJob::create([
            'user_id' => $user->id,
            'type' => 'reaction',
            'queue' => 'ffmpeg-split',
            'status' => 'queued',
            'progress' => 0,
            'stage_label' => 'Queued reaction composition',
            'input' => [
                'title' => $title,
                'layout' => $layout,
                'corner' => $corner,
                'ducking' => (bool) ($validated['ducking'] ?? true),
                'minutes_charged' => $minutesNeeded,
                'source_url' => $validated['source_url'] ?? null,
            ],
        ]);

        $reaction = Reaction::create([
            'user_id' => $user->id,
            'source_clip_id' => $validated['source_clip_id'] ?? null,
            'source_asset_id' => $sourceAsset?->id,
            'recording_asset_id' => $recordingAsset->id,
            'layout' => $layout,
            'bubble_corner' => $corner,
            'offset_ms' => (int) ($validated['offset_ms'] ?? 0),
            'ducking' => (bool) ($validated['ducking'] ?? true),
            'face_centre' => (bool) ($validated['face_centre'] ?? false),
            'background_removed' => $backgroundRemoved,
            'job_id' => $job->id,
        ]);

        ProcessReactionJob::dispatch($job);

        return response()->json([
            'message' => 'Reaction composition queued.',
            'reaction' => $reaction,
            'job' => $job,
        ], 202);
    }

    /**
     * Get reaction composition status and output video URL.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $reaction = Reaction::with(['processingJob', 'outputAsset'])->findOrFail($id);

        if ($reaction->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        $downloadUrl = null;
        if ($reaction->outputAsset instanceof Asset) {
            $downloadUrl = $this->storageService->getStreamUrl($reaction->outputAsset, 120);
        }

        return response()->json([
            'reaction' => $reaction,
            'job' => $reaction->processingJob,
            'video_url' => $downloadUrl,
        ]);
    }

    /**
     * Get signed download URL for finished reaction video.
     */
    public function download(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $reaction = Reaction::with('outputAsset')->findOrFail($id);

        if ($reaction->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        if (! ($reaction->outputAsset instanceof Asset)) {
            return response()->json([
                'message' => 'Reaction video is not ready or has expired.',
                'code' => 'ASSET_NOT_FOUND',
                'errors' => (object) [],
            ], 404);
        }

        $filename = "reaction_{$reaction->id}.mp4";
        $url = $this->storageService->getDownloadUrl($reaction->outputAsset, 120, $filename);

        return response()->json([
            'download_url' => $url,
            'filename' => $filename,
        ]);
    }
}
