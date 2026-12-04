<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $live_stream_id
 * @property string $platform
 * @property string $author
 * @property string $body
 * @property string|null $external_id
 * @property Carbon|null $sent_at
 * @property-read LiveStream $liveStream
 */
class LiveChatMessage extends Model
{
    use HasFactory;

    protected $fillable = [
        'live_stream_id',
        'platform',
        'author',
        'body',
        'external_id',
        'sent_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sent_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<LiveStream, $this>
     */
    public function liveStream(): BelongsTo
    {
        return $this->belongsTo(LiveStream::class);
    }
}
