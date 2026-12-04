<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int|null $project_id
 * @property int|null $split_id
 * @property int $user_id
 * @property int $index
 * @property int $start_ms
 * @property int $end_ms
 * @property int $duration_ms
 * @property float|null $score
 * @property string $reason
 * @property string|null $title
 * @property string $title_source
 * @property array<int, string>|null $hashtags
 * @property array<int, string>|null $title_alternatives
 * @property int|null $cover_ms
 * @property string|null $caption_style
 * @property string $aspect
 * @property array<string, mixed>|null $crop
 * @property string $render_status
 * @property string|null $render_key
 * @property string|null $thumbnail_key
 * @property int|null $asset_id
 * @property int|null $thumbnail_asset_id
 * @property bool $selected
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Project|null $project
 * @property-read Split|null $split
 * @property-read User|null $user
 * @property-read Asset|null $asset
 * @property-read Asset|null $thumbnailAsset
 * @property-read Collection<int, ScheduledPost> $scheduledPosts
 */
class Clip extends Model
{
    use HasFactory, HasPublicId;

    protected $fillable = [
        'ulid',
        'project_id',
        'split_id',
        'user_id',
        'index',
        'start_ms',
        'end_ms',
        'duration_ms',
        'score',
        'reason',
        'title',
        'title_source',
        'hashtags',
        'title_alternatives',
        'cover_ms',
        'caption_style',
        'aspect',
        'crop',
        'render_status',
        'render_key',
        'thumbnail_key',
        'asset_id',
        'thumbnail_asset_id',
        'selected',
        'clip_index',
        'start_time',
        'end_time',
        'duration',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'index' => 'integer',
            'start_ms' => 'integer',
            'end_ms' => 'integer',
            'duration_ms' => 'integer',
            'score' => 'float',
            'cover_ms' => 'integer',
            'selected' => 'boolean',
            'hashtags' => 'array',
            'title_alternatives' => 'array',
            'crop' => 'array',
        ];
    }

    public function setClipIndexAttribute(int $value): void
    {
        $this->attributes['index'] = $value;
    }

    public function setStartTimeAttribute(float|int $value): void
    {
        $this->attributes['start_ms'] = (int) ($value * 1000);
    }

    public function setEndTimeAttribute(float|int $value): void
    {
        $this->attributes['end_ms'] = (int) ($value * 1000);
    }

    public function setDurationAttribute(float|int $value): void
    {
        $this->attributes['duration_ms'] = (int) ($value * 1000);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function split(): BelongsTo
    {
        return $this->belongsTo(Split::class);
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'asset_id');
    }

    public function thumbnailAsset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'thumbnail_asset_id');
    }

    public function scheduledPosts(): HasMany
    {
        return $this->hasMany(ScheduledPost::class);
    }
}
