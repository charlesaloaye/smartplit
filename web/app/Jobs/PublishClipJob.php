<?php

namespace App\Jobs;

use App\Models\ScheduledPost;
use App\Services\Social\PublisherService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class PublishClipJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 60;

    public function __construct(public ScheduledPost $scheduledPost)
    {
        $this->onQueue('publish');
    }

    public function handle(PublisherService $publisher): void
    {
        $this->scheduledPost->refresh();
        if ($this->scheduledPost->status === 'posted') {
            return;
        }

        $publisher->publishPost($this->scheduledPost);
    }
}
