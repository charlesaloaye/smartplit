<?php

namespace App\Services\Media;

use App\Models\PlatformSetting;
use Exception;
use Illuminate\Support\Facades\File;
use Symfony\Component\Process\Process;

class YtDlpExtractor implements MediaExtractorInterface
{
    protected string $ytDlpPath;

    public function __construct(?string $ytDlpPath = null)
    {
        $this->ytDlpPath = $ytDlpPath ?: config('services.media.yt_dlp_path', $this->discoverYtDlp());
    }

    protected function discoverYtDlp(): string
    {
        $candidates = [
            '/Library/Frameworks/Python.framework/Versions/3.14/bin/yt-dlp',
            '/usr/local/bin/yt-dlp',
            '/opt/homebrew/bin/yt-dlp',
            '/usr/bin/yt-dlp',
        ];

        foreach ($candidates as $path) {
            if (file_exists($path) && is_executable($path)) {
                return $path;
            }
        }

        return 'yt-dlp';
    }

    protected function discoverFfmpeg(): ?string
    {
        $candidates = [
            config('services.media.ffmpeg_path'),
            '/opt/homebrew/bin/ffmpeg',
            '/usr/local/bin/ffmpeg',
            '/usr/bin/ffmpeg',
        ];

        foreach ($candidates as $path) {
            if ($path && file_exists($path) && is_executable($path)) {
                return $path;
            }
        }

        return null;
    }

    /**
     * Detect platform from URL.
     */
    public function detectPlatform(string $url): array
    {
        $parsed = parse_url(trim($url));
        $host = strtolower($parsed['host'] ?? '');

        $patterns = [
            'tiktok' => ['name' => 'TikTok', 'pattern' => '/(tiktok\.com|vm\.tiktok\.com)$/i'],
            'instagram' => ['name' => 'Instagram', 'pattern' => '/(instagram\.com|instagr\.am)$/i'],
            'youtube' => ['name' => 'YouTube', 'pattern' => '/(youtube\.com|youtu\.be)$/i'],
            'facebook' => ['name' => 'Facebook', 'pattern' => '/(facebook\.com|fb\.watch)$/i'],
            'x' => ['name' => 'X', 'pattern' => '/(twitter\.com|x\.com)$/i'],
            'snapchat' => ['name' => 'Snapchat', 'pattern' => '/snapchat\.com$/i'],
            'pinterest' => ['name' => 'Pinterest', 'pattern' => '/(pinterest\.[a-z.]+|pin\.it)$/i'],
            'linkedin' => ['name' => 'LinkedIn', 'pattern' => '/linkedin\.com$/i'],
            'threads' => ['name' => 'Threads', 'pattern' => '/threads\.(net|com)$/i'],
            'reddit' => ['name' => 'Reddit', 'pattern' => '/(reddit\.com|redd\.it)$/i'],
            'vimeo' => ['name' => 'Vimeo', 'pattern' => '/vimeo\.com$/i'],
        ];

        foreach ($patterns as $key => $info) {
            if (preg_match($info['pattern'], $host)) {
                return ['key' => $key, 'name' => $info['name'], 'supported' => true];
            }
        }

        return ['key' => 'unknown', 'name' => 'Unknown', 'supported' => false];
    }

    /**
     * Validate URL security (block SSRF, private IPs, loopback, link-local).
     */
    public function validateUrl(string $url): void
    {
        $parsed = parse_url(trim($url));
        if (! $parsed || ! isset($parsed['scheme']) || ! isset($parsed['host'])) {
            throw new Exception('Invalid media URL format.', 422);
        }

        $scheme = strtolower($parsed['scheme']);
        if (! in_array($scheme, ['http', 'https'], true)) {
            throw new Exception('Only HTTP and HTTPS URLs are supported.', 422);
        }

        $host = $parsed['host'];
        $ip = gethostbyname($host);

        if (! filter_var($ip, FILTER_VALIDATE_IP)) {
            throw new Exception("Unable to resolve host: {$host}", 422);
        }

        // Block private and reserved IPs (SSRF protection)
        $isPrivate = ! filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
        );

        if ($isPrivate || $ip === '127.0.0.1' || $ip === '::1' || str_starts_with($ip, '169.254.')) {
            throw new Exception('Access to private, loopback, or internal networks is blocked.', 403);
        }
    }

    public function inspect(string $url): array
    {
        $this->validateUrl($url);

        $platform = $this->detectPlatform($url);
        if ($platform['key'] === 'unknown') {
            throw new Exception('We could not recognise this link. Please check that it is a valid public post.', 422);
        }

        // Check platform settings switch
        $setting = PlatformSetting::where('platform', $platform['key'])->first();
        if ($setting && ! $setting->downloads_enabled) {
            throw new Exception("Downloads from {$platform['name']} are currently disabled by administrator.", 403);
        }

        // Run yt-dlp to inspect
        $process = new Process([
            $this->ytDlpPath,
            '--dump-json',
            '--no-warnings',
            '--no-playlist',
            '--skip-download',
            $url,
        ]);
        $process->setTimeout(45);
        $process->run();

        if (! $process->isSuccessful()) {
            $error = $process->getErrorOutput();
            $this->handleYtDlpError($error);
        }

        $output = $process->getOutput();
        $data = json_decode($output, true);
        if (! $data || ! is_array($data)) {
            throw new Exception('Failed to extract media information from source.', 500);
        }

        return $this->normaliseMetadata($data, $platform['key']);
    }

    public function download(string $url, ?string $formatId, string $destinationPath, ?callable $progressCallback = null): array
    {
        $this->validateUrl($url);

        $dir = dirname($destinationPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $args = [
            $this->ytDlpPath,
            '--no-warnings',
            '--no-playlist',
            '--newline',
            '--no-part',
        ];

        $ffmpegPath = $this->discoverFfmpeg();
        if ($ffmpegPath) {
            $args[] = '--ffmpeg-location';
            $args[] = $ffmpegPath;
        }

        array_push($args, ...$this->formatArgs($formatId));

        $args[] = '-o';
        $args[] = $destinationPath;
        $args[] = $url;

        $process = new Process($args);
        $process->setTimeout(300);

        $process->run(function ($type, $buffer) use ($progressCallback) {
            if ($progressCallback && preg_match('/(\d+(?:\.\d+)?)%/', $buffer, $matches)) {
                $percent = min(100, (int) round((float) $matches[1]));
                $progressCallback($percent, 'Downloading media from source');
            }
        });

        if (! $process->isSuccessful()) {
            $this->handleYtDlpError($process->getErrorOutput());
        }

        // Sometimes yt-dlp appends an extension or downloads to the exact path
        $actualPath = $destinationPath;
        if (! file_exists($actualPath)) {
            $baseWithoutExt = preg_replace('/\.[a-zA-Z0-9]+$/', '', $destinationPath);
            $candidates = array_values(array_filter(array_merge(
                glob($destinationPath.'*') ?: [],
                glob($baseWithoutExt.'*') ?: []
            ), 'file_exists'));

            if (! empty($candidates)) {
                $actualPath = $candidates[0];
            } else {
                throw new Exception('Downloaded file not found at expected location.', 500);
            }
        }

        $sizeBytes = filesize($actualPath) ?: 0;
        $mime = mime_content_type($actualPath) ?: 'video/mp4';

        return [
            'path' => $actualPath,
            'size_bytes' => $sizeBytes,
            'mime' => $mime,
            'duration' => null,
            'width' => null,
            'height' => null,
        ];
    }

    /**
     * yt-dlp format arguments for a requested format id.
     *
     * @return list<string>
     */
    public function formatArgs(?string $formatId): array
    {
        $args = [];
        $fmt = strtolower(trim((string) $formatId));

        // Prefer H.264 (avc1): YouTube's top mp4 stream is often AV1, which Safari and
        // QuickTime cannot decode (audio plays, no picture). Docs: https://github.com/yt-dlp/yt-dlp#format-selection
        if ($fmt === 'audio' || $fmt === 'mp3') {
            $args[] = '-x';
            $args[] = '--audio-format';
            $args[] = 'mp3';
        } elseif (preg_match('/^(\d+)p?$/i', $fmt, $matches)) {
            $h = (int) $matches[1];
            $args[] = '-f';
            $args[] = "bestvideo[height<={$h}][vcodec^=avc1]+bestaudio[ext=m4a]/bestvideo[height<={$h}][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<={$h}]+bestaudio/best[height<={$h}][ext=mp4]/best[height<={$h}]/best";
            $args[] = '--merge-output-format';
            $args[] = 'mp4';
        } elseif ($fmt === 'no_watermark') {
            $args[] = '-f';
            $args[] = 'best[format_note!*=?watermarked][vcodec^=h264]/best[format_note!*=?watermarked][vcodec^=avc1]/best[format_note!*=?watermarked]';
            $args[] = '--merge-output-format';
            $args[] = 'mp4';
        } elseif ($fmt === '' || $fmt === 'best') {
            $args[] = '-f';
            $args[] = 'bestvideo[vcodec^=avc1]+bestaudio[ext=m4a]/bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best[ext=mp4]/best';
            $args[] = '--merge-output-format';
            $args[] = 'mp4';
        } else {
            // Raw format ID or custom selector passed (e.g. 18, 22, 137+140)
            $args[] = '-f';
            $args[] = "{$formatId}/bestvideo+bestaudio/best";
            $args[] = '--merge-output-format';
            $args[] = 'mp4';
        }

        return $args;
    }

    protected function handleYtDlpError(string $error): void
    {
        $errLower = strtolower($error);

        if (str_contains($errLower, 'private video') || str_contains($errLower, 'this video is private')) {
            throw new Exception('This video is private. Only public videos can be downloaded.', 403);
        }

        if (str_contains($errLower, 'login required') || str_contains($errLower, 'sign in')) {
            throw new Exception('This video requires signing in. Private or account-locked media is not accessible.', 403);
        }

        if (str_contains($errLower, 'drm') || str_contains($errLower, 'protected content')) {
            throw new Exception('This media is protected by Digital Rights Management (DRM) and cannot be downloaded.', 403);
        }

        if (str_contains($errLower, '404') || str_contains($errLower, 'not found')) {
            throw new Exception('The media at this link was not found or has been removed.', 404);
        }

        if (str_contains($errLower, '403') || str_contains($errLower, 'forbidden')) {
            throw new Exception('Source platform returned 403 Forbidden. The media cannot be retrieved.', 403);
        }

        throw new Exception('Unable to extract media: '.(explode("\n", trim($error))[0] ?? 'Unknown error'), 422);
    }

    protected function normaliseMetadata(array $data, string $platform): array
    {
        $title = $data['title'] ?? 'Media';
        $author = $data['uploader'] ?? $data['channel'] ?? ($data['creator'] ?? null);
        $duration = (float) ($data['duration'] ?? 0);
        $width = isset($data['width']) ? (int) $data['width'] : null;
        $height = isset($data['height']) ? (int) $data['height'] : null;
        $fps = isset($data['fps']) ? (float) $data['fps'] : null;
        $thumbnail = $data['thumbnail'] ?? null;
        $externalId = $data['id'] ?? null;

        $rawFormats = $data['formats'] ?? [];
        $formats = [];

        // yt-dlp tags watermarked streams (e.g. TikTok's download_addr) with format_note "watermarked".
        // Platforms whose own download adds a watermark have the download_watermark_free capability.
        // Docs: https://github.com/yt-dlp/yt-dlp/blob/master/yt_dlp/extractor/tiktok.py
        $hasWatermarked = false;
        $hasCleanVideo = false;
        foreach ($rawFormats as $f) {
            if (($f['vcodec'] ?? 'none') === 'none') {
                continue;
            }
            $isWatermarked = str_contains(strtolower($f['format_note'] ?? ''), 'watermarked')
                || str_contains(strtolower($f['format_id'] ?? ''), 'download');
            $hasWatermarked = $hasWatermarked || $isWatermarked;
            $hasCleanVideo = $hasCleanVideo || ! $isWatermarked;
        }
        $hasWatermarkFree = $hasCleanVideo
            && (bool) config("platforms.platforms.{$platform}.capabilities.download_watermark_free", false);

        // Build normalised formats matching frontend expectations:
        // 1. Watermark-free MP4 (if platform provided)
        // 2. HD MP4 (1080p)
        // 3. Standard MP4 (720p)
        // 4. Audio only (MP3/M4A)
        $filesizeEstimate = $data['filesize'] ?? $data['filesize_approx'] ?? 0;

        if ($hasWatermarkFree) {
            $formats[] = [
                'format_id' => 'no_watermark',
                'label' => 'MP4 Video (no watermark)',
                'ext' => 'mp4',
                'quality' => sprintf('%s · %s fps', $height ? "{$height}p" : '1080p', $fps ? round($fps) : '30'),
                'size_bytes' => $filesizeEstimate ?: 28000000,
                'size_human' => $this->formatBytes($filesizeEstimate ?: 28000000),
                'has_watermark' => false,
                'audio_only' => false,
                'is_recommended' => true,
                'url' => null,
            ];
        }

        $formats[] = [
            'format_id' => '720p',
            'label' => 'MP4 Video (720p)',
            'ext' => 'mp4',
            'quality' => '720p · 30 fps',
            'size_bytes' => (int) round(($filesizeEstimate ?: 24000000) * 0.65),
            'size_human' => $this->formatBytes((int) round(($filesizeEstimate ?: 24000000) * 0.65)),
            'has_watermark' => $hasWatermarked && ! $hasCleanVideo,
            'audio_only' => false,
            'is_recommended' => ! $hasWatermarkFree,
            'url' => null,
        ];

        $formats[] = [
            'format_id' => 'best',
            'label' => 'MP4 Video',
            'ext' => 'mp4',
            'quality' => sprintf('%s · %s fps', $height ? "{$height}p" : '1080p', $fps ? round($fps) : '30'),
            'size_bytes' => $filesizeEstimate ?: 24000000,
            'size_human' => $this->formatBytes($filesizeEstimate ?: 24000000),
            'has_watermark' => $hasWatermarked && ! $hasCleanVideo,
            'audio_only' => false,
            'is_recommended' => false,
            'url' => null,
        ];

        $audioSize = (int) round($duration * 16000); // ~128kbps estimate
        $formats[] = [
            'format_id' => 'audio',
            'label' => 'MP3 Audio',
            'ext' => 'mp3',
            'quality' => '320 kbps',
            'size_bytes' => $audioSize > 0 ? $audioSize : 4500000,
            'size_human' => $this->formatBytes($audioSize > 0 ? $audioSize : 4500000),
            'has_watermark' => false,
            'audio_only' => true,
            'is_recommended' => false,
            'url' => null,
        ];

        return [
            'platform' => $platform,
            'external_id' => $externalId,
            'title' => $title,
            'author' => $author ? "@{$author}" : null,
            'duration' => $duration,
            'width' => $width,
            'height' => $height,
            'fps' => $fps,
            'thumbnail_url' => $thumbnail,
            'has_watermark_free' => $hasWatermarkFree,
            'formats' => $formats,
            'raw' => [
                'id' => $externalId,
                'title' => $title,
                'duration' => $duration,
            ],
        ];
    }

    protected function formatBytes(int $bytes): string
    {
        if ($bytes >= 1073741824) {
            return '~'.round($bytes / 1073741824, 1).' GB';
        }
        if ($bytes >= 1048576) {
            return '~'.round($bytes / 1048576, 1).' MB';
        }
        if ($bytes >= 1024) {
            return '~'.round($bytes / 1024, 1).' KB';
        }

        return '~'.$bytes.' B';
    }
}
