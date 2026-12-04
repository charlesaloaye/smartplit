<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int $user_id
 * @property string $type
 * @property string $title
 * @property string $source_type
 * @property string|null $source_id
 * @property string|null $source_platform
 * @property string|null $source_path
 * @property float|null $source_duration_seconds
 * @property string $status
 * @property int $progress
 * @property string $stage
 * @property array<string, mixed>|null $settings
 * @property int $clip_count
 * @property int $posted_count
 * @property string|null $thumbnail_key
 * @property string|null $error_message
 * @property string|null $idempotency_key
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read User $user
 * @property-read Collection<int, Clip> $clips
 * @property-read Transcript|null $transcript
 */
class Project extends Model
{
    use HasFactory, HasPublicId, SoftDeletes;

    protected $fillable = [
        'ulid',
        'user_id',
        'type',
        'title',
        'source_type',
        'source_id',
        'source_platform',
        'source_path',
        'source_duration_seconds',
        'status',
        'progress',
        'stage',
        'settings',
        'clip_count',
        'posted_count',
        'thumbnail_key',
        'error_message',
        'idempotency_key',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'settings' => 'array',
            'progress' => 'integer',
            'clip_count' => 'integer',
            'posted_count' => 'integer',
            'source_duration_seconds' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function clips(): HasMany
    {
        return $this->hasMany(Clip::class)->orderBy('index');
    }

    public function transcript(): HasOne
    {
        return $this->hasOne(Transcript::class);
    }

    public function scopeSplit(Builder $query): Builder
    {
        return $query->where('type', 'split');
    }

    public function scopeWorking(Builder $query): Builder
    {
        return $query->where('status', 'working');
    }

    public function scopeReady(Builder $query): Builder
    {
        return $query->where('status', 'ready');
    }
}
