<?php

namespace App\Platforms;

final readonly class PublishResult
{
    public const POSTED = 'posted';

    public const PROCESSING = 'processing';

    public const FAILED = 'failed';

    public function __construct(
        public string $status,
        public string $externalId,
        public ?string $error = null,
    ) {}

    public static function posted(string $externalId): self
    {
        return new self(self::POSTED, $externalId);
    }

    public static function processing(string $externalId): self
    {
        return new self(self::PROCESSING, $externalId);
    }

    public static function failed(string $externalId, string $error): self
    {
        return new self(self::FAILED, $externalId, $error);
    }
}
