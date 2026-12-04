<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class Asset extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'uuid',
        'title',
        'user_id',
        'kind',
        'disk',
        'path',
        'thumbnail_path',
        'mime',
        'size_bytes',
        'duration',
        'width',
        'height',
        'checksum',
        'expires_at',
    ];

    protected $appends = [
        'thumbnail_url',
    ];

    public function getThumbnailUrlAttribute(): ?string
    {
        return $this->uuid ? route('api.assets.thumbnail', ['uuid' => $this->uuid], false) : null;
    }

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
            'duration' => 'float',
            'width' => 'integer',
            'height' => 'integer',
            'expires_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function ($asset) {
            if (empty($asset->uuid)) {
                $asset->uuid = (string) Str::uuid();
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && Carbon::parse($this->expires_at)->isPast();
    }
}
