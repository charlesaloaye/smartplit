<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use App\Platforms\PlatformApiException;
use App\Platforms\PlatformRegistry;
use App\Services\Social\SocialAccountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class ConnectionController extends Controller
{
    public function __construct(
        protected SocialAccountService $socialAccountService,
        protected PlatformRegistry $registry,
    ) {}

    /**
     * List all 11 social platforms and user connection statuses.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $platforms = $this->socialAccountService->getConnectionsList($user);

        return response()->json([
            'platforms' => $platforms,
        ]);
    }

    /**
     * Get the platform's sign-in URL. Pass client=mobile from the app so the
     * platform's redirect sends the person back into the app.
     */
    public function redirect(Request $request, string $platform): JsonResponse
    {
        $setting = PlatformSetting::where('platform', $platform)->first();
        if ($setting && ! $setting->posting_enabled) {
            return response()->json([
                'message' => "Connecting {$platform} is turned off for now.",
                'code' => 'PLATFORM_DISABLED',
                'errors' => (object) [],
            ], 403);
        }

        try {
            $url = $this->socialAccountService->getAuthorizationUrl(
                $platform,
                $request->user(),
                $this->callbackUrl($platform),
                (string) $request->query('client', 'web'),
            );
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => $this->registry->isComingSoon($platform) ? 'COMING_SOON' : 'OAUTH_REDIRECT_FAILED',
                'errors' => (object) [],
            ], 409);
        }

        return response()->json([
            'platform' => $platform,
            'authorization_url' => $url,
        ]);
    }

    /**
     * Where the platform sends the browser after sign-in (GET, no app token).
     * The one-time state identifies the user.
     */
    public function oauthCallback(Request $request, string $platform): RedirectResponse
    {
        $state = (string) $request->query('state', '');
        $code = (string) $request->query('code', '');
        $client = (string) (Cache::get("oauth_state:{$state}")['client'] ?? 'web');

        if ($request->filled('error') || $code === '' || $state === '') {
            return $this->finish($client, $platform, false, 'Sign-in was cancelled.');
        }

        try {
            $result = $this->socialAccountService->completeAuthorization($platform, $state, $code, $this->callbackUrl($platform));
        } catch (PlatformApiException $e) {
            return $this->finish($client, $platform, false, $e->getMessage());
        } catch (\Throwable $e) {
            Log::warning("OAuth callback failed for {$platform}: ".$e->getMessage());

            return $this->finish($client, $platform, false, 'Something went wrong while connecting. Please try again.');
        }

        return $this->finish($result['client'], $platform, true);
    }

    /**
     * Finish sign-in from a client that received the code itself (JSON).
     * Without a code, local and test machines can create a simulated account.
     */
    public function callback(Request $request, string $platform): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['sometimes', 'string'],
            'state' => ['required_with:code', 'string'],
            'display_name' => ['sometimes', 'string', 'max:255'],
            'external_account_id' => ['sometimes', 'string', 'max:255'],
        ]);

        try {
            $account = isset($validated['code'])
                ? $this->socialAccountService->completeAuthorization($platform, $validated['state'], $validated['code'], $this->callbackUrl($platform))['account']
                : $this->socialAccountService->connectAccount($request->user(), $platform, $validated);
        } catch (PlatformApiException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'CONNECT_FAILED',
                'errors' => (object) [],
            ], 400);
        }

        return response()->json([
            'message' => "Connected {$account->display_name} on ".ucfirst($platform).'.',
            'account' => $account,
        ]);
    }

    /**
     * Disconnect an account.
     */
    public function disconnect(Request $request, string $platform): JsonResponse
    {
        $user = $request->user();
        $this->socialAccountService->disconnectAccount($user, $platform);

        return response()->json([
            'message' => "Disconnected {$platform} successfully.",
            'platform' => $platform,
        ]);
    }

    /**
     * Reconnecting means signing in on the platform again.
     */
    public function reconnect(Request $request, string $platform): JsonResponse
    {
        return $this->redirect($request, $platform);
    }

    protected function callbackUrl(string $platform): string
    {
        return url("/api/connections/{$platform}/callback");
    }

    protected function finish(string $client, string $platform, bool $connected, ?string $error = null): RedirectResponse
    {
        $base = $client === 'mobile'
            ? (string) config('app.mobile_callback_url')
            : rtrim((string) config('app.frontend_url'), '/').'/app/connections';

        $query = $connected ? ['connected' => $platform] : ['platform' => $platform, 'error' => $error];

        return redirect()->away($base.(str_contains($base, '?') ? '&' : '?').http_build_query($query));
    }
}
