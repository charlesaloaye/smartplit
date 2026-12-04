<?php

use Illuminate\Support\Facades\Route;

Route::redirect('/login', '/signin');

Route::get('/signin', function () {
    return view('app');
})->name('login');

Route::get('/media-file/{path}', function (string $path) {
    $privatePath = storage_path('app/private/'.ltrim($path, '/'));
    if (file_exists($privatePath)) {
        return response()->file($privatePath);
    }
    $publicPath = storage_path('app/public/'.ltrim($path, '/'));
    if (file_exists($publicPath)) {
        return response()->file($publicPath);
    }
    abort(404);
})->where('path', '.*');

Route::get('/storage/{path}', function (string $path) {
    $publicPath = storage_path('app/public/'.ltrim($path, '/'));
    if (file_exists($publicPath)) {
        return response()->file($publicPath);
    }
    $privatePath = storage_path('app/private/'.ltrim($path, '/'));
    if (file_exists($privatePath)) {
        return response()->file($privatePath);
    }
    abort(404);
})->where('path', '.*');

Route::get('/{any?}', function () {
    return view('app');
})->where('any', '^(?!api|horizon|media-file|storage|assets|build).*$');
