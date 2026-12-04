<?php

namespace App\Services\Social;

use App\Models\PlatformSetting;
use App\Models\SocialAccount;
use App\Models\User;
use App\Platforms\ConnectedAccount;
use App\Platforms\PlatformApiException;
use App\Platforms\PlatformRegistry;
use Exception;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class SocialAccountService
{
    public function __construct(protected PlatformRegistry $registry) {}

    /**
     * Supported platforms list with metadata.
     *
     * @var array<string, array{name: string, initial: string, color: string, default_account: string}>
     */
    public const PLATFORMS = [
        'tiktok' => ['name' => 'TikTok', 'initial' => 'T', 'color' => '#111827'],
        'instagram' => ['name' => 'Instagram Reels', 'initial' => 'I', 'color' => '#C13584'],
        'youtube' => ['name' => 'YouTube Shorts', 'initial' => 'Y', 'color' => '#CC0000'],
        'facebook' => ['name' => 'Facebook Reels', 'initial' => 'F', 'color' => '#1877F2'],
        'x' => ['name' => 'X', 'initial' => 'X', 'color' => '#111827'],
        'snapchat' => ['name' => 'Snapchat', 'initial' => 'S', 'color' => '#E8B400'],
        'pinterest' => ['name' => 'Pinterest', 'initial' => 'P', 'color' => '#E60023'],
        'linkedin' => ['name' => 'LinkedIn', 'initial' => 'L', 'color' => '#0A66C2'],
        'threads' => ['name' => 'Threads', 'initial' => '@', 'color' => '#111827'],
        'reddit' => ['name' => 'Reddit', 'initial' => 'R', 'color' => '#FF4500'],
        'vimeo' => ['name' => 'Vimeo', 'initial' => 'V', 'color' => '#1AB7EA'],
    ];

    /**
     * Get summary of all 11 platforms with user's connection status.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getConnectionsList(User $user): array
    {
        $accounts = SocialAccount::where('user_id', $user->id)->get()->keyBy('platform');
        $platformSettings = PlatformSetting::all()->keyBy('platform');

        $result = [];
        foreach (self::PLATFORMS as $key => $meta) {
            $setting = $platformSettings->get($key);
            $comingSoon = $this->registry->isComingSoon($key);
            $ready = $this->registry->isReady($key);
            $postingEnabled = $ready && ($setting ? (bool) $setting->posting_enabled : true);
            // Restreaming to platforms is not built yet, so live is coming soon everywhere.
            $liveEnabled = false;

            $account = $accounts->get($key);
            $isConnected = $account !== null && $account->status === 'connected';
            $needsReconnect = $account !== null && $account->status === 'needs_reconnect';

            $liveStatus = $account ? $account->live_status : 'unknown';
            $liveReason = $account ? $account->live_reason : null;

            $result[] = [
                'id' => $key,
                'key' => $key,
                'name' => $meta['name'],
                'initial' => $meta['initial'],
                'color' => $meta['color'],
                'connected' => $isConnected,
                'needs_reconnect' => $needsReconnect,
                'account' => $account ? $account->display_name : null,
                'external_id' => $account?->external_account_id,
                'posting_enabled' => $postingEnabled,
                'coming_soon' => $comingSoon,
                'can_connect' => $postingEnabled,
                'status_note' => $comingSoon ? 'Coming soon' : ($ready ? null : 'Not set up yet'),
                'live_enabled' => $liveEnabled,
                'live_status' => $liveStatus,
                'live_reason' => $liveReason,
                'live_eligible' => $liveStatus === 'allowed',
                'connected_account_id' => $account?->id,
                'updated_at' => $account?->updated_at?->diffForHumans(),
            ];
        }

        return $result;
    }

    /**
     * Build OAuth redirect authorization URL.
     */
    /**
     * Start signing in to a platform. The state ties the platform's redirect back to this user.
     *
     * @param  string  $client  web or mobile, so the callback knows where to send the person
     *
     * @throws PlatformApiException
     */
    public function getAuthorizationUrl(string $platform, User $user, string $redirectUri, string $client = 'web'): string
    {
        if (! isset(self::PLATFORMS[$platform])) {
            throw new Exception("Unsupported platform: {$platform}");
        }

        $adapter = $this->registry->adapter($platform);
        if (! $adapter) {
            throw new PlatformApiException(self::PLATFORMS[$platform]['name'].' is coming soon.');
        }
        if (! $adapter->isConfigured()) {
            throw new PlatformApiException(self::PLATFORMS[$platform]['name'].' is not set up yet. Please try again later.');
        }

        $state = Str::random(48);
        Cache::put("oauth_state:{$state}", [
            'user_id' => $user->id,
            'platform' => $platform,
            'client' => $client === 'mobile' ? 'mobile' : 'web',
        ], now()->addMinutes(15));

        return $adapter->authorizationUrl($state, $redirectUri);
    }

    /**
     * Finish signing in: check the state, swap the code for tokens and save the account.
     *
     * @return array{account: SocialAccount, client: string}
     *
     * @throws PlatformApiException
     */
    public function completeAuthorization(string $platform, string $state, string $code, string $redirectUri): array
    {
        /** @var array{user_id: int, platform: string, client: string}|null $pending */
        $pending = Cache::pull("oauth_state:{$state}");

        if (! $pending || $pending['platform'] !== $platform) {
            throw new PlatformApiException('This sign-in link has expired. Please connect again.');
        }

        $adapter = $this->registry->adapter($platform);
        $user = User::find($pending['user_id']);
        if (! $adapter || ! $user) {
            throw new PlatformApiException('This sign-in link has expired. Please connect again.');
        }

        return [
            'account' => $this->saveAccount($user, $platform, $adapter->connect($code, $redirectUri)),
            'client' => $pending['client'],
        ];
    }

    /**
     * Store a platform account with its encrypted tokens.
     */
    public function saveAccount(User $user, string $platform, ConnectedAccount $connected): SocialAccount
    {
        return SocialAccount::updateOrCreate(
            [
                'user_id' => $user->id,
                'platform' => $platform,
            ],
            [
                'external_account_id' => $connected->externalId,
                'display_name' => $connected->displayName,
                'account_type' => $connected->accountType,
                'access_token' => $connected->accessToken,
                'refresh_token' => $connected->refreshToken,
                'token_expires_at' => $connected->expiresAt,
                'scopes' => $connected->scopes,
                'can_post' => true,
                'live_status' => 'unavailable',
                'live_reason' => 'Going live on this platform is coming soon.',
                'live_checked_at' => now(),
                'status' => 'connected',
            ]
        );
    }

    /**
     * Create a simulated account for local development and tests only.
     *
     * @param  array<string, mixed>  $data
     */
    public function connectAccount(User $user, string $platform, array $data): SocialAccount
    {
        // Fake accounts with made-up tokens are only for local development and tests.
        if (! app()->environment('local', 'testing')) {
            throw new PlatformApiException('Connect accounts by signing in on the platform.');
        }

        $externalId = (string) ($data['external_account_id'] ?? 'ext_'.Str::random(10));
        $displayName = (string) ($data['display_name'] ?? ('@'.$user->name));
        $accessToken = (string) ($data['access_token'] ?? Str::random(64));
        $refreshToken = (string) ($data['refresh_token'] ?? Str::random(64));

        // Evaluate live streaming eligibility based on platform criteria
        $liveStatus = 'allowed';
        $liveReason = 'Account verified and eligible for RTMP ingestion.';

        if ($platform === 'tiktok') {
            $liveStatus = 'allowed';
            $liveReason = 'Connected with live permission. Ready to stream.';
        } elseif ($platform === 'youtube') {
            $liveStatus = 'allowed';
            $liveReason = 'Live streaming enabled on YouTube channel.';
        }

        return SocialAccount::updateOrCreate(
            [
                'user_id' => $user->id,
                'platform' => $platform,
                'external_account_id' => $externalId,
            ],
            [
                'display_name' => $displayName,
                'account_type' => $data['account_type'] ?? 'creator',
                'access_token' => $accessToken,
                'refresh_token' => $refreshToken,
                'token_expires_at' => now()->addDays(60),
                'scopes' => $data['scopes'] ?? ['publish', 'read'],
                'can_post' => true,
                'live_status' => $liveStatus,
                'live_reason' => $liveReason,
                'live_checked_at' => now(),
                'status' => 'connected',
            ]
        );
    }

    /**
     * Disconnect a social account.
     */
    public function disconnectAccount(User $user, string $platform): bool
    {
        return (bool) SocialAccount::where('user_id', $user->id)
            ->where('platform', $platform)
            ->delete();
    }
}
