<?php

namespace App\Models;

use App\Models\Concerns\HasPublicId;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int $user_id
 * @property string $platform
 * @property string $source_url
 * @property string|null $canonical_url
 * @property string|null $title
 * @property string|null $author
 * @property string|null $thumbnail_url
 * @property string $status
 * @property int $progress
 * @property string|null $format
 * @property int|null $size_bytes
 * @property float|null $duration
 * @property string|null $storage_key
 * @property string|null $error_reason
 * @property bool $save_to_library
 * @property string|null $idempotency_key
 * @property int|null $asset_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read User $user
 * @property-read Asset|null $asset
 */
class Download extends Model
{
    use HasFactory, HasPublicId, SoftDeletes;

    protected $fillable = [
        'ulid',
        'user_id',
        'platform',
        'source_url',
        'canonical_url',
        'title',
        'author',
        'thumbnail_url',
        'status',
        'progress',
        'format',
        'size_bytes',
        'duration',
        'storage_key',
        'error_reason',
        'save_to_library',
        'idempotency_key',
        'asset_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'progress' => 'integer',
            'size_bytes' => 'integer',
            'duration' => 'float',
            'save_to_library' => 'boolean',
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
    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function isReady(): bool
    {
        return $this->status === 'ready';
    }

    public function isFailed(): bool
    {
        return $this->status === 'failed';
    }
}
