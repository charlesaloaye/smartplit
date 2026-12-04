<?php

use App\Exceptions\PlanLimitReachedException;
use App\Http\Middleware\CheckMaintenanceMode;
use App\Http\Middleware\EnsureAdminWithTwoFactor;
use App\Http\Middleware\EnsureEmailIsVerified;
use App\Http\Middleware\EnsureWithinLimit;
use App\Http\Responses\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // Hosts and load balancers terminate TLS in front of the app container.
        $middleware->trustProxies(at: '*');

        $middleware->alias([
            'admin.2fa' => EnsureAdminWithTwoFactor::class,
            'maintenance' => CheckMaintenanceMode::class,
            'verified' => EnsureEmailIsVerified::class,
            'EnsureWithinLimit' => EnsureWithinLimit::class,
            'within.limit' => EnsureWithinLimit::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->is('api/v1/*')) {
                return ApiResponse::error(
                    code: 'validation_failed',
                    message: $e->getMessage() ?: 'The given data was invalid.',
                    fields: $e->errors(),
                    status: 422
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => $e->getMessage() ?: 'The given data was invalid.',
                    'code' => 'VALIDATION_FAILED',
                    'errors' => $e->errors(),
                ], 422);
            }
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/v1/*')) {
                return ApiResponse::error(
                    code: 'unauthenticated',
                    message: 'Unauthenticated. Please log in.',
                    status: 401
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'Unauthenticated. Please log in.',
                    'code' => 'UNAUTHENTICATED',
                    'errors' => (object) [],
                ], 401);
            }
        });

        $exceptions->render(function (AuthorizationException|AccessDeniedHttpException $e, Request $request) {
            if ($request->is('api/v1/*')) {
                return ApiResponse::error(
                    code: 'forbidden',
                    message: $e->getMessage() ?: 'This action is unauthorized.',
                    status: 403
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => $e->getMessage() ?: 'This action is unauthorized.',
                    'code' => 'FORBIDDEN',
                    'errors' => (object) [],
                ], 403);
            }
        });

        $exceptions->render(function (PlanLimitReachedException $e, Request $request) {
            $meta = ! empty($e->meta) ? $e->meta : array_filter([
                'limit' => $e->limit,
                'upgrade_url' => $e->upgradeUrl,
            ]);

            if ($request->is('api/v1/*')) {
                return ApiResponse::error(
                    code: 'plan_limit_reached',
                    message: $e->getMessage(),
                    meta: $meta,
                    status: 402
                );
            }

            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'PLAN_LIMIT_REACHED',
                'meta' => $meta,
            ], 402);
        });

        $exceptions->render(function (NotFoundHttpException|ModelNotFoundException $e, Request $request) {
            if ($request->is('api/v1/*')) {
                return ApiResponse::error(
                    code: 'not_found',
                    message: 'The requested resource was not found.',
                    status: 404
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'The requested resource was not found.',
                    'code' => 'NOT_FOUND',
                    'errors' => (object) [],
                ], 404);
            }
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            $retryAfter = (int) ($e->getHeaders()['Retry-After'] ?? 60);

            if ($request->is('api/v1/*')) {
                return ApiResponse::error(
                    code: 'rate_limited',
                    message: 'Too many requests. Please slow down and try again shortly.',
                    meta: ['retry_after' => $retryAfter],
                    status: 429,
                    headers: ['Retry-After' => (string) $retryAfter]
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'Too many requests. Please slow down and try again shortly.',
                    'code' => 'RATE_LIMITED',
                    'errors' => (object) [],
                ], 429);
            }
        });

        $exceptions->render(function (HttpException $e, Request $request) {
            if ($request->is('api/v1/*')) {
                if ($e->getStatusCode() === 402) {
                    return ApiResponse::error(
                        code: 'plan_limit_reached',
                        message: $e->getMessage() ?: 'Plan limit reached. Please upgrade to continue.',
                        meta: ['upgrade_url' => '/billing/subscription'],
                        status: 402
                    );
                }

                if ($e->getStatusCode() === 429) {
                    $retryAfter = (int) ($e->getHeaders()['Retry-After'] ?? 60);

                    return ApiResponse::error(
                        code: 'rate_limited',
                        message: ($e->getMessage() && $e->getMessage() !== 'An HTTP error occurred.') ? $e->getMessage() : 'Too many requests. Please slow down and try again shortly.',
                        meta: ['retry_after' => $retryAfter],
                        status: 429,
                        headers: ['Retry-After' => (string) $retryAfter]
                    );
                }

                $code = match ($e->getStatusCode()) {
                    401 => 'unauthenticated',
                    403 => 'forbidden',
                    404 => 'not_found',
                    422 => 'validation_failed',
                    default => 'http_error',
                };

                $message = match ($e->getStatusCode()) {
                    401 => ($e->getMessage() && $e->getMessage() !== 'An HTTP error occurred.') ? $e->getMessage() : 'Unauthenticated. Please log in.',
                    403 => ($e->getMessage() && $e->getMessage() !== 'An HTTP error occurred.') ? $e->getMessage() : 'This action is unauthorized.',
                    404 => ($e->getMessage() && $e->getMessage() !== 'An HTTP error occurred.') ? $e->getMessage() : 'The requested resource was not found.',
                    default => $e->getMessage() ?: 'An HTTP error occurred.',
                };

                return ApiResponse::error(
                    code: $code,
                    message: $message,
                    status: $e->getStatusCode()
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => $e->getMessage() ?: 'An HTTP error occurred.',
                    'code' => 'HTTP_ERROR',
                    'errors' => (object) [],
                ], $e->getStatusCode());
            }
        });

        $exceptions->render(function (Throwable $e, Request $request) {
            $status = method_exists($e, 'getStatusCode') ? $e->getStatusCode() : ($e->getCode() >= 400 && $e->getCode() < 600 ? $e->getCode() : 500);

            if ($request->is('api/v1/*')) {
                $message = app()->isProduction() ? 'An unexpected server error occurred.' : ($e->getMessage() ?: 'An unexpected server error occurred.');

                return ApiResponse::error(
                    code: 'server_error',
                    message: $message,
                    status: $status
                );
            }

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => $e->getMessage() ?: 'An unexpected server error occurred.',
                    'code' => 'SERVER_ERROR',
                    'errors' => (object) [],
                ], $status);
            }
        });
    })->create();
