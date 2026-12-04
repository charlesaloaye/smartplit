<?php

namespace App\Services\Storage\Providers;

use App\Models\SocialAccount;
use App\Models\User;
use Exception;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GoogleDriveProvider
{
    protected const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

    protected const TOKEN_URL = 'https://oauth2.googleapis.com/token';

    protected const API_BASE = 'https://www.googleapis.com/drive/v3';

    protected const UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3/files';

    /**
     * Build OAuth authorization URL.
     */
    public function getAuthorizationUrl(string $state, ?string $redirectUri = null): string
    {
        $config = config('services.google_drive');
        $redirect = $redirectUri ?: $config['redirect_uri'];

        $params = [
            'client_id' => $config['client_id'],
            'redirect_uri' => $redirect,
            'response_type' => 'code',
            'scope' => implode(' ', $config['scopes']),
            'access_type' => 'offline',
            'prompt' => 'consent select_account',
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
        $config = config('services.google_drive');
        $redirect = $redirectUri ?: $config['redirect_uri'];

        $response = Http::asForm()->post(self::TOKEN_URL, [
            'code' => $code,
            'client_id' => $config['client_id'],
            'client_secret' => $config['client_secret'],
            'redirect_uri' => $redirect,
            'grant_type' => 'authorization_code',
        ]);

        if (! $response->successful()) {
            Log::error('Google Drive token exchange failed', ['response' => $response->body()]);
            throw new Exception('Failed to connect Google Drive: '.($response->json('error_description') ?: 'Invalid response.'));
        }

        $data = $response->json();
        $accessToken = $data['access_token'];

        // Get user profile details
        $userResponse = Http::withToken($accessToken)
            ->get('https://www.googleapis.com/oauth2/v2/userinfo');

        $userInfo = $userResponse->successful() ? $userResponse->json() : [];

        return [
            'access_token' => $accessToken,
            'refresh_token' => $data['refresh_token'] ?? null,
            'expires_in' => (int) ($data['expires_in'] ?? 3600),
            'user_info' => $userInfo,
        ];
    }

    /**
     * Get a valid access token for the user's connected Google Drive account.
     */
    public function getValidToken(SocialAccount $account): string
    {
        if ($account->token_expires_at && $account->token_expires_at->isFuture()) {
            return (string) $account->access_token;
        }

        if (! $account->refresh_token) {
            return (string) $account->access_token;
        }

        $config = config('services.google_drive');
        $response = Http::asForm()->post(self::TOKEN_URL, [
            'client_id' => $config['client_id'],
            'client_secret' => $config['client_secret'],
            'refresh_token' => $account->refresh_token,
            'grant_type' => 'refresh_token',
        ]);

        if (! $response->successful()) {
            throw new Exception('Google Drive session expired. Please reconnect your account.');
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
     * Upload a local video file to the user's Google Drive inside 'SmartSplit' folder.
     *
     * @return array{file_id: string, name: string, web_view_link: string|null, web_content_link: string|null, size_bytes: int}
     */
    public function uploadFile(SocialAccount $account, string $localFilePath, string $filename, string $folderName = 'SmartSplit'): array
    {
        if (! file_exists($localFilePath)) {
            throw new Exception("File not found at: {$localFilePath}");
        }

        $accessToken = $this->getValidToken($account);
        $folderId = $this->getOrCreateFolder($accessToken, $folderName);
        $fileSize = filesize($localFilePath);
        $mimeType = mime_content_type($localFilePath) ?: 'video/mp4';

        // 1. Initiate Resumable Upload Session
        $initResponse = Http::withToken($accessToken)
            ->withHeaders([
                'X-Upload-Content-Type' => $mimeType,
                'X-Upload-Content-Length' => (string) $fileSize,
            ])
            ->post(self::UPLOAD_BASE.'?uploadType=resumable', [
                'name' => $filename,
                'parents' => [$folderId],
            ]);

        if (! $initResponse->successful() || ! $initResponse->header('Location')) {
            throw new Exception('Failed to initiate Google Drive upload session: '.$initResponse->body());
        }

        $uploadUrl = $initResponse->header('Location');

        // 2. Stream File in 5MB Chunks
        $chunkSize = 5 * 1024 * 1024;
        $handle = fopen($localFilePath, 'rb');
        if (! $handle) {
            throw new Exception("Unable to open local file for reading: {$localFilePath}");
        }

        $uploadedBytes = 0;
        $finalData = null;

        while (! feof($handle)) {
            $chunk = fread($handle, $chunkSize);
            if ($chunk === false) {
                break;
            }

            $currentChunkLength = strlen($chunk);
            $startByte = $uploadedBytes;
            $endByte = $startByte + $currentChunkLength - 1;

            $chunkResponse = Http::withHeaders([
                'Content-Length' => (string) $currentChunkLength,
                'Content-Range' => "bytes {$startByte}-{$endByte}/{$fileSize}",
                'Content-Type' => $mimeType,
            ])
                ->withBody($chunk, $mimeType)
                ->put($uploadUrl);

            $uploadedBytes += $currentChunkLength;

            if ($chunkResponse->status() === 200 || $chunkResponse->status() === 201) {
                $finalData = $chunkResponse->json();
                break;
            }
        }

        fclose($handle);

        if (! $finalData || empty($finalData['id'])) {
            throw new Exception('Google Drive upload did not return a valid file ID.');
        }

        // 3. Fetch web view and download links
        $fileDetails = Http::withToken($accessToken)
            ->get(self::API_BASE."/files/{$finalData['id']}", [
                'fields' => 'id, name, webViewLink, webContentLink, size',
            ])
            ->json();

        return [
            'file_id' => $finalData['id'],
            'name' => $fileDetails['name'] ?? $filename,
            'web_view_link' => $fileDetails['webViewLink'] ?? null,
            'web_content_link' => $fileDetails['webContentLink'] ?? null,
            'size_bytes' => (int) ($fileDetails['size'] ?? $fileSize),
        ];
    }

    /**
     * Get or create folder in Google Drive root.
     */
    protected function getOrCreateFolder(string $accessToken, string $folderName): string
    {
        // Check if folder exists
        $search = Http::withToken($accessToken)
            ->get(self::API_BASE.'/files', [
                'q' => "mimeType = 'application/vnd.google-apps.folder' and name = '{$folderName}' and trashed = false",
                'fields' => 'files(id, name)',
                'spaces' => 'drive',
            ]);

        if ($search->successful()) {
            $files = $search->json('files');
            if (! empty($files[0]['id'])) {
                return $files[0]['id'];
            }
        }

        // Create folder
        $create = Http::withToken($accessToken)
            ->post(self::API_BASE.'/files', [
                'name' => $folderName,
                'mimeType' => 'application/vnd.google-apps.folder',
            ]);

        if (! $create->successful() || ! $create->json('id')) {
            throw new Exception('Failed to create SmartSplit folder in Google Drive: '.$create->body());
        }

        return $create->json('id');
    }
}
