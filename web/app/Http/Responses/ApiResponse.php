<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Pagination\LengthAwarePaginator;

class ApiResponse
{
    /**
     * Standard success response wrapper.
     */
    public static function success(mixed $data = null, array $meta = [], int $status = 200): JsonResponse
    {
        $payload = ['data' => $data];

        if (! empty($meta)) {
            $payload['meta'] = (object) $meta;
        }

        return response()->json($payload, $status);
    }

    /**
     * Standard paginated response wrapper (cursor pagination by default).
     */
    public static function paginated(mixed $paginator, mixed $resourceClass = null, array $extraMeta = []): JsonResponse
    {
        /** @var CursorPaginator|LengthAwarePaginator $paginator */
        $items = $paginator->items();

        if ($resourceClass) {
            $data = $resourceClass::collection($items);
        } else {
            $data = $items;
        }

        $meta = [
            'per_page' => $paginator->perPage(),
        ];

        if ($paginator instanceof CursorPaginator) {
            $meta['next_cursor'] = $paginator->nextCursor()?->encode();
            $meta['prev_cursor'] = $paginator->previousCursor()?->encode();
            $meta['has_more'] = $paginator->hasMorePages();
        } elseif ($paginator instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator) {
            $meta['total'] = $paginator->total();
            $meta['current_page'] = $paginator->currentPage();
            $meta['last_page'] = $paginator->lastPage();
        }

        $meta = array_merge($meta, $extraMeta);

        return response()->json([
            'data' => $data,
            'meta' => $meta,
        ]);
    }

    /**
     * Standard error response wrapper.
     */
    public static function error(
        string $code,
        string $message,
        ?array $fields = null,
        array $meta = [],
        int $status = 400,
        array $headers = []
    ): JsonResponse {
        $error = [
            'code' => $code,
            'message' => $message,
        ];

        if (! empty($fields)) {
            $error['fields'] = $fields;
        }

        $payload = ['error' => $error];

        if (! empty($meta)) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status, $headers);
    }
}
