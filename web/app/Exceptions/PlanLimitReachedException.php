<?php

namespace App\Exceptions;

use Exception;

class PlanLimitReachedException extends Exception
{
    /**
     * @param  array<string, mixed>  $meta
     */
    public function __construct(
        string $message = 'You have reached your plan limit. Please upgrade to continue.',
        public ?string $limit = null,
        public ?string $upgradeUrl = '/billing/upgrade',
        public array $meta = []
    ) {
        parent::__construct($message, 402);

        if (empty($this->meta)) {
            $this->meta = array_filter([
                'limit' => $this->limit,
                'upgrade_url' => $this->upgradeUrl,
            ]);
        }
    }
}
