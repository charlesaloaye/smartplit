<?php

use App\Services\Media\YtDlpExtractor;

beforeEach(function () {
    $this->extractor = new YtDlpExtractor('/usr/bin/true');
});

it('prefers H.264 video for the best format', function (?string $formatId) {
    $args = $this->extractor->formatArgs($formatId);

    expect($args[0])->toBe('-f')
        ->and($args[1])->toStartWith('bestvideo[vcodec^=avc1]+bestaudio[ext=m4a]/')
        ->and($args)->toContain('--merge-output-format', 'mp4');
})->with([null, '', 'best']);

it('prefers H.264 video when a height is requested', function () {
    $args = $this->extractor->formatArgs('720p');

    expect($args[1])->toStartWith('bestvideo[height<=720][vcodec^=avc1]+bestaudio[ext=m4a]/');
});

it('extracts mp3 for audio only', function () {
    expect($this->extractor->formatArgs('audio'))->toBe(['-x', '--audio-format', 'mp3']);
});

it('never picks a watermarked stream for no_watermark', function () {
    $args = $this->extractor->formatArgs('no_watermark');

    foreach (explode('/', $args[1]) as $choice) {
        expect($choice)->toContain('[format_note!*=?watermarked]');
    }
});
