<?php

use Illuminate\Support\Facades\File;

test('every queue a job uses is watched by a horizon supervisor', function () {
    $watched = collect(config('horizon.defaults'))
        ->pluck('queue')
        ->flatten()
        ->all();

    $used = collect(File::allFiles(app_path()))
        ->flatMap(function (SplFileInfo $file): array {
            preg_match_all("/onQueue\\(\\s*'([a-z0-9-]+)'\\s*\\)/", (string) file_get_contents($file->getPathname()), $matches);

            return $matches[1];
        })
        ->unique()
        ->values()
        ->all();

    expect($used)->not->toBeEmpty()
        ->and(array_diff($used, $watched))->toBe([]);
});

test('the media worker role only runs the yt-dlp and ffmpeg supervisors', function (string $role, array $expected) {
    putenv("HORIZON_ROLE={$role}");
    $config = require config_path('horizon.php');
    putenv('HORIZON_ROLE');

    expect(array_keys($config['environments']['production']))->toBe($expected);
})->with([
    'media' => ['media', ['supervisor-downloads', 'supervisor-media', 'supervisor-live']],
    'app' => ['app', ['supervisor-default', 'supervisor-ai', 'supervisor-posting', 'supervisor-notifications']],
]);
