<?php

use App\Models\Plan;
use App\Models\User;
use App\Services\QuotaService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->plan = Plan::create([
        'name' => 'Free',
        'slug' => 'free',
        'is_active' => true,
        'downloads_per_day' => 2,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 10,
        'ai_minutes_per_month' => 5,
        'price' => 0.00,
    ]);

    $this->user = User::create([
        'name' => 'Quota Tester',
        'email' => 'quota@example.com',
        'password' => bcrypt('password'),
        'plan_id' => $this->plan->id,
        'role' => 'user',
        'status' => 'active',
    ]);
});

test('quota service enforces daily download limit and increments with row locks', function () {
    $service = app(QuotaService::class);

    expect($service->canDownload($this->user))->toBeTrue();

    $service->recordDownload($this->user);
    expect($service->canDownload($this->user))->toBeTrue();

    $service->recordDownload($this->user);
    // Limit is 2 downloads per day, so next check must be false
    expect($service->canDownload($this->user))->toBeFalse();

    $summary = $service->getUsageSummary($this->user);
    expect($summary['downloads']['used'])->toBe(2)
        ->and($summary['downloads']['remaining'])->toBe(0);
});

test('quota service enforces monthly processing minutes quota and supports refund', function () {
    $service = app(QuotaService::class);

    // Limit is 10 minutes
    expect($service->canProcessMinutes($this->user, 6))->toBeTrue();
    expect($service->canProcessMinutes($this->user, 11))->toBeFalse();

    $service->reserveProcessingMinutes($this->user, 8);
    expect($service->canProcessMinutes($this->user, 3))->toBeFalse();
    expect($service->canProcessMinutes($this->user, 2))->toBeTrue();

    // Refund 4 minutes
    $service->refundProcessingMinutes($this->user, 4);
    expect($service->canProcessMinutes($this->user, 5))->toBeTrue();
});
