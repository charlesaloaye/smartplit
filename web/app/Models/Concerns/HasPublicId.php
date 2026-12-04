<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

trait HasPublicId
{
    public static function bootHasPublicId(): void
    {
        static::creating(function ($model) {
            /** @var self $model */
            $column = $model->getPublicIdColumn();

            if (empty($model->{$column})) {
                $model->{$column} = (string) Str::ulid();
            }
        });
    }

    public function getPublicIdColumn(): string
    {
        return property_exists($this, 'publicIdColumn') ? $this->publicIdColumn : 'ulid';
    }

    public function getPublicId(): string
    {
        $column = $this->getPublicIdColumn();

        // If the primary key itself is a ULID string
        if ($this->getKeyName() === 'id' && ! is_numeric($this->getKey())) {
            return (string) $this->getKey();
        }

        return (string) ($this->{$column} ?? $this->getKey());
    }

    public function scopeWherePublicId(Builder $query, string $id): Builder
    {
        $column = $this->getPublicIdColumn();

        if ($query->getModel()->getKeyName() === 'id' && ! is_numeric($id)) {
            return $query->where($column, $id)->orWhere('id', $id);
        }

        return $query->where($column, $id);
    }
}
