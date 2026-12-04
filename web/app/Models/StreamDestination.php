<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StreamDestination extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'server_url',
        'stream_key',
    ];

    protected $hidden = [
        'stream_key',
    ];

    protected function casts(): array
    {
        return [
            'stream_key' => 'encrypted',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
