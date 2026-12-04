<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Clip;
use App\Models\ScheduledPost;
use App\Services\Social\PublisherService;
use App\Services\Social\SocialAccountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublishController extends Controller
{
    public function __construct(
        protected PublisherService $publisherService,
        protected SocialAccountService $socialAccountService
    ) {}

    /**
     * Get available accounts for the Publish page.
     */
    public function accounts(Request $request): JsonResponse
    {
        $user = $request->user();
        $connections = $this->socialAccountService->getConnectionsList($user);

        return response()->json([
            'platforms' => $connections,
        ]);
    }

    /**
     * Publish or schedule clips.
     */
    public function publish(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'clip_ids' => ['required', 'array', 'min:1'],
            // Numeric ids (web app) or public ids (v1 API and mobile app).
            'clip_ids.*' => ['required', 'alpha_num'],
            'platforms' => ['required', 'array', 'min:1'],
            'platforms.*' => ['string'],
            'when' => ['required', 'string', 'in:now,spread,later'],
            'custom_scheduled_at' => ['sometimes', 'nullable', 'date', 'after:now'],
        ]);

        $clipIds = Clip::where('user_id', $user->id)
            ->where(fn ($q) => $q->whereIn('id', array_filter($validated['clip_ids'], 'is_numeric'))
                ->orWhereIn('ulid', $validated['clip_ids']))
            ->pluck('id')
            ->all();

        try {
            $result = $this->publisherService->scheduleBatch(
                user: $user,
                clipIds: $clipIds,
                platformKeys: $validated['platforms'],
                when: $validated['when'],
                options: [
                    'custom_scheduled_at' => $validated['custom_scheduled_at'] ?? null,
                ]
            );

            $message = $validated['when'] === 'now'
                ? "Publishing {$result['post_count']} posts now."
                : "Scheduled {$result['post_count']} posts successfully.";

            return response()->json([
                'message' => $message,
                'batch_id' => $result['batch_id'],
                'post_count' => $result['post_count'],
                'posts' => $result['posts'],
            ], 201);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'PUBLISH_FAILED',
                'errors' => (object) [],
            ], 400);
        }
    }

    /**
     * List scheduled posts.
     */
    public function scheduled(Request $request): JsonResponse
    {
        $user = $request->user();
        $status = $request->query('status');

        $query = ScheduledPost::with(['clip', 'socialAccount'])
            ->where('user_id', $user->id)
            ->orderBy('scheduled_for', 'asc');

        if ($status && in_array($status, ['scheduled', 'posting', 'posted', 'failed'])) {
            $query->where('status', $status);
        }

        $posts = $query->paginate(25);

        return response()->json($posts);
    }

    /**
     * Cancel a scheduled post.
     */
    public function cancelScheduled(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $post = ScheduledPost::where('id', $id)->where('user_id', $user->id)->firstOrFail();

        if ($post->status === 'posted') {
            return response()->json([
                'message' => 'Post has already been published.',
                'code' => 'ALREADY_POSTED',
                'errors' => (object) [],
            ], 400);
        }

        $post->delete();

        return response()->json([
            'message' => 'Scheduled post cancelled.',
        ]);
    }
}
