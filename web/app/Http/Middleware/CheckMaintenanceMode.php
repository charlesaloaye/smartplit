<?php

namespace App\Http\Middleware;

use App\Models\SiteSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // Admin users bypass maintenance mode
        if ($user && $user->isAdmin()) {
            return $next($request);
        }

        $maintenanceMode = SiteSetting::get('maintenance_mode', false);
        if ($maintenanceMode) {
            // Block mutating job endpoints
            if ($request->is('api/splits*') || $request->is('api/media/download*') || $request->is('api/uploads*')) {
                return response()->json([
                    'message' => 'SmartSplit is currently in maintenance mode. Running jobs will finish, but new processing requests are paused.',
                    'code' => 'MAINTENANCE_MODE',
                    'errors' => (object) [],
                ], 503);
            }
        }

        return $next($request);
    }
}
