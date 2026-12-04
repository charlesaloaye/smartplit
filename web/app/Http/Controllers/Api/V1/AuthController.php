<?php

namespace App\Http\Controllers\Api\V1;

use App\Billing\Entitlements;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Jobs\Auth\ExportUserDataJob;
use App\Models\AuthProvider;
use App\Models\Plan;
use App\Models\User;
use App\Services\Auth\EmailCodeService;
use App\Services\Auth\SocialTokenVerifierInterface;
use App\Services\QuotaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(
        protected EmailCodeService $emailCodeService,
        protected SocialTokenVerifierInterface $socialTokenVerifier,
        protected QuotaService $quotaService
    ) {}

    /**
     * POST /auth/register
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'regex:/[A-Za-z]/', 'regex:/[0-9]/'],
            'agreed_terms' => ['sometimes', 'boolean', 'accepted'],
            'agree' => ['sometimes', 'boolean'], // backwards compat with legacy test
            'device_name' => ['sometimes', 'string', 'max:255'],
        ]);

        $freePlan = Plan::where('slug', 'free')->first();

        $user = User::create([
            'ulid' => (string) Str::ulid(),
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'plan_id' => $freePlan?->id,
            'role' => 'user',
            'status' => 'unverified',
            'email_verified_at' => null,
            'agreed_at' => now(),
            'agreed_ip' => $request->ip(),
        ]);

        // Send 6-digit verification code
        $this->emailCodeService->send($user->email, 'verify_email', $user);

        $deviceName = $validated['device_name'] ?? 'Mobile App';
        $token = $user->createToken($deviceName)->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'user' => [
                'id' => $user->getPublicId(),
                'name' => $user->name,
                'email' => $user->email,
                'email_verified' => false,
                'timezone' => $user->timezone ?? 'UTC',
                'is_new' => true,
            ],
        ], [], 201);
    }

    /**
     * POST /auth/login
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'string'],
        ]);

        $throttleKey = 'login:'.Str::lower($validated['email']).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return ApiResponse::error(
                code: 'rate_limited',
                message: 'Too many failed login attempts. Please try again in 15 minutes.',
                meta: ['retry_after' => $seconds],
                status: 429
            );
        }

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! $user->password || ! Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 15 * 60);

            throw ValidationException::withMessages([
                'email' => ['The provided credentials do not match our records.'],
            ]);
        }

        RateLimiter::clear($throttleKey);

        if ($user->isSuspended()) {
            return ApiResponse::error(
                code: 'account_suspended',
                message: 'Your account has been suspended. Please contact support.',
                status: 403
            );
        }

        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $request->ip(),
        ]);

        if ($request->hasSession()) {
            Auth::login($user, $request->boolean('remember'));
            $request->session()->regenerate();
        }

        $deviceName = $validated['device_name'] ?? 'Mobile App';
        $token = $user->createToken($deviceName)->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'user' => [
                'id' => $user->getPublicId(),
                'name' => $user->name,
                'email' => $user->email,
                'email_verified' => ! is_null($user->email_verified_at),
                'avatar_url' => $user->avatar_url,
                'timezone' => $user->timezone ?? 'UTC',
                'is_new' => $user->isNew(),
            ],
        ]);
    }

    /**
     * POST /auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            $user->currentAccessToken()?->delete();

            if ($request->hasSession()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }
        }

        return ApiResponse::success(['message' => 'Signed out successfully.']);
    }

    /**
     * POST /auth/logout-others
     */
    public function logoutOthers(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            $currentTokenId = $user->currentAccessToken()?->id;

            $user->tokens()
                ->where('id', '!=', $currentTokenId)
                ->delete();
        }

        return ApiResponse::success(['message' => 'All other sessions and tokens have been revoked.']);
    }

    /**
     * POST /auth/email/verify
     */
    public function verifyEmail(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $this->emailCodeService->verify($user->email, 'verify_email', $validated['code']);

        $user->update([
            'email_verified_at' => now(),
            'status' => 'active',
        ]);

        return ApiResponse::success([
            'email_verified' => true,
            'message' => 'Your email has been verified.',
        ]);
    }

    /**
     * POST /auth/email/resend
     */
    public function resendEmailCode(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        if ($user->hasVerifiedEmail()) {
            return ApiResponse::success([
                'message' => 'Email is already verified.',
                'email_verified' => true,
            ]);
        }

        $this->emailCodeService->send($user->email, 'verify_email', $user);

        return ApiResponse::success(['message' => 'Verification code sent.']);
    }

    /**
     * POST /auth/password/forgot
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if ($user) {
            try {
                $this->emailCodeService->send($user->email, 'reset_password', $user);
            } catch (\Throwable) {
                // Ignore rate limits silently to not leak user existence
            }
        }

        // Always return 200
        return ApiResponse::success([
            'message' => 'If an account exists with that email, a 6-digit reset code has been sent.',
        ]);
    }

    /**
     * POST /auth/password/reset
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'code' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'regex:/[A-Za-z]/', 'regex:/[0-9]/'],
        ]);

        $this->emailCodeService->verify($validated['email'], 'reset_password', $validated['code']);

        $user = User::where('email', $validated['email'])->first();
        if (! $user) {
            throw ValidationException::withMessages(['email' => ['User not found.']]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        // Revoke all other tokens and sessions
        $user->tokens()->delete();

        // Issue fresh token
        $token = $user->createToken('Password Reset Token')->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'message' => 'Password reset successfully. You have been signed out of all other devices.',
        ]);
    }

    /**
     * POST /auth/social
     */
    public function social(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'provider' => ['required', Rule::in(['apple', 'google'])],
            'id_token' => ['required', 'string'],
            'name' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        $claims = $this->socialTokenVerifier->verify($validated['provider'], $validated['id_token']);

        $provider = $claims['provider'];
        $providerId = $claims['sub'];
        $email = $claims['email'];
        $name = $validated['name'] ?? $claims['name'] ?? 'Creator';

        // Find existing provider account
        $authProvider = AuthProvider::where('provider', $provider)
            ->where('provider_id', $providerId)
            ->first();

        if ($authProvider) {
            $user = $authProvider->user;
        } else {
            // Find user by verified email
            $user = User::where('email', $email)->first();

            if (! $user) {
                $freePlan = Plan::where('slug', 'free')->first();
                $user = User::create([
                    'ulid' => (string) Str::ulid(),
                    'name' => $name,
                    'email' => $email,
                    'password' => null, // social user without password
                    'plan_id' => $freePlan?->id,
                    'role' => 'user',
                    'status' => 'active',
                    'email_verified_at' => now(), // OAuth email is pre-verified
                    'agreed_at' => now(),
                    'agreed_ip' => $request->ip(),
                ]);
            }

            AuthProvider::create([
                'user_id' => $user->id,
                'provider' => $provider,
                'provider_id' => $providerId,
                'email' => $email,
            ]);
        }

        $token = $user->createToken('Social Login')->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'user' => [
                'id' => $user->getPublicId(),
                'name' => $user->name,
                'email' => $user->email,
                'email_verified' => true,
                'timezone' => $user->timezone ?? 'UTC',
                'is_new' => $user->isNew(),
            ],
        ]);
    }

    /**
     * GET /me
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $user->load(['plan', 'authProviders']);

        return ApiResponse::success([
            'id' => $user->getPublicId(),
            'name' => $user->name,
            'email' => $user->email,
            'email_verified' => ! is_null($user->email_verified_at),
            'avatar_url' => $user->avatar_url,
            'timezone' => $user->timezone ?? 'UTC',
            'plan' => [
                'name' => $user->plan?->name ?? 'Free',
                'slug' => $user->plan?->slug ?? 'free',
            ],
            'is_new' => $user->isNew(),
            'providers' => $user->authProviders->pluck('provider')->values()->all(),
            'has_password' => $user->hasPassword(),
            'created_at' => $user->created_at?->toIso8601String(),
        ]);
    }

    /**
     * PATCH /me
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'timezone' => ['sometimes', 'string', 'max:64', 'timezone'],
        ]);

        $user->update($validated);

        return ApiResponse::success([
            'id' => $user->getPublicId(),
            'name' => $user->name,
            'email' => $user->email,
            'timezone' => $user->timezone,
        ]);
    }

    /**
     * POST /me/avatar
     */
    public function updateAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $request->validate([
            'avatar' => ['required', 'image', 'max:5120'], // 5 MB max
        ]);

        $path = $request->file('avatar')->store("avatars/{$user->id}", 'public');
        $avatarUrl = Storage::disk('public')->url($path);

        $user->update(['avatar_url' => $avatarUrl]);

        return ApiResponse::success([
            'avatar_url' => $avatarUrl,
        ]);
    }

    /**
     * POST /me/email
     */
    public function requestEmailChange(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string'],
        ]);

        if (! $user->password || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => ['The provided password is incorrect.'],
            ]);
        }

        // Store pending email in cache for 15 minutes
        cache()->put("email_change:{$user->id}", $validated['email'], now()->addMinutes(15));

        $this->emailCodeService->send($validated['email'], 'change_email', $user);

        return ApiResponse::success([
            'message' => 'Verification code sent to your new email address.',
        ]);
    }

    /**
     * POST /me/email/confirm
     */
    public function confirmEmailChange(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        $newEmail = cache()->get("email_change:{$user->id}");
        if (! $newEmail) {
            throw ValidationException::withMessages([
                'code' => ['No pending email change request found or it has expired.'],
            ]);
        }

        $this->emailCodeService->verify($newEmail, 'change_email', $validated['code']);

        $user->update([
            'email' => $newEmail,
            'email_verified_at' => now(),
        ]);

        cache()->forget("email_change:{$user->id}");

        return ApiResponse::success([
            'email' => $user->email,
            'message' => 'Email address changed successfully.',
        ]);
    }

    /**
     * POST /me/password
     */
    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed', 'regex:/[A-Za-z]/', 'regex:/[0-9]/'],
        ]);

        if (! $user->password || ! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        return ApiResponse::success(['message' => 'Password updated successfully.']);
    }

    /**
     * DELETE /me/providers/{provider}
     */
    public function disconnectProvider(Request $request, string $provider): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $providersCount = $user->authProviders()->count();
        if (! $user->hasPassword() && $providersCount <= 1) {
            throw ValidationException::withMessages([
                'provider' => ['You must set a password or connect another login provider before disconnecting this one.'],
            ]);
        }

        $user->authProviders()->where('provider', $provider)->delete();

        return ApiResponse::success(['message' => "{$provider} disconnected successfully."]);
    }

    /**
     * POST /me/export
     */
    public function export(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        ExportUserDataJob::dispatch($user);

        return ApiResponse::success([
            'message' => 'Your data export has been queued. You will receive an email with the download link once ready.',
        ]);
    }

    /**
     * DELETE /me
     */
    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $validated = $request->validate([
            'confirm' => ['required', 'string', 'in:DELETE'],
        ]);

        // Revoke all tokens
        $user->tokens()->delete();

        // Cancel scheduled posts
        $user->scheduledPosts()->update(['status' => 'cancelled']);

        // Check if there is an active store subscription
        $storeSubActive = $user->subscriptions()
            ->where(function ($query) {
                $query->whereIn('source', ['app_store', 'play_store', 'revenuecat'])
                    ->orWhereIn('gateway', ['app_store', 'play_store', 'revenuecat']);
            })
            ->where('status', 'active')
            ->exists();

        // Soft delete user
        $user->delete();

        return ApiResponse::success(
            data: ['message' => 'Your account has been deleted.'],
            meta: ['store_subscription_active' => $storeSubActive]
        );
    }

    /**
     * GET /me/usage
     */
    public function usage(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('unauthenticated', 'Unauthenticated.', status: 401);
        }

        $overview = Entitlements::for($user)->getUsageOverview();

        return ApiResponse::success($overview);
    }
}
