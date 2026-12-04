<?php

use App\Http\Controllers\Api\Admin\AdminBillingController;
use App\Http\Controllers\Api\Admin\AdminJobsController;
use App\Http\Controllers\Api\Admin\AdminOverviewController;
use App\Http\Controllers\Api\Admin\AdminPlatformsController;
use App\Http\Controllers\Api\Admin\AdminReportsController;
use App\Http\Controllers\Api\Admin\AdminSettingsController;
use App\Http\Controllers\Api\Admin\AdminUsersController;
use App\Http\Controllers\Api\AiTitleController;
use App\Http\Controllers\Api\AiVoiceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AutoPostRuleController;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\ConnectionController;
use App\Http\Controllers\Api\LiveController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\PublishController;
use App\Http\Controllers\Api\ReactionController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SplitController;
use App\Http\Controllers\Api\UploadController;
use App\Models\Asset;
use App\Models\SiteSetting;
use App\Services\Media\FFmpegService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

/*
|--------------------------------------------------------------------------
| API v1 Domain Routes
|--------------------------------------------------------------------------
*/
Route::prefix('v1')->group(function () {
    foreach (glob(__DIR__.'/api/v1/*.php') as $v1Route) {
        require $v1Route;
    }
});

/*
|--------------------------------------------------------------------------
| Public & Guest Routes
|--------------------------------------------------------------------------
*/

// Public system configuration and placeholders
Route::get('/config', function () {
    return response()->json([
        'settings' => SiteSetting::getAll(),
    ]);
});

Route::middleware('throttle:auth')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
});

// Phase 3: Public Pricing Plans & Reports
Route::get('/billing/plans', [BillingController::class, 'plans']);
Route::get('/billing/gateway', [BillingController::class, 'gateway']);
Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:reports');

// Phase 3: Payment Webhooks
Route::post('/webhooks/stripe', [BillingController::class, 'stripeWebhook']);
Route::post('/webhooks/paystack', [BillingController::class, 'paystackWebhook']);

// Signed route for asset download and inline playback
Route::get('/assets/{uuid}/download', function (Request $request, string $uuid) {
    $asset = Asset::where('uuid', $uuid)->firstOrFail();
    $user = $request->user('sanctum') ?? $request->user();
    $isOwner = $user && ($user->id === $asset->user_id || $user->isAdmin());

    if (! $isOwner) {
        $ignoreQuery = ['download', 'filename', 'stream', 'attachment', 'inline'];
        $valid = $request->hasValidRelativeSignature()
            || $request->hasValidSignature()
            || $request->hasValidRelativeSignatureWhileIgnoring($ignoreQuery)
            || $request->hasValidSignatureWhileIgnoring($ignoreQuery)
            || URL::hasValidRelativeSignature($request)
            || URL::hasValidSignature($request)
            || URL::hasValidRelativeSignature($request, $ignoreQuery)
            || URL::hasValidSignature($request, true, $ignoreQuery);

        if (! $valid) {
            return response()->json([
                'message' => 'The download link has expired or is invalid.',
                'code' => 'INVALID_SIGNATURE',
                'errors' => (object) [],
            ], 403);
        }
    }
    if (! Storage::disk($asset->disk)->exists($asset->path)) {
        return response()->json([
            'message' => 'The requested file could not be found.',
            'code' => 'FILE_NOT_FOUND',
            'errors' => (object) [],
        ], 404);
    }

    $filename = $request->query('filename') ?: basename($asset->path);

    // If explicit streaming/inline playback is requested (e.g. video preview / thumbnail in UI)
    if ($request->query('stream') === '1' || $request->query('inline') === '1') {
        return Storage::disk($asset->disk)->response($asset->path, $filename, [
            'Content-Type' => $asset->mime ?: 'video/mp4',
            'Content-Disposition' => 'inline; filename="'.$filename.'"',
        ]);
    }

    // Default for /download route: force download as attachment
    return Storage::disk($asset->disk)->download($asset->path, $filename);
})->name('api.assets.download');

// Platforms send the browser here after sign-in. No app token: the one-time state identifies the user.
Route::get('/connections/{platform}/callback', [ConnectionController::class, 'oauthCallback'])
    ->middleware('throttle:30,1')
    ->name('api.connections.oauth_callback');

// Signed route for split clips zip archive download
Route::get('/splits/{id}/download-zip', [SplitController::class, 'downloadZip'])->name('api.splits.download_zip');

// Public route for asset thumbnail (serves existing or generates on-demand with caching)
Route::get('/assets/{uuid}/thumbnail', function (Request $request, string $uuid) {
    $asset = Asset::where('uuid', $uuid)->firstOrFail();

    // If this asset itself is a thumbnail or an image
    if ($asset->kind === 'thumbnail' || str_starts_with((string) $asset->mime, 'image/')) {
        if (! Storage::disk($asset->disk)->exists($asset->path)) {
            abort(404, 'Thumbnail file not found');
        }

        return Storage::disk($asset->disk)->response($asset->path, basename($asset->path), [
            'Content-Type' => $asset->mime ?: 'image/jpeg',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    // Check if thumbnail_path is already set and exists
    if ($asset->thumbnail_path && Storage::disk($asset->disk)->exists($asset->thumbnail_path)) {
        return Storage::disk($asset->disk)->response($asset->thumbnail_path, "{$asset->uuid}.jpg", [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    // Check default expected path: users/{user_id}/thumbnails/{asset->uuid}.jpg
    $thumbRelPath = "users/{$asset->user_id}/thumbnails/{$asset->uuid}.jpg";
    if (Storage::disk($asset->disk)->exists($thumbRelPath)) {
        $asset->update(['thumbnail_path' => $thumbRelPath]);

        return Storage::disk($asset->disk)->response($thumbRelPath, "{$asset->uuid}.jpg", [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    // If source video file exists, generate thumbnail on demand with FFmpeg
    if (Storage::disk($asset->disk)->exists($asset->path)) {
        try {
            $ffmpeg = app(FFmpegService::class);
            $videoFullPath = Storage::disk($asset->disk)->path($asset->path);
            $thumbFullPath = Storage::disk($asset->disk)->path($thumbRelPath);
            $thumbDir = dirname($thumbFullPath);
            if (! File::isDirectory($thumbDir)) {
                File::makeDirectory($thumbDir, 0755, true);
            }

            $duration = (float) ($asset->duration ?: 2.0);
            $timestamp = min(2.0, max(0.1, $duration / 2));

            $ffmpeg->generateThumbnail($videoFullPath, $timestamp, $thumbFullPath);

            if (file_exists($thumbFullPath)) {
                $asset->update(['thumbnail_path' => $thumbRelPath]);

                return response()->file($thumbFullPath, [
                    'Content-Type' => 'image/jpeg',
                    'Cache-Control' => 'public, max-age=86400',
                ]);
            }
        } catch (Throwable $e) {
            Log::warning("Thumbnail on-demand generation failed for asset {$uuid}: ".$e->getMessage());
        }
    }

    abort(404, 'Thumbnail not available');
})->name('api.assets.thumbnail');

/*
|--------------------------------------------------------------------------
| Authenticated User Routes (Sanctum)
|--------------------------------------------------------------------------
*/

Route::middleware('auth:sanctum')->group(function () {
    // Auth & Profile
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/plan', [AuthController::class, 'plan']);
    Route::get('/usage', [AuthController::class, 'usage']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/2fa/verify', [AuthController::class, 'verifyTwoFactor'])->middleware('throttle:5,1');

    // Media inspection & download
    Route::post('/media/inspect', [MediaController::class, 'inspect'])->middleware('throttle:inspect');
    Route::post('/media/download', [MediaController::class, 'download'])->middleware('maintenance');
    Route::get('/media/recent', [MediaController::class, 'recent']);

    // Direct uploads
    Route::post('/uploads', [UploadController::class, 'upload'])->middleware('maintenance');

    // Splits & Clips
    Route::post('/splits', [SplitController::class, 'createSplit'])->middleware('maintenance');
    Route::get('/jobs', [SplitController::class, 'listJobs']);
    Route::get('/jobs/{uuid}', [SplitController::class, 'getJob']);
    Route::post('/jobs/{uuid}/retry', [SplitController::class, 'retryJob']);
    Route::delete('/jobs/{uuid}', [SplitController::class, 'cancelJob']);
    Route::post('/files/cleanup', [SplitController::class, 'cleanupFiles']);

    Route::get('/splits/{id}/clips', [SplitController::class, 'getSplitClips']);
    Route::get('/splits/{id}/zip-url', [SplitController::class, 'getZipDownloadUrl']);
    Route::get('/clips', [SplitController::class, 'getAllClips']);
    Route::get('/clips/{id}', [SplitController::class, 'getClip']);
    Route::patch('/clips/{id}', [SplitController::class, 'updateClip']);
    Route::get('/clips/{id}/download', [SplitController::class, 'downloadClip']);

    // Phase 2: AI Titles
    Route::post('/clips/{id}/ai-titles', [AiTitleController::class, 'generateForClip']);
    Route::post('/splits/{id}/ai-titles', [AiTitleController::class, 'batchForSplit']);

    // Human-like AI Voice Studio (Pro Module + Clip Editor + Reaction Studio)
    Route::get('/voice/catalog', [AiVoiceController::class, 'catalog']);
    Route::post('/voice/humanize', [AiVoiceController::class, 'humanize']);
    Route::post('/voice/design', [AiVoiceController::class, 'designVoice']);
    Route::post('/voice/synthesize', [AiVoiceController::class, 'synthesize'])->middleware('maintenance');
    Route::post('/clips/{id}/voiceover', [AiVoiceController::class, 'applyToClip'])->middleware('maintenance');

    // Phase 2: Social Account Connections
    Route::get('/connections', [ConnectionController::class, 'index']);
    Route::get('/connections/{platform}/redirect', [ConnectionController::class, 'redirect']);
    Route::post('/connections/{platform}/callback', [ConnectionController::class, 'callback']);
    Route::post('/connections/{platform}/disconnect', [ConnectionController::class, 'disconnect']);
    Route::post('/connections/{platform}/reconnect', [ConnectionController::class, 'reconnect']);

    // Phase 2: Publishing & Scheduling
    Route::get('/publish/accounts', [PublishController::class, 'accounts']);
    Route::post('/publish', [PublishController::class, 'publish']);
    Route::get('/publish/scheduled', [PublishController::class, 'scheduled']);
    Route::delete('/publish/scheduled/{id}', [PublishController::class, 'cancelScheduled']);

    // Phase 2: Auto-Post Rules
    Route::get('/autopost-rules', [AutoPostRuleController::class, 'show']);
    Route::patch('/autopost-rules', [AutoPostRuleController::class, 'update']);
    Route::post('/autopost-rules', [AutoPostRuleController::class, 'update']);

    // Phase 2: Reaction Studio
    Route::post('/reactions', [ReactionController::class, 'store'])->middleware('maintenance');
    Route::get('/reactions/{id}', [ReactionController::class, 'show']);
    Route::get('/reactions/{id}/download', [ReactionController::class, 'download']);

    // Phase 3: Live Streaming (MediaMTX RTMP/WebRTC Relay)
    Route::get('/live/destinations', [LiveController::class, 'destinations']);
    Route::get('/live/current', [LiveController::class, 'current']);
    Route::post('/live/start', [LiveController::class, 'start'])->middleware('maintenance');
    Route::post('/live/stop', [LiveController::class, 'stop']);
    Route::post('/live/destinations/custom', [LiveController::class, 'addCustomDestination']);
    Route::delete('/live/destinations/custom/{id}', [LiveController::class, 'deleteCustomDestination']);
    Route::get('/live/chat', [LiveController::class, 'chat']);
    Route::post('/live/chat', [LiveController::class, 'sendChatMessage']);

    // Phase 3: User Billing & Subscriptions
    Route::get('/billing/subscription', [BillingController::class, 'subscription']);
    Route::post('/billing/checkout', [BillingController::class, 'checkout']);
    Route::post('/billing/portal', [BillingController::class, 'portal']);
    Route::post('/billing/cancel', [BillingController::class, 'cancel']);

    /*
    |--------------------------------------------------------------------------
    | Admin Routes (/api/admin/*)
    |--------------------------------------------------------------------------
    */
    Route::prefix('admin')->middleware('admin.2fa')->group(function () {
        Route::get('/overview', [AdminOverviewController::class, 'overview']);

        // Users
        Route::get('/users', [AdminUsersController::class, 'index']);
        Route::get('/users/{id}', [AdminUsersController::class, 'show']);
        Route::patch('/users/{id}/plan', [AdminUsersController::class, 'changePlan']);
        Route::post('/users/{id}/reset-quota', [AdminUsersController::class, 'resetQuota']);
        Route::patch('/users/{id}/status', [AdminUsersController::class, 'updateStatus']);
        Route::post('/users/{id}/impersonate', [AdminUsersController::class, 'impersonate']);
        Route::post('/users/{id}/notes', [AdminUsersController::class, 'addNote']);

        // Jobs & Queue
        Route::get('/jobs', [AdminJobsController::class, 'index']);
        Route::post('/jobs/pause', [AdminJobsController::class, 'pauseQueue']);
        Route::post('/jobs/resume', [AdminJobsController::class, 'resumeQueue']);
        Route::post('/jobs/restart-workers', [AdminJobsController::class, 'restartWorkers']);
        Route::post('/jobs/retry-all', [AdminJobsController::class, 'retryAllFailed']);

        // Platforms
        Route::get('/platforms', [AdminPlatformsController::class, 'index']);
        Route::patch('/platforms/{platform}', [AdminPlatformsController::class, 'update']);

        // Settings & Audit Logs
        Route::get('/settings', [AdminSettingsController::class, 'index']);
        Route::patch('/settings', [AdminSettingsController::class, 'update']);
        Route::post('/settings/invite-staff', [AdminSettingsController::class, 'inviteStaff']);

        // Phase 3: Admin Billing & Plans
        Route::get('/billing', [AdminBillingController::class, 'overview']);
        Route::patch('/billing/plans/{id}', [AdminBillingController::class, 'updatePlan']);

        // Phase 3: Admin Reports & Moderation
        Route::get('/reports', [AdminReportsController::class, 'index']);
        Route::get('/reports/{id}', [AdminReportsController::class, 'show']);
        Route::patch('/reports/{id}', [AdminReportsController::class, 'update']);
    });
});
