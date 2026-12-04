<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $platform
 * @property string|null $url_pattern
 * @property string|null $canonical_url
 * @property string|null $account_identifier
 * @property string $reason
 * @property string|null $notes
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $creator
 */
class BlockedSource extends Model
{
    use HasFactory;

    protected $fillable = [
        'platform',
        'url_pattern',
        'canonical_url',
        'account_identifier',
        'reason',
        'notes',
        'created_by',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Check if a given URL or account is blocked.
     */
    public static function isBlocked(string $url, ?string $account = null): bool
    {
        $normalized = (string) preg_replace('#^https?://(?:www\.)?#i', '', strtolower(trim($url)));

        $records = static::all();
        foreach ($records as $record) {
            if ($record->canonical_url) {
                $cleanCanonical = (string) preg_replace('#^https?://(?:www\.)?#i', '', strtolower(trim($record->canonical_url)));
                if ($cleanCanonical === $normalized) {
                    return true;
                }
            }

            if ($record->url_pattern) {
                $cleanPattern = (string) preg_replace('#^https?://(?:www\.)?#i', '', strtolower(trim($record->url_pattern)));
                if ($cleanPattern === $normalized || fnmatch($cleanPattern, $normalized) || str_contains($normalized, $cleanPattern)) {
                    return true;
                }
            }

            if ($account && $record->account_identifier && strtolower(trim($record->account_identifier)) === strtolower(trim($account))) {
                return true;
            }
        }

        return false;
    }
}
