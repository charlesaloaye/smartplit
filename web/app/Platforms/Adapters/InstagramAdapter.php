<?php

namespace App\Platforms\Adapters;

use App\Models\SocialAccount;
use App\Platforms\ConnectedAccount;
use App\Platforms\PlatformAdapter;
use App\Platforms\PlatformApiException;
use App\Platforms\PublishRequest;
use App\Platforms\PublishResult;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Instagram Reels via Business Login for Instagram (professional accounts only).
 *
 * Docs: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login
 *       https://developers.facebook.com/docs/instagram-platform/content-publishing/
 */
class InstagramAdapter implements PlatformAdapter
{
    public const VERSION = 'v26.0';

    protected const GRAPH = 'https://graph.instagram.com';

    protected const SCOPES = ['instagram_business_basic', 'instagram_business_content_publish'];

    public function isConfigured(): bool
    {
        return filled(config('services.instagram.client_id')) && filled(config('services.instagram.client_secret'));
    }

    public function authorizationUrl(string $state, string $redirectUri): string
    {
        return 'https://www.instagram.com/oauth/authorize?'.http_build_query([
            'client_id' => config('services.instagram.client_id'),
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => implode(',', self::SCOPES),
            'state' => $state,
        ]);
    }

    public function connect(string $code, string $redirectUri): ConnectedAccount
    {
        $short = Http::asForm()->post('https://api.instagram.com/oauth/access_token', [
            'client_id' => config('services.instagram.client_id'),
            'client_secret' => config('services.instagram.client_secret'),
            'grant_type' => 'authorization_code',
            'redirect_uri' => $redirectUri,
            // Instagram appends "#_" to the code in the redirect.
            'code' => Str::before($code, '#_'),
        ]);

        $shortToken = $short->json('access_token') ?? $short->json('data.0.access_token');
        $userId = $short->json('user_id') ?? $short->json('data.0.user_id');

        if ($short->failed() || ! $shortToken) {
            throw PlatformApiException::fromResponse('Instagram', $short, $short->json('error_message') ?? $short->json('error.message'));
        }

        $long = Http::get(self::GRAPH.'/access_token', [
            'grant_type' => 'ig_exchange_token',
            'client_secret' => config('services.instagram.client_secret'),
            'access_token' => $shortToken,
        ]);
        if ($long->failed()) {
            throw PlatformApiException::fromResponse('Instagram', $long, $long->json('error.message'));
        }

        $token = (string) $long->json('access_token');
        $me = Http::get(self::GRAPH.'/'.self::VERSION.'/me', ['fields' => 'user_id,username', 'access_token' => $token]);

        return new ConnectedAccount(
            externalId: (string) ($me->json('user_id') ?? $userId),
            displayName: '@'.($me->json('username') ?? 'instagram'),
            accessToken: $token,
            expiresAt: now()->addSeconds((int) $long->json('expires_in', 60 * 24 * 3600)),
            scopes: self::SCOPES,
            accountType: 'professional',
        );
    }

    public function refresh(SocialAccount $account): ?ConnectedAccount
    {
        $response = Http::get(self::GRAPH.'/refresh_access_token', [
            'grant_type' => 'ig_refresh_token',
            'access_token' => $account->access_token,
        ]);

        if ($response->failed() || empty($response->json('access_token'))) {
            throw new PlatformApiException('Instagram needs you to sign in again.', needsReconnect: true);
        }

        return new ConnectedAccount(
            externalId: $account->external_account_id,
            displayName: $account->display_name,
            accessToken: (string) $response->json('access_token'),
            expiresAt: now()->addSeconds((int) $response->json('expires_in', 60 * 24 * 3600)),
            scopes: $account->scopes ?? self::SCOPES,
            accountType: $account->account_type ?? 'professional',
        );
    }

    public function publish(SocialAccount $account, PublishRequest $request): PublishResult
    {
        $container = Http::withToken((string) $account->access_token)
            ->asJson()
            ->post(self::GRAPH.'/'.self::VERSION."/{$account->external_account_id}/media", [
                'media_type' => 'REELS',
                'video_url' => $request->publicUrl,
                'caption' => Str::limit($request->caption, 2150, ''),
            ]);

        if ($container->failed() || empty($container->json('id'))) {
            throw PlatformApiException::fromResponse('Instagram', $container, $container->json('error.message'));
        }

        // Instagram downloads and processes the video first; publishing happens in checkStatus.
        return PublishResult::processing((string) $container->json('id'));
    }

    public function checkStatus(SocialAccount $account, string $externalId): PublishResult
    {
        $status = Http::withToken((string) $account->access_token)
            ->get(self::GRAPH.'/'.self::VERSION."/{$externalId}", ['fields' => 'status_code']);

        if ($status->failed()) {
            throw PlatformApiException::fromResponse('Instagram', $status, $status->json('error.message'));
        }

        return match ($status->json('status_code')) {
            'FINISHED' => $this->publishContainer($account, $externalId),
            'ERROR' => PublishResult::failed($externalId, 'Instagram could not process this video.'),
            'EXPIRED' => PublishResult::failed($externalId, 'Instagram took too long to process this video. Please post it again.'),
            'PUBLISHED' => PublishResult::posted($externalId),
            default => PublishResult::processing($externalId),
        };
    }

    protected function publishContainer(SocialAccount $account, string $containerId): PublishResult
    {
        $published = Http::withToken((string) $account->access_token)
            ->asJson()
            ->post(self::GRAPH.'/'.self::VERSION."/{$account->external_account_id}/media_publish", [
                'creation_id' => $containerId,
            ]);

        if ($published->failed() || empty($published->json('id'))) {
            throw PlatformApiException::fromResponse('Instagram', $published, $published->json('error.message'));
        }

        return PublishResult::posted((string) $published->json('id'));
    }
}
