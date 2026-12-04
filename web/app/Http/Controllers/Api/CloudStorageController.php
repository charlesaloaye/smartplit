<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\SocialAccount;
use App\Services\Storage\CloudStorageManager;
use App\Services\Storage\Providers\GoogleDriveProvider;
use App\Services\Storage\Providers\OneDriveProvider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CloudStorageController extends Controller
{
    public function __construct(
        protected CloudStorageManager $cloudStorageManager,
        protected GoogleDriveProvider $googleDrive,
        protected OneDriveProvider $oneDrive,
    ) {}

    /**
     * Get current user's connected cloud storage providers.
     */
    public function status(Request $request): JsonResponse
    {
        $user = $request->user();
        $status = $this->cloudStorageManager->getStatus($user);

        return response()->json($status);
    }

    /**
     * Start OAuth connection for Google Drive or OneDrive.
     */
    public function connect(Request $request, string $provider): JsonResponse
    {
        if (! in_array($provider, ['google_drive', 'onedrive'], true)) {
            return response()->json([
                'message' => 'Invalid cloud storage provider. Supported: google_drive, onedrive.',
                'code' => 'INVALID_PROVIDER',
            ], 400);
        }

        $user = $request->user();
        $state = Str::random(40);

        Cache::put("cloud_oauth_state:{$state}", [
            'user_id' => $user->id,
            'provider' => $provider,
            'client' => (string) $request->query('client', 'web'),
        ], 600); // 10 minutes

        $authUrl = match ($provider) {
            'google_drive' => $this->googleDrive->getAuthorizationUrl($state),
            'onedrive' => $this->oneDrive->getAuthorizationUrl($state),
        };

        return response()->json([
            'provider' => $provider,
            'authorization_url' => $authUrl,
            'state' => $state,
        ]);
    }

    /**
     * OAuth callback after user grants Google Drive / OneDrive access.
     */
    public function callback(Request $request, string $provider): RedirectResponse|JsonResponse
    {
        $state = (string) $request->query('state', '');
        $code = (string) $request->query('code', '');

        $cached = Cache::pull("cloud_oauth_state:{$state}");
        if (! $cached || empty($code)) {
            if ($request->wantsJson()) {
                return response()->json(['message' => 'Invalid or expired state.', 'code' => 'INVALID_STATE'], 400);
            }

            return redirect('/connections?error='.urlencode('Connection session expired. Please try again.'));
        }

        $userId = $cached['user_id'];
        $client = $cached['client'] ?? 'web';

        try {
            $tokenData = match ($provider) {
                'google_drive' => $this->googleDrive->exchangeCode($code),
                'onedrive' => $this->oneDrive->exchangeCode($code),
            };

            $userInfo = $tokenData['user_info'] ?? [];
            $displayName = match ($provider) {
                'google_drive' => ($userInfo['email'] ?? 'Google Drive').' (Drive)',
                'onedrive' => ($userInfo['userPrincipalName'] ?? $userInfo['displayName'] ?? 'OneDrive').' (OneDrive)',
            };
            $externalId = match ($provider) {
                'google_drive' => (string) ($userInfo['id'] ?? $userInfo['email'] ?? Str::uuid()),
                'onedrive' => (string) ($userInfo['id'] ?? Str::uuid()),
            };

            SocialAccount::updateOrCreate(
                [
                    'user_id' => $userId,
                    'platform' => $provider,
                ],
                [
                    'external_account_id' => $externalId,
                    'display_name' => $displayName,
                    'account_type' => 'cloud_storage',
                    'access_token' => $tokenData['access_token'],
                    'refresh_token' => $tokenData['refresh_token'] ?? null,
                    'token_expires_at' => Carbon::now()->addSeconds($tokenData['expires_in']),
                    'status' => 'connected',
                ]
            );

            if ($request->wantsJson()) {
                return response()->json([
                    'message' => "Successfully connected {$provider}.",
                    'provider' => $provider,
                    'display_name' => $displayName,
                ]);
            }

            return redirect('/connections?connected='.urlencode($provider === 'google_drive' ? 'Google Drive' : 'OneDrive'));
        } catch (\Throwable $e) {
            Log::error("Cloud storage connection failed for {$provider}: ".$e->getMessage());

            if ($request->wantsJson()) {
                return response()->json(['message' => $e->getMessage(), 'code' => 'OAUTH_FAILED'], 500);
            }

            return redirect('/connections?error='.urlencode($e->getMessage()));
        }
    }

    /**
     * Disconnect cloud storage provider.
     */
    public function disconnect(Request $request, string $provider): JsonResponse
    {
        $user = $request->user();

        SocialAccount::where('user_id', $user->id)
            ->where('platform', $provider)
            ->delete();

        return response()->json([
            'message' => "Disconnected {$provider} successfully.",
            'provider' => $provider,
        ]);
    }

    /**
     * Manually or automatically trigger sync of an Asset to user's Drive/OneDrive.
     */
    public function syncAsset(Request $request, string $uuid): JsonResponse
    {
        $user = $request->user();
        $asset = Asset::where('uuid', $uuid)->where('user_id', $user->id)->firstOrFail();

        $provider = $request->input('provider');

        try {
            $result = $this->cloudStorageManager->syncAssetToCloud($user, $asset, $provider);

            return response()->json([
                'message' => "Asset successfully synced to {$result['provider']} and local storage freed.",
                'sync' => $result,
                'asset' => $asset->fresh(),
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'CLOUD_SYNC_FAILED',
            ], 422);
        }
    }
}
