<?php

use App\Models\Asset;
use App\Models\Plan;
use App\Models\Split;
use App\Models\User;
use App\Services\Media\FFmpegService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

function splitUser(string $slug): User
{
    $plan = Plan::create([
        'name' => ucfirst($slug),
        'slug' => $slug,
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 300,
        'ai_minutes_per_month' => 10,
        'price' => 0.00,
    ]);

    return User::create([
        'name' => "{$slug} user",
        'email' => "{$slug}@example.com",
        'password' => bcrypt('password'),
        'plan_id' => $plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);
}

function splitAsset(User $user): Asset
{
    return Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $user->id,
        'kind' => 'upload',
        'disk' => 'local',
        'path' => 'demo/source.mp4',
        'duration' => 120.0,
        'size_bytes' => 1024,
    ]);
}

beforeEach(fn () => Queue::fake());

$regions = [['x' => 0.8, 'y' => 0.02, 'w' => 0.15, 'h' => 0.06]];

test('free users cannot remove logos', function () use ($regions) {
    $user = splitUser('free');

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => splitAsset($user)->id,
        'mode' => 'fixed',
        'logo_regions' => $regions,
        'rights_confirmed' => true,
    ])->assertStatus(402);

    expect(Split::count())->toBe(0);
});

test('logo removal needs the rights confirmation', function () use ($regions) {
    $user = splitUser('premium');

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => splitAsset($user)->id,
        'mode' => 'fixed',
        'logo_regions' => $regions,
    ])->assertStatus(422)->assertJsonValidationErrors('rights_confirmed');
});

test('logo regions must be fractions of the frame', function () {
    $user = splitUser('premium');

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => splitAsset($user)->id,
        'mode' => 'fixed',
        'logo_regions' => [['x' => 120, 'y' => 0, 'w' => 0.1, 'h' => 0.1]],
        'rights_confirmed' => true,
    ])->assertStatus(422)->assertJsonValidationErrors('logo_regions.0.x');
});

test('premium users can remove logos and the confirmation is recorded', function () use ($regions) {
    $user = splitUser('premium');

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => splitAsset($user)->id,
        'mode' => 'fixed',
        'logo_regions' => $regions,
        'rights_confirmed' => true,
    ])->assertStatus(202);

    $split = Split::firstOrFail();
    expect($split->logo_regions)->toBe($regions)
        ->and($split->rights_confirmed_at)->not->toBeNull()
        ->and($split->add_watermark)->toBeFalse();
});

test('free clips get the SmartSplit watermark', function () {
    $user = splitUser('free');

    $this->actingAs($user, 'sanctum')->postJson('/api/splits', [
        'source_asset_id' => splitAsset($user)->id,
        'mode' => 'fixed',
    ])->assertStatus(202);

    expect(Split::firstOrFail()->add_watermark)->toBeTrue()
        ->and(Split::firstOrFail()->logo_regions)->toBeNull();
});

test('usage summary tells the app which features the plan has', function () {
    $this->actingAs(splitUser('free'), 'sanctum')->getJson('/api/usage')
        ->assertOk()
        ->assertJsonPath('plan.logo_removal_allowed', false)
        ->assertJsonPath('plan.clip_watermark', true);
});

test('delogo filters are converted to pixels and kept inside the frame', function () {
    $ffmpeg = app(FFmpegService::class);

    expect($ffmpeg->delogoFilters([['x' => 0.5, 'y' => 0.25, 'w' => 0.25, 'h' => 0.1]], 1920, 1080))
        ->toBe(['delogo=x=960:y=270:w=480:h=108'])
        ->and($ffmpeg->delogoFilters([['x' => 0, 'y' => 0, 'w' => 1, 'h' => 1]], 100, 100))
        ->toBe(['delogo=x=1:y=1:w=98:h=98'])
        ->and($ffmpeg->delogoFilters([['x' => 0.5, 'y' => 0.5, 'w' => 0.001, 'h' => 0.001]], 1920, 1080))
        ->toBe([]);
});

test('watermark is sized from the clip output height', function () {
    $ffmpeg = app(FFmpegService::class);

    expect($ffmpeg->outputHeight('9_16', 'mp4_1080p', 480))->toBe(1920)
        ->and($ffmpeg->outputHeight('1_1', 'mp4_720p', 480))->toBe(720)
        ->and($ffmpeg->outputHeight('original', 'mp4_1080p', 854))->toBe(854);
});
