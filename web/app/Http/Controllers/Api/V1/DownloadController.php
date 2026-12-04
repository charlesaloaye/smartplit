<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Jobs\Downloads\DownloadMedia;
use App\Links\PlatformDetector;
use App\Models\Download;
use App\Models\User;
use App\Support\TemporaryUrl;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DownloadController extends Controller
{
    /**
     * POST /downloads
     */
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'url' => ['required', 'string'],
            'format_id' => ['sometimes', 'nullable', 'string'],
            'save_to_library' => ['sometimes', 'boolean'],
        ]);

        $idempotencyKey = $request->header('Idempotency-Key');
        if ($idempotencyKey) {
            /** @var Download|null $existing */
            $existing = Download::where('user_id', $user->id)
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing) {
                return ApiResponse::success($this->transformDownload($existing));
            }
        }

        $platform = PlatformDetector::detect($validated['url']);
        $platformId = $platform ? $platform->id : 'unknown';
        $canonicalUrl = $platform ? $platform->canonicalUrl : $validated['url'];

        $download = Download::create([
            'user_id' => $user->id,
            'platform' => $platformId,
            'source_url' => $validated['url'],
            'canonical_url' => $canonicalUrl,
            'status' => 'queued',
            'progress' => 0,
            'format' => $validated['format_id'] ?? '1080',
            'save_to_library' => $validated['save_to_library'] ?? true,
            'idempotency_key' => $idempotencyKey,
        ]);

        DownloadMedia::dispatch($download);

        return ApiResponse::success($this->transformDownload($download), status: 201);
    }

    /**
     * GET /downloads
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $downloads = Download::where('user_id', $user->id)
            ->latest()
            ->paginate(20);

        $downloads->through(fn (Download $d) => $this->transformDownload($d));

        return ApiResponse::paginated($downloads);
    }

    /**
     * GET /downloads/{id}
     */
    public function show(Request $request, string $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Download|null $download */
        $download = Download::where('user_id', $user->id)
            ->where(function ($q) use ($id) {
                $q->where('ulid', $id)
                    ->orWhere('id', is_numeric($id) ? (int) $id : 0);
            })
            ->first();

        if (! $download) {
            return ApiResponse::error('not_found', 'Download not found.', status: 404);
        }

        return ApiResponse::success($this->transformDownload($download));
    }

    /**
     * DELETE /downloads/{id}
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Download|null $download */
        $download = Download::where('user_id', $user->id)
            ->where(function ($q) use ($id) {
                $q->where('ulid', $id)
                    ->orWhere('id', is_numeric($id) ? (int) $id : 0);
            })
            ->first();

        if (! $download) {
            return ApiResponse::error('not_found', 'Download not found.', status: 404);
        }

        $download->delete();

        return ApiResponse::success(['message' => 'Download removed successfully.']);
    }

    /**
     * Format download response with signed 30-minute URL when ready.
     *
     * @return array<string, mixed>
     */
    protected function transformDownload(Download $download): array
    {
        $fileUrl = null;
        if ($download->isReady() && $download->storage_key) {
            $fileUrl = TemporaryUrl::for($download->storage_key, 30);
        }

        return [
            'id' => $download->getPublicId(),
            'platform' => $download->platform,
            'source_url' => $download->source_url,
            'canonical_url' => $download->canonical_url,
            'title' => $download->title,
            'author' => $download->author,
            'thumbnail_url' => $download->thumbnail_url,
            'status' => $download->status,
            'progress' => $download->progress,
            'format' => $download->format,
            'size_bytes' => $download->size_bytes,
            'duration' => $download->duration,
            'storage_key' => $download->storage_key,
            'file_url' => $fileUrl,
            'error_reason' => $download->error_reason,
            'created_at' => $download->created_at?->toIso8601String(),
        ];
    }
}
