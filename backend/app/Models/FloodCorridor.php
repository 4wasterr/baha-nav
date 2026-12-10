<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FloodCorridor extends Model
{
    protected $fillable = [
        'slug',
        'node_code',
        'street',
        'segment',
        'area',
        'water_depth_cm',
        'depth_label',
        'trend',
        'advisory',
        'updated_by',
        'observed_at',
        'is_manual_override',
    ];

    protected function casts(): array
    {
        return [
            'water_depth_cm' => 'integer',
            'observed_at' => 'datetime',
            'is_manual_override' => 'boolean',
        ];
    }

    public function reports(): HasMany
    {
        return $this->hasMany(FloodReport::class)->latest();
    }

    public function updatedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public static function depthLabelFor(int $cm): string
    {
        if ($cm <= 0) {
            return 'Dry';
        }
        if ($cm <= 20) {
            return 'Gutter Deep';
        }
        if ($cm <= 38) {
            return 'Half-Tire';
        }
        if ($cm <= 55) {
            return 'Knee Deep';
        }

        return 'Waist Deep';
    }
}
