<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'platform',
        'downloads_enabled',
        'posting_enabled',
        'live_enabled',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'downloads_enabled' => 'boolean',
            'posting_enabled' => 'boolean',
            'live_enabled' => 'boolean',
        ];
    }
}
