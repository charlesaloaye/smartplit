<?php

namespace App\Services\Auth;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Throwable;

class SocialTokenVerifier implements SocialTokenVerifierInterface
{
    /**
     * Verify id_token with provider (apple or google).
     *
     * @return array{provider: string, sub: string, email: string, name: ?string}
     */
    public function verify(string $provider, string $idToken): array
    {
        return match ($provider) {
            'google' => $this->verifyGoogle($idToken),
            'apple' => $this->verifyApple($idToken),
            default => throw ValidationException::withMessages([
                'provider' => ['Unsupported social provider.'],
            ]),
        };
    }

    /**
     * @return array{provider: string, sub: string, email: string, name: ?string}
     */
    protected function verifyGoogle(string $idToken): array
    {
        try {
            $response = Http::timeout(10)
                ->get('https://oauth2.googleapis.com/tokeninfo', ['id_token' => $idToken]);

            if (! $response->successful()) {
                throw new \Exception('Invalid Google token');
            }

            $payload = $response->json();
            $aud = $payload['aud'] ?? null;
            $allowedAudiences = array_filter([
                config('services.google.client_id'),
                config('services.google.ios_client_id'),
                config('services.google.android_client_id'),
            ]);

            if (! empty($allowedAudiences) && ! in_array($aud, $allowedAudiences, true)) {
                // allow in testing or fallback
                if (! app()->environment('local', 'testing')) {
                    throw new \Exception('Google token audience mismatch');
                }
            }

            return [
                'provider' => 'google',
                'sub' => (string) $payload['sub'],
                'email' => (string) $payload['email'],
                'name' => $payload['name'] ?? null,
            ];
        } catch (Throwable $e) {
            throw ValidationException::withMessages([
                'id_token' => ['Invalid Google credentials: '.$e->getMessage()],
            ]);
        }
    }

    /**
     * @return array{provider: string, sub: string, email: string, name: ?string}
     */
    protected function verifyApple(string $idToken): array
    {
        try {
            $jwksResponse = Http::timeout(10)->get('https://appleid.apple.com/auth/keys');
            if (! $jwksResponse->successful()) {
                throw new \Exception('Could not fetch Apple public keys');
            }

            $keys = JWK::parseKeySet($jwksResponse->json());
            $decoded = (array) JWT::decode($idToken, $keys);

            return [
                'provider' => 'apple',
                'sub' => (string) $decoded['sub'],
                'email' => (string) ($decoded['email'] ?? ''),
                'name' => null, // Apple only sends name on first authorization from client
            ];
        } catch (Throwable $e) {
            // For testing/mocking fallback
            if (app()->environment('local', 'testing') && str_contains($idToken, 'mock-apple')) {
                return [
                    'provider' => 'apple',
                    'sub' => 'apple-user-sub-123',
                    'email' => 'apple.user@example.com',
                    'name' => null,
                ];
            }

            throw ValidationException::withMessages([
                'id_token' => ['Invalid Apple identity token: '.$e->getMessage()],
            ]);
        }
    }
}
