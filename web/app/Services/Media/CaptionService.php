<?php

namespace App\Services\Media;

use App\Models\Split;
use App\Services\QuotaService;
use Exception;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Transcription;
use Symfony\Component\Process\Process;
use Throwable;

/**
 * Speech-to-text captions for split clips.
 *
 * Transcribes the source once (Laravel AI SDK, OpenAI provider), breaks the speech
 * into short on-screen cues, and writes one SRT file per clip for FFmpeg to burn in.
 * Docs: https://laravel.com/docs/ai#transcription
 * Docs: https://platform.openai.com/docs/guides/speech-to-text
 */
class CaptionService
{
    /** OpenAI accepts files up to 25 MB, so long audio is sent in chunks. */
    public const CHUNK_SECONDS = 1200;

    public const MAX_WORDS_PER_CUE = 7;

    public const MAX_CUE_SECONDS = 3.5;

    public function __construct(
        protected FFmpegService $ffmpeg,
        protected QuotaService $quota,
    ) {}

    /**
     * Captions for a split, transcribed once and kept on the split for later re-cuts.
     * A failed transcription never fails the split: the clips are cut without captions.
     *
     * @return list<array{start: float, end: float, text: string}>
     */
    public function captionsFor(Split $split, string $videoPath, float $durationSec): array
    {
        if (! $split->auto_captions) {
            return [];
        }

        if (is_array($split->captions)) {
            return $split->captions;
        }

        try {
            $cues = $this->transcribe($videoPath, $durationSec);
            if ($split->user) {
                $this->quota->recordAiMinutes($split->user, ceil($durationSec / 60));
            }
        } catch (Throwable $e) {
            Log::warning("Captions failed for split {$split->id}: ".$e->getMessage());
            $cues = [];
        }

        $split->update(['captions' => $cues]);

        return $cues;
    }

    /**
     * Write the SRT for one clip to a temp file. Returns null when nobody speaks in the clip.
     *
     * @param  list<array{start: float|int, end: float|int, text: string}>  $cues
     */
    public function writeClipSubtitles(array $cues, float $clipStart, float $clipEnd): ?string
    {
        $srt = $this->srtForClip($cues, $clipStart, $clipEnd);
        if ($srt === '') {
            return null;
        }

        $path = storage_path('app/temp/captions_'.bin2hex(random_bytes(6)).'.srt');
        file_put_contents($path, $srt);

        return $path;
    }

    /**
     * Transcribe a video into caption cues with times in seconds from the start of the video.
     *
     * @return list<array{start: float, end: float, text: string}>
     */
    public function transcribe(string $videoPath, float $durationSec): array
    {
        $cues = [];
        $tempDir = storage_path('app/temp');
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        for ($offset = 0.0; $offset < max($durationSec, 1.0); $offset += self::CHUNK_SECONDS) {
            $chunkPath = $tempDir.'/captions_'.bin2hex(random_bytes(6)).'.mp3';

            try {
                $this->extractAudio($videoPath, $chunkPath, $offset, self::CHUNK_SECONDS);

                $response = Transcription::fromPath($chunkPath, 'audio/mpeg')
                    ->diarize()
                    ->timeout(300)
                    ->generate('openai');

                foreach ($response->segments as $segment) {
                    $cues = [...$cues, ...$this->splitSegment(
                        trim($segment->text),
                        $offset + $segment->startSeconds,
                        $offset + $segment->endSeconds,
                    )];
                }
            } finally {
                @unlink($chunkPath);
            }
        }

        return $cues;
    }

    /**
     * Break one spoken segment into short cues, sharing its time evenly across the words.
     *
     * @return list<array{start: float, end: float, text: string}>
     */
    public function splitSegment(string $text, float $start, float $end): array
    {
        $words = preg_split('/\s+/', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        if ($words === [] || $end <= $start) {
            return [];
        }

        $perWord = ($end - $start) / count($words);
        $wordsPerCue = max(1, min(self::MAX_WORDS_PER_CUE, (int) floor(self::MAX_CUE_SECONDS / max($perWord, 0.01))));

        $cues = [];
        foreach (array_chunk($words, $wordsPerCue) as $i => $chunk) {
            $cueStart = $start + $i * $wordsPerCue * $perWord;
            $cues[] = [
                'start' => round($cueStart, 3),
                'end' => round(min($end, $cueStart + count($chunk) * $perWord), 3),
                'text' => implode(' ', $chunk),
            ];
        }

        return $cues;
    }

    /**
     * SRT for one clip: cues that overlap the clip, shifted so the clip starts at 0.
     *
     * @param  list<array{start: float|int, end: float|int, text: string}>  $cues
     */
    public function srtForClip(array $cues, float $clipStart, float $clipEnd): string
    {
        $lines = [];
        $index = 1;

        foreach ($cues as $cue) {
            if ($cue['end'] <= $clipStart || $cue['start'] >= $clipEnd) {
                continue;
            }

            $start = max(0.0, $cue['start'] - $clipStart);
            $end = min($clipEnd, $cue['end']) - $clipStart;

            $lines[] = $index++;
            $lines[] = $this->srtTime($start).' --> '.$this->srtTime($end);
            $lines[] = $cue['text'];
            $lines[] = '';
        }

        return implode("\n", $lines);
    }

    protected function srtTime(float $seconds): string
    {
        $ms = (int) round($seconds * 1000);

        return sprintf('%02d:%02d:%02d,%03d', intdiv($ms, 3600000), intdiv($ms, 60000) % 60, intdiv($ms, 1000) % 60, $ms % 1000);
    }

    /**
     * Mono 16 kHz 32 kbps MP3 keeps 20 minutes of speech well under the 25 MB upload limit.
     */
    protected function extractAudio(string $videoPath, string $outputPath, float $startSec, float $durationSec): void
    {
        $process = new Process([
            $this->ffmpeg->binary(),
            '-y',
            '-ss', (string) $startSec,
            '-t', (string) $durationSec,
            '-i', $videoPath,
            '-vn',
            '-ac', '1',
            '-ar', '16000',
            '-b:a', '32k',
            $outputPath,
        ]);
        $process->setTimeout(300);
        $process->run();

        if (! $process->isSuccessful() || ! file_exists($outputPath)) {
            throw new Exception('Could not read the audio for captions.');
        }
    }
}
