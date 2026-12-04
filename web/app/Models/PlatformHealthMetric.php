<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlatformHealthMetric extends Model
{
    use HasFactory;

    protected $fillable = [
        'platform',
        'capability',
        'success_count',
        'failure_count',
        'window_start',
    ];

    protected function casts(): array
    {
        return [
            'success_count' => 'integer',
            'failure_count' => 'integer',
            'window_start' => 'datetime',
        ];
    }
}
