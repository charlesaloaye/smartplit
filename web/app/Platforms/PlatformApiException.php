<?php

namespace App\Platforms;

use Exception;
use Illuminate\Http\Client\Response;

class PlatformApiException extends Exception
{
    public function __construct(
        string $message,
        public bool $needsReconnect = false,
        public bool $retryable = false,
    ) {
        parent::__construct($message);
    }

    /**
     * Build a short, token-free error from a failed platform response.
     */
    public static function fromResponse(string $platform, Response $response, ?string $detail = null): self
    {
        $status = $response->status();

        return new self(
            message: "{$platform} rejected the request ({$status})".($detail ? ": {$detail}" : '.'),
            needsReconnect: $status === 401,
            retryable: $status === 429 || $status >= 500,
        );
    }
}
