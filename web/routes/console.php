<?php

use App\Jobs\CleanupExpiredAssetsJob;
use App\Jobs\PublishClipJob;
use App\Models\ScheduledPost;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| SmartSplit Scheduled Queue Workers
|--------------------------------------------------------------------------
*/

Artisan::command('smartsplit:publish-due-posts', function () {
    $duePosts = ScheduledPost::where('status', 'scheduled')
        ->where('scheduled_for', '<=', now())
        ->get();

    $count = $duePosts->count();
    $this->info("Found {$count} scheduled post(s) ready for publishing.");

    foreach ($duePosts as $post) {
        $post->update(['status' => 'queued']);
        PublishClipJob::dispatch($post);
    }
})->purpose('Process and dispatch due social media scheduled posts');

Artisan::command('smartsplit:cleanup-expired-assets', function () {
    CleanupExpiredAssetsJob::dispatch();
    $this->info('Dispatched cleanup of expired temporary media assets.');
})->purpose('Remove expired temporary video and audio assets past retention');

Schedule::command('smartsplit:publish-due-posts')->everyMinute();
Schedule::command('smartsplit:cleanup-expired-assets')->daily();
