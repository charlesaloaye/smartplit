<?php

namespace App\Links;

class Platform
{
    /**
     * @param  array<string, mixed>  $capabilities
     */
    public function __construct(
        public string $id,
        public string $name,
        public string $canonicalUrl,
        public string $originalUrl,
        public array $capabilities = [],
        public ?string $color = null,
        public ?string $letter = null
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'canonical_url' => $this->canonicalUrl,
            'original_url' => $this->originalUrl,
            'color' => $this->color,
            'letter' => $this->letter,
            'capabilities' => $this->capabilities,
        ];
    }

    public function __toString(): string
    {
        return $this->id;
    }
}
