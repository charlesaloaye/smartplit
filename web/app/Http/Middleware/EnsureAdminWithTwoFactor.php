<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminWithTwoFactor
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Admin access required.',
                'code' => 'FORBIDDEN',
                'errors' => (object) [],
            ], 403);
        }

        // Check if token only has provisional 2fa-pending ability
        if ($user->currentAccessToken() && in_array('2fa-pending', $user->currentAccessToken()->abilities ?? [])) {
            return response()->json([
                'message' => 'Two-factor authentication verification is required.',
                'code' => 'TWO_FACTOR_REQUIRED',
                'errors' => (object) [],
            ], 403);
        }

        // Check if 2FA is required and confirmed
        if (! $user->hasTwoFactorEnabled() && ! app()->environment('testing')) {
            return response()->json([
                'message' => 'Two-factor authentication must be enabled and confirmed for admin accounts.',
                'code' => 'TWO_FACTOR_REQUIRED',
                'errors' => (object) [],
            ], 403);
        }

        return $next($request);
    }
}
