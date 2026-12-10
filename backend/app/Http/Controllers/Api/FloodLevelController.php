<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FloodCorridor;
use App\Services\LiveHydrologyService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FloodLevelController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'app' => 'BAHA-NAV',
        ]);
    }

    public function index(Request $request, LiveHydrologyService $hydrology): JsonResponse
    {
        $corridors = FloodCorridor::query()
            ->orderByDesc('water_depth_cm')
            ->orderBy('street')
            ->get();

        $summary = $hydrology->getSummary($request->boolean('refresh'));
        $now = now();
        $manualCutoff = $now->copy()->subHours(3);
        $hasLiveHydrology = ($summary['rainfall']['source'] ?? null) === 'live'
            || ($summary['rivers']['source'] ?? null) === 'live';

        $data = $corridors->map(function (FloodCorridor $corridor) use ($hydrology, $summary, $now, $manualCutoff) {
            $storedObservedAt = $corridor->observed_at ?? $corridor->updated_at;
            $isFreshOverride = (bool) $corridor->is_manual_override
                && $storedObservedAt !== null
                && $storedObservedAt->greaterThanOrEqualTo($manualCutoff);

            if ($isFreshOverride) {
                $waterDepthCm = $corridor->water_depth_cm;
                $depthLabel = $corridor->depth_label;
                $trend = $corridor->trend;
                $advisory = $corridor->advisory ?? '';
                $observedAt = $storedObservedAt;
                $telemetrySource = 'field-verified';
            } else {
                $estimate = $hydrology->estimateStreetFlood($corridor->slug, $corridor->area, $summary);
                if ($estimate !== null) {
                    $waterDepthCm = $estimate['waterDepthCm'];
                    $depthLabel = $estimate['depthLabel'];
                    $trend = $estimate['trend'];
                    $advisory = $estimate['advisory'];
                    $observedAt = isset($estimate['observedAtIso'])
                        ? Carbon::parse($estimate['observedAtIso'])
                        : $now;
                    $telemetrySource = $estimate['telemetrySource'];
                } else {
                    $waterDepthCm = $corridor->water_depth_cm;
                    $depthLabel = $corridor->depth_label;
                    $trend = $corridor->trend;
                    $advisory = $corridor->advisory ?? '';
                    $observedAt = $storedObservedAt;
                    $telemetrySource = 'database';
                }
            }

            return [
                'id' => $corridor->slug,
                'nodeCode' => $corridor->node_code,
                'street' => $corridor->street,
                'segment' => $corridor->segment,
                'area' => $corridor->area,
                'waterDepthCm' => $waterDepthCm,
                'depthLabel' => $depthLabel,
                'trend' => $trend,
                'updatedAt' => $this->formatObservedLabel($observedAt, $now),
                'observedAtIso' => $observedAt?->toIso8601String(),
                'advisory' => $advisory,
                'telemetrySource' => $telemetrySource,
            ];
        })
            ->sort(function (array $a, array $b): int {
                $depthCmp = $b['waterDepthCm'] <=> $a['waterDepthCm'];

                return $depthCmp !== 0 ? $depthCmp : strcmp($a['street'], $b['street']);
            })
            ->values();

        $provider = $summary['rainfall']['source'] === 'live'
            ? ($summary['rainfall']['provider'] ?? 'Live Hydrology')
            : ($summary['rivers']['source'] === 'live'
                ? ($summary['rivers']['provider'] ?? 'Live Hydrology')
                : 'Database');

        return response()->json([
            'updatedAt' => $now->toIso8601String(),
            'telemetryStatus' => $hasLiveHydrology ? 'live' : 'database',
            'provider' => $provider,
            'count' => $data->count(),
            'data' => $data,
        ]);
    }

    private function formatObservedLabel(?Carbon $observedAt, Carbon $now): string
    {
        if (! $observedAt) {
            return 'Live';
        }

        $diffMinutes = (int) $observedAt->diffInMinutes($now);
        if ($diffMinutes >= 1 && $diffMinutes < 60) {
            return "{$diffMinutes}m ago";
        }
        if ($diffMinutes >= 60) {
            return $observedAt->diffForHumans(short: true);
        }

        return 'Live';
    }
}
