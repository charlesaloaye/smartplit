<?php

namespace App\Services\Storage\Providers;

use App\Models\SocialAccount;
use Exception;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OneDriveProvider
{
    protected const AUTH_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize';

    protected const TOKEN_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';

    protected const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';

    /**
     * Build OAuth authorization URL.
     */
    public function getAuthorizationUrl(string $state, ?string $redirectUri = null): string
    {
        $config = config('services.onedrive');
        $redirect = $redirectUri ?: $config['redirect_uri'];

        $params = [
            'client_id' => $config['client_id'],
            'redirect_uri' => $redirect,
            'response_type' => 'code',
            'scope' => implode(' ', $config['scopes']),
            'response_mode' => 'query',
            'state' => $state,
        ];

        return self::AUTH_URL.'?'.http_build_query($params);
    }

    /**
     * Exchange auth code for access & refresh tokens.
     *
     * @return array{access_token: string, refresh_token: string|null, expires_in: int, user_info: array<string, mixed>}
     */
    public function exchangeCode(string $code, ?string $redirectUri = null): array
    {
        $config = config('services.onedrive');
        $redirect = $redirectUri ?: $config['redirect_uri'];

        $response = Http::asForm()->post(self::TOKEN_URL, [
            'code' => $code,
            'client_id' => $config['client_id'],
            'client_secret' => $config['client_secret'],
            'redirect_uri' => $redirect,
            'grant_type' => 'authorization_code',
        ]);

        if (! $response->successful()) {
            Log::error('OneDrive token exchange failed', ['response' => $response->body()]);
            throw new Exception('Failed to connect OneDrive: '.($response->json('error_description') ?: 'Invalid response.'));
        }

        $data = $response->json();
        $accessToken = $data['access_token'];

        // Get user details
        $userResponse = Http::withToken($accessToken)
            ->get(self::GRAPH_BASE.'/me');

        $userInfo = $userResponse->successful() ? $userResponse->json() : [];

        return [
            'access_token' => $accessToken,
            'refresh_token' => $data['refresh_token'] ?? null,
            'expires_in' => (int) ($data['expires_in'] ?? 3600),
            'user_info' => $userInfo,
        ];
    }

    /**
     * Get a valid access token.
     */
    public function getValidToken(SocialAccount $account): string
    {
        if ($account->token_expires_at && $account->token_expires_at->isFuture()) {
            return (string) $account->access_token;
        }

        if (! $account->refresh_token) {
            return (string) $account->access_token;
        }

        $config = config('services.onedrive');
        $response = Http::asForm()->post(self::TOKEN_URL, [
            'client_id' => $config['client_id'],
            'client_secret' => $config['client_secret'],
            'refresh_token' => $account->refresh_token,
            'grant_type' => 'refresh_token',
        ]);

        if (! $response->successful()) {
            throw new Exception('OneDrive session expired. Please reconnect your account.');
        }

        $data = $response->json();
        $newAccessToken = $data['access_token'];
        $expiresIn = (int) ($data['expires_in'] ?? 3600);

        $account->update([
            'access_token' => $newAccessToken,
            'token_expires_at' => Carbon::now()->addSeconds($expiresIn),
        ]);

        return $newAccessToken;
    }

    /**
     * Upload a local video file to the user's OneDrive inside 'SmartSplit' folder.
     *
     * @return array{file_id: string, name: string, web_view_link: string|null, web_content_link: string|null, size_bytes: int}
     */
    public function uploadFile(SocialAccount $account, string $localFilePath, string $filename, string $folderName = 'SmartSplit'): array
    {
        if (! file_exists($localFilePath)) {
            throw new Exception("File not found at: {$localFilePath}");
        }

        $accessToken = $this->getValidToken($account);
        $fileSize = filesize($localFilePath);

        // 1. Create upload session in special approot or root/SmartSplit
        $cleanFilename = rawurlencode($filename);
        $sessionResponse = Http::withToken($accessToken)
            ->post(self::GRAPH_BASE."/me/drive/root:/{$folderName}/{$cleanFilename}:/createUploadSession", [
                'item' => [
                    '@microsoft.graph.conflictBehavior' => 'rename',
                    'name' => $filename,
                ],
            ]);

        if (! $sessionResponse->successful() || empty($sessionResponse['uploadUrl'])) {
            throw new Exception('Failed to create OneDrive upload session: '.$sessionResponse->body());
        }

        $uploadUrl = $sessionResponse['uploadUrl'];

        // 2. Upload file in chunks (must be multiple of 327,680 bytes; e.g. 3,276,800 bytes = 3.2MB)
        $chunkSize = 3276800;
        $handle = fopen($localFilePath, 'rb');
        if (! $handle) {
            throw new Exception("Unable to open local file: {$localFilePath}");
        }

        $uploadedBytes = 0;
        $finalData = null;

        while (! feof($handle)) {
            $chunk = fread($handle, $chunkSize);
            if ($chunk === false) {
                break;
            }

            $currentLength = strlen($chunk);
            $startByte = $uploadedBytes;
            $endByte = $startByte + $currentLength - 1;

            $chunkResponse = Http::withHeaders([
                'Content-Length' => (string) $currentLength,
                'Content-Range' => "bytes {$startByte}-{$endByte}/{$fileSize}",
            ])
                ->withBody($chunk, 'application/octet-stream')
                ->put($uploadUrl);

            $uploadedBytes += $currentLength;

            if ($chunkResponse->status() === 200 || $chunkResponse->status() === 201) {
                $finalData = $chunkResponse->json();
                break;
            }
        }

        fclose($handle);

        if (! $finalData || empty($finalData['id'])) {
            throw new Exception('OneDrive upload did not complete properly.');
        }

        return [
            'file_id' => $finalData['id'],
            'name' => $finalData['name'] ?? $filename,
            'web_view_link' => $finalData['webUrl'] ?? null,
            'web_content_link' => $finalData['@microsoft.graph.downloadUrl'] ?? null,
            'size_bytes' => (int) ($finalData['size'] ?? $fileSize),
        ];
    }
}
