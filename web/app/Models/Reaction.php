<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'source_clip_id',
        'source_asset_id',
        'recording_asset_id',
        'layout',
        'bubble_corner',
        'offset_ms',
        'ducking',
        'face_centre',
        'background_removed',
        'output_asset_id',
        'job_id',
    ];

    protected function casts(): array
    {
        return [
            'offset_ms' => 'integer',
            'ducking' => 'boolean',
            'background_removed' => 'boolean',
            'face_centre' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sourceClip(): BelongsTo
    {
        return $this->belongsTo(Clip::class, 'source_clip_id');
    }

    public function sourceAsset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'source_asset_id');
    }

    public function recordingAsset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'recording_asset_id');
    }

    public function outputAsset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'output_asset_id');
    }

    public function processingJob(): BelongsTo
    {
        return $this->belongsTo(ProcessingJob::class, 'job_id');
    }
}
