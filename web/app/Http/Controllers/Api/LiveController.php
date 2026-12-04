<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LiveStream;
use App\Models\StreamDestination;
use App\Services\Live\LiveStreamService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveController extends Controller
{
    public function __construct(
        protected LiveStreamService $liveStreamService,
    ) {}

    /**
     * Get live destinations with real-time eligibility states.
     */
    public function destinations(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $destinations = $this->liveStreamService->getDestinations($user);

        return response()->json([
            'destinations' => $destinations,
            'ready_count' => collect($destinations)->where('state', 'ready')->count(),
            'total_count' => count($destinations),
        ]);
    }

    /**
     * Get current active live stream for user.
     */
    public function current(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $stream = LiveStream::where('user_id', $user->id)
            ->where('status', 'live')
            ->with(['targets', 'recordingAsset'])
            ->latest()
            ->first();

        return response()->json([
            'stream' => $stream,
            'is_live' => $stream !== null,
        ]);
    }

    /**
     * Start live stream.
     */
    public function start(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (! config('platforms.live_restreaming')) {
            return response()->json([
                'message' => 'Going live on social platforms is coming soon.',
                'code' => 'COMING_SOON',
                'errors' => (object) [],
            ], 409);
        }

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'scene' => 'nullable|string|in:cam,slides,soon,video',
            'targets' => 'nullable|array',
            'targets.*' => 'string',
            'clip_after' => 'nullable|boolean',
        ]);

        $result = $this->liveStreamService->startStream($user, $validated);

        return response()->json($result, 201);
    }

    /**
     * Stop active live stream.
     */
    public function stop(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $streamId = $request->input('stream_id');
        $query = LiveStream::where('user_id', $user->id);

        if ($streamId) {
            $stream = $query->find($streamId);
        } else {
            $stream = $query->where('status', 'live')->latest()->first();
        }

        if (! $stream) {
            return response()->json([
                'message' => 'No active live stream found.',
                'code' => 'STREAM_NOT_FOUND',
            ], 404);
        }

        $result = $this->liveStreamService->stopStream($stream);

        return response()->json($result);
    }

    /**
     * Add custom RTMP stream destination.
     */
    public function addCustomDestination(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'server_url' => 'required|url|max:255',
            'stream_key' => 'required|string|max:255',
        ]);

        $dest = StreamDestination::create([
            'user_id' => $user->id,
            'name' => $validated['name'],
            'server_url' => $validated['server_url'],
            'stream_key' => $validated['stream_key'],
        ]);

        return response()->json([
            'destination' => $dest,
            'message' => 'Custom destination added successfully.',
        ], 201);
    }

    /**
     * Delete custom RTMP destination.
     */
    public function deleteCustomDestination(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $dest = StreamDestination::where('user_id', $user->id)->findOrFail($id);
        $dest->delete();

        return response()->json([
            'message' => 'Custom destination removed.',
        ]);
    }

    /**
     * Get live chat feed.
     */
    public function chat(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $streamId = $request->query('stream_id');
        $query = LiveStream::where('user_id', $user->id);

        if ($streamId) {
            $stream = $query->find($streamId);
        } else {
            $stream = $query->where('status', 'live')->latest()->first() ?? $query->latest()->first();
        }

        if (! $stream) {
            return response()->json([
                'messages' => [],
                'total' => 0,
            ]);
        }

        $feed = $this->liveStreamService->getChatFeed($stream);

        return response()->json($feed);
    }

    /**
     * Post a live chat message.
     */
    public function sendChatMessage(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'stream_id' => 'nullable|integer|exists:live_streams,id',
            'platform' => 'nullable|string|max:50',
            'author' => 'nullable|string|max:100',
            'body' => 'required|string|max:1000',
        ]);

        if (! empty($validated['stream_id'])) {
            $stream = LiveStream::where('user_id', $user->id)->findOrFail($validated['stream_id']);
        } else {
            $stream = LiveStream::where('user_id', $user->id)->where('status', 'live')->latest()->first();
        }

        if (! $stream) {
            return response()->json([
                'message' => 'No active live stream to post message to.',
                'code' => 'STREAM_NOT_FOUND',
            ], 404);
        }

        $chat = $this->liveStreamService->postChatMessage($stream, $validated);

        return response()->json([
            'message' => $chat,
        ], 201);
    }
}
