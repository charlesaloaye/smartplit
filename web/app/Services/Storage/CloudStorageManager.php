<?php

namespace App\Services\Storage;

use App\Models\Asset;
use App\Models\SocialAccount;
use App\Models\User;
use App\Services\Storage\Providers\GoogleDriveProvider;
use App\Services\Storage\Providers\OneDriveProvider;
use Exception;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class CloudStorageManager
{
    public function __construct(
        protected GoogleDriveProvider $googleDrive,
        protected OneDriveProvider $oneDrive,
    ) {}

    /**
     * Get user's cloud storage connection statuses and quota info.
     *
     * @return array<string, mixed>
     */
    public function getStatus(User $user): array
    {
        $accounts = SocialAccount::where('user_id', $user->id)
            ->whereIn('platform', ['google_drive', 'onedrive'])
            ->get()
            ->keyBy('platform');

        $google = $accounts->get('google_drive');
        $oneDrive = $accounts->get('onedrive');

        return [
            'providers' => [
                'google_drive' => [
                    'name' => 'Google Drive',
                    'connected' => $google !== null && $google->status === 'connected',
                    'account_name' => $google?->display_name,
                    'connected_at' => $google?->created_at?->toIso8601String(),
                ],
                'onedrive' => [
                    'name' => 'Microsoft OneDrive',
                    'connected' => $oneDrive !== null && $oneDrive->status === 'connected',
                    'account_name' => $oneDrive?->display_name,
                    'connected_at' => $oneDrive?->created_at?->toIso8601String(),
                ],
            ],
            'auto_sync' => (bool) ($user->settings['auto_sync_to_cloud_storage'] ?? true),
            'default_provider' => $user->settings['default_cloud_storage_provider'] ?? ($google ? 'google_drive' : ($oneDrive ? 'onedrive' : null)),
        ];
    }

    /**
     * Sync an Asset to the user's connected cloud storage provider and evict local disk copy.
     *
     * @return array{provider: string, file_id: string, view_url: string|null, evicted_from_server: bool}
     */
    public function syncAssetToCloud(User $user, Asset $asset, ?string $provider = null): array
    {
        $chosenProvider = $provider ?: ($user->settings['default_cloud_storage_provider'] ?? null);

        if (! $chosenProvider) {
            $hasGoogle = SocialAccount::where('user_id', $user->id)->where('platform', 'google_drive')->where('status', 'connected')->exists();
            $chosenProvider = $hasGoogle ? 'google_drive' : 'onedrive';
        }

        /** @var SocialAccount|null $account */
        $account = SocialAccount::where('user_id', $user->id)
            ->where('platform', $chosenProvider)
            ->where('status', 'connected')
            ->first();

        if (! $account) {
            throw new Exception("No active {$chosenProvider} connection found for this user.");
        }

        // Get local path or temporary disk copy
        $disk = Storage::disk($asset->disk);
        if (! $disk->exists($asset->path)) {
            throw new Exception("Asset source file does not exist on disk {$asset->disk}.");
        }

        $tempPath = tempnam(sys_get_temp_dir(), 'smartsplit_sync_');
        if (! $tempPath) {
            throw new Exception('Unable to allocate temporary scratch space.');
        }

        // Stream file to temporary scratch space
        $stream = $disk->readStream($asset->path);
        file_put_contents($tempPath, stream_get_contents($stream));
        if (is_resource($stream)) {
            fclose($stream);
        }

        $filename = ($asset->title ?: $asset->uuid).'.mp4';
        $uploadResult = null;

        try {
            if ($chosenProvider === 'google_drive') {
                $uploadResult = $this->googleDrive->uploadFile($account, $tempPath, $filename, 'SmartSplit');
            } elseif ($chosenProvider === 'onedrive') {
                $uploadResult = $this->oneDrive->uploadFile($account, $tempPath, $filename, 'SmartSplit');
            } else {
                throw new Exception("Unsupported cloud storage provider: {$chosenProvider}");
            }
        } finally {
            if (file_exists($tempPath)) {
                @unlink($tempPath);
            }
        }

        // Evict local server storage to keep platform storage at $0.00!
        $originalDisk = $asset->disk;
        $originalPath = $asset->path;

        // If local disk was used, delete the server file to free space
        if (in_array($originalDisk, ['local', 'public', 's3'], true)) {
            try {
                $disk->delete($originalPath);
            } catch (\Throwable $e) {
                Log::warning("Could not delete evicted asset file from {$originalDisk}: ".$e->getMessage());
            }
        }

        // Update Asset record to point to Google Drive / OneDrive
        $asset->update([
            'disk' => $chosenProvider,
            'path' => $uploadResult['file_id'],
            'expires_at' => null, // Permanent retention on user's personal cloud!
        ]);

        return [
            'provider' => $chosenProvider,
            'file_id' => $uploadResult['file_id'],
            'view_url' => $uploadResult['web_view_link'] ?? null,
            'download_url' => $uploadResult['web_content_link'] ?? null,
            'evicted_from_server' => true,
        ];
    }
}
