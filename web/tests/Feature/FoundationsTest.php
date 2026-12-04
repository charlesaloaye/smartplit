<?php

use App\Exceptions\PlanLimitReachedException;
use App\Http\Responses\ApiResponse;
use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

uses(RefreshDatabase::class);

beforeEach(function () {
    Route::prefix('api/v1/test')->group(function () {
        Route::post('/validation', function (Request $request) {
            $request->validate(['email' => 'required|email']);

            return ApiResponse::success(['ok' => true]);
        });

        Route::get('/auth-required', function () {
            abort(401);
        });

        Route::get('/forbidden', function () {
            throw new AccessDeniedHttpException('You cannot perform this action.');
        });

        Route::get('/plan-limit', function () {
            throw new PlanLimitReachedException(
                message: 'Monthly processing minutes exceeded.',
                limit: '30 mins/month',
                upgradeUrl: '/billing/subscription'
            );
        });

        Route::get('/rate-limit', function () {
            abort(429, 'Too many requests.', ['Retry-After' => 60]);
        });

        Route::get('/server-error', function () {
            throw new RuntimeException('Unexpected crash');
        });

        Route::get('/paginated', function () {
            $items = collect(range(1, 45))->map(fn ($i) => ['id' => $i, 'title' => "Item {$i}"]);
            $paginator = new CursorPaginator($items->take(20), 20);

            return ApiResponse::paginated($paginator);
        });
    });
});

test('health check returns healthy services status under /api/v1/health', function () {
    $response = $this->getJson('/api/v1/health');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'data' => [
                'status',
                'services' => ['db', 'redis', 'queue', 'storage'],
            ],
        ]);

    expect($response->json('data.status'))->toBe('healthy')
        ->and($response->json('data.services.db'))->toBe('ok')
        ->and($response->json('data.services.storage'))->toBe('ok');
});

test('validation error conforms to prompt 1 error shape with fields', function () {
    $response = $this->postJson('/api/v1/test/validation', []);

    $response->assertStatus(422)
        ->assertJson([
            'error' => [
                'code' => 'validation_failed',
                'fields' => [
                    'email' => ['The email field is required.'],
                ],
            ],
        ]);

    expect($response->json('error.message'))->not->toBeEmpty();
});

test('unauthenticated error conforms to prompt 1 error shape', function () {
    $response = $this->getJson('/api/v1/test/auth-required');

    $response->assertStatus(401)
        ->assertJson([
            'error' => [
                'code' => 'unauthenticated',
                'message' => 'Unauthenticated. Please log in.',
            ],
        ]);
});

test('forbidden error conforms to prompt 1 error shape', function () {
    $response = $this->getJson('/api/v1/test/forbidden');

    $response->assertStatus(403)
        ->assertJson([
            'error' => [
                'code' => 'forbidden',
                'message' => 'You cannot perform this action.',
            ],
        ]);
});

test('not found error conforms to prompt 1 error shape', function () {
    $response = $this->getJson('/api/v1/test/non-existent-route-xyz');

    $response->assertStatus(404)
        ->assertJson([
            'error' => [
                'code' => 'not_found',
            ],
        ]);
});

test('plan limit reached error returns 402 with limit and upgrade_url in meta', function () {
    $response = $this->getJson('/api/v1/test/plan-limit');

    $response->assertStatus(402)
        ->assertJson([
            'error' => [
                'code' => 'plan_limit_reached',
                'message' => 'Monthly processing minutes exceeded.',
            ],
            'meta' => [
                'limit' => '30 mins/month',
                'upgrade_url' => '/billing/subscription',
            ],
        ]);
});

test('rate limited error returns 429 with retry_after in meta', function () {
    $response = $this->getJson('/api/v1/test/rate-limit');

    $response->assertStatus(429)
        ->assertJson([
            'error' => [
                'code' => 'rate_limited',
            ],
            'meta' => [
                'retry_after' => 60,
            ],
        ]);
});

test('server error returns 500 error shape', function () {
    $response = $this->getJson('/api/v1/test/server-error');

    $response->assertStatus(500)
        ->assertJson([
            'error' => [
                'code' => 'server_error',
            ],
        ]);
});

test('paginated response conforms to cursor pagination metadata', function () {
    $response = $this->getJson('/api/v1/test/paginated');

    $response->assertStatus(200)
        ->assertJsonStructure([
            'data',
            'meta' => [
                'per_page',
                'has_more',
            ],
        ]);

    expect($response->json('meta.per_page'))->toBe(20)
        ->and(count($response->json('data')))->toBe(20);
});

test('all 11 platforms are configured with brand colors and capabilities in config/platforms.php', function () {
    $platforms = config('platforms.platforms');
    expect($platforms)->toBeArray()->toHaveCount(11);

    $expected = [
        'tiktok' => ['letter' => 'T', 'color' => '#111827'],
        'instagram' => ['letter' => 'I', 'color' => '#C13584'],
        'youtube' => ['letter' => 'Y', 'color' => '#CC0000'],
        'facebook' => ['letter' => 'F', 'color' => '#1877F2'],
        'x' => ['letter' => 'X', 'color' => '#111827'],
        'snapchat' => ['letter' => 'S', 'color' => '#E8B400'],
        'pinterest' => ['letter' => 'P', 'color' => '#E60023'],
        'linkedin' => ['letter' => 'L', 'color' => '#0A66C2'],
        'threads' => ['letter' => '@', 'color' => '#111827'],
        'reddit' => ['letter' => 'R', 'color' => '#FF4500'],
        'vimeo' => ['letter' => 'V', 'color' => '#1AB7EA'],
    ];

    foreach ($expected as $id => $specs) {
        expect($platforms)->toHaveKey($id)
            ->and($platforms[$id]['letter'])->toBe($specs['letter'])
            ->and($platforms[$id]['color'])->toBe($specs['color'])
            ->and($platforms[$id]['capabilities'])->toHaveKeys([
                'download', 'post_direct', 'post_draft', 'schedule', 'live', 'live_chat_read', 'live_chat_write', 'oauth_scopes',
            ]);
    }
});

test('free and premium plan limits exist in config/plans.php', function () {
    $plans = config('plans');
    expect($plans)->toHaveKeys(['free', 'premium']);

    $requiredKeys = [
        'processing_minutes_month',
        'downloads_day',
        'max_file_mb',
        'max_source_minutes',
        'storage_gb',
        'scheduled_posts_active',
        'connected_accounts',
        'live_destinations',
        'reaction_watermark',
        'batch_split',
    ];

    foreach ($requiredKeys as $key) {
        expect($plans['free'])->toHaveKey($key)
            ->and($plans['premium'])->toHaveKey($key);
    }
});

test('HasPublicId trait automatically generates a ULID', function () {
    $dummyModel = new class extends Model
    {
        use HasPublicId;

        protected $guarded = [];

        public $timestamps = false;
    };

    $dummyModel::bootHasPublicId();
    $instance = new $dummyModel;
    $dummyModel::getEventDispatcher()?->dispatch('eloquent.creating: '.get_class($instance), $instance);

    expect($instance->ulid)->toBeString()
        ->and(strlen($instance->ulid))->toBe(26);
});
