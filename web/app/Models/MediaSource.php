<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MediaSource extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'url',
        'platform',
        'external_id',
        'title',
        'author',
        'duration',
        'width',
        'height',
        'fps',
        'thumbnail_path',
        'raw_formats',
        'inspected_at',
    ];

    protected function casts(): array
    {
        return [
            'duration' => 'float',
            'width' => 'integer',
            'height' => 'integer',
            'fps' => 'float',
            'raw_formats' => 'array',
            'inspected_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
