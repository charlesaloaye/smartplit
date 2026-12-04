<?php

namespace App\Platforms;

use Carbon\CarbonInterface;

/**
 * Tokens and profile returned by a platform after sign-in or refresh.
 */
final readonly class ConnectedAccount
{
    /**
     * @param  array<int, string>  $scopes
     */
    public function __construct(
        public string $externalId,
        public string $displayName,
        public string $accessToken,
        public ?string $refreshToken = null,
        public ?CarbonInterface $expiresAt = null,
        public array $scopes = [],
        public string $accountType = 'creator',
    ) {}
}
