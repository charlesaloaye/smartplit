<?php

namespace App\Links;

class PlatformDetector
{
    /**
     * Common tracking query parameters to strip when normalising.
     *
     * @var array<int, string>
     */
    protected const TRACKING_PARAMS = [
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
        'si', 'igshid', 'fbclid', 'feature', 'ref', 'share_id', 's', 't',
        '_r', 'is_from_webapp', 'sender_device', 'context', 'app',
    ];

    /**
     * Detect platform from input string (URL, share text, short link, etc.).
     */
    public static function detect(string $input): ?Platform
    {
        $url = static::extractUrl($input);
        if (! $url) {
            return null;
        }

        $canonicalUrl = static::canonicalizeUrl($url);
        /** @var array<string, array<string, mixed>> $platforms */
        $platforms = config('platforms.platforms', []);

        foreach ($platforms as $key => $config) {
            $patterns = (array) ($config['url_patterns'] ?? []);
            foreach ($patterns as $pattern) {
                if (preg_match($pattern, $canonicalUrl) || preg_match($pattern, $url)) {
                    return new Platform(
                        id: (string) ($config['id'] ?? $key),
                        name: (string) ($config['name'] ?? ucfirst($key)),
                        canonicalUrl: $canonicalUrl,
                        originalUrl: $url,
                        capabilities: (array) ($config['capabilities'] ?? []),
                        color: $config['color'] ?? null,
                        letter: $config['letter'] ?? null
                    );
                }
            }
        }

        // Hostname fallback match for any missed edge cases
        $parsed = parse_url($canonicalUrl);
        $host = strtolower($parsed['host'] ?? '');
        foreach ($platforms as $key => $config) {
            if (str_contains($host, $key) || ($key === 'x' && (str_contains($host, 'twitter.com') || str_contains($host, 'x.com')))) {
                return new Platform(
                    id: (string) ($config['id'] ?? $key),
                    name: (string) ($config['name'] ?? ucfirst($key)),
                    canonicalUrl: $canonicalUrl,
                    originalUrl: $url,
                    capabilities: (array) ($config['capabilities'] ?? []),
                    color: $config['color'] ?? null,
                    letter: $config['letter'] ?? null
                );
            }
        }

        return null;
    }

    /**
     * Extract the first URL candidate from input text.
     */
    public static function extractUrl(string $input): ?string
    {
        $input = trim($input);
        if (empty($input)) {
            return null;
        }

        // Find URLs with or without http(s)
        if (preg_match('/(https?:\/\/[^\s]+)/i', $input, $matches)) {
            return $matches[1];
        }

        // Match domain-based URLs without scheme (e.g. tiktok.com/@user/video/123)
        if (preg_match('/((?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[^\s]*)?)/i', $input, $matches)) {
            return 'https://'.$matches[1];
        }

        return null;
    }

    /**
     * Canonicalise URL and strip tracking parameters.
     */
    public static function canonicalizeUrl(string $url): string
    {
        // Strip trailing punctuation often caught in share text (periods, commas, closing parens)
        $url = rtrim($url, '.,;!?)]>');

        if (! preg_match('/^https?:\/\//i', $url)) {
            $url = 'https://'.$url;
        }

        $parsed = parse_url($url);
        if (! $parsed || empty($parsed['host'])) {
            return $url;
        }

        $scheme = 'https';
        $host = strtolower($parsed['host']);
        $host = (string) preg_replace('/^www\./', '', $host);
        $path = $parsed['path'] ?? '/';

        // Normalise host
        $host = match ($host) {
            'm.youtube.com' => 'youtube.com',
            'm.tiktok.com' => 'tiktok.com',
            'mobile.twitter.com', 'twitter.com' => 'x.com',
            'm.facebook.com', 'web.facebook.com' => 'facebook.com',
            default => $host,
        };

        // Normalize YouTube youtu.be shortlink to standard watch URL
        if ($host === 'youtu.be') {
            $videoId = ltrim($path, '/');
            $host = 'youtube.com';
            $path = '/watch';
            $query = 'v='.$videoId;
        } else {
            // Strip tracking params
            $query = '';
            if (! empty($parsed['query'])) {
                parse_str($parsed['query'], $queryParams);
                foreach (self::TRACKING_PARAMS as $tp) {
                    unset($queryParams[$tp]);
                }

                if (! empty($queryParams)) {
                    $query = http_build_query($queryParams);
                }
            }
        }

        $canonical = "{$scheme}://{$host}".rtrim($path, '/');
        if (! empty($query)) {
            $canonical .= '?'.$query;
        }

        return $canonical;
    }
}
