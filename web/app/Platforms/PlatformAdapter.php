<?php

namespace App\Platforms;

use App\Models\SocialAccount;

/**
 * A real connection to one social platform's API: sign-in, token refresh and posting.
 * Platforms without an adapter are shown to users as "Coming soon".
 */
interface PlatformAdapter
{
    /**
     * Whether the app keys for this platform are set, so users can connect it.
     */
    public function isConfigured(): bool;

    /**
     * The platform's sign-in page the user is sent to.
     */
    public function authorizationUrl(string $state, string $redirectUri): string;

    /**
     * Swap the code from the sign-in redirect for tokens and account details.
     *
     * @throws PlatformApiException
     */
    public function connect(string $code, string $redirectUri): ConnectedAccount;

    /**
     * Get fresh tokens. Returns null when the platform's tokens don't expire.
     *
     * @throws PlatformApiException
     */
    public function refresh(SocialAccount $account): ?ConnectedAccount;

    /**
     * Start posting a video. Some platforms finish right away, others keep processing.
     *
     * @throws PlatformApiException
     */
    public function publish(SocialAccount $account, PublishRequest $request): PublishResult;

    /**
     * Check a post that was still processing.
     *
     * @throws PlatformApiException
     */
    public function checkStatus(SocialAccount $account, string $externalId): PublishResult;
}
