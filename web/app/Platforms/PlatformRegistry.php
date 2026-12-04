<?php

namespace App\Platforms;

/**
 * Finds the adapter for a platform from the "adapter" key in config/platforms.php.
 */
class PlatformRegistry
{
    public function adapter(string $platform): ?PlatformAdapter
    {
        $class = config("platforms.platforms.{$platform}.adapter");

        if (! is_string($class) || ! class_exists($class)) {
            return null;
        }

        $adapter = app($class);

        return $adapter instanceof PlatformAdapter ? $adapter : null;
    }

    /**
     * True when posting to this platform really works: an adapter exists and its keys are set.
     */
    public function isReady(string $platform): bool
    {
        return $this->adapter($platform)?->isConfigured() ?? false;
    }

    /**
     * True when the platform has no real integration yet.
     */
    public function isComingSoon(string $platform): bool
    {
        return $this->adapter($platform) === null;
    }
}
