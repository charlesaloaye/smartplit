<?php

namespace App\Services\Auth;

interface SocialTokenVerifierInterface
{
    /**
     * Verify id_token with provider (apple or google) and return claims.
     *
     * @return array{provider: string, sub: string, email: string, name: ?string}
     */
    public function verify(string $provider, string $idToken): array;
}
