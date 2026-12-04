<?php

namespace App\Media;

use Symfony\Component\Process\Process;

class FFmpegWrapper
{
    /**
     * Run ffmpeg with argument array.
     *
     * @param  array<string>  $arguments
     */
    public static function run(array $arguments, int $timeout = 1800): Process
    {
        $bin = config('services.ffmpeg.bin', 'ffmpeg');
        $command = array_merge([$bin], $arguments);

        $process = new Process($command);
        $process->setTimeout($timeout);
        $process->run();

        return $process;
    }

    /**
     * Run ffprobe with argument array.
     *
     * @param  array<string>  $arguments
     */
    public static function probe(array $arguments, int $timeout = 60): Process
    {
        $bin = config('services.ffprobe.bin', 'ffprobe');
        $command = array_merge([$bin], $arguments);

        $process = new Process($command);
        $process->setTimeout($timeout);
        $process->run();

        return $process;
    }
}
