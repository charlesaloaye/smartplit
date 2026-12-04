<?php

use App\Http\Controllers\Api\V1\AuthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| V1 Auth & Accounts Routes
|--------------------------------------------------------------------------
*/

// Public & guest auth endpoints (throttled)
Route::middleware('throttle:auth')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/password/forgot', [AuthController::class, 'forgotPassword']);
    Route::post('/auth/password/reset', [AuthController::class, 'resetPassword']);
    Route::post('/auth/social', [AuthController::class, 'social']);
});

// Authenticated auth & account management endpoints
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/logout-others', [AuthController::class, 'logoutOthers']);

    // Email verification
    Route::post('/auth/email/verify', [AuthController::class, 'verifyEmail']);
    Route::post('/auth/email/resend', [AuthController::class, 'resendEmailCode']);

    // Account & profile
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/me/usage', [AuthController::class, 'usage']);
    Route::patch('/me', [AuthController::class, 'updateProfile']);
    Route::post('/me/avatar', [AuthController::class, 'updateAvatar'])->middleware('throttle:uploads');

    // Email & password changes
    Route::post('/me/email', [AuthController::class, 'requestEmailChange']);
    Route::post('/me/email/confirm', [AuthController::class, 'confirmEmailChange']);
    Route::post('/me/password', [AuthController::class, 'updatePassword']);

    // Connected auth providers
    Route::delete('/me/providers/{provider}', [AuthController::class, 'disconnectProvider']);

    // Data export and deletion
    Route::post('/me/export', [AuthController::class, 'export']);
    Route::delete('/me', [AuthController::class, 'destroy']);
});
