<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AutoPostRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'enabled',
        'accounts',
        'pace',
        'time_local',
        'timezone',
        'require_approval',
        'only_selected',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'accounts' => 'array',
            'require_approval' => 'boolean',
            'only_selected' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
