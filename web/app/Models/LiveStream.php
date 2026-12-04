<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $title
 * @property string $status
 * @property string|null $scene
 * @property string $ingest_key
 * @property Carbon|null $started_at
 * @property Carbon|null $ended_at
 * @property int|null $recording_asset_id
 * @property bool $clip_after
 * @property-read User $user
 * @property-read Asset|null $recordingAsset
 * @property-read Collection<int, LiveStreamTarget> $targets
 * @property-read Collection<int, LiveChatMessage> $chatMessages
 */
class LiveStream extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'title',
        'status',
        'scene',
        'ingest_key',
        'started_at',
        'ended_at',
        'recording_asset_id',
        'clip_after',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'clip_after' => 'boolean',
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Asset, $this>
     */
    public function recordingAsset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'recording_asset_id');
    }

    /**
     * @return HasMany<LiveStreamTarget, $this>
     */
    public function targets(): HasMany
    {
        return $this->hasMany(LiveStreamTarget::class);
    }

    /**
     * @return HasMany<LiveChatMessage, $this>
     */
    public function chatMessages(): HasMany
    {
        return $this->hasMany(LiveChatMessage::class);
    }
}
