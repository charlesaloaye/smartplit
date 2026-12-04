<?php

use App\Services\Splitting\FixedSplitter;
use App\Services\Splitting\SmartSplitter;

test('fixed splitting snaps to pauses within 2 seconds', function () {
    $splitter = new FixedSplitter;

    // 120s video, 30s cuts.
    // Target cuts would be at 30s, 60s, 90s, 120s.
    // Pauses at:
    // - 29.2s (within 2s of 30s -> should snap to 29.2s, reason: pause)
    // - 61.5s (within 2s of 29.2 + 30 = 59.2s? 61.5 - 59.2 = 2.3s > 2s -> does not snap, or if target is 60s, diff 1.5s -> snaps!)
    // - 85.0s (too far from target cut ~89.2s -> reason: fixed)
    $totalDuration = 120.0;
    $fixedSeconds = 30;
    $pauses = [
        29.2, // snaps cut 1
        59.0, // snaps cut 2
        85.0, // does not snap cut 3 (more than 2s away from ~89s)
    ];

    $clips = $splitter->split(
        totalDuration: $totalDuration,
        fixedSeconds: $fixedSeconds,
        pauses: $pauses,
        snapWindowSeconds: 2.0
    );

    expect($clips)->toBeArray()
        ->and(count($clips))->toBeGreaterThanOrEqual(4);

    // Clip 1 should start at 0 and snap to 29.2s (29200ms)
    expect($clips[0]['start_ms'])->toBe(0)
        ->and($clips[0]['end_ms'])->toBe(29200)
        ->and($clips[0]['duration_ms'])->toBe(29200)
        ->and($clips[0]['reason'])->toBe('pause');

    // Clip 2 starts at 29.2s, target is 59.2s. Pause at 59.0s is 0.2s away -> snaps to 59.0s (59000ms)
    expect($clips[1]['start_ms'])->toBe(29200)
        ->and($clips[1]['end_ms'])->toBe(59000)
        ->and($clips[1]['reason'])->toBe('pause');

    // Clip 3 starts at 59.0s, target is 89.0s. Nearest pause is 85.0s which is 4.0s away (> 2.0s).
    // Target cut should be 89.0s (89000ms), reason: fixed
    expect($clips[2]['start_ms'])->toBe(59000)
        ->and($clips[2]['end_ms'])->toBe(89000)
        ->and($clips[2]['reason'])->toBe('fixed');

    // Final clip ends at 120.0s (120000ms)
    $lastClip = end($clips);
    expect($lastClip['end_ms'])->toBe(120000);
});

test('smart scoring picks non-overlapping segments within min and max seconds', function () {
    $splitter = new SmartSplitter;

    $totalDuration = 180.0; // 3 minutes
    $minSeconds = 15;
    $maxSeconds = 60;
    $targetCount = 4;

    // Fixture data
    $sceneChanges = [12.0, 35.5, 78.0, 110.2, 145.0];
    $pauses = [
        ['start' => 20.0, 'end' => 21.0, 'time' => 20.5],
        ['start' => 52.0, 'end' => 53.0, 'time' => 52.5],
        ['start' => 95.0, 'end' => 96.0, 'time' => 95.5],
        ['start' => 135.0, 'end' => 136.0, 'time' => 135.5],
    ];
    $sentences = [
        ['start' => 0.0, 'end' => 18.5, 'text' => 'Welcome to the breakdown.'],
        ['start' => 21.5, 'end' => 51.0, 'text' => 'This is the most viral part of the video right here.'],
        ['start' => 53.5, 'end' => 94.0, 'text' => 'Nobody expected this play to happen.'],
        ['start' => 96.5, 'end' => 134.0, 'text' => 'Here is the final clutch.'],
    ];
    $speechPeaks = [
        32.0, // peak in segment 2
        75.0, // peak in segment 3
        115.0, // peak in segment 4
    ];
    $words = [];
    for ($i = 0; $i < 150; $i++) {
        $words[] = [
            'word' => 'test_'.$i,
            'start_ms' => $i * 1000,
            'end_ms' => ($i * 1000) + 700,
        ];
    }

    $clips = $splitter->split(
        totalDuration: $totalDuration,
        minSeconds: $minSeconds,
        maxSeconds: $maxSeconds,
        targetCount: $targetCount,
        sceneChanges: $sceneChanges,
        pauses: $pauses,
        sentences: $sentences,
        speechPeaks: $speechPeaks,
        words: $words
    );

    expect($clips)->toBeArray()
        ->and(count($clips))->toBeGreaterThanOrEqual(1)
        ->and(count($clips))->toBeLessThanOrEqual($targetCount);

    // Verify all clips satisfy min/max constraints
    $prevEndMs = 0;
    foreach ($clips as $clip) {
        $durationSeconds = $clip['duration_ms'] / 1000;

        expect($durationSeconds)->toBeGreaterThanOrEqual($minSeconds)
            ->and($durationSeconds)->toBeLessThanOrEqual($maxSeconds)
            ->and($clip['start_ms'])->toBeGreaterThanOrEqual($prevEndMs) // Zero overlap!
            ->and($clip['score'])->toBeGreaterThan(0.0)
            ->and(in_array($clip['reason'], ['scene', 'pause', 'speech_peak', 'fixed']))->toBeTrue();

        $prevEndMs = $clip['end_ms'];
    }
});
