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
 * Facebook Pages via Facebook Login and the Graph API.
 * Posts go to the first Page the person manages; the Page token does not expire.
 *
 * Docs: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow
 *       https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived
 *       https://developers.facebook.com/docs/graph-api/reference/page/videos/
 */
class FacebookAdapter implements PlatformAdapter
{
    public const VERSION = 'v26.0';

    protected const SCOPES = ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'];

    public function isConfigured(): bool
    {
        return filled(config('services.facebook.client_id')) && filled(config('services.facebook.client_secret'));
    }

    public function authorizationUrl(string $state, string $redirectUri): string
    {
        return 'https://www.facebook.com/'.self::VERSION.'/dialog/oauth?'.http_build_query([
            'client_id' => config('services.facebook.client_id'),
            'redirect_uri' => $redirectUri,
            'state' => $state,
            'response_type' => 'code',
            'scope' => implode(',', self::SCOPES),
        ]);
    }

    public function connect(string $code, string $redirectUri): ConnectedAccount
    {
        $graph = 'https://graph.facebook.com/'.self::VERSION;

        $short = Http::get("{$graph}/oauth/access_token", [
            'client_id' => config('services.facebook.client_id'),
            'client_secret' => config('services.facebook.client_secret'),
            'redirect_uri' => $redirectUri,
            'code' => $code,
        ]);
        if ($short->failed()) {
            throw PlatformApiException::fromResponse('Facebook', $short, $short->json('error.message'));
        }

        $long = Http::get("{$graph}/oauth/access_token", [
            'grant_type' => 'fb_exchange_token',
            'client_id' => config('services.facebook.client_id'),
            'client_secret' => config('services.facebook.client_secret'),
            'fb_exchange_token' => $short->json('access_token'),
        ]);
        if ($long->failed()) {
            throw PlatformApiException::fromResponse('Facebook', $long, $long->json('error.message'));
        }

        $userToken = (string) $long->json('access_token');
        $me = Http::get("{$graph}/me", ['fields' => 'id', 'access_token' => $userToken]);

        $pages = Http::get("{$graph}/{$me->json('id')}/accounts", [
            'fields' => 'id,name,access_token',
            'access_token' => $userToken,
        ]);
        $page = $pages->json('data.0');

        if ($pages->failed() || ! is_array($page) || empty($page['access_token'])) {
            throw new PlatformApiException('No Facebook Page found. SmartSplit posts to a Page you manage, so create or join one, then connect again.');
        }

        return new ConnectedAccount(
            externalId: (string) $page['id'],
            displayName: (string) $page['name'],
            accessToken: (string) $page['access_token'],
            scopes: self::SCOPES,
            accountType: 'page',
        );
    }

    public function refresh(SocialAccount $account): ?ConnectedAccount
    {
        return null;
    }

    public function publish(SocialAccount $account, PublishRequest $request): PublishResult
    {
        $response = Http::timeout(120)->asForm()->post(
            'https://graph-video.facebook.com/'.self::VERSION."/{$account->external_account_id}/videos",
            [
                'access_token' => $account->access_token,
                'file_url' => $request->publicUrl,
                'title' => Str::limit($request->title, 250, ''),
                'description' => $request->caption,
                'published' => 'true',
            ]
        );

        if ($response->failed() || empty($response->json('id'))) {
            throw PlatformApiException::fromResponse('Facebook', $response, $response->json('error.message'));
        }

        return PublishResult::posted((string) $response->json('id'));
    }

    public function checkStatus(SocialAccount $account, string $externalId): PublishResult
    {
        return PublishResult::posted($externalId);
    }
}
