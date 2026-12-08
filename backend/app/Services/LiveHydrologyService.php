<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class LiveHydrologyService
{
    private const RAINFALL_CACHE_KEY = 'bahanav:live_rainfall';

    private const RIVERS_CACHE_KEY = 'bahanav:live_rivers';

    private const TIER_PRIORITY = [
        'clear' => 0,
        'light' => 1,
        'yellow' => 2,
        'orange' => 3,
        'red' => 4,
    ];

    private const RAINFALL_STATIONS = [
        [
            'id' => 'manila',
            'name' => 'Manila',
            'lat' => 14.5995,
            'lng' => 120.9842,
        ],
        [
            'id' => 'quezon-city',
            'name' => 'Quezon City',
            'lat' => 14.6760,
            'lng' => 121.0437,
        ],
        [
            'id' => 'marikina',
            'name' => 'Marikina',
            'lat' => 14.6507,
            'lng' => 121.1029,
        ],
        [
            'id' => 'makati-pasay',
            'name' => 'Makati / Pasay',
            'lat' => 14.5547,
            'lng' => 121.0244,
        ],
    ];

    private const RIVER_BASINS = [
        [
            'id' => 'pasig-river',
            'name' => 'Pasig River',
            'lat' => 14.5794,
            'lng' => 121.0359,
            'elevatedThreshold' => 150.0,
            'highThreshold' => 280.0,
        ],
        [
            'id' => 'marikina-river',
            'name' => 'Marikina River',
            'lat' => 14.6333,
            'lng' => 121.1000,
            'elevatedThreshold' => 15.0,
            'highThreshold' => 45.0,
        ],
        [
            'id' => 'tullahan-river',
            'name' => 'Tullahan River',
            'lat' => 14.6820,
            'lng' => 121.0000,
            'elevatedThreshold' => 10.0,
            'highThreshold' => 30.0,
        ],
    ];

    public function getSummary(bool $forceRefresh = false): array
    {
        return [
            'updatedAt' => now()->toIso8601String(),
            'rainfall' => $this->fetchRainfall($forceRefresh),
            'rivers' => $this->fetchRiverLevels($forceRefresh),
        ];
    }

    public function fetchRainfall(bool $forceRefresh = false): array
    {
        if (! $forceRefresh) {
            $cached = Cache::get(self::RAINFALL_CACHE_KEY);
            if (is_array($cached) && ($cached['source'] ?? null) === 'live') {
                return $cached;
            }
        }

        $weatherUrl = (string) config('services.open_meteo.weather_url', 'https://api.open-meteo.com/v1/forecast');
        $timeout = (int) config('services.open_meteo.timeout_seconds', 8);
        $cacheMinutes = max(1, (int) config('services.open_meteo.weather_cache_minutes', 10));

        try {
            $response = Http::timeout($timeout)->get($weatherUrl, [
                'latitude' => implode(',', array_column(self::RAINFALL_STATIONS, 'lat')),
                'longitude' => implode(',', array_column(self::RAINFALL_STATIONS, 'lng')),
                'current' => 'precipitation,rain,showers,weather_code',
                'hourly' => 'precipitation,precipitation_probability',
                'forecast_days' => 1,
                'timezone' => 'Asia/Manila',
            ]);

            if (! $response->successful()) {
                return $this->unavailableRainfall();
            }

            $json = $response->json();
            if (! is_array($json) || $json === []) {
                return $this->unavailableRainfall();
            }

            $entries = array_is_list($json) ? $json : [$json];
            $stations = [];
            $maxPrecip = 0.0;
            $maxProb = 0;
            $highestTier = 'clear';

            foreach (self::RAINFALL_STATIONS as $idx => $meta) {
                $entry = $entries[$idx] ?? null;
                if (! is_array($entry)) {
                    continue;
                }

                $current = is_array($entry['current'] ?? null) ? $entry['current'] : [];
                $hourly = is_array($entry['hourly'] ?? null) ? $entry['hourly'] : [];

                $precipMm = round((float) ($current['precipitation'] ?? 0.0), 2);
                $rainMm = round((float) ($current['rain'] ?? 0.0), 2);
                $showersMm = round((float) ($current['showers'] ?? 0.0), 2);
                $weatherCode = (int) ($current['weather_code'] ?? 0);

                [$next6hRainMm, $next6hMaxProb] = $this->summarizeNext6Hours($hourly, (string) ($current['time'] ?? ''));
                $tier = $this->classifyPagasaTier($precipMm);

                if ($precipMm > $maxPrecip) {
                    $maxPrecip = $precipMm;
                }
                if ($next6hMaxProb > $maxProb) {
                    $maxProb = $next6hMaxProb;
                }
                if ((self::TIER_PRIORITY[$tier] ?? 0) > (self::TIER_PRIORITY[$highestTier] ?? 0)) {
                    $highestTier = $tier;
                }

                $stations[] = [
                    'id' => $meta['id'],
                    'name' => $meta['name'],
                    'lat' => $meta['lat'],
                    'lng' => $meta['lng'],
                    'precipitationMm' => $precipMm,
                    'rainMm' => $rainMm,
                    'showersMm' => $showersMm,
                    'weatherCode' => $weatherCode,
                    'next6hRainMm' => $next6hRainMm,
                    'next6hMaxProb' => $next6hMaxProb,
                    'tier' => $tier,
                ];
            }

            if ($stations === []) {
                return $this->unavailableRainfall();
            }

            $payload = [
                'source' => 'live',
                'provider' => 'Open-Meteo Weather API',
                'fetchedAt' => now()->toIso8601String(),
                'alertLevel' => $highestTier,
                'maxPrecipitationMm' => round($maxPrecip, 2),
                'maxNext6hProb' => $maxProb,
                'stations' => $stations,
            ];

            Cache::put(self::RAINFALL_CACHE_KEY, $payload, now()->addMinutes($cacheMinutes));

            return $payload;
        } catch (Throwable) {
            return $this->unavailableRainfall();
        }
    }

    public function fetchRiverLevels(bool $forceRefresh = false): array
    {
        if (! $forceRefresh) {
            $cached = Cache::get(self::RIVERS_CACHE_KEY);
            if (is_array($cached) && ($cached['source'] ?? null) === 'live') {
                return $cached;
            }
        }

        $floodUrl = (string) config('services.open_meteo.flood_url', 'https://flood-api.open-meteo.com/v1/flood');
        $timeout = (int) config('services.open_meteo.timeout_seconds', 8);
        $cacheMinutes = max(1, (int) config('services.open_meteo.flood_cache_minutes', 60));

        try {
            $response = Http::timeout($timeout)->get($floodUrl, [
                'latitude' => implode(',', array_column(self::RIVER_BASINS, 'lat')),
                'longitude' => implode(',', array_column(self::RIVER_BASINS, 'lng')),
                'daily' => 'river_discharge,river_discharge_max',
                'past_days' => 1,
                'forecast_days' => 7,
            ]);

            if (! $response->successful()) {
                return $this->unavailableRivers();
            }

            $json = $response->json();
            if (! is_array($json) || $json === []) {
                return $this->unavailableRivers();
            }

            $entries = array_is_list($json) ? $json : [$json];
            $basins = [];

            foreach (self::RIVER_BASINS as $idx => $meta) {
                $entry = $entries[$idx] ?? null;
                if (! is_array($entry)) {
                    continue;
                }

                $daily = is_array($entry['daily'] ?? null) ? $entry['daily'] : [];
                $discharges = is_array($daily['river_discharge'] ?? null) ? $daily['river_discharge'] : [];
                $dischargeMaxes = is_array($daily['river_discharge_max'] ?? null) ? $daily['river_discharge_max'] : [];

                if ($discharges === []) {
                    continue;
                }

                $yesterday = round((float) ($discharges[0] ?? 0.0), 2);
                $current = round((float) ($discharges[1] ?? $discharges[0] ?? 0.0), 2);

                $peakPool = array_values(array_filter(
                    $dischargeMaxes !== [] ? $dischargeMaxes : $discharges,
                    fn ($v) => is_numeric($v)
                ));
                $peak7d = $peakPool !== [] ? round((float) max($peakPool), 2) : $current;

                $trend = 'steady';
                if ($current > $yesterday * 1.15 && ($current - $yesterday) > 0.5) {
                    $trend = 'rising';
                } elseif ($current < $yesterday * 0.85 && ($yesterday - $current) > 0.5) {
                    $trend = 'subsiding';
                }

                $riskLevel = 'normal';
                if ($current >= $meta['highThreshold']) {
                    $riskLevel = 'high';
                } elseif ($current >= $meta['elevatedThreshold']) {
                    $riskLevel = 'elevated';
                }

                $basins[] = [
                    'id' => $meta['id'],
                    'name' => $meta['name'],
                    'lat' => $meta['lat'],
                    'lng' => $meta['lng'],
                    'yesterdayM3s' => $yesterday,
                    'currentM3s' => $current,
                    'peak7dM3s' => $peak7d,
                    'trend' => $trend,
                    'riskLevel' => $riskLevel,
                ];
            }

            if ($basins === []) {
                return $this->unavailableRivers();
            }

            $payload = [
                'source' => 'live',
                'provider' => 'Open-Meteo Flood API (GloFAS)',
                'fetchedAt' => now()->toIso8601String(),
                'basins' => $basins,
            ];

            Cache::put(self::RIVERS_CACHE_KEY, $payload, now()->addMinutes($cacheMinutes));

            return $payload;
        } catch (Throwable) {
            return $this->unavailableRivers();
        }
    }

    private function summarizeNext6Hours(array $hourly, string $currentTime): array
    {
        $times = is_array($hourly['time'] ?? null) ? $hourly['time'] : [];
        $precips = is_array($hourly['precipitation'] ?? null) ? $hourly['precipitation'] : [];
        $probs = is_array($hourly['precipitation_probability'] ?? null) ? $hourly['precipitation_probability'] : [];

        $startIdx = 0;
        $hourPrefix = substr($currentTime, 0, 13);
        if ($hourPrefix !== '' && $times !== []) {
            foreach ($times as $idx => $slot) {
                if (str_starts_with((string) $slot, $hourPrefix)) {
                    $startIdx = $idx;
                    break;
                }
            }
        }

        $sumRain = 0.0;
        $maxProb = 0;
        $limit = min(count($precips), $startIdx + 6);

        for ($i = $startIdx; $i < $limit; $i++) {
            $sumRain += (float) ($precips[$i] ?? 0.0);
            $prob = (int) ($probs[$i] ?? 0);
            if ($prob > $maxProb) {
                $maxProb = $prob;
            }
        }

        return [round($sumRain, 2), $maxProb];
    }

    private function classifyPagasaTier(float $mmPerHour): string
    {
        if ($mmPerHour >= 30.0) {
            return 'red';
        }
        if ($mmPerHour >= 15.0) {
            return 'orange';
        }
        if ($mmPerHour >= 7.5) {
            return 'yellow';
        }
        if ($mmPerHour > 0.0) {
            return 'light';
        }

        return 'clear';
    }

    private function unavailableRainfall(): array
    {
        return [
            'source' => 'unavailable',
            'provider' => 'Open-Meteo Weather API',
            'fetchedAt' => now()->toIso8601String(),
            'alertLevel' => 'unknown',
            'maxPrecipitationMm' => null,
            'maxNext6hProb' => null,
            'stations' => [],
        ];
    }

    private function unavailableRivers(): array
    {
        return [
            'source' => 'unavailable',
            'provider' => 'Open-Meteo Flood API (GloFAS)',
            'fetchedAt' => now()->toIso8601String(),
            'basins' => [],
        ];
    }
}
