<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessMediaDownloadJob;
use App\Models\Asset;
use App\Models\MediaSource;
use App\Models\ProcessingJob;
use App\Services\Media\MediaExtractorInterface;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class MediaController extends Controller
{
    public function __construct(
        protected MediaExtractorInterface $extractor,
        protected QuotaService $quotaService,
        protected StorageService $storageService
    ) {}

    /**
     * Inspect a social link and return normalized formats.
     * Rate limited to 30 requests per minute.
     */
    public function inspect(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'url' => ['required', 'string', 'url'],
        ]);

        $url = trim($validated['url']);
        $inspection = $this->extractor->inspect($url);

        // Record or update MediaSource for the user
        $user = $request->user();
        if ($user) {
            MediaSource::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'url' => $url,
                ],
                [
                    'platform' => $inspection['platform'],
                    'external_id' => $inspection['external_id'],
                    'title' => $inspection['title'],
                    'author' => $inspection['author'],
                    'duration' => $inspection['duration'],
                    'width' => $inspection['width'],
                    'height' => $inspection['height'],
                    'fps' => $inspection['fps'],
                    'thumbnail_path' => $inspection['thumbnail_url'],
                    'raw_formats' => $inspection['formats'],
                    'inspected_at' => now(),
                ]
            );
        }

        return response()->json([
            'platform' => $inspection['platform'],
            'title' => $inspection['title'],
            'author' => $inspection['author'],
            'duration' => $inspection['duration'],
            'duration_formatted' => $this->formatDuration($inspection['duration']),
            'resolution' => $inspection['width'] && $inspection['height'] ? "{$inspection['width']} × {$inspection['height']}" : null,
            'fps' => $inspection['fps'],
            'thumbnail_url' => $inspection['thumbnail_url'],
            'has_watermark_free' => $inspection['has_watermark_free'],
            'formats' => $inspection['formats'],
        ]);
    }

    /**
     * Queue a download job for an inspected media URL.
     */
    public function download(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'url' => ['required', 'string', 'url'],
            'format_id' => ['nullable', 'string'],
            'title' => ['nullable', 'string', 'max:255'],
        ]);

        $user = $request->user();

        // Enforce daily download quota
        if (! $this->quotaService->canDownload($user)) {
            $plan = $user->plan;
            $limit = $plan ? $plan->downloads_per_day : 5;

            return response()->json([
                'message' => "You have reached your daily download limit of {$limit} downloads on your current plan. Upgrade to Premium for higher limits.",
                'code' => 'QUOTA_EXCEEDED',
                'errors' => [
                    'quota' => ["Daily limit of {$limit} downloads reached."],
                ],
            ], 403);
        }

        $title = $validated['title'] ?? null;
        if (! $title) {
            $title = MediaSource::where('user_id', $user->id)
                ->where('url', $validated['url'])
                ->value('title');
        }

        $job = ProcessingJob::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $user->id,
            'type' => 'download',
            'queue' => 'downloads',
            'status' => 'queued',
            'progress' => 0,
            'stage_label' => 'Queued for download',
            'input' => [
                'url' => $validated['url'],
                'format_id' => $validated['format_id'] ?? '720p',
                'title' => $title,
            ],
        ]);

        ProcessMediaDownloadJob::dispatch($job);

        return response()->json([
            'message' => 'Download queued successfully.',
            'job' => [
                'id' => $job->id,
                'uuid' => $job->uuid,
                'status' => $job->status,
                'progress' => $job->progress,
                'stage_label' => $job->stage_label,
            ],
        ], 202);
    }

    /**
     * Get recent inspected sources and downloaded assets.
     */
    public function recent(Request $request): JsonResponse
    {
        $user = $request->user();

        $recentSources = MediaSource::where('user_id', $user->id)
            ->latest('inspected_at')
            ->limit(10)
            ->get();

        $recentAssets = $user->assets()
            ->whereIn('kind', ['download', 'upload'])
            ->latest()
            ->limit(10)
            ->get()
            ->map(function (Asset $asset) {
                $filename = ($asset->title ? Str::slug($asset->title) : basename($asset->path));
                if (! str_ends_with(strtolower($filename), '.mp4') && ! str_ends_with(strtolower($filename), '.mp3')) {
                    $filename .= ($asset->mime === 'audio/mpeg' ? '.mp3' : '.mp4');
                }

                return [
                    'id' => $asset->id,
                    'uuid' => $asset->uuid,
                    'kind' => $asset->kind,
                    'title' => $asset->title ?: basename($asset->path),
                    'duration' => $asset->duration,
                    'duration_formatted' => $asset->duration ? sprintf('%02d:%02d', (int) floor($asset->duration / 60), (int) floor(fmod($asset->duration, 60))) : '00:00',
                    'size_bytes' => $asset->size_bytes,
                    'size_human' => round($asset->size_bytes / (1024 * 1024), 1).' MB',
                    'thumbnail_url' => route('api.assets.thumbnail', ['uuid' => $asset->uuid], false),
                    'download_url' => $this->storageService->getDownloadUrl($asset, 180, $filename),
                    'stream_url' => $this->storageService->getStreamUrl($asset, 180),
                    'created_at' => $asset->created_at,
                ];
            });

        return response()->json([
            'recent_sources' => $recentSources,
            'recent_downloads' => $recentAssets,
        ]);
    }

    protected function formatDuration(float $seconds): string
    {
        $mins = floor($seconds / 60);
        $secs = floor($seconds % 60);

        return sprintf('%02d:%02d', $mins, $secs);
    }
}
