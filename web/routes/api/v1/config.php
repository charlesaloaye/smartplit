<?php

use App\Http\Controllers\Api\V1\PublicConfigController;
use Illuminate\Support\Facades\Route;

Route::get('/config', PublicConfigController::class)->name('api.v1.config');
