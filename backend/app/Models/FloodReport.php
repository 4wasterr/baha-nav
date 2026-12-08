<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FloodReport extends Model
{
    protected $fillable = [
        'flood_corridor_id',
        'user_id',
        'water_depth_cm',
        'depth_label',
        'trend',
        'advisory',
    ];

    protected function casts(): array
    {
        return [
            'water_depth_cm' => 'integer',
        ];
    }

    public function corridor(): BelongsTo
    {
        return $this->belongsTo(FloodCorridor::class, 'flood_corridor_id');
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
