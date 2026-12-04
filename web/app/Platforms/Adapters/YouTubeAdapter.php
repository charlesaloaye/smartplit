<?php

namespace App\Platforms\Adapters;

use App\Models\SocialAccount;
use App\Platforms\ConnectedAccount;
use App\Platforms\PlatformAdapter;
use App\Platforms\PlatformApiException;
use App\Platforms\PublishRequest;
use App\Platforms\PublishResult;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * YouTube Shorts via Google OAuth and the YouTube Data API v3.
 *
 * Docs: https://developers.google.com/identity/protocols/oauth2/web-server
 *       https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol
 */
class YouTubeAdapter implements PlatformAdapter
{
    protected const SCOPES = [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube.readonly',
    ];

    public function isConfigured(): bool
    {
        return filled(config('services.youtube.client_id')) && filled(config('services.youtube.client_secret'));
    }

    public function authorizationUrl(string $state, string $redirectUri): string
    {
        return 'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => config('services.youtube.client_id'),
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => implode(' ', self::SCOPES),
            'access_type' => 'offline',
            'prompt' => 'consent',
            'include_granted_scopes' => 'true',
            'state' => $state,
        ]);
    }

    public function connect(string $code, string $redirectUri): ConnectedAccount
    {
        $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'client_id' => config('services.youtube.client_id'),
            'client_secret' => config('services.youtube.client_secret'),
            'code' => $code,
            'grant_type' => 'authorization_code',
            'redirect_uri' => $redirectUri,
        ]);

        if ($response->failed()) {
            throw PlatformApiException::fromResponse('YouTube', $response, $response->json('error_description'));
        }

        $accessToken = (string) $response->json('access_token');

        $channel = Http::withToken($accessToken)
            ->get('https://www.googleapis.com/youtube/v3/channels', ['part' => 'snippet', 'mine' => 'true']);

        if ($channel->failed() || empty($channel->json('items.0.id'))) {
            throw new PlatformApiException('This Google account has no YouTube channel yet. Create one on YouTube, then connect again.');
        }

        return new ConnectedAccount(
            externalId: (string) $channel->json('items.0.id'),
            displayName: (string) ($channel->json('items.0.snippet.title') ?: 'YouTube channel'),
            accessToken: $accessToken,
            refreshToken: $response->json('refresh_token'),
            expiresAt: now()->addSeconds((int) $response->json('expires_in', 3600)),
            scopes: explode(' ', (string) $response->json('scope', '')),
            accountType: 'channel',
        );
    }

    public function refresh(SocialAccount $account): ?ConnectedAccount
    {
        if (! $account->refresh_token) {
            throw new PlatformApiException('YouTube needs you to sign in again.', needsReconnect: true);
        }

        $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'client_id' => config('services.youtube.client_id'),
            'client_secret' => config('services.youtube.client_secret'),
            'grant_type' => 'refresh_token',
            'refresh_token' => $account->refresh_token,
        ]);

        if ($response->failed()) {
            throw new PlatformApiException('YouTube needs you to sign in again.', needsReconnect: true);
        }

        return new ConnectedAccount(
            externalId: $account->external_account_id,
            displayName: $account->display_name,
            accessToken: (string) $response->json('access_token'),
            refreshToken: $account->refresh_token,
            expiresAt: now()->addSeconds((int) $response->json('expires_in', 3600)),
            scopes: $account->scopes ?? [],
            accountType: $account->account_type ?? 'channel',
        );
    }

    public function publish(SocialAccount $account, PublishRequest $request): PublishResult
    {
        // Videos up to 3 minutes in vertical format are shown as Shorts; the tag helps discovery.
        $title = Str::limit(trim($request->title) ?: 'New clip', 95, '');
        if (! str_contains(strtolower($title), '#shorts')) {
            $title .= ' #Shorts';
        }

        $session = Http::withToken((string) $account->access_token)
            ->withHeaders([
                'X-Upload-Content-Length' => (string) $request->sizeBytes,
                'X-Upload-Content-Type' => $request->mime,
            ])
            ->post('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', [
                'snippet' => [
                    'title' => $title,
                    'description' => Str::limit($request->caption, 4900, ''),
                    'categoryId' => '22',
                ],
                'status' => [
                    'privacyStatus' => config('services.youtube.privacy_status', 'public'),
                    'selfDeclaredMadeForKids' => false,
                ],
            ]);

        if ($session->failed() || ! $session->header('Location')) {
            throw PlatformApiException::fromResponse('YouTube', $session, $session->json('error.message'));
        }

        $stream = Storage::disk($request->disk)->readStream($request->path);
        if (! is_resource($stream)) {
            throw new PlatformApiException('The clip file could not be read.');
        }

        // The PSR stream owns the file handle and closes it when the request is done.
        $upload = Http::withToken((string) $account->access_token)
            ->timeout(900)
            ->withHeaders(['Content-Length' => (string) $request->sizeBytes])
            ->withBody(Utils::streamFor($stream), $request->mime)
            ->put($session->header('Location'));

        if ($upload->failed() || empty($upload->json('id'))) {
            throw PlatformApiException::fromResponse('YouTube', $upload, $upload->json('error.message'));
        }

        return PublishResult::posted((string) $upload->json('id'));
    }

    public function checkStatus(SocialAccount $account, string $externalId): PublishResult
    {
        return PublishResult::posted($externalId);
    }
}
