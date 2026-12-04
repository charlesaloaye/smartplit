<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\Projects\DispatchSplitPipeline;
use App\Billing\Entitlements;
use App\Billing\UsageMeter;
use App\Exceptions\PlanLimitReachedException;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Asset;
use App\Models\Download;
use App\Models\LiveStream;
use App\Models\Project;
use App\Models\User;
use App\Support\TemporaryUrl;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    /**
     * GET /projects
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $query = Project::where('user_id', $user->id);

        if ($request->filled('type')) {
            $query->where('type', (string) $request->input('type'));
        }

        if ($request->filled('status')) {
            $query->where('status', (string) $request->input('status'));
        }

        if ($request->filled('search') || $request->filled('title')) {
            $term = (string) ($request->input('search') ?: $request->input('title'));
            $query->where('title', 'like', "%{$term}%");
        }

        $query->latest();

        $limit = max(1, min(100, (int) $request->input('limit', 15)));

        $paginator = $query->paginate($limit);

        $paginator->through(fn (Project $p) => $this->transformProject($p));

        return ApiResponse::paginated($paginator);
    }

    /**
     * POST /projects
     */
    public function store(Request $request, DispatchSplitPipeline $dispatcher): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'source' => ['required', 'array'],
            'source.type' => ['required', 'string', 'in:download,upload,live_recording'],
            'source.id' => ['required'],
            'mode' => ['required', 'string', 'in:smart,fixed'],
            'fixed_seconds' => ['required_if:mode,fixed', 'nullable', 'integer', 'in:15,30,45,60,90'],
            'smart' => ['sometimes', 'nullable', 'array'],
            'smart.target_count' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:50'],
            'smart.min_seconds' => ['sometimes', 'nullable', 'integer', 'min:5', 'max:180'],
            'smart.max_seconds' => ['sometimes', 'nullable', 'integer', 'min:10', 'max:300'],
            'options' => ['sometimes', 'nullable', 'array'],
            'options.write_titles' => ['sometimes', 'boolean'],
            'options.vertical' => ['sometimes', 'boolean'],
            'options.captions' => ['sometimes', 'boolean'],
            'options.post_daily' => ['sometimes', 'boolean'],
            'title' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        // Idempotency-Key support
        $idempotencyKey = $request->header('Idempotency-Key');
        if ($idempotencyKey) {
            /** @var Project|null $existing */
            $existing = Project::where('user_id', $user->id)
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing) {
                return ApiResponse::success($this->transformProject($existing), status: 200);
            }
        }

        // Resolve source media details
        $sourceType = $validated['source']['type'];
        $sourceId = (string) $validated['source']['id'];
        $sourceDuration = 60.0;
        $sourcePlatform = 'upload';
        $sourcePath = null;
        $title = $validated['title'] ?? 'Video Split';

        if ($sourceType === 'download') {
            /** @var Download|null $download */
            $download = Download::where('user_id', $user->id)
                ->where(function ($q) use ($sourceId) {
                    $q->where('ulid', $sourceId)
                        ->orWhere('id', is_numeric($sourceId) ? (int) $sourceId : 0);
                })
                ->first();

            if (! $download) {
                return ApiResponse::error('source_not_found', 'Source download not found.', status: 404);
            }

            $sourcePlatform = $download->platform;
            $sourceDuration = (float) ($download->duration ?: 60.0);
            $sourcePath = $download->storage_key;
            if (empty($validated['title']) && $download->title) {
                $title = $download->title;
            }
        } elseif ($sourceType === 'upload') {
            /** @var Asset|null $asset */
            $asset = Asset::where('user_id', $user->id)
                ->where(function ($q) use ($sourceId) {
                    $q->where('id', is_numeric($sourceId) ? (int) $sourceId : 0)
                        ->orWhere('path', $sourceId);
                })
                ->first();

            if ($asset) {
                $sourceDuration = (float) ($asset->duration ?: 60.0);
                $sourcePath = $asset->path;
                if (empty($validated['title']) && $asset->name) {
                    $title = $asset->name;
                }
            }
            $sourcePlatform = 'upload';
        } elseif ($sourceType === 'live_recording') {
            /** @var LiveStream|null $live */
            $live = LiveStream::where('user_id', $user->id)
                ->where(function ($q) use ($sourceId) {
                    $q->where('id', is_numeric($sourceId) ? (int) $sourceId : 0);
                })
                ->first();

            if ($live) {
                $sourceDuration = 120.0;
                $sourcePath = $live->recording_path ?? null;
                $sourcePlatform = 'live';
                if (empty($validated['title']) && $live->title) {
                    $title = $live->title;
                }
            }
        }

        // Check Entitlements: max_source_minutes, processing_minutes, batch limits
        $entitlements = Entitlements::for($user);
        $sourceMinutes = (int) ceil($sourceDuration / 60);

        // 1. Max source minutes limit
        $maxSourceMinutes = (int) $entitlements->limit('max_source_minutes');
        if ($maxSourceMinutes > 0 && $sourceMinutes > $maxSourceMinutes) {
            throw new PlanLimitReachedException(
                message: "Video duration exceeds your plan limit of {$maxSourceMinutes} minutes. Please upgrade.",
                limit: (string) $maxSourceMinutes,
                upgradeUrl: '/billing/upgrade',
                meta: [
                    'metric' => 'max_source_minutes',
                    'limit' => $maxSourceMinutes,
                    'used' => $sourceMinutes,
                    'upgrade_url' => '/billing/upgrade',
                ]
            );
        }

        // 2. Processing minutes limit
        $remainingMinutes = $entitlements->remaining('processing_minutes');
        if ($remainingMinutes < $sourceMinutes) {
            throw new PlanLimitReachedException(
                message: 'You have reached your processing minutes limit for your current plan. Please upgrade to continue.',
                limit: (string) $entitlements->limit('processing_minutes'),
                upgradeUrl: '/billing/upgrade',
                meta: [
                    'metric' => 'processing_minutes',
                    'limit' => $entitlements->limit('processing_minutes'),
                    'used' => $entitlements->used('processing_minutes'),
                    'upgrade_url' => '/billing/upgrade',
                ]
            );
        }

        // 3. Batch limits check if batch requested
        if ($request->boolean('is_batch') && ! $entitlements->allows('batch_split')) {
            throw new PlanLimitReachedException(
                message: 'Batch splitting is a Premium feature. Please upgrade to continue.',
                limit: 'premium',
                upgradeUrl: '/billing/upgrade',
                meta: [
                    'feature' => 'batch_split',
                    'upgrade_url' => '/billing/upgrade',
                ]
            );
        }

        // Flip user.is_new to false on first project creation
        if ($user->is_new) {
            $user->forceFill(['is_new' => false])->save();
        }

        // Create Project
        $project = Project::create([
            'user_id' => $user->id,
            'type' => 'split',
            'title' => $title,
            'source_type' => $sourceType,
            'source_id' => $sourceId,
            'source_platform' => $sourcePlatform,
            'source_path' => $sourcePath,
            'source_duration_seconds' => $sourceDuration,
            'status' => 'working',
            'progress' => 0,
            'stage' => 'preparing',
            'settings' => [
                'mode' => $validated['mode'],
                'fixed_seconds' => $validated['fixed_seconds'] ?? null,
                'smart' => $validated['smart'] ?? ['min_seconds' => 15, 'max_seconds' => 90],
                'options' => [
                    'write_titles' => (bool) ($validated['options']['write_titles'] ?? false),
                    'vertical' => (bool) ($validated['options']['vertical'] ?? true),
                    'captions' => (bool) ($validated['options']['captions'] ?? false),
                    'post_daily' => (bool) ($validated['options']['post_daily'] ?? false),
                ],
            ],
            'idempotency_key' => $idempotencyKey,
        ]);

        // Reserve processing usage linked to project ULID
        UsageMeter::reserve(
            user: $user,
            metric: 'processing_seconds',
            amount: (float) ($sourceMinutes * 60),
            referenceId: $project->ulid,
            projectId: $project->id
        );

        // Dispatch pipeline
        $dispatcher->execute($project);

        return ApiResponse::success($this->transformProject($project), status: 201);
    }

    /**
     * GET /projects/{id}
     */
    public function show(Request $request, string $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Project|null $project */
        $project = Project::where(function ($q) use ($id) {
            $q->where('ulid', $id)
                ->orWhere('id', is_numeric($id) ? (int) $id : 0);
        })->first();

        if (! $project) {
            return ApiResponse::error('not_found', 'Project not found.', status: 404);
        }

        if ($project->user_id !== $user->id && ! $user->isAdmin()) {
            return ApiResponse::error('forbidden', 'You do not have permission to access this project.', status: 403);
        }

        $project->load(['clips', 'transcript']);

        return ApiResponse::success($this->transformProject($project, includeClips: true));
    }

    /**
     * DELETE /projects/{id}
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Project|null $project */
        $project = Project::where(function ($q) use ($id) {
            $q->where('ulid', $id)
                ->orWhere('id', is_numeric($id) ? (int) $id : 0);
        })->first();

        if (! $project) {
            return ApiResponse::error('not_found', 'Project not found.', status: 404);
        }

        if ($project->user_id !== $user->id && ! $user->isAdmin()) {
            return ApiResponse::error('forbidden', 'You do not have permission to delete this project.', status: 403);
        }

        $project->clips()->delete();
        $project->delete();

        return ApiResponse::success(['message' => 'Project deleted successfully.']);
    }

    /**
     * Transform Project model to standard API contract envelope.
     *
     * @return array<string, mixed>
     */
    protected function transformProject(Project $project, bool $includeClips = false): array
    {
        $thumbnailUrl = null;
        if ($project->thumbnail_key) {
            $thumbnailUrl = TemporaryUrl::for($project->thumbnail_key, 30);
        }

        $data = [
            'id' => $project->getPublicId(),
            'type' => $project->type,
            'title' => $project->title,
            'source_type' => $project->source_type,
            'source_id' => $project->source_id,
            'source_platform' => $project->source_platform,
            'status' => $project->status,
            'progress' => $project->progress,
            'stage' => $project->stage,
            'clip_count' => $project->clip_count,
            'posted_count' => $project->posted_count,
            'thumbnail_url' => $thumbnailUrl,
            'settings' => $project->settings,
            'error_message' => $project->error_message,
            'created_at' => $project->created_at?->toIso8601String(),
            'updated_at' => $project->updated_at?->toIso8601String(),
        ];

        if ($includeClips && $project->relationLoaded('clips')) {
            $clipController = app(ClipController::class);
            $data['clips'] = $project->clips->map(fn ($c) => $clipController->transformClip($c))->values()->all();
        }

        return $data;
    }
}
