<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

class QuotaExceededException extends Exception
{
    public function __construct(
        string $message,
        public string $detail,
    ) {
        parent::__construct($message, 403);
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'code' => 'QUOTA_EXCEEDED',
            'errors' => [
                'quota' => [$this->detail],
            ],
        ], 403);
    }
}
