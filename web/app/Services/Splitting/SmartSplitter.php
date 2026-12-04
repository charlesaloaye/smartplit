<?php

namespace App\Services\Splitting;

class SmartSplitter
{
    /**
     * Splits a video into smart highlight segments based on scene changes, pauses,
     * speech density, loudness peaks, and sentence boundaries.
     *
     * @param  float  $totalDuration  Total video duration in seconds
     * @param  int  $minSeconds  Minimum duration per clip in seconds (default 15)
     * @param  int  $maxSeconds  Maximum duration per clip in seconds (default 90)
     * @param  int|null  $targetCount  Optional target number of clips
     * @param  array<int, float|array<string, mixed>>  $sceneChanges  Scene change timestamps in seconds
     * @param  array<int, float|array<string, mixed>>  $pauses  Pause timestamps/intervals in seconds
     * @param  array<int, array<string, mixed>>  $sentences  Sentence intervals with start/end in seconds
     * @param  array<int, float|array<string, mixed>>  $speechPeaks  Loudness/speech peak timestamps
     * @param  array<int, array<string, mixed>>  $words  Word timing data
     * @return array<int, array{index: int, start_ms: int, end_ms: int, duration_ms: int, score: float, reason: string}>
     */
    public function split(
        float $totalDuration,
        int $minSeconds = 15,
        int $maxSeconds = 90,
        ?int $targetCount = null,
        array $sceneChanges = [],
        array $pauses = [],
        array $sentences = [],
        array $speechPeaks = [],
        array $words = []
    ): array {
        if ($totalDuration < $minSeconds) {
            return [];
        }

        $minMs = $minSeconds * 1000;
        $maxMs = min((int) round($totalDuration * 1000), $maxSeconds * 1000);
        $totalMs = (int) round($totalDuration * 1000);

        // Normalize timestamps
        $normScene = $this->extractTimes($sceneChanges);
        $normPauses = $this->extractTimes($pauses);
        $normPeaks = $this->extractTimes($speechPeaks);

        // Extract sentence boundaries
        $sentenceStarts = [];
        $sentenceEnds = [];
        foreach ($sentences as $s) {
            if (isset($s['start']) && is_numeric($s['start'])) {
                $sentenceStarts[] = (float) $s['start'];
            }
            if (isset($s['end']) && is_numeric($s['end'])) {
                $sentenceEnds[] = (float) $s['end'];
            }
        }

        // Build potential start points (in seconds)
        $potentialStarts = [0.0];
        foreach ($sentenceStarts as $st) {
            $potentialStarts[] = $st;
        }
        foreach ($normPauses as $p) {
            $potentialStarts[] = $p;
        }
        foreach ($normScene as $sc) {
            $potentialStarts[] = $sc;
        }

        // Deduplicate and filter starts
        $potentialStarts = array_values(array_unique(array_filter($potentialStarts, fn ($t) => $t >= 0 && $t <= $totalDuration - $minSeconds)));
        sort($potentialStarts);

        if (count($potentialStarts) < 3) {
            // If few cues, generate periodic candidate starts every 10 seconds
            for ($t = 0.0; $t <= $totalDuration - $minSeconds; $t += 10.0) {
                $potentialStarts[] = $t;
            }
            $potentialStarts = array_values(array_unique($potentialStarts));
            sort($potentialStarts);
        }

        $candidates = [];

        foreach ($potentialStarts as $startSec) {
            // Find snapped start
            $snappedStart = $this->snapToNearest($startSec, array_merge($sentenceStarts, $normPauses), 2.0);

            // Generate several candidate end durations
            $durationSteps = [
                $minSeconds,
                min($maxSeconds, max($minSeconds, 30)),
                min($maxSeconds, max($minSeconds, 45)),
                min($maxSeconds, max($minSeconds, 60)),
                $maxSeconds,
            ];
            $durationSteps = array_unique($durationSteps);

            foreach ($durationSteps as $dur) {
                $targetEnd = $snappedStart + $dur;
                if ($targetEnd > $totalDuration) {
                    $targetEnd = $totalDuration;
                }

                $snappedEnd = $this->snapToNearest($targetEnd, array_merge($sentenceEnds, $normPauses), 2.0);

                if ($snappedEnd > $totalDuration) {
                    $snappedEnd = $totalDuration;
                }

                $clipDuration = $snappedEnd - $snappedStart;
                if ($clipDuration < $minSeconds || $clipDuration > $maxSeconds) {
                    continue;
                }

                $startMs = (int) round($snappedStart * 1000);
                $endMs = (int) round($snappedEnd * 1000);

                // Compute score and dominant reason
                [$score, $reason] = $this->scoreSegment(
                    $snappedStart,
                    $snappedEnd,
                    $normScene,
                    $normPauses,
                    $normPeaks,
                    $sentenceStarts,
                    $sentenceEnds,
                    $words
                );

                $candidates[] = [
                    'start_ms' => $startMs,
                    'end_ms' => $endMs,
                    'duration_ms' => $endMs - $startMs,
                    'score' => $score,
                    'reason' => $reason,
                ];
            }
        }

        // Sort candidates by score descending
        usort($candidates, fn ($a, $b) => $b['score'] <=> $a['score']);

        // Greedily pick non-overlapping candidate segments
        $selected = [];
        foreach ($candidates as $cand) {
            $overlaps = false;
            foreach ($selected as $picked) {
                // If intervals overlap
                if ($cand['start_ms'] < $picked['end_ms'] && $cand['end_ms'] > $picked['start_ms']) {
                    $overlaps = true;
                    break;
                }
            }

            if (! $overlaps) {
                $selected[] = $cand;
                if ($targetCount !== null && count($selected) >= $targetCount) {
                    break;
                }
            }
        }

        // If none selected or target count not reached and video is long enough, fill gaps
        if (empty($selected)) {
            $step = max($minSeconds, min($maxSeconds, 30));
            for ($t = 0; $t + $minSeconds <= $totalDuration; $t += $step) {
                $dur = min((float) $step, $totalDuration - $t);
                if ($dur >= $minSeconds) {
                    $sMs = (int) round($t * 1000);
                    $eMs = (int) round(($t + $dur) * 1000);
                    $selected[] = [
                        'start_ms' => $sMs,
                        'end_ms' => $eMs,
                        'duration_ms' => $eMs - $sMs,
                        'score' => 60.0,
                        'reason' => 'fixed',
                    ];
                    if ($targetCount !== null && count($selected) >= $targetCount) {
                        break;
                    }
                }
            }
        }

        // Sort chronologically
        usort($selected, fn ($a, $b) => $a['start_ms'] <=> $b['start_ms']);

        // Assign 1-indexed numbers
        $result = [];
        $idx = 1;
        foreach ($selected as $item) {
            $item['index'] = $idx++;
            $result[] = $item;
        }

        return $result;
    }

    /**
     * @param  array<int, float|array<string, mixed>>  $items
     * @return array<int, float>
     */
    protected function extractTimes(array $items): array
    {
        $times = [];
        foreach ($items as $item) {
            if (is_numeric($item)) {
                $times[] = (float) $item;
            } elseif (is_array($item)) {
                if (isset($item['time']) && is_numeric($item['time'])) {
                    $times[] = (float) $item['time'];
                } elseif (isset($item['start'], $item['end']) && is_numeric($item['start']) && is_numeric($item['end'])) {
                    $times[] = ((float) $item['start'] + (float) $item['end']) / 2;
                } elseif (isset($item['start']) && is_numeric($item['start'])) {
                    $times[] = (float) $item['start'];
                }
            }
        }
        sort($times);

        return $times;
    }

    /**
     * Snap a timestamp to the nearest reference point if within snapWindow.
     *
     * @param  array<int, float>  $points
     */
    protected function snapToNearest(float $time, array $points, float $snapWindow): float
    {
        $best = $time;
        $minDiff = $snapWindow + 0.0001;

        foreach ($points as $p) {
            $diff = abs($p - $time);
            if ($diff <= $snapWindow && $diff < $minDiff) {
                $minDiff = $diff;
                $best = $p;
            }
        }

        return $best;
    }

    /**
     * Score a segment and determine the dominant reason.
     *
     * @param  array<int, float>  $sceneChanges
     * @param  array<int, float>  $pauses
     * @param  array<int, float>  $speechPeaks
     * @param  array<int, float>  $sentenceStarts
     * @param  array<int, float>  $sentenceEnds
     * @param  array<int, array<string, mixed>>  $words
     * @return array{0: float, 1: string} [score, reason]
     */
    protected function scoreSegment(
        float $start,
        float $end,
        array $sceneChanges,
        array $pauses,
        array $speechPeaks,
        array $sentenceStarts,
        array $sentenceEnds,
        array $words
    ): array {
        $score = 50.0;
        $reasons = [
            'speech_peak' => 0,
            'scene' => 0,
            'pause' => 0,
            'fixed' => 1,
        ];

        // 1. Speech peaks inside interval
        $peakCount = 0;
        foreach ($speechPeaks as $peak) {
            if ($peak >= $start && $peak <= $end) {
                $peakCount++;
            }
        }
        if ($peakCount > 0) {
            $score += min(25.0, $peakCount * 12.0);
            $reasons['speech_peak'] += $peakCount * 10;
        }

        // 2. Scene changes inside interval
        $sceneCount = 0;
        foreach ($sceneChanges as $sc) {
            if ($sc >= $start && $sc <= $end) {
                $sceneCount++;
            }
        }
        if ($sceneCount > 0) {
            $score += min(15.0, $sceneCount * 5.0);
            $reasons['scene'] += $sceneCount * 6;
        }

        // 3. Natural pauses framing the interval
        $hasStartPause = false;
        $hasEndPause = false;
        foreach ($pauses as $p) {
            if (abs($p - $start) <= 1.0) {
                $hasStartPause = true;
            }
            if (abs($p - $end) <= 1.0) {
                $hasEndPause = true;
            }
        }
        if ($hasStartPause) {
            $score += 5.0;
            $reasons['pause'] += 5;
        }
        if ($hasEndPause) {
            $score += 5.0;
            $reasons['pause'] += 5;
        }

        // 4. Sentence boundaries
        $startsSentence = false;
        $endsSentence = false;
        foreach ($sentenceStarts as $st) {
            if (abs($st - $start) <= 0.5) {
                $startsSentence = true;
                break;
            }
        }
        foreach ($sentenceEnds as $se) {
            if (abs($se - $end) <= 0.5) {
                $endsSentence = true;
                break;
            }
        }
        if ($startsSentence) {
            $score += 5.0;
        }
        if ($endsSentence) {
            $score += 5.0;
        }

        // 5. Ideal duration bonus (between 25s and 60s is prime short-form video length)
        $duration = $end - $start;
        if ($duration >= 25 && $duration <= 60) {
            $score += 8.0;
        }

        // Determine dominant reason
        arsort($reasons);
        $topReason = key($reasons);

        return [round(min(100.0, max(1.0, $score)), 1), (string) $topReason];
    }
}
