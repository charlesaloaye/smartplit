<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Storage;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $status = [
            'db' => 'error',
            'redis' => 'error',
            'queue' => 'error',
            'storage' => 'error',
        ];

        // Database
        try {
            DB::connection()->getPdo();
            $status['db'] = 'ok';
        } catch (Throwable) {
            $status['db'] = 'unavailable';
        }

        // Redis
        try {
            Redis::connection()->ping();
            $status['redis'] = 'ok';
        } catch (Throwable) {
            $status['redis'] = 'unavailable';
        }

        // Queue
        try {
            Queue::connection(config('queue.default'));
            $status['queue'] = 'ok';
        } catch (Throwable) {
            $status['queue'] = 'unavailable';
        }

        // Storage
        try {
            $mediaDisk = config('filesystems.disks.media.driver', 's3');
            if ($mediaDisk === 'local') {
                $status['storage'] = 'ok';
            } else {
                Storage::disk('media');
                $status['storage'] = 'ok';
            }
        } catch (Throwable) {
            $status['storage'] = 'unavailable';
        }

        $allOk = ! in_array('unavailable', $status, true);

        return ApiResponse::success([
            'status' => $allOk ? 'healthy' : 'degraded',
            'services' => $status,
        ], [], $allOk ? 200 : 503);
    }
}
