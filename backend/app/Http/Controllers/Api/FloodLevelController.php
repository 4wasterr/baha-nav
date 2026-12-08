<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FloodCorridor;
use Illuminate\Http\JsonResponse;

class FloodLevelController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'app' => 'BAHA-NAV',
        ]);
    }

    public function index(): JsonResponse
    {
        $corridors = FloodCorridor::query()
            ->orderByDesc('water_depth_cm')
            ->orderBy('street')
            ->get();

        $now = now();

        $data = $corridors->map(function (FloodCorridor $corridor) use ($now) {
            $observedAt = $corridor->observed_at ?? $corridor->updated_at;
            $updatedLabel = 'Live';

            if ($observedAt) {
                $diffMinutes = (int) $observedAt->diffInMinutes($now);
                if ($diffMinutes >= 1 && $diffMinutes < 60) {
                    $updatedLabel = "{$diffMinutes}m ago";
                } elseif ($diffMinutes >= 60) {
                    $updatedLabel = $observedAt->diffForHumans(short: true);
                }
            }

            return [
                'id' => $corridor->slug,
                'nodeCode' => $corridor->node_code,
                'street' => $corridor->street,
                'segment' => $corridor->segment,
                'area' => $corridor->area,
                'waterDepthCm' => $corridor->water_depth_cm,
                'depthLabel' => $corridor->depth_label,
                'trend' => $corridor->trend,
                'updatedAt' => $updatedLabel,
                'observedAtIso' => $observedAt?->toIso8601String(),
                'advisory' => $corridor->advisory ?? '',
            ];
        })->values();

        return response()->json([
            'updatedAt' => $now->toIso8601String(),
            'count' => $data->count(),
            'data' => $data,
        ]);
    }
}
