<?php

use App\Http\Controllers\Api\CloudStorageController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Cloud Storage & Zero-Storage Sync Routes (BYOS)
|--------------------------------------------------------------------------
*/

// Public OAuth redirect callback (called by Google/Microsoft/Apple after user authorizes)
Route::get('/storage/cloud/{provider}/callback', [CloudStorageController::class, 'callback'])
    ->name('api.v1.storage.cloud.callback');

// Authenticated user cloud storage management
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/storage/cloud', [CloudStorageController::class, 'status'])
        ->name('api.v1.storage.cloud.status');

    Route::get('/storage/cloud/{provider}/connect', [CloudStorageController::class, 'connect'])
        ->name('api.v1.storage.cloud.connect');

    Route::post('/storage/cloud/{provider}/disconnect', [CloudStorageController::class, 'disconnect'])
        ->name('api.v1.storage.cloud.disconnect');

    Route::post('/storage/cloud/sync/{uuid}', [CloudStorageController::class, 'syncAsset'])
        ->name('api.v1.storage.cloud.sync');
});
