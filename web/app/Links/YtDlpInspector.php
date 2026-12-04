<?php

namespace App\Links;

use App\Billing\Entitlements;
use App\Media\YtDlpWrapper;
use App\Models\BlockedSource;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

class YtDlpInspector implements InspectorInterface
{
    /**
     * Optional runner callback for testing.
     *
     * @var (callable(string): array<string, mixed>)|null
     */
    protected static $fakeRunner = null;

    public static function fake(?callable $callback = null): void
    {
        static::$fakeRunner = $callback;
    }

    /**
     * Inspect a media URL.
     *
     * @return array<string, mixed>
     */
    public function inspect(string $url, ?User $user = null): array
    {
        $platform = PlatformDetector::detect($url);
        if (! $platform) {
            return [
                'ok' => false,
                'platform' => null,
                'reason' => 'unsupported',
                'message' => 'Not a video link',
            ];
        }

        $canonicalUrl = $platform->canonicalUrl;

        // Safety check: Blocked Sources / Takedowns
        if (BlockedSource::isBlocked($canonicalUrl)) {
            return [
                'ok' => false,
                'platform' => $platform->id,
                'reason' => 'removed',
                'message' => 'Removed or unavailable',
            ];
        }

        // Cache hit (10 minutes)
        $cacheKey = 'inspect:'.md5($canonicalUrl);
        if ($cached = Cache::get($cacheKey)) {
            if (is_array($cached)) {
                // Still verify user plan duration on cached result
                return $this->enforceUserPlanLimits($cached, $user);
            }
        }

        // Run inspection via fake callback or real yt-dlp
        if (static::$fakeRunner !== null) {
            $result = (static::$fakeRunner)($canonicalUrl);
        } else {
            $result = $this->runYtDlp($canonicalUrl, $platform->id);
        }

        if (! empty($result['ok'])) {
            Cache::put($cacheKey, $result, 600); // 10 minutes

            return $this->enforceUserPlanLimits($result, $user);
        }

        return $result;
    }

    /**
     * Execute yt-dlp CLI and parse output.
     *
     * @return array<string, mixed>
     */
    protected function runYtDlp(string $url, string $platformId): array
    {
        $process = YtDlpWrapper::run([
            '--dump-single-json',
            '--no-download',
            '--no-warnings',
            '--no-playlist',
            '--socket-timeout', '10',
            $url,
        ], timeout: 15);

        if (! $process->isSuccessful()) {
            $errorOutput = $process->getErrorOutput().' '.$process->getOutput();

            return $this->mapErrorToReason($errorOutput, $platformId);
        }

        $json = json_decode($process->getOutput(), true);
        if (! is_array($json)) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'unsupported',
                'message' => 'Not a video link',
            ];
        }

        return $this->formatSuccessResponse($json, $platformId, $url);
    }

    /**
     * Map yt-dlp error string to Prompt 4 reasons and messages.
     *
     * @return array{ok: false, platform: string, reason: string, message: string}
     */
    public function mapErrorToReason(string $errorOutput, string $platformId): array
    {
        $lower = strtolower($errorOutput);

        if (str_contains($lower, 'private video') || str_contains($lower, 'this video is private') || str_contains($lower, 'login required') || str_contains($lower, 'sign in to view')) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'private',
                'message' => 'This video is private',
            ];
        }

        if (str_contains($lower, 'video unavailable') || str_contains($lower, 'removed by the uploader') || str_contains($lower, 'has been deleted') || str_contains($lower, 'not found') || str_contains($lower, '404') || str_contains($lower, 'takedown')) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'removed',
                'message' => 'Removed or unavailable',
            ];
        }

        if (str_contains($lower, 'sign in to confirm your age') || str_contains($lower, 'age-restricted') || str_contains($lower, 'inappropriate for some users') || str_contains($lower, 'confirm you are')) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'age',
                'message' => 'Age-restricted',
            ];
        }

        if (str_contains($lower, 'available in your country') || str_contains($lower, 'blocked it in your country') || str_contains($lower, 'georestricted') || str_contains($lower, 'geo-restricted') || str_contains($lower, 'not available in your location')) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'geo_blocked',
                'message' => 'This video is not available in our region',
            ];
        }

        if (str_contains($lower, 'live stream') || str_contains($lower, 'event will begin') || str_contains($lower, 'stream is live') || str_contains($lower, 'live event') || str_contains($lower, 'premiere will begin')) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'live_in_progress',
                'message' => 'This live stream is still in progress',
            ];
        }

        if (str_contains($lower, 'too many requests') || str_contains($lower, 'http error 429') || str_contains($lower, 'rate limit')) {
            return [
                'ok' => false,
                'platform' => $platformId,
                'reason' => 'rate_limited',
                'message' => 'Too many requests to this platform. Please try again shortly',
            ];
        }

        return [
            'ok' => false,
            'platform' => $platformId,
            'reason' => 'unsupported',
            'message' => 'Not a video link',
        ];
    }

    /**
     * Check video duration against user plan max source minutes.
     *
     * @param  array<string, mixed>  $result
     * @return array<string, mixed>
     */
    protected function enforceUserPlanLimits(array $result, ?User $user = null): array
    {
        if (empty($result['ok']) || ! $user) {
            return $result;
        }

        $duration = (float) ($result['duration_seconds'] ?? 0);
        $entitlements = Entitlements::for($user);
        $maxSourceMinutes = (int) $entitlements->limit('max_source_minutes');
        $maxSourceSeconds = $maxSourceMinutes * 60;

        if ($maxSourceSeconds > 0 && $duration > $maxSourceSeconds) {
            return [
                'ok' => false,
                'platform' => $result['platform'] ?? null,
                'reason' => 'too_long',
                'message' => 'This video exceeds your plan maximum duration limit.',
                'meta' => [
                    'limit' => $maxSourceMinutes,
                    'duration_seconds' => $duration,
                ],
            ];
        }

        return $result;
    }

    /**
     * Format raw json to Prompt 4 specification.
     *
     * @param  array<string, mixed>  $json
     * @return array<string, mixed>
     */
    public function formatSuccessResponse(array $json, string $platformId, string $canonicalUrl): array
    {
        $duration = (float) ($json['duration'] ?? 0);
        $width = isset($json['width']) ? (int) $json['width'] : 1080;
        $height = isset($json['height']) ? (int) $json['height'] : 1920;
        $title = (string) ($json['title'] ?? 'Untitled video');
        $author = (string) ($json['uploader'] ?? $json['channel'] ?? $json['creator'] ?? '@creator');
        $thumbnail = (string) ($json['thumbnail'] ?? '');

        $formats = [
            [
                'id' => '1080',
                'label' => 'MP4 - 1080p',
                'note' => 'HD',
                'size_bytes' => isset($json['filesize']) ? (int) $json['filesize'] : null,
                'watermark_free' => true,
            ],
            [
                'id' => '720',
                'label' => 'MP4 - 720p',
                'note' => 'Fast',
                'size_bytes' => null,
                'watermark_free' => true,
            ],
            [
                'id' => 'mp3',
                'label' => 'Audio - MP3',
                'note' => 'Audio only',
                'size_bytes' => null,
                'watermark_free' => true,
            ],
        ];

        return [
            'ok' => true,
            'platform' => $platformId,
            'canonical_url' => $canonicalUrl,
            'title' => $title,
            'author' => $author,
            'duration_seconds' => $duration,
            'width' => $width,
            'height' => $height,
            'thumbnail_url' => $thumbnail,
            'formats' => $formats,
        ];
    }
}
