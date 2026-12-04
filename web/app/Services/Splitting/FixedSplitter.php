<?php

namespace App\Services\Splitting;

class FixedSplitter
{
    /**
     * Splits a video into fixed-duration intervals, snapping each cut point to the nearest pause within 2 seconds.
     *
     * @param  float  $totalDuration  Total duration in seconds
     * @param  int  $fixedSeconds  Target duration per clip (15, 30, 45, 60, 90)
     * @param  array<int, float|array<string, mixed>>  $pauses  Timestamps of detected pauses in seconds
     * @param  float  $snapWindowSeconds  Window to search for a pause (default 2.0s)
     * @return array<int, array{index: int, start_ms: int, end_ms: int, duration_ms: int, reason: string}>
     */
    public function split(
        float $totalDuration,
        int $fixedSeconds,
        array $pauses = [],
        float $snapWindowSeconds = 2.0
    ): array {
        if ($totalDuration <= 0 || $fixedSeconds <= 0) {
            return [];
        }

        // Normalize pauses into sorted float timestamps
        $pauseTimes = [];
        foreach ($pauses as $pause) {
            if (is_numeric($pause)) {
                $pauseTimes[] = (float) $pause;
            } elseif (is_array($pause)) {
                if (isset($pause['time']) && is_numeric($pause['time'])) {
                    $pauseTimes[] = (float) $pause['time'];
                } elseif (isset($pause['start'], $pause['end']) && is_numeric($pause['start']) && is_numeric($pause['end'])) {
                    $pauseTimes[] = ((float) $pause['start'] + (float) $pause['end']) / 2;
                } elseif (isset($pause['start']) && is_numeric($pause['start'])) {
                    $pauseTimes[] = (float) $pause['start'];
                }
            }
        }
        sort($pauseTimes);

        $clips = [];
        $currentStart = 0.0;
        $clipIndex = 1;

        while ($currentStart < $totalDuration - 1.0) {
            $targetCut = $currentStart + $fixedSeconds;

            if ($targetCut >= $totalDuration || ($totalDuration - $targetCut) < 5.0) {
                // Final clip reaches end of video
                $endMs = (int) round($totalDuration * 1000);
                $startMs = (int) round($currentStart * 1000);
                $clips[] = [
                    'index' => $clipIndex++,
                    'start_ms' => $startMs,
                    'end_ms' => $endMs,
                    'duration_ms' => max(0, $endMs - $startMs),
                    'reason' => 'fixed',
                ];
                break;
            }

            // Find nearest pause within snap window
            $bestPause = null;
            $minDiff = $snapWindowSeconds + 0.0001;

            foreach ($pauseTimes as $pauseTime) {
                $diff = abs($pauseTime - $targetCut);
                if ($diff <= $snapWindowSeconds && $diff < $minDiff && $pauseTime > $currentStart + 5.0) {
                    $minDiff = $diff;
                    $bestPause = $pauseTime;
                }
            }

            $reason = 'fixed';
            $actualCut = $targetCut;
            if ($bestPause !== null) {
                $actualCut = $bestPause;
                $reason = 'pause';
            }

            $startMs = (int) round($currentStart * 1000);
            $endMs = (int) round($actualCut * 1000);

            $clips[] = [
                'index' => $clipIndex++,
                'start_ms' => $startMs,
                'end_ms' => $endMs,
                'duration_ms' => max(0, $endMs - $startMs),
                'reason' => $reason,
            ];

            $currentStart = $actualCut;
        }

        return $clips;
    }
}
