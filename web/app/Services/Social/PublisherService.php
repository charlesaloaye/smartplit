<?php

namespace App\Services\Social;

use App\Jobs\CheckPublishStatusJob;
use App\Jobs\PublishClipJob;
use App\Models\Clip;
use App\Models\PublishBatch;
use App\Models\ScheduledPost;
use App\Models\SocialAccount;
use App\Models\User;
use App\Platforms\PlatformAdapter;
use App\Platforms\PlatformApiException;
use App\Platforms\PlatformRegistry;
use App\Platforms\PublishRequest;
use App\Platforms\PublishResult;
use App\Services\Storage\StorageService;
use Carbon\Carbon;
use Exception;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class PublisherService
{
    public function __construct(
        protected StorageService $storageService,
        protected PlatformRegistry $registry,
    ) {}

    /**
     * Create posts batch and dispatch or schedule according to the 'when' strategy.
     *
     * @param  array<int, int>  $clipIds
     * @param  array<int, string>  $platformKeys
     * @param  array{time?: string, start_date?: string, custom_scheduled_at?: string}  $options
     * @return array{batch_id: int, post_count: int, posts: array<int, mixed>}
     */
    public function scheduleBatch(
        User $user,
        array $clipIds,
        array $platformKeys,
        string $when = 'now',
        array $options = []
    ): array {
        if (empty($clipIds)) {
            throw new Exception('No clips selected for publishing.');
        }

        if (empty($platformKeys)) {
            throw new Exception('No platforms selected for publishing.');
        }

        // Only platforms with a real, set-up integration can be posted to.
        $platformKeys = array_values(array_filter($platformKeys, fn (string $key): bool => $this->registry->isReady($key)));
        if (empty($platformKeys)) {
            throw new Exception('Posting to the selected platforms is coming soon.');
        }

        // Fetch verified user social accounts
        $accounts = SocialAccount::where('user_id', $user->id)
            ->whereIn('platform', $platformKeys)
            ->where('status', 'connected')
            ->get()
            ->keyBy('platform');

        if ($accounts->isEmpty()) {
            throw new Exception('None of the selected platforms have active connections.');
        }

        $clips = Clip::whereIn('id', $clipIds)->where('user_id', $user->id)->get();
        if ($clips->isEmpty()) {
            throw new Exception('Selected clips not found.');
        }

        $batch = PublishBatch::create([
            'user_id' => $user->id,
            'status' => 'pending',
        ]);

        $createdPosts = [];
        $scheduledTime = now();

        // Calculate schedule times per clip
        foreach ($clips as $clipIdx => $clip) {
            if ($when === 'now') {
                $postTime = now();
            } elseif ($when === 'later') {
                $postTime = isset($options['custom_scheduled_at'])
                    ? Carbon::parse($options['custom_scheduled_at'])
                    : now()->addDay()->setTime(9, 0);
            } elseif ($when === 'spread') {
                // Spread 1 clip per day at 18:00 (6:00 PM)
                $postTime = now()->addDays($clipIdx + 1)->setTime(18, 0);
            } else {
                $postTime = now();
            }

            $caption = $clip->title ?: 'New Clip';
            if (! empty($clip->hashtags)) {
                $caption .= "\n\n".implode(' ', array_map(fn (string $tag) => '#'.ltrim($tag, '#'), $clip->hashtags));
            }

            foreach ($platformKeys as $pKey) {
                $account = $accounts->get($pKey);
                if (! $account) {
                    continue;
                }

                $post = ScheduledPost::create([
                    'user_id' => $user->id,
                    'batch_id' => $batch->id,
                    'clip_id' => $clip->id,
                    'social_account_id' => $account->id,
                    'caption' => $caption,
                    'scheduled_for' => $postTime,
                    'status' => 'scheduled',
                ]);

                $createdPosts[] = $post;

                // If scheduled for 'now', dispatch publish job immediately
                if ($when === 'now') {
                    PublishClipJob::dispatch($post);
                }
            }
        }

        return [
            'batch_id' => $batch->id,
            'post_count' => count($createdPosts),
            'posts' => $createdPosts,
        ];
    }

    /**
     * Post one scheduled clip through the platform's API.
     * Returns true once the platform accepted it (posted, or still processing).
     */
    public function publishPost(ScheduledPost $post): bool
    {
        $post->update(['status' => 'posting']);

        $account = $post->socialAccount;
        $clip = $post->clip;
        $asset = $clip?->asset;

        if (! $account || ! $clip || ! $asset) {
            return $this->fail($post, 'The connected account or the clip file is missing.');
        }

        $adapter = $this->registry->adapter($account->platform);
        if (! $adapter || ! $adapter->isConfigured()) {
            return $this->fail($post, 'Posting to this platform is coming soon.');
        }

        try {
            $this->refreshIfExpiring($account, $adapter);

            $result = $adapter->publish($account, new PublishRequest(
                disk: $asset->disk,
                path: $asset->path,
                sizeBytes: (int) ($asset->size_bytes ?: Storage::disk($asset->disk)->size($asset->path)),
                mime: $asset->mime ?: 'video/mp4',
                publicUrl: $this->storageService->getPublicFetchUrl($asset, 180),
                title: (string) ($clip->title ?: 'New clip'),
                caption: (string) $post->caption,
            ));
        } catch (PlatformApiException $e) {
            if ($e->needsReconnect) {
                $account->update(['status' => 'needs_reconnect']);
            }
            if ($e->retryable) {
                // queued, not scheduled: the job retries itself, so the scheduler must not pick it up again.
                $post->update(['status' => 'queued', 'error_message' => $e->getMessage()]);

                throw $e;
            }

            return $this->fail($post, $e->getMessage());
        }

        return $this->applyResult($post, $result, scheduleFollowUp: true);
    }

    /**
     * Ask the platform about a post that was still processing.
     */
    public function checkPostStatus(ScheduledPost $post): PublishResult
    {
        $account = $post->socialAccount;
        $adapter = $account ? $this->registry->adapter($account->platform) : null;

        if (! $account || ! $adapter || ! $post->platform_post_id) {
            $this->fail($post, 'The connected account is missing.');

            return PublishResult::failed((string) $post->platform_post_id, 'The connected account is missing.');
        }

        try {
            $this->refreshIfExpiring($account, $adapter);
            $result = $adapter->checkStatus($account, $post->platform_post_id);
        } catch (PlatformApiException $e) {
            if ($e->needsReconnect) {
                $account->update(['status' => 'needs_reconnect']);
                $this->fail($post, $e->getMessage());

                return PublishResult::failed($post->platform_post_id, $e->getMessage());
            }

            return PublishResult::processing($post->platform_post_id);
        }

        $this->applyResult($post, $result);

        return $result;
    }

    protected function applyResult(ScheduledPost $post, PublishResult $result, bool $scheduleFollowUp = false): bool
    {
        if ($result->status === PublishResult::FAILED) {
            return $this->fail($post, (string) $result->error);
        }

        $posted = $result->status === PublishResult::POSTED;

        $post->update([
            'status' => $posted ? 'posted' : 'processing',
            'platform_post_id' => $result->externalId,
            'posted_at' => $posted ? now() : null,
            'error_message' => null,
        ]);

        if (! $posted && $scheduleFollowUp) {
            CheckPublishStatusJob::dispatch($post)->delay(now()->addMinute());
        }

        Log::info("Post #{$post->id} to {$post->socialAccount?->platform}: {$post->status}");

        return true;
    }

    /**
     * Refresh tokens that expire in the next 10 minutes.
     */
    protected function refreshIfExpiring(SocialAccount $account, PlatformAdapter $adapter): void
    {
        if ($account->token_expires_at === null || $account->token_expires_at->isAfter(now()->addMinutes(10))) {
            return;
        }

        $fresh = $adapter->refresh($account);
        if ($fresh) {
            $account->update([
                'access_token' => $fresh->accessToken,
                'refresh_token' => $fresh->refreshToken,
                'token_expires_at' => $fresh->expiresAt,
                'status' => 'connected',
            ]);
        }
    }

    protected function fail(ScheduledPost $post, string $message): bool
    {
        $post->update(['status' => 'failed', 'error_message' => $message]);
        Log::warning("Post #{$post->id} failed: {$message}");

        return false;
    }
}
