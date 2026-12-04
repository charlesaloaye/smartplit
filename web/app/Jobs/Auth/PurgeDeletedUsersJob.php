<?php

namespace App\Jobs\Auth;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class PurgeDeletedUsersJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function handle(): void
    {
        // Users soft-deleted more than 30 days ago
        $users = User::onlyTrashed()
            ->where('deleted_at', '<=', now()->subDays(30))
            ->get();

        foreach ($users as $user) {
            // Delete media assets from disk
            foreach ($user->assets as $asset) {
                if ($asset->path && Storage::disk($asset->disk)->exists($asset->path)) {
                    Storage::disk($asset->disk)->delete($asset->path);
                }
                $asset->delete();
            }

            // Permanently remove user and cascade
            $user->forceDelete();
        }
    }
}
