<?php

use App\Http\Controllers\Api\V1\DownloadController;
use App\Http\Controllers\Api\V1\LinkController;
use App\Http\Controllers\Api\V1\UploadController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| V1 Links, Inspect, Downloads & Uploads Routes
|--------------------------------------------------------------------------
*/

// Link inspection (rate limited: 30/min, authenticated or guest)
Route::middleware(['throttle:links.inspect'])->group(function () {
    Route::post('/links/inspect', [LinkController::class, 'inspect']);
});

// Authenticated downloads & direct uploads
Route::middleware(['auth:sanctum'])->group(function () {
    // Downloads
    Route::post('/downloads', [DownloadController::class, 'store'])
        ->middleware(['verified', 'EnsureWithinLimit:downloads']);
    Route::get('/downloads', [DownloadController::class, 'index']);
    Route::get('/downloads/{id}', [DownloadController::class, 'show']);
    Route::delete('/downloads/{id}', [DownloadController::class, 'destroy']);

    // Direct Uploads
    Route::post('/uploads/initiate', [UploadController::class, 'initiate']);
    Route::match(['post', 'put'], '/uploads/{id}/file', [UploadController::class, 'uploadFile']);
    Route::post('/uploads/{id}/complete', [UploadController::class, 'complete']);
});
