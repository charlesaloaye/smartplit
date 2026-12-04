<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LiveStreamTarget extends Model
{
    use HasFactory;

    protected $fillable = [
        'live_stream_id',
        'social_account_id',
        'stream_destination_id',
        'broadcast_id',
        'rtmp_url',
        'viewers',
        'health',
        'error_message',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'viewers' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<LiveStream, $this>
     */
    public function liveStream(): BelongsTo
    {
        return $this->belongsTo(LiveStream::class);
    }

    /**
     * @return BelongsTo<SocialAccount, $this>
     */
    public function socialAccount(): BelongsTo
    {
        return $this->belongsTo(SocialAccount::class);
    }

    /**
     * @return BelongsTo<StreamDestination, $this>
     */
    public function streamDestination(): BelongsTo
    {
        return $this->belongsTo(StreamDestination::class);
    }
}
