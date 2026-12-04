<?php

namespace App\Services\Media;

use Exception;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Process\Process;

class FFmpegService
{
    protected string $ffmpegPath;

    protected string $ffprobePath;

    public function __construct(?string $ffmpegPath = null, ?string $ffprobePath = null)
    {
        $this->ffmpegPath = $ffmpegPath ?: config('services.media.ffmpeg_path', $this->discoverBinary('ffmpeg', '/opt/homebrew/bin/ffmpeg'));
        $this->ffprobePath = $ffprobePath ?: config('services.media.ffprobe_path', $this->discoverBinary('ffprobe', '/opt/homebrew/bin/ffprobe'));
    }

    protected function discoverBinary(string $binary, string $default): string
    {
        $candidates = [
            $default,
            "/usr/local/bin/{$binary}",
            "/usr/bin/{$binary}",
            $binary,
        ];

        foreach ($candidates as $path) {
            if (file_exists($path) && is_executable($path)) {
                return $path;
            }
        }

        return $binary;
    }

    /**
     * Inspect a video/audio file with ffprobe and extract metadata.
     *
     * @return array{
     *     duration: float,
     *     width: int|null,
     *     height: int|null,
     *     fps: float|null,
     *     codec_video: string|null,
     *     codec_audio: string|null,
     *     size_bytes: int
     * }
     */
    public function probe(string $filePath): array
    {
        if (! file_exists($filePath)) {
            throw new Exception("File not found for probing: {$filePath}", 404);
        }

        $process = new Process([
            $this->ffprobePath,
            '-v', 'quiet',
            '-print_format', 'json',
            '-show_format',
            '-show_streams',
            $filePath,
        ]);
        $process->setTimeout(30);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new Exception('FFprobe failed to inspect file: '.$process->getErrorOutput(), 422);
        }

        $data = json_decode($process->getOutput(), true);
        if (! $data || ! isset($data['format'])) {
            throw new Exception('Invalid media file or unreadable format.', 422);
        }

        $duration = (float) ($data['format']['duration'] ?? 0);
        $sizeBytes = (int) ($data['format']['size'] ?? filesize($filePath) ?: 0);

        $videoStream = null;
        $audioStream = null;

        foreach ($data['streams'] ?? [] as $stream) {
            if ($stream['codec_type'] === 'video' && ! $videoStream) {
                $videoStream = $stream;
            } elseif ($stream['codec_type'] === 'audio' && ! $audioStream) {
                $audioStream = $stream;
            }
        }

        $width = isset($videoStream['width']) ? (int) $videoStream['width'] : null;
        $height = isset($videoStream['height']) ? (int) $videoStream['height'] : null;

        $fps = null;
        if (isset($videoStream['r_frame_rate']) && str_contains($videoStream['r_frame_rate'], '/')) {
            [$num, $den] = explode('/', $videoStream['r_frame_rate']);
            if ((float) $den > 0) {
                $fps = round((float) $num / (float) $den, 2);
            }
        }

        return [
            'duration' => $duration,
            'width' => $width,
            'height' => $height,
            'fps' => $fps,
            'codec_video' => $videoStream['codec_name'] ?? null,
            'codec_audio' => $audioStream['codec_name'] ?? null,
            'size_bytes' => $sizeBytes,
        ];
    }

    /**
     * Detect silence timestamps using silencedetect filter (silencedetect=n=-30dB:d=0.5).
     *
     * @return array<int, array{start: float, end: float, duration: float}>
     */
    public function detectSilences(string $filePath): array
    {
        $process = new Process([
            $this->ffmpegPath,
            '-i', $filePath,
            '-af', 'silencedetect=n=-30dB:d=0.5',
            '-f', 'null',
            '-',
        ]);
        $process->setTimeout(180);
        $process->run();

        $output = $process->getErrorOutput();
        $silences = [];
        $currentStart = null;

        $lines = explode("\n", $output);
        foreach ($lines as $line) {
            if (preg_match('/silence_start:\s*([0-9.]+)/', $line, $matches)) {
                $currentStart = (float) $matches[1];
            } elseif (preg_match('/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/', $line, $matches)) {
                $end = (float) $matches[1];
                $duration = (float) $matches[2];
                $start = $currentStart !== null ? $currentStart : max(0.0, $end - $duration);
                $silences[] = [
                    'start' => $start,
                    'end' => $end,
                    'duration' => $duration,
                ];
                $currentStart = null;
            }
        }

        return $silences;
    }

    /**
     * Detect scene cut points using select='gt(scene,0.35)' with showinfo.
     *
     * @return array<int, float> array of timestamps in seconds where scenes change
     */
    public function detectSceneChanges(string $filePath): array
    {
        $process = new Process([
            $this->ffmpegPath,
            '-i', $filePath,
            '-filter_complex', "select='gt(scene,0.35)',showinfo",
            '-f', 'null',
            '-',
        ]);
        $process->setTimeout(300);
        $process->run();

        $output = $process->getErrorOutput();
        $scenes = [];

        $lines = explode("\n", $output);
        foreach ($lines as $line) {
            if (str_contains($line, 'pts_time:') && preg_match('/pts_time:([0-9.]+)/', $line, $matches)) {
                $scenes[] = (float) $matches[1];
            }
        }

        return array_values(array_unique($scenes));
    }

    /**
     * Snap a given timestamp in seconds to the nearest silence within a window (default 3.0s).
     */
    public function snapToSilence(float $targetTime, array $silences, float $windowSeconds = 3.0): float
    {
        $bestTime = $targetTime;
        $minDist = $windowSeconds;

        foreach ($silences as $silence) {
            // Silence middle point
            $mid = ($silence['start'] + $silence['end']) / 2.0;
            $dist = abs($mid - $targetTime);
            if ($dist <= $windowSeconds && $dist < $minDist) {
                $minDist = $dist;
                $bestTime = $mid;
            }
        }

        return $bestTime;
    }

    /**
     * Cut a clip from source video and re-encode to H.264/AAC MP4 with framing applied.
     *
     * @param  string  $frame  'original', '9_16', '1_1'
     * @param  string  $format  'mp4_1080p', 'mp4_720p', etc.
     * @param  array<int, array{x: float|int, y: float|int, w: float|int, h: float|int}>  $logoRegions  Fractions (0-1) of the source frame
     * @param  string|null  $subtitlesPath  SRT file burned in after framing, so text sizes to the final clip
     */
    public function cutClip(
        string $sourcePath,
        float $startSec,
        float $durationSec,
        string $outputPath,
        string $frame = 'original',
        string $format = 'mp4_1080p',
        array $logoRegions = [],
        bool $addWatermark = false,
        ?string $subtitlesPath = null
    ): void {
        $dir = dirname($outputPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $videoFilters = [];
        $probe = ($logoRegions !== [] || $addWatermark) ? $this->probe($sourcePath) : [];
        $sourceHeight = (int) ($probe['height'] ?? 0);

        // Logo removal runs first, on the full source frame, before any crop or scale
        if ($logoRegions !== []) {
            $videoFilters = $this->logoRemovalFilters($logoRegions, (int) ($probe['width'] ?? 0), $sourceHeight);
        }

        // Apply crop framing
        if ($frame === '9_16') {
            // Crop centre to 9:16 aspect ratio: min(iw, ih*9/16) : min(ih, iw*16/9)
            $videoFilters[] = "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)'";
            if ($format === 'mp4_720p') {
                $videoFilters[] = 'scale=720:1280';
            } else {
                $videoFilters[] = 'scale=1080:1920';
            }
        } elseif ($frame === '1_1') {
            // Crop centre to 1:1 aspect ratio: min(iw, ih) : min(iw, ih)
            $videoFilters[] = "crop='min(iw,ih)':'min(iw,ih)'";
            if ($format === 'mp4_720p') {
                $videoFilters[] = 'scale=720:720';
            } else {
                $videoFilters[] = 'scale=1080:1080';
            }
        } else {
            if ($format === 'mp4_720p') {
                $videoFilters[] = 'scale=-2:720';
            }
        }

        if ($subtitlesPath !== null && file_exists($subtitlesPath)) {
            if ($this->supportsFilter('subtitles')) {
                $videoFilters[] = $this->subtitlesFilter($subtitlesPath, $frame);
            } else {
                Log::warning('Captions skipped: this FFmpeg build has no subtitles filter (needs libass).');
            }
        }

        $args = [
            $this->ffmpegPath,
            '-y',
            '-ss', (string) $startSec,
            '-i', $sourcePath,
        ];

        $watermarkPath = resource_path('watermark/smartsplit.png');

        if ($addWatermark && file_exists($watermarkPath)) {
            // Free plan: a small, semi-transparent SmartSplit mark in the bottom-right corner.
            // A PNG overlay works on every FFmpeg build (drawtext needs libfreetype).
            $outputHeight = $this->outputHeight($frame, $format, $sourceHeight);
            $markHeight = max(14, (int) round($outputHeight / 40));
            $margin = max(6, (int) round($outputHeight / 60));
            $base = $videoFilters === [] ? 'null' : implode(',', $videoFilters);

            $args[] = '-i';
            $args[] = $watermarkPath;
            $args[] = '-t';
            $args[] = (string) $durationSec;
            $args[] = '-filter_complex';
            $args[] = "[0:v]{$base}[base];[1:v]scale=-1:{$markHeight},format=rgba,colorchannelmixer=aa=0.6[mark];[base][mark]overlay=W-w-{$margin}:H-h-{$margin}[vout]";
            $args[] = '-map';
            $args[] = '[vout]';
            $args[] = '-map';
            $args[] = '0:a?';
        } else {
            $args[] = '-t';
            $args[] = (string) $durationSec;

            if (! empty($videoFilters)) {
                $args[] = '-vf';
                $args[] = implode(',', $videoFilters);
            }
        }

        // H.264 / AAC encoding with fast preset and high compatibility
        $args[] = '-c:v';
        $args[] = 'libx264';
        $args[] = '-preset';
        $args[] = 'fast';
        $args[] = '-crf';
        $args[] = '22';
        $args[] = '-c:a';
        $args[] = 'aac';
        $args[] = '-b:a';
        $args[] = '192k';
        $args[] = '-movflags';
        $args[] = '+faststart';
        $args[] = $outputPath;

        $process = new Process($args);
        $process->setTimeout(300);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new Exception('FFmpeg failed to cut clip: '.$process->getErrorOutput(), 500);
        }
    }

    /**
     * Generate a video thumbnail at specific timestamp.
     */
    public function generateThumbnail(string $sourcePath, float $timestampSec, string $outputThumbPath): void
    {
        $dir = dirname($outputThumbPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $process = new Process([
            $this->ffmpegPath,
            '-y',
            '-ss', (string) $timestampSec,
            '-i', $sourcePath,
            '-vframes', '1',
            '-q:v', '2',
            $outputThumbPath,
        ]);
        $process->setTimeout(30);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new Exception('FFmpeg failed to create thumbnail: '.$process->getErrorOutput(), 500);
        }
    }

    /**
     * Reaction video composer:
     * - Layouts: stacked (vstack), bubble (corner overlay with circular mask), side (hstack).
     * - Duck original audio with sidechaincompress keyed by user's voice.
     * - Watermark on export if specified.
     */
    public function binary(): string
    {
        return $this->ffmpegPath;
    }

    /**
     * Bold white captions with a dark outline, centred near the bottom.
     * Sizes are in libass units (frame height = 288), so they scale with the clip.
     * Docs: https://ffmpeg.org/ffmpeg-filters.html#subtitles-1
     */
    public function subtitlesFilter(string $subtitlesPath, string $frame): string
    {
        // Paths come from our own temp folder; quoting covers the spaces in them
        $path = str_replace('\\', '/', $subtitlesPath);
        $marginV = $frame === '9_16' ? 48 : 18;
        $style = "Fontname=Arial,Fontsize=15,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV={$marginV}";

        return "subtitles=filename='{$path}':force_style='{$style}'";
    }

    /**
     * Height of the encoded clip, used to size the watermark.
     */
    public function outputHeight(string $frame, string $format, int $sourceHeight): int
    {
        $is720 = $format === 'mp4_720p';

        return match ($frame) {
            '9_16' => $is720 ? 1280 : 1920,
            '1_1' => $is720 ? 720 : 1080,
            default => $is720 ? 720 : ($sourceHeight > 0 ? $sourceHeight : 1080),
        };
    }

    /**
     * Build FFmpeg delogo filters from regions given as fractions of the frame.
     * Docs: https://ffmpeg.org/ffmpeg-filters.html#delogo
     *
     * @param  array<int, array{x: float|int, y: float|int, w: float|int, h: float|int}>  $regions
     * @return list<string>
     */
    public function delogoFilters(array $regions, int $width, int $height): array
    {
        if ($width < 8 || $height < 8) {
            return [];
        }

        $filters = [];
        foreach ($regions as $region) {
            // delogo needs the box fully inside the frame, with a pixel of border to sample from
            $x = max(1, (int) round($region['x'] * $width));
            $y = max(1, (int) round($region['y'] * $height));
            $w = min((int) round($region['w'] * $width), $width - 1 - $x);
            $h = min((int) round($region['h'] * $height), $height - 1 - $y);

            if ($w >= 4 && $h >= 4) {
                $filters[] = "delogo=x={$x}:y={$y}:w={$w}:h={$h}";
            }
        }

        return $filters;
    }

    /**
     * Build professional feathered frosted-blur logo removal filters.
     * Uses two-stage removal: delogo removes high-contrast logo details,
     * followed by a localized feathered frosted blur to dissolve smear artifacts smoothly into the background.
     *
     * @param  array<int, array{x: float|int, y: float|int, w: float|int, h: float|int}>  $regions
     * @return list<string>
     */
    public function logoRemovalFilters(array $regions, int $width, int $height): array
    {
        if ($width < 8 || $height < 8) {
            return [];
        }

        $filters = [];
        foreach ($regions as $i => $region) {
            $x = max(1, (int) round($region['x'] * $width));
            $y = max(1, (int) round($region['y'] * $height));
            $w = min((int) round($region['w'] * $width), $width - 1 - $x);
            $h = min((int) round($region['h'] * $height), $height - 1 - $y);

            $w = $w - ($w % 2);
            $h = $h - ($h % 2);

            if ($w >= 4 && $h >= 4) {
                // Two-stage removal:
                // 1. delogo removes sharp contrast / text letters
                // 2. crop + boxblur + feathered edge alpha overlay dissolves smear lines into smooth background
                $filters[] = "delogo=x={$x}:y={$y}:w={$w}:h={$h},split[m_orig_{$i}][m_patch_{$i}];[m_patch_{$i}]crop={$w}:{$h}:{$x}:{$y},boxblur=16:3,format=yuva420p,geq=lum='p(X,Y)':a='min(255,min(min(X,W-X),min(Y,H-Y))*25)'[m_blur_{$i}];[m_orig_{$i}][m_blur_{$i}]overlay={$x}:{$y}";
            }
        }

        return $filters;
    }

    public function supportsFilter(string $filterName): bool
    {
        static $supportedFilters = null;
        if ($supportedFilters === null) {
            $process = new Process([$this->ffmpegPath, '-filters']);
            $process->run();
            $supportedFilters = $process->getOutput();
        }

        return str_contains($supportedFilters, " {$filterName} ");
    }

    public function composeReaction(
        string $sourceClipPath,
        string $recordingPath,
        string $outputPath,
        string $layout = 'stacked',
        string $bubbleCorner = 'bottom_right',
        int $offsetMs = 0,
        bool $ducking = true,
        bool $addWatermark = false
    ): void {
        $dir = dirname($outputPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $offsetSec = $offsetMs / 1000.0;
        $args = [
            $this->ffmpegPath,
            '-y',
            '-i', $sourceClipPath,
        ];

        if ($offsetSec > 0) {
            $args[] = '-itsoffset';
            $args[] = (string) $offsetSec;
        }
        $args[] = '-i';
        $args[] = $recordingPath;

        $sourceProbe = $this->probe($sourceClipPath);
        $recordProbe = $this->probe($recordingPath);
        $sourceHasAudio = ! empty($sourceProbe['codec_audio']);
        $recordHasAudio = ! empty($recordProbe['codec_audio']);
        $sourceDuration = (float) ($sourceProbe['duration'] ?? 0);
        $recordDuration = (float) ($recordProbe['duration'] ?? 0);

        $filterComplex = [];

        // Video layout
        $isBubble = ($layout === 'bubble' || $layout === 'pip' || $layout === 'bubble_vertical' || $layout === 'bubble_horizontal' || $layout === 'bubble_landscape');
        $isBubbleHorizontal = ($layout === 'bubble_horizontal' || $layout === 'bubble_landscape');

        if ($layout === 'stacked' || $layout === 'split') {
            // vstack: 1080x960 each -> 1080x1920
            $filterComplex[] = '[0:v]scale=1080:960:force_original_aspect_ratio=decrease,pad=1080:960:(ow-iw)/2:(oh-ih)/2[top]';
            $filterComplex[] = '[1:v]scale=1080:960:force_original_aspect_ratio=decrease,pad=1080:960:(ow-iw)/2:(oh-ih)/2[bot]';
            $filterComplex[] = '[top][bot]vstack=inputs=2[vjoined]';
        } elseif ($layout === 'side') {
            // hstack: 960x1080 each -> 1920x1080 (16:9 Widescreen landscape)
            $filterComplex[] = '[0:v]scale=960:1080:force_original_aspect_ratio=decrease,pad=960:1080:(ow-iw)/2:(oh-ih)/2[left]';
            $filterComplex[] = '[1:v]scale=960:1080:force_original_aspect_ratio=decrease,pad=960:1080:(ow-iw)/2:(oh-ih)/2[right]';
            $filterComplex[] = '[left][right]hstack=inputs=2[vjoined]';
        } elseif ($isBubbleHorizontal) {
            // Bubble overlay on 16:9 Landscape: 1920x1080 (YouTube / Landscape)
            $xPos = match ($bubbleCorner) {
                'top_left', 'tl', 'bottom_left', 'bl' => '40',
                default => 'W-w-40',
            };
            $yPos = match ($bubbleCorner) {
                'top_left', 'tl', 'top_right', 'tr' => '40',
                default => 'H-h-40',
            };
            $filterComplex[] = '[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2[bg]';
            // 320x320 circular mask with 5px white border ring
            $filterComplex[] = '[1:v]scale=320:320:force_original_aspect_ratio=increase,crop=320:320,format=yuva420p,geq=lum=\'if(gt((X-160)*(X-160)+(Y-160)*(Y-160),(160-5)*(160-5)),255,p(X,Y))\':cb=\'if(gt((X-160)*(X-160)+(Y-160)*(Y-160),(160-5)*(160-5)),128,p(X,Y))\':cr=\'if(gt((X-160)*(X-160)+(Y-160)*(Y-160),(160-5)*(160-5)),128,p(X,Y))\':a=\'if(lte((X-160)*(X-160)+(Y-160)*(Y-160),160*160),255,0)\'[bubble]';
            $filterComplex[] = "[bg][bubble]overlay={$xPos}:{$yPos}:shortest=1[vjoined]";
        } else {
            // Bubble overlay: 1080x1920 (9:16 Vertical for TikTok / Reels / Shorts)
            $xPos = match ($bubbleCorner) {
                'top_left', 'tl', 'bottom_left', 'bl' => '30',
                default => 'W-w-30',
            };
            $yPos = match ($bubbleCorner) {
                'top_left', 'tl', 'top_right', 'tr' => '30',
                default => 'H-h-30',
            };
            $filterComplex[] = '[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2[bg]';
            // 360x360 circular mask with 6px white border ring
            $filterComplex[] = '[1:v]scale=360:360:force_original_aspect_ratio=increase,crop=360:360,format=yuva420p,geq=lum=\'if(gt((X-180)*(X-180)+(Y-180)*(Y-180),(180-6)*(180-6)),255,p(X,Y))\':cb=\'if(gt((X-180)*(X-180)+(Y-180)*(Y-180),(180-6)*(180-6)),128,p(X,Y))\':cr=\'if(gt((X-180)*(X-180)+(Y-180)*(Y-180),(180-6)*(180-6)),128,p(X,Y))\':a=\'if(lte((X-180)*(X-180)+(Y-180)*(Y-180),180*180),255,0)\'[bubble]';
            $filterComplex[] = "[bg][bubble]overlay={$xPos}:{$yPos}:shortest=1[vjoined]";
        }

        // Watermark if free plan and drawtext filter is available in ffmpeg build
        if ($addWatermark && $this->supportsFilter('drawtext')) {
            $filterComplex[] = "[vjoined]drawtext=text='SmartSplit':fontcolor=white@0.6:fontsize=24:x=W-tw-20:y=20[vout]";
        } else {
            $filterComplex[] = '[vjoined]copy[vout]';
        }

        $hasAudioOutput = false;
        if ($sourceHasAudio && $recordHasAudio) {
            $hasAudioOutput = true;
            if ($ducking) {
                $filterComplex[] = '[0:a][1:a]sidechaincompress=threshold=0.1:ratio=4:attack=20:release=300[ducked_source]';
                $filterComplex[] = '[ducked_source][1:a]amix=inputs=2:duration=first[aout]';
            } else {
                $filterComplex[] = '[0:a][1:a]amix=inputs=2:duration=first[aout]';
            }
        } elseif ($sourceHasAudio) {
            $hasAudioOutput = true;
            $filterComplex[] = '[0:a]anull[aout]';
        } elseif ($recordHasAudio) {
            $hasAudioOutput = true;
            $filterComplex[] = '[1:a]anull[aout]';
        }

        $args[] = '-filter_complex';
        $args[] = implode(';', $filterComplex);
        $args[] = '-map';
        $args[] = '[vout]';
        if ($hasAudioOutput) {
            $args[] = '-map';
            $args[] = '[aout]';
            $args[] = '-c:a';
            $args[] = 'aac';
        }
        $args[] = '-c:v';
        $args[] = 'libx264';
        $args[] = '-preset';
        $args[] = 'fast';
        $args[] = '-crf';
        $args[] = '22';
        $args[] = '-movflags';
        $args[] = '+faststart';
        $args[] = '-shortest';

        if ($sourceDuration > 0) {
            $args[] = '-t';
            $args[] = (string) $sourceDuration;
        }

        $args[] = $outputPath;

        $process = new Process($args);
        $process->setTimeout(300);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new Exception('FFmpeg failed to compose reaction video: '.$process->getErrorOutput(), 500);
        }
    }

    /**
     * Apply studio condenser microphone warmth, gentle compression, and room presence to synthesized speech.
     */
    public function applyStudioMicWarmth(string $rawAudioPath, string $outputPath): void
    {
        $dir = dirname($outputPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $filter = 'highpass=f=75,lowpass=f=14500,acompressor=threshold=0.125:ratio=2.5:attack=15:release=220:makeup=1.35,alimiter=limit=0.95';

        $process = new Process([
            $this->ffmpegPath,
            '-y',
            '-i', $rawAudioPath,
            '-af', $filter,
            '-ar', '24000',
            '-ac', '1',
            $outputPath,
        ]);
        $process->setTimeout(120);
        $process->run();

        if (! $process->isSuccessful() || ! file_exists($outputPath)) {
            @copy($rawAudioPath, $outputPath);
        }
    }

    /**
     * Mix a human-like voiceover track into a clip video with sidechain audio ducking.
     */
    public function mixVoiceoverIntoVideo(
        string $sourceVideoPath,
        string $voiceAudioPath,
        string $outputPath,
        float $offsetSec = 0.0,
        bool $ducking = true,
        float $voiceVolume = 1.2,
        float $originalVolume = 0.9
    ): void {
        $dir = dirname($outputPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $sourceProbe = $this->probe($sourceVideoPath);
        $sourceHasAudio = ! empty($sourceProbe['codec_audio']);
        $sourceDuration = (float) ($sourceProbe['duration'] ?? 0);

        $delayMs = max(0, (int) round($offsetSec * 1000));
        $voiceFilter = "highpass=f=75,acompressor=threshold=0.125:ratio=2.5:attack=15:release=220:makeup=1.3,volume={$voiceVolume}";
        if ($delayMs > 0) {
            $voiceFilter .= ",adelay={$delayMs}|{$delayMs}";
        }

        $filterComplex = [];
        if ($sourceHasAudio) {
            if ($ducking && $this->supportsFilter('sidechaincompress')) {
                $filterComplex[] = "[1:a]{$voiceFilter},asplit=2[vo_sc][vo_mix]";
                $filterComplex[] = "[0:a]volume={$originalVolume}[orig_a]";
                $filterComplex[] = '[orig_a][vo_sc]sidechaincompress=threshold=0.06:ratio=5:attack=20:release=350[ducked_orig]';
                $filterComplex[] = '[ducked_orig][vo_mix]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]';
            } else {
                $bgVol = $ducking ? min(0.35, $originalVolume) : $originalVolume;
                $filterComplex[] = "[0:a]volume={$bgVol}[orig_a]";
                $filterComplex[] = "[1:a]{$voiceFilter}[vo_a]";
                $filterComplex[] = '[orig_a][vo_a]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]';
            }
        } else {
            $filterComplex[] = "[1:a]{$voiceFilter}[aout]";
        }

        $args = [
            $this->ffmpegPath,
            '-y',
            '-i', $sourceVideoPath,
            '-i', $voiceAudioPath,
            '-filter_complex', implode(';', $filterComplex),
            '-map', '0:v:0',
            '-map', '[aout]',
            '-c:v', 'copy',
            '-c:a', 'aac',
            '-b:a', '192k',
            '-movflags', '+faststart',
        ];

        if ($sourceDuration > 0) {
            $args[] = '-t';
            $args[] = (string) $sourceDuration;
        }

        $args[] = $outputPath;

        $process = new Process($args);
        $process->setTimeout(300);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new Exception('FFmpeg failed to mix voiceover into clip: '.$process->getErrorOutput(), 500);
        }
    }

    /**
     * Render a visual reaction video track (animated waveform on studio dark emerald background)
     * from a voiceover audio file so it can be composed in Reaction Studio (stacked, side, or bubble).
     */
    public function createVoiceReactionVideo(string $voiceAudioPath, string $outputPath): void
    {
        $dir = dirname($outputPath);
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        $filterComplex = '[0:a]showwaves=s=960x960:mode=cline:rate=25:colors=0x34D399|0x10B981,format=yuv420p[vout]';

        if (! $this->supportsFilter('showwaves')) {
            // Fallback solid studio frame if showwaves is unavailable
            $probe = $this->probe($voiceAudioPath);
            $dur = max(1.0, (float) ($probe['duration'] ?? 5.0));
            $process = new Process([
                $this->ffmpegPath,
                '-y',
                '-f', 'lavfi',
                '-i', "color=c=0x0F1A15:s=960x960:r=25:d={$dur}",
                '-i', $voiceAudioPath,
                '-map', '0:v:0',
                '-map', '1:a:0',
                '-c:v', 'libx264',
                '-preset', 'ultrafast',
                '-crf', '23',
                '-c:a', 'aac',
                '-b:a', '192k',
                '-shortest',
                '-movflags', '+faststart',
                $outputPath,
            ]);
            $process->setTimeout(180);
            $process->run();

            if (! $process->isSuccessful()) {
                throw new Exception('FFmpeg failed to create voice reaction video: '.$process->getErrorOutput(), 500);
            }

            return;
        }

        $process = new Process([
            $this->ffmpegPath,
            '-y',
            '-i', $voiceAudioPath,
            '-f', 'lavfi',
            '-i', 'color=c=0x0F1A15:s=960x960:r=25',
            '-filter_complex', '[0:a]showwaves=s=960x960:mode=cline:rate=25:colors=0x34D399[waves];[1:v][waves]overlay=0:0:shortest=1,format=yuv420p[vout]',
            '-map', '[vout]',
            '-map', '0:a:0',
            '-c:v', 'libx264',
            '-preset', 'ultrafast',
            '-crf', '23',
            '-c:a', 'aac',
            '-b:a', '192k',
            '-shortest',
            '-movflags', '+faststart',
            $outputPath,
        ]);
        $process->setTimeout(180);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new Exception('FFmpeg failed to create voice reaction video: '.$process->getErrorOutput(), 500);
        }
    }
}
