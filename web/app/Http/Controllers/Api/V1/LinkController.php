<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Links\InspectorInterface;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LinkController extends Controller
{
    public function __construct(
        protected InspectorInterface $inspector
    ) {}

    /**
     * POST /links/inspect
     */
    public function inspect(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'url' => ['required', 'string'],
        ]);

        /** @var User|null $user */
        $user = $request->user();

        $result = $this->inspector->inspect($validated['url'], $user);

        return ApiResponse::success($result);
    }
}
