<?php

use App\Http\Controllers\Api\V1\BillingController;
use App\Http\Controllers\Api\V1\WebhookController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| V1 Billing, Webhooks & Entitlements Routes
|--------------------------------------------------------------------------
*/

// Webhooks (public, signature/auth verified by controllers)
Route::prefix('webhooks')->group(function () {
    Route::post('/paystack', [WebhookController::class, 'paystack']);
    Route::post('/stripe', [WebhookController::class, 'stripe']);
    Route::post('/revenuecat', [WebhookController::class, 'revenuecat']);
});

// Authenticated billing management
Route::middleware('auth:sanctum')->prefix('billing')->group(function () {
    Route::post('/checkout', [BillingController::class, 'checkout']);
    Route::get('/subscription', [BillingController::class, 'subscription']);
    Route::post('/cancel', [BillingController::class, 'cancel']);
    Route::post('/resume', [BillingController::class, 'resume']);
    Route::get('/receipts', [BillingController::class, 'receipts']);
    Route::post('/restore', [BillingController::class, 'restore']);
});
