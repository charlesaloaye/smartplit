<?php

namespace App\Jobs;

use App\Models\ScheduledPost;
use App\Platforms\PublishResult;
use App\Services\Social\PublisherService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/**
 * Follows up on a post the platform was still processing (TikTok, Instagram).
 * Checks once a minute for up to 30 minutes.
 */
class CheckPublishStatusJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public const MAX_CHECKS = 30;

    public function __construct(public ScheduledPost $scheduledPost, public int $check = 1)
    {
        $this->onQueue('publish');
    }

    public function handle(PublisherService $publisher): void
    {
        $post = $this->scheduledPost->refresh();
        if ($post->status !== 'processing') {
            return;
        }

        $result = $publisher->checkPostStatus($post);

        if ($result->status !== PublishResult::PROCESSING) {
            return;
        }

        if ($this->check >= self::MAX_CHECKS) {
            $post->update(['status' => 'failed', 'error_message' => 'The platform took too long to finish this post. Please check your account.']);

            return;
        }

        self::dispatch($post, $this->check + 1)->delay(now()->addMinute());
    }
}
