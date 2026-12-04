<?php

namespace App\Jobs;

use App\Services\Storage\StorageService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class CleanupExpiredAssetsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public ?int $olderThanDays = null) {}

    public function handle(StorageService $storage): void
    {
        $deleted = $storage->cleanupExpired($this->olderThanDays);
        Log::info("Cleaned up {$deleted} expired assets.");
    }
}
