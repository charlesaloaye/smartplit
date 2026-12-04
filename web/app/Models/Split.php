<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Split extends Model
{
    use HasFactory;

    protected $fillable = [
        'job_id',
        'user_id',
        'source_asset_id',
        'mode',
        'clip_length',
        'snap_to_pause',
        'keep_last_short',
        'min_len',
        'max_len',
        'max_clips',
        'signals',
        'frame',
        'format',
        'logo_regions',
        'rights_confirmed_at',
        'add_watermark',
        'auto_captions',
        'captions',
    ];

    protected $appends = [
        'title',
    ];

    public function getTitleAttribute(): ?string
    {
        return $this->sourceAsset?->title;
    }

    protected function casts(): array
    {
        return [
            'clip_length' => 'integer',
            'snap_to_pause' => 'boolean',
            'keep_last_short' => 'boolean',
            'min_len' => 'integer',
            'max_len' => 'integer',
            'max_clips' => 'integer',
            'signals' => 'array',
            'logo_regions' => 'array',
            'rights_confirmed_at' => 'datetime',
            'add_watermark' => 'boolean',
            'auto_captions' => 'boolean',
            'captions' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function processingJob(): BelongsTo
    {
        return $this->belongsTo(ProcessingJob::class, 'job_id');
    }

    public function sourceAsset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'source_asset_id');
    }

    public function clips(): HasMany
    {
        return $this->hasMany(Clip::class)->orderBy('index');
    }
}
