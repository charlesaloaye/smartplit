<?php

namespace App\Jobs\Downloads;

use App\Billing\UsageMeter;
use App\Events\DownloadProgress;
use App\Models\Asset;
use App\Models\Download;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

class DownloadMedia implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 600;

    /**
     * Optional runner callback for testing.
     *
     * @var (callable(Download): bool)|null
     */
    public static $fakeRunner = null;

    public function __construct(public Download $download)
    {
        $this->onQueue('downloads');
    }

    public static function fake(?callable $callback = null): void
    {
        static::$fakeRunner = $callback;
    }

    public function handle(): void
    {
        $download = $this->download;
        $user = $download->user;

        $download->update([
            'status' => 'downloading',
            'progress' => 10,
        ]);
        event(new DownloadProgress($download));

        if (static::$fakeRunner !== null) {
            (static::$fakeRunner)($download);

            $download->update([
                'status' => 'ready',
                'progress' => 100,
                'storage_key' => "downloads/{$download->ulid}/media.mp4",
                'size_bytes' => 1024 * 1024 * 10, // 10MB
                'duration' => 60.0,
            ]);

            UsageMeter::record($user, 'downloads', 1);
            event(new DownloadProgress($download));

            return;
        }

        $tempDir = storage_path('app/temp/downloads/'.$download->ulid);
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        $isAudio = strtolower((string) $download->format) === 'mp3';
        $outputFile = $tempDir.'/media.'.($isAudio ? 'mp3' : 'mp4');

        try {
            // Step 1: Download via yt-dlp
            $download->update(['progress' => 25]);
            event(new DownloadProgress($download));

            $ytDlpBin = config('services.ytdlp.bin', 'yt-dlp');
            $cmd = [
                $ytDlpBin,
                '--no-playlist',
                '--no-warnings',
                '--max-filesize', '500M',
                '-o', $outputFile,
                $download->source_url,
            ];

            if ($isAudio) {
                $cmd[] = '-x';
                $cmd[] = '--audio-format';
                $cmd[] = 'mp3';
            } else {
                $cmd[] = '-f';
                $cmd[] = 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best[ext=mp4]/best';
                $cmd[] = '--merge-output-format';
                $cmd[] = 'mp4';
            }

            $process = new Process($cmd);
            $process->setTimeout(300);
            $process->run();

            if (! $process->isSuccessful() && ! File::exists($outputFile)) {
                throw new \Exception('Failed downloading video from platform: '.$process->getErrorOutput());
            }

            // Step 2: Processing & Remuxing
            $download->update([
                'status' => 'processing',
                'progress' => 70,
            ]);
            event(new DownloadProgress($download));

            // Validate with ffprobe if binary exists
            $duration = 0.0;
            $width = 1080;
            $height = 1920;
            $fileSize = File::exists($outputFile) ? File::size($outputFile) : 0;

            $ffprobeBin = config('services.ffprobe.bin', 'ffprobe');
            $probeCmd = [
                $ffprobeBin,
                '-v', 'quiet',
                '-print_format', 'json',
                '-show_format',
                '-show_streams',
                $outputFile,
            ];

            $probeProcess = new Process($probeCmd);
            $probeProcess->run();
            if ($probeProcess->isSuccessful()) {
                $probeData = json_decode($probeProcess->getOutput(), true);
                if (is_array($probeData)) {
                    $duration = (float) ($probeData['format']['duration'] ?? 0);
                    foreach ($probeData['streams'] ?? [] as $stream) {
                        if (($stream['codec_type'] ?? '') === 'video') {
                            $width = (int) ($stream['width'] ?? $width);
                            $height = (int) ($stream['height'] ?? $height);
                            break;
                        }
                    }
                }
            }

            // Step 3: Upload to media disk
            $storageKey = "downloads/{$download->ulid}/media.".($isAudio ? 'mp3' : 'mp4');
            $mediaDisk = Storage::disk('media');
            $mediaDisk->put($storageKey, file_get_contents($outputFile));

            // Generate thumbnail if video
            $thumbStorageKey = null;
            if (! $isAudio && File::exists($outputFile)) {
                $thumbTemp = $tempDir.'/thumb.jpg';
                $ffmpegBin = config('services.ffmpeg.bin', 'ffmpeg');
                $thumbProcess = new Process([
                    $ffmpegBin, '-y',
                    '-ss', '00:00:01',
                    '-i', $outputFile,
                    '-vframes', '1',
                    '-q:v', '2',
                    $thumbTemp,
                ]);
                $thumbProcess->run();
                if (File::exists($thumbTemp)) {
                    $thumbStorageKey = "downloads/{$download->ulid}/thumb.jpg";
                    $mediaDisk->put($thumbStorageKey, file_get_contents($thumbTemp));
                }
            }

            // Step 4: Create Asset in library if requested
            $asset = null;
            if ($download->save_to_library) {
                $asset = Asset::create([
                    'uuid' => (string) Str::uuid(),
                    'title' => $download->title,
                    'user_id' => $user->id,
                    'kind' => 'download',
                    'disk' => 'media',
                    'path' => $storageKey,
                    'mime' => $isAudio ? 'audio/mpeg' : 'video/mp4',
                    'size_bytes' => $fileSize,
                    'duration' => $duration,
                    'width' => $width,
                    'height' => $height,
                ]);
            }

            // Step 5: Mark complete & record usage
            UsageMeter::record($user, 'downloads', 1);

            $download->update([
                'status' => 'ready',
                'progress' => 100,
                'storage_key' => $storageKey,
                'thumbnail_url' => $thumbStorageKey ? $mediaDisk->url($thumbStorageKey) : $download->thumbnail_url,
                'size_bytes' => $fileSize,
                'duration' => $duration,
                'asset_id' => $asset?->id,
            ]);

            event(new DownloadProgress($download));
        } catch (\Throwable $e) {
            $download->update([
                'status' => 'failed',
                'error_reason' => $e->getMessage(),
            ]);

            event(new DownloadProgress($download));
        } finally {
            // Clean up temporary files
            if (File::isDirectory($tempDir)) {
                File::deleteDirectory($tempDir);
            }
        }
    }
}
