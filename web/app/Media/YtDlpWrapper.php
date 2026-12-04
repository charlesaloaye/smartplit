<?php

namespace App\Media;

use Symfony\Component\Process\Process;

class YtDlpWrapper
{
    /**
     * Run yt-dlp with argument array.
     *
     * @param  array<string>  $arguments
     */
    public static function run(array $arguments, int $timeout = 900): Process
    {
        $bin = config('services.ytdlp.bin', 'yt-dlp');
        $command = array_merge([$bin], $arguments);

        $process = new Process($command);
        $process->setTimeout($timeout);
        $process->run();

        return $process;
    }
}
