<?php

use App\Http\Controllers\Api\V1\ClipController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| V1 Clips Routes
|--------------------------------------------------------------------------
*/

Route::middleware('auth:sanctum')->group(function () {
    Route::patch('/clips/{id}', [ClipController::class, 'update']);
    Route::get('/clips/{id}/download', [ClipController::class, 'download']);
    Route::post('/clips/{id}/save', [ClipController::class, 'save']);
    Route::get('/clips/{id}/frames', [ClipController::class, 'frames']);
    Route::post('/clips/{id}/titles/regenerate', [ClipController::class, 'regenerateTitles']);
});
