<?php

namespace App\Http\Controllers\Api;

use App\Actions\Clips\QueueClipRecut;
use App\Actions\Clips\ResolveClipUrls;
use App\Actions\Clips\StoreClipThumbnail;
use App\Actions\Jobs\CancelProcessingJob;
use App\Actions\Jobs\ResolveJobLinks;
use App\Actions\Jobs\RetryProcessingJob;
use App\Actions\Splits\BuildClipsZip;
use App\Actions\Splits\StartSplit;
use App\Http\Controllers\Controller;
use App\Http\Requests\Splits\StoreSplitRequest;
use App\Http\Requests\Splits\UpdateClipRequest;
use App\Http\Resources\ClipResource;
use App\Http\Resources\ProcessingJobResource;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\ProcessingJob;
use App\Models\Split;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SplitController extends Controller
{
    public function __construct(
        protected QuotaService $quotaService,
        protected StorageService $storage
    ) {}

    /**
     * Start a new split or smart highlights job.
     */
    public function createSplit(StoreSplitRequest $request, StartSplit $startSplit): JsonResponse
    {
        $validated = $request->validated();
        $sourceAsset = Asset::findOrFail($validated['source_asset_id']);

        ['job' => $job, 'split' => $split] = $startSplit->execute($request->user(), $sourceAsset, $validated);

        return response()->json([
            'message' => 'Video processing job started.',
            'job' => $job->only(['id', 'uuid', 'type', 'queue', 'status', 'progress', 'stage_label']),
            'split' => $split,
        ], 202);
    }

    /**
     * List user jobs with filtering matching frontend JobsPage.
     */
    public function listJobs(Request $request): JsonResponse
    {
        $user = $request->user();
        $statuses = [
            'processing' => ['queued', 'running'],
            'completed' => ['completed'],
            'failed' => ['failed'],
        ];

        $filter = $statuses[$request->query('status', 'all')] ?? null;

        $jobs = ProcessingJob::where('user_id', $user->id)
            ->when($filter, fn ($q) => $q->whereIn('status', $filter))
            ->with('split')
            ->latest()
            ->limit(50)
            ->get();

        $statusCounts = ProcessingJob::where('user_id', $user->id)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json([
            'counts' => [
                'all' => (int) $statusCounts->sum(),
                'processing' => (int) $statusCounts->only($statuses['processing'])->sum(),
                'completed' => (int) ($statusCounts['completed'] ?? 0),
                'failed' => (int) ($statusCounts['failed'] ?? 0),
            ],
            'usage' => $this->quotaService->getUsageSummary($user),
            'jobs' => ProcessingJobResource::collection($jobs)->resolve($request),
        ]);
    }

    /**
     * Get single job details.
     */
    public function getJob(string $uuid, ResolveJobLinks $resolveLinks): JsonResponse
    {
        $job = ProcessingJob::where('uuid', $uuid)->firstOrFail();
        Gate::authorize('view', $job);

        $name = (new ProcessingJobResource($job))->resolve()['name'];

        return response()->json([
            'job' => [...$job->toArray(), ...$resolveLinks->execute($job, $name)],
            'split' => $job->split?->load('clips'),
        ]);
    }

    /**
     * Retry a failed job.
     */
    public function retryJob(string $uuid, RetryProcessingJob $retry): JsonResponse
    {
        $job = ProcessingJob::where('uuid', $uuid)->firstOrFail();
        Gate::authorize('update', $job);

        if (! $retry->execute($job)) {
            return response()->json([
                'message' => 'Only failed or cancelled jobs can be retried.',
                'code' => 'JOB_NOT_RETRYABLE',
                'errors' => (object) [],
            ], 409);
        }

        return response()->json([
            'message' => 'Job queued for retry.',
            'job' => $job,
        ]);
    }

    /**
     * Cancel a queued or running job.
     */
    public function cancelJob(string $uuid, CancelProcessingJob $cancel): JsonResponse
    {
        $job = ProcessingJob::where('uuid', $uuid)->firstOrFail();
        Gate::authorize('update', $job);

        if (! $cancel->execute($job)) {
            return response()->json([
                'message' => 'Only queued or running jobs can be cancelled.',
                'code' => 'JOB_NOT_CANCELLABLE',
                'errors' => (object) [],
            ], 409);
        }

        return response()->json([
            'message' => 'Job cancelled successfully.',
        ]);
    }

    /**
     * Remove the signed-in user's own files older than the given number of days.
     */
    public function cleanupFiles(Request $request): JsonResponse
    {
        $days = (int) str_replace('d', '', (string) ($request->input('days') ?? $request->query('older_than', '7')));
        if ($days <= 0) {
            $days = 7;
        }

        $count = $this->storage->cleanupExpired($days, $request->user());

        return response()->json([
            'message' => "Cleaned up {$count} files older than {$days} days.",
            'deleted_count' => $count,
        ]);
    }

    /**
     * Get clips for a split.
     */
    public function getSplitClips(Request $request, int $id): JsonResponse
    {
        $split = Split::with(['clips.asset', 'clips.thumbnailAsset', 'sourceAsset'])->findOrFail($id);
        Gate::authorize('view', $split);

        $sourceDuration = $split->sourceAsset instanceof Asset ? (float) $split->sourceAsset->duration : 0.0;

        return response()->json([
            'split' => $split->makeHidden('sourceAsset'),
            'source_duration_ms' => $sourceDuration > 0 ? (int) round($sourceDuration * 1000) : null,
            'clips' => ClipResource::collection($split->clips)->resolve($request),
        ]);
    }

    /**
     * Update clip fields (title, selected, trim).
     */
    public function updateClip(UpdateClipRequest $request, int $id, StoreClipThumbnail $storeThumbnail, QueueClipRecut $queueRecut, ResolveClipUrls $resolveUrls): JsonResponse
    {
        $clip = Clip::findOrFail($id);
        Gate::authorize('update', $clip);

        $validated = $request->validated();

        if (! empty($validated['thumbnail_data'])) {
            $storeThumbnail->execute($request->user(), $clip, $validated['thumbnail_data']);
        }

        $clip->update(Arr::except($validated, ['thumbnail_data']));

        if ($clip->wasChanged(['start_ms', 'end_ms'])) {
            $queueRecut->execute($clip);
        }

        $clip->load(['asset', 'thumbnailAsset']);

        return response()->json([
            'message' => 'Clip updated successfully.',
            'clip' => [
                ...$clip->toArray(),
                'thumbnail_url' => $resolveUrls->thumbnailUrl($clip),
                'video_url' => $resolveUrls->videoUrl($clip),
            ],
        ]);
    }

    /**
     * Get signed download URL for clip video asset.
     */
    public function downloadClip(int $id): JsonResponse
    {
        $clip = Clip::with('asset')->findOrFail($id);
        Gate::authorize('view', $clip);

        if (! ($clip->asset instanceof Asset)) {
            return response()->json([
                'message' => 'Clip media asset not found or expired.',
                'code' => 'ASSET_NOT_FOUND',
                'errors' => (object) [],
            ], 404);
        }

        $filename = $clip->title ? (Str::slug($clip->title) ?: "clip_{$clip->index}").'.mp4' : "clip_{$clip->index}.mp4";

        return response()->json([
            'download_url' => $this->storage->getDownloadUrl($clip->asset, 120, $filename),
            'filename' => $filename,
        ]);
    }

    /**
     * Get signed download URL for multiple or all clips as a ZIP archive.
     */
    public function getZipDownloadUrl(Request $request, int $id): JsonResponse
    {
        $split = Split::findOrFail($id);
        Gate::authorize('view', $split);

        $clipIdsParam = $request->query('clip_ids') ?? $request->input('clip_ids');
        $params = ['id' => $split->id];
        if (is_array($clipIdsParam)) {
            $params['clip_ids'] = implode(',', $clipIdsParam);
        } elseif (is_string($clipIdsParam) && trim($clipIdsParam) !== '') {
            $params['clip_ids'] = $clipIdsParam;
        }

        return response()->json([
            'download_url' => URL::temporarySignedRoute('api.splits.download_zip', now()->addMinutes(120), $params, false),
            'filename' => $this->zipFileName($split),
        ]);
    }

    /**
     * Download multiple or all clips for a split as a single ZIP archive.
     */
    public function downloadZip(Request $request, int $id, BuildClipsZip $buildZip): JsonResponse|BinaryFileResponse
    {
        $user = $request->user();
        $isSigned = $request->hasValidRelativeSignatureWhileIgnoring(['clip_ids'])
            || $request->hasValidSignatureWhileIgnoring(['clip_ids']);

        if (! $user && ! $isSigned) {
            return response()->json([
                'message' => 'Unauthorized or link expired.',
                'code' => 'UNAUTHORIZED',
                'errors' => (object) [],
            ], 401);
        }

        $split = Split::with(['clips.asset'])->findOrFail($id);

        if ($user) {
            Gate::forUser($user)->authorize('view', $split);
        }

        $clipIdsParam = $request->query('clip_ids');
        $clipIds = is_string($clipIdsParam) && trim($clipIdsParam) !== ''
            ? array_filter(array_map('intval', explode(',', $clipIdsParam)))
            : [];

        $clips = empty($clipIds) ? $split->clips : $split->clips->whereIn('id', $clipIds);

        if ($clips->isEmpty()) {
            return response()->json([
                'message' => 'No clips found to download.',
                'code' => 'NO_CLIPS',
                'errors' => (object) [],
            ], 404);
        }

        try {
            $zipPath = $buildZip->execute($clips);
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'Could not create zip archive.',
                'code' => 'ZIP_FAILED',
                'errors' => (object) [],
            ], 500);
        }

        if ($zipPath === null) {
            return response()->json([
                'message' => 'Clip video files could not be found or have expired.',
                'code' => 'FILES_NOT_FOUND',
                'errors' => (object) [],
            ], 404);
        }

        $zipFileName = $this->zipFileName($split);

        return response()->download($zipPath, $zipFileName, [
            'Content-Type' => 'application/zip',
            'Content-Disposition' => 'attachment; filename="'.$zipFileName.'"',
        ])->deleteFileAfterSend(true);
    }

    /**
     * Get a single clip by ID.
     */
    public function getClip(Request $request, int $id): JsonResponse
    {
        $clip = Clip::with(['asset', 'thumbnailAsset', 'split'])->findOrFail($id);
        Gate::authorize('view', $clip);

        return response()->json([
            'clip' => (new ClipResource($clip))->resolve($request),
        ]);
    }

    /**
     * Get all clips belonging to the authenticated user.
     */
    public function getAllClips(Request $request): JsonResponse
    {
        $clips = Clip::where('user_id', $request->user()->id)
            ->with(['asset', 'thumbnailAsset', 'split'])
            ->latest('id')
            ->take(60)
            ->get();

        return response()->json([
            'clips' => ClipResource::collection($clips)->resolve($request),
        ]);
    }

    protected function zipFileName(Split $split): string
    {
        $baseTitle = $split->sourceAsset?->title ?: $split->title ?: "split_{$split->id}";
        $clean = preg_replace('/\.(mp4|mov|avi|mkv|webm)$/i', '', trim($baseTitle));

        return Str::slug($clean ?: "split_{$split->id}").'_clips.zip';
    }
}
