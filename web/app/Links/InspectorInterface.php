<?php

namespace App\Links;

use App\Models\User;

interface InspectorInterface
{
    /**
     * Inspect a media URL and return normalised inspection result.
     *
     * @return array<string, mixed>
     */
    public function inspect(string $url, ?User $user = null): array;
}
