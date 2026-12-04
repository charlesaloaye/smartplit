<?php

namespace App\Platforms\Adapters;

use App\Models\SocialAccount;
use App\Platforms\ConnectedAccount;
use App\Platforms\PlatformAdapter;
use App\Platforms\PlatformApiException;
use App\Platforms\PublishRequest;
use App\Platforms\PublishResult;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * TikTok Login Kit and Content Posting API (Direct Post, file upload).
 *
 * Docs: https://developers.tiktok.com/doc/login-kit-web
 *       https://developers.tiktok.com/doc/oauth-user-access-token-management
 *       https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
 *       https://developers.tiktok.com/doc/content-posting-api-media-transfer-guide
 *       https://developers.tiktok.com/doc/content-posting-api-reference-query-creator-info
 *       https://developers.tiktok.com/doc/content-posting-api-reference-get-video-status
 *
 * Until TikTok audits the app, posts are only visible to the creator (private).
 */
class TikTokAdapter implements PlatformAdapter
{
    protected const API = 'https://open.tiktokapis.com/v2';

    protected const SCOPES = ['user.info.basic', 'video.upload', 'video.publish'];

    /** 10 MB chunks: inside TikTok's 5 MB to 64 MB range. */
    protected const CHUNK_SIZE = 10_000_000;

    public function isConfigured(): bool
    {
        return filled(config('services.tiktok.client_key')) && filled(config('services.tiktok.client_secret'));
    }

    public function authorizationUrl(string $state, string $redirectUri): string
    {
        return 'https://www.tiktok.com/v2/auth/authorize/?'.http_build_query([
            'client_key' => config('services.tiktok.client_key'),
            'response_type' => 'code',
            'scope' => implode(',', self::SCOPES),
            'redirect_uri' => $redirectUri,
            'state' => $state,
        ]);
    }

    public function connect(string $code, string $redirectUri): ConnectedAccount
    {
        $response = Http::asForm()->post(self::API.'/oauth/token/', [
            'client_key' => config('services.tiktok.client_key'),
            'client_secret' => config('services.tiktok.client_secret'),
            'code' => $code,
            'grant_type' => 'authorization_code',
            'redirect_uri' => $redirectUri,
        ]);

        if ($response->failed() || empty($response->json('access_token'))) {
            throw PlatformApiException::fromResponse('TikTok', $response, $response->json('error_description'));
        }

        $tokens = $this->tokensFrom($response, (string) $response->json('open_id'));
        $creator = $this->creatorInfo($tokens->accessToken);

        return new ConnectedAccount(
            externalId: $tokens->externalId,
            displayName: '@'.ltrim((string) ($creator['creator_username'] ?? $creator['creator_nickname'] ?? 'tiktok'), '@'),
            accessToken: $tokens->accessToken,
            refreshToken: $tokens->refreshToken,
            expiresAt: $tokens->expiresAt,
            scopes: $tokens->scopes,
        );
    }

    public function refresh(SocialAccount $account): ?ConnectedAccount
    {
        if (! $account->refresh_token) {
            throw new PlatformApiException('TikTok needs you to sign in again.', needsReconnect: true);
        }

        $response = Http::asForm()->post(self::API.'/oauth/token/', [
            'client_key' => config('services.tiktok.client_key'),
            'client_secret' => config('services.tiktok.client_secret'),
            'grant_type' => 'refresh_token',
            'refresh_token' => $account->refresh_token,
        ]);

        if ($response->failed() || empty($response->json('access_token'))) {
            throw new PlatformApiException('TikTok needs you to sign in again.', needsReconnect: true);
        }

        $tokens = $this->tokensFrom($response, $account->external_account_id);

        // TikTok may rotate the refresh token, so always keep the newest one.
        return new ConnectedAccount(
            externalId: $account->external_account_id,
            displayName: $account->display_name,
            accessToken: $tokens->accessToken,
            refreshToken: $tokens->refreshToken ?? $account->refresh_token,
            expiresAt: $tokens->expiresAt,
            scopes: $tokens->scopes,
        );
    }

    public function publish(SocialAccount $account, PublishRequest $request): PublishResult
    {
        $token = (string) $account->access_token;
        $creator = $this->creatorInfo($token);

        $privacyOptions = (array) ($creator['privacy_level_options'] ?? []);
        $preferred = (string) config('services.tiktok.privacy_level', 'PUBLIC_TO_EVERYONE');
        $privacy = in_array($preferred, $privacyOptions, true) ? $preferred : ($privacyOptions[0] ?? 'SELF_ONLY');

        $size = $request->sizeBytes;
        $chunkSize = $size <= self::CHUNK_SIZE ? $size : self::CHUNK_SIZE;
        $chunkCount = max(1, intdiv($size, $chunkSize));

        $init = Http::withToken($token)->asJson()->post(self::API.'/post/publish/video/init/', [
            'post_info' => [
                'title' => Str::limit($request->caption ?: $request->title, 2100, ''),
                'privacy_level' => $privacy,
                'disable_comment' => (bool) ($creator['comment_disabled'] ?? false),
                'disable_duet' => (bool) ($creator['duet_disabled'] ?? false),
                'disable_stitch' => (bool) ($creator['stitch_disabled'] ?? false),
            ],
            'source_info' => [
                'source' => 'FILE_UPLOAD',
                'video_size' => $size,
                'chunk_size' => $chunkSize,
                'total_chunk_count' => $chunkCount,
            ],
        ]);

        $this->assertOk($init);
        $publishId = (string) $init->json('data.publish_id');
        $uploadUrl = (string) $init->json('data.upload_url');

        $stream = Storage::disk($request->disk)->readStream($request->path);
        if (! is_resource($stream)) {
            throw new PlatformApiException('The clip file could not be read.');
        }

        try {
            for ($chunk = 0; $chunk < $chunkCount; $chunk++) {
                $first = $chunk * $chunkSize;
                // The last chunk carries any bytes left over.
                $last = $chunk === $chunkCount - 1 ? $size - 1 : $first + $chunkSize - 1;
                $bytes = (string) stream_get_contents($stream, $last - $first + 1);

                $put = Http::timeout(600)
                    ->withHeaders([
                        'Content-Range' => "bytes {$first}-{$last}/{$size}",
                        'Content-Length' => (string) strlen($bytes),
                    ])
                    ->withBody($bytes, $request->mime)
                    ->put($uploadUrl);

                if (! in_array($put->status(), [200, 201, 206], true)) {
                    throw PlatformApiException::fromResponse('TikTok', $put, 'the video upload stopped');
                }
            }
        } finally {
            fclose($stream);
        }

        return PublishResult::processing($publishId);
    }

    public function checkStatus(SocialAccount $account, string $externalId): PublishResult
    {
        $response = Http::withToken((string) $account->access_token)
            ->asJson()
            ->post(self::API.'/post/publish/status/fetch/', ['publish_id' => $externalId]);

        $this->assertOk($response);

        return match ($response->json('data.status')) {
            'PUBLISH_COMPLETE' => PublishResult::posted((string) ($response->json('data.publicaly_available_post_id.0') ?? $externalId)),
            'FAILED' => PublishResult::failed($externalId, 'TikTok could not post this video: '.($response->json('data.fail_reason') ?? 'unknown reason').'.'),
            default => PublishResult::processing($externalId),
        };
    }

    /**
     * @return array<string, mixed>
     */
    protected function creatorInfo(string $accessToken): array
    {
        $response = Http::withToken($accessToken)->asJson()->post(self::API.'/post/publish/creator_info/query/', (object) []);
        $this->assertOk($response);

        return (array) $response->json('data', []);
    }

    protected function tokensFrom(Response $response, string $openId): ConnectedAccount
    {
        return new ConnectedAccount(
            externalId: $openId,
            displayName: '',
            accessToken: (string) $response->json('access_token'),
            refreshToken: $response->json('refresh_token'),
            expiresAt: now()->addSeconds((int) $response->json('expires_in', 86400)),
            scopes: array_filter(explode(',', (string) $response->json('scope', ''))),
        );
    }

    protected function assertOk(Response $response): void
    {
        $code = $response->json('error.code');

        if ($response->failed() || ($code !== null && $code !== 'ok')) {
            throw PlatformApiException::fromResponse('TikTok', $response, $response->json('error.message') ?: $code);
        }
    }
}
