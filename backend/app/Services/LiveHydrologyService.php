<?php

namespace App\Services;

use App\Models\FloodCorridor;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class LiveHydrologyService
{
    private const RAINFALL_CACHE_KEY = 'bahanav:live_rainfall:v2';

    private const RIVERS_CACHE_KEY = 'bahanav:live_rivers:v2';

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
            'lat' => 14.5944,
            'lng' => 120.9704,
            'pagasaCode' => '11204301',
            'gaugeName' => 'Fort Santiago',
        ],
        [
            'id' => 'quezon-city',
            'name' => 'Quezon City',
            'lat' => 14.6448,
            'lng' => 121.0445,
            'pagasaCode' => '11203101',
            'gaugeName' => 'Science Garden',
        ],
        [
            'id' => 'marikina',
            'name' => 'Marikina',
            'lat' => 14.6507,
            'lng' => 121.1029,
            'pagasaCode' => '11103107',
            'fallbackPagasaCode' => '11103106',
            'gaugeName' => 'Marikina (Youth Camp)',
        ],
        [
            'id' => 'makati-pasay',
            'name' => 'Makati / Pasay',
            'lat' => 14.5176,
            'lng' => 121.0198,
            'pagasaCode' => '11204101',
            'gaugeName' => 'Airport (PAGASA)',
        ],
        [
            'id' => 'mandaluyong',
            'name' => 'Mandaluyong',
            'lat' => 14.5794,
            'lng' => 121.0359,
            'pagasaCode' => '11202102',
            'gaugeName' => 'Mandaluyong',
        ],
        [
            'id' => 'pasig',
            'name' => 'Pasig',
            'lat' => 14.5572,
            'lng' => 121.0748,
            'pagasaCode' => '11202101',
            'gaugeName' => 'Napindan-2',
        ],
        [
            'id' => 'caloocan-valenzuela',
            'name' => 'Caloocan / Valenzuela',
            'lat' => 14.6820,
            'lng' => 120.9820,
            'pagasaCode' => '11303101',
            'gaugeName' => 'Valenzuela NHS',
        ],
        [
            'id' => 'paranaque-taguig',
            'name' => 'Taguig / Parañaque',
            'lat' => 14.4890,
            'lng' => 121.0280,
            'pagasaCode' => '11204101',
            'gaugeName' => 'Airport (PAGASA)',
        ],
    ];

    private const WATER_LEVEL_STATIONS = [
        [
            'id' => 'marikina-sto-nino',
            'pagasaCode' => '11104201',
            'name' => 'Marikina River · Sto. Niño',
            'basin' => 'Marikina River',
            'lat' => 14.6347,
            'lng' => 121.0942,
            'agency' => 'PAGASA',
        ],
        [
            'id' => 'marikina-tumana',
            'pagasaCode' => '11103203',
            'name' => 'Marikina River · Tumana Bridge',
            'basin' => 'Marikina River',
            'lat' => 14.6562,
            'lng' => 121.0976,
            'agency' => 'PAGASA',
        ],
        [
            'id' => 'pasig-pandacan',
            'pagasaCode' => '11204201',
            'name' => 'Pasig River · Pandacan',
            'basin' => 'Pasig River',
            'lat' => 14.5886,
            'lng' => 121.0031,
            'agency' => 'MMDA',
        ],
        [
            'id' => 'pasig-fort-santiago',
            'pagasaCode' => '11204202',
            'name' => 'Pasig River · Fort Santiago',
            'basin' => 'Pasig River',
            'lat' => 14.5944,
            'lng' => 120.9704,
            'agency' => 'MMDA',
        ],
        [
            'id' => 'san-juan-river',
            'pagasaCode' => '11203203',
            'name' => 'San Juan River · San Juan',
            'basin' => 'San Juan River',
            'lat' => 14.6042,
            'lng' => 121.0235,
            'agency' => 'MMDA',
        ],
        [
            'id' => 'tullahan-lamesa',
            'pagasaCode' => '11302201',
            'name' => 'La Mesa Dam (Tullahan)',
            'basin' => 'Tullahan River',
            'lat' => 14.7168,
            'lng' => 121.0764,
            'agency' => 'PAGASA',
        ],
        [
            'id' => 'tullahan-ugong',
            'pagasaCode' => '11303201',
            'name' => 'Tullahan River · Ugong',
            'basin' => 'Tullahan River',
            'lat' => 14.6914,
            'lng' => 121.0012,
            'agency' => 'PAGASA',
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

    private const CORRIDOR_HYDROLOGY_MAP = [
        'espana-welcome' => [
            'stationId' => 'manila',
            'riverId' => 'san-juan-river',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.35,
        ],
        'taft-un' => [
            'stationId' => 'manila',
            'riverId' => 'pasig-fort-santiago',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.0,
        ],
        'rpapa-rizal' => [
            'stationId' => 'manila',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 1.45,
        ],
        'maysilo-circle' => [
            'stationId' => 'mandaluyong',
            'riverId' => 'pasig-pandacan',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.3,
        ],
        'edsa-ortigas' => [
            'stationId' => 'mandaluyong',
            'riverId' => 'san-juan-river',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 0.95,
        ],
        'araneta-quezon' => [
            'stationId' => 'quezon-city',
            'riverId' => 'san-juan-river',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.4,
        ],
        'aurora-katipunan' => [
            'stationId' => 'quezon-city',
            'riverId' => 'marikina-sto-nino',
            'fallbackRiverId' => 'marikina-river',
            'basinFactor' => 0.6,
        ],
        'c5-bagong-ilog' => [
            'stationId' => 'pasig',
            'riverId' => 'pasig-pandacan',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.1,
        ],
        'buendia-chino' => [
            'stationId' => 'makati-pasay',
            'riverId' => 'pasig-pandacan',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 0.9,
        ],
        'roxas-vitocruz' => [
            'stationId' => 'makati-pasay',
            'riverId' => 'pasig-fort-santiago',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 0.85,
        ],
        'marcos-marikina' => [
            'stationId' => 'marikina',
            'riverId' => 'marikina-sto-nino',
            'fallbackRiverId' => 'marikina-river',
            'basinFactor' => 1.25,
        ],
        'taft-edsa' => [
            'stationId' => 'makati-pasay',
            'riverId' => 'pasig-fort-santiago',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 0.6,
        ],
        'monumento-edsa' => [
            'stationId' => 'caloocan-valenzuela',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 1.1,
        ],
        'samson-caloocan' => [
            'stationId' => 'caloocan-valenzuela',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 1.25,
        ],
        'rizal-ave-caloocan' => [
            'stationId' => 'caloocan-valenzuela',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 1.2,
        ],
        'quirino-north-caloocan' => [
            'stationId' => 'caloocan-valenzuela',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 0.95,
        ],
        'macarthur-valenzuela' => [
            'stationId' => 'caloocan-valenzuela',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 1.35,
        ],
        'c4-malabon-navotas' => [
            'stationId' => 'caloocan-valenzuela',
            'riverId' => 'tullahan-ugong',
            'fallbackRiverId' => 'tullahan-river',
            'basinFactor' => 1.4,
        ],
        'ndomingo-sanjuan' => [
            'stationId' => 'mandaluyong',
            'riverId' => 'san-juan-river',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.05,
        ],
        'c5-bgc-taguig' => [
            'stationId' => 'paranaque-taguig',
            'riverId' => 'pasig-pandacan',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 0.85,
        ],
        'sucat-paranaque' => [
            'stationId' => 'paranaque-taguig',
            'riverId' => 'pasig-fort-santiago',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.15,
        ],
        'alabang-zapote' => [
            'stationId' => 'paranaque-taguig',
            'riverId' => 'pasig-fort-santiago',
            'fallbackRiverId' => 'pasig-river',
            'basinFactor' => 1.2,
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
        $timeout = (int) config('services.open_meteo.timeout_seconds', 6);
        $cacheMinutes = max(1, (int) config('services.pagasa_ffws.cache_minutes', 2));

        [$pagasaRows, $pagasaSlotIso] = $this->fetchPagasaTable('/rainfall/table_list.do');
        $pagasaMap = [];
        foreach ($pagasaRows as $row) {
            if (is_array($row) && isset($row['obscd'])) {
                $pagasaMap[(string) $row['obscd']] = $row;
            }
        }

        $openMeteoEntries = [];
        $openMeteoOk = false;

        try {
            $response = Http::timeout($timeout)->get($weatherUrl, [
                'latitude' => implode(',', array_column(self::RAINFALL_STATIONS, 'lat')),
                'longitude' => implode(',', array_column(self::RAINFALL_STATIONS, 'lng')),
                'current' => 'precipitation,rain,showers,weather_code,temperature_2m,relative_humidity_2m,wind_speed_10m',
                'hourly' => 'precipitation,precipitation_probability',
                'past_hours' => 6,
                'forecast_hours' => 6,
                'timezone' => 'Asia/Manila',
            ]);

            if ($response->successful()) {
                $json = $response->json();
                if (is_array($json) && $json !== []) {
                    $openMeteoEntries = array_is_list($json) ? $json : [$json];
                    $openMeteoOk = count($openMeteoEntries) > 0;
                }
            }
        } catch (Throwable) {
            $openMeteoOk = false;
        }

        $stations = [];
        $maxPrecip = 0.0;
        $maxNext6hRain = 0.0;
        $maxProb = 0;
        $highestTier = 'clear';
        $usedPagasa = false;
        $usedOpenMeteo = false;
        $latestObservedAt = null;
        $weatherSummary = null;

        foreach (self::RAINFALL_STATIONS as $idx => $meta) {
            $omEntry = is_array($openMeteoEntries[$idx] ?? null) ? $openMeteoEntries[$idx] : null;
            $current = is_array($omEntry['current'] ?? null) ? $omEntry['current'] : [];
            $hourly = is_array($omEntry['hourly'] ?? null) ? $omEntry['hourly'] : [];

            $omAvailable = $current !== [];
            $omCurrentTime = (string) ($current['time'] ?? '');
            $interval = max(60, (int) ($current['interval'] ?? 900));
            $rateMultiplier = 3600 / $interval;

            $omCurrentRate = round(((float) ($current['precipitation'] ?? 0.0)) * $rateMultiplier, 2);
            $omRainRate = round(((float) ($current['rain'] ?? 0.0)) * $rateMultiplier, 2);
            $omShowersRate = round(((float) ($current['showers'] ?? 0.0)) * $rateMultiplier, 2);
            $weatherCode = (int) ($current['weather_code'] ?? 0);

            $hourlySummary = $this->summarizeHourlyWindow($hourly, $omCurrentTime);
            $omEffectiveRate = round(max($omCurrentRate, $hourlySummary['currentHourPrecipMm']), 2);
            $omObservedIso = $this->parseManilaTimestamp($omCurrentTime);

            if ($omAvailable && $weatherSummary === null) {
                $weatherSummary = [
                    'temperatureC' => isset($current['temperature_2m']) ? round((float) $current['temperature_2m'], 1) : null,
                    'humidityPct' => isset($current['relative_humidity_2m']) ? (int) round((float) $current['relative_humidity_2m']) : null,
                    'windKmh' => isset($current['wind_speed_10m']) ? round((float) $current['wind_speed_10m'], 1) : null,
                    'weatherCode' => $weatherCode,
                ];
            }

            $pagasaEntry = $pagasaMap[$meta['pagasaCode']]
                ?? (isset($meta['fallbackPagasaCode']) ? ($pagasaMap[$meta['fallbackPagasaCode']] ?? null) : null);

            $pagasaValid = is_array($pagasaEntry)
                && (is_numeric($pagasaEntry['rf01h'] ?? null) || is_numeric($pagasaEntry['rf'] ?? null));

            if ($pagasaValid) {
                $usedPagasa = true;
                if ($omAvailable) {
                    $usedOpenMeteo = true;
                }

                $rf10m = is_numeric($pagasaEntry['rf'] ?? null) ? round((float) $pagasaEntry['rf'], 2) : 0.0;
                $rf01h = is_numeric($pagasaEntry['rf01h'] ?? null)
                    ? round((float) $pagasaEntry['rf01h'], 2)
                    : round($rf10m * 6.0, 2);
                $rf03h = is_numeric($pagasaEntry['rf03h'] ?? null)
                    ? round((float) $pagasaEntry['rf03h'], 2)
                    : $hourlySummary['past3hRainMm'];
                $rf06h = is_numeric($pagasaEntry['rf06h'] ?? null)
                    ? round((float) $pagasaEntry['rf06h'], 2)
                    : $hourlySummary['past6hRainMm'];
                $rf24h = is_numeric($pagasaEntry['rf24h'] ?? null)
                    ? round((float) $pagasaEntry['rf24h'], 2)
                    : null;

                $precipMm = round(max($rf01h, $rf10m * 6.0), 2);
                $stationObservedAt = $this->parseManilaTimestamp((string) ($pagasaEntry['timestr'] ?? ''))
                    ?? $pagasaSlotIso
                    ?? $omObservedIso;
                $stationSource = 'pagasa-ffws';
                $gaugeName = (string) ($pagasaEntry['obsnm'] ?? $meta['gaugeName']);
            } elseif ($omAvailable) {
                $usedOpenMeteo = true;
                $rf10m = null;
                $rf01h = $omEffectiveRate;
                $rf03h = $hourlySummary['past3hRainMm'];
                $rf06h = $hourlySummary['past6hRainMm'];
                $rf24h = null;
                $precipMm = $omEffectiveRate;
                $stationObservedAt = $omObservedIso;
                $stationSource = 'open-meteo';
                $gaugeName = $meta['gaugeName'];
            } else {
                continue;
            }

            if ($stationObservedAt !== null && ($latestObservedAt === null || $stationObservedAt > $latestObservedAt)) {
                $latestObservedAt = $stationObservedAt;
            }

            $tier = $this->classifyPagasaTier($precipMm);

            if ($precipMm > $maxPrecip) {
                $maxPrecip = $precipMm;
            }
            if ($hourlySummary['next6hRainMm'] > $maxNext6hRain) {
                $maxNext6hRain = $hourlySummary['next6hRainMm'];
            }
            if ($hourlySummary['next6hMaxProb'] > $maxProb) {
                $maxProb = $hourlySummary['next6hMaxProb'];
            }
            if ((self::TIER_PRIORITY[$tier] ?? 0) > (self::TIER_PRIORITY[$highestTier] ?? 0)) {
                $highestTier = $tier;
            }

            $stations[] = [
                'id' => $meta['id'],
                'name' => $meta['name'],
                'gaugeName' => $gaugeName,
                'lat' => $meta['lat'],
                'lng' => $meta['lng'],
                'precipitationMm' => $precipMm,
                'rainMm' => $pagasaValid ? $rf01h : $omRainRate,
                'showersMm' => $omAvailable ? $omShowersRate : 0.0,
                'observed10mMm' => $rf10m,
                'observed1hMm' => $rf01h,
                'observed3hMm' => $rf03h,
                'observed6hMm' => $rf06h,
                'observed24hMm' => $rf24h,
                'weatherCode' => $weatherCode,
                'next6hRainMm' => $hourlySummary['next6hRainMm'],
                'next6hMaxProb' => $hourlySummary['next6hMaxProb'],
                'observedAt' => $stationObservedAt,
                'stationSource' => $stationSource,
                'tier' => $tier,
            ];
        }

        if ($stations === []) {
            return $this->unavailableRainfall();
        }

        $provider = match (true) {
            $usedPagasa && $usedOpenMeteo => 'DOST-PAGASA FFWS + Open-Meteo',
            $usedPagasa => 'DOST-PAGASA FFWS',
            default => 'Open-Meteo Weather API',
        };

        $payload = [
            'source' => 'live',
            'provider' => $provider,
            'fetchedAt' => now()->toIso8601String(),
            'observedAt' => $latestObservedAt ?? now()->toIso8601String(),
            'alertLevel' => $highestTier,
            'maxPrecipitationMm' => round($maxPrecip, 2),
            'maxNext6hRainMm' => round($maxNext6hRain, 2),
            'maxNext6hProb' => $openMeteoOk ? $maxProb : null,
            'weatherSummary' => $weatherSummary,
            'stations' => $stations,
        ];

        Cache::put(self::RAINFALL_CACHE_KEY, $payload, now()->addMinutes($cacheMinutes));

        return $payload;
    }

    public function fetchRiverLevels(bool $forceRefresh = false): array
    {
        if (! $forceRefresh) {
            $cached = Cache::get(self::RIVERS_CACHE_KEY);
            if (is_array($cached) && ($cached['source'] ?? null) === 'live') {
                return $cached;
            }
        }

        $pagasaCacheMinutes = max(1, (int) config('services.pagasa_ffws.cache_minutes', 2));
        [$pagasaRows, $pagasaSlotIso] = $this->fetchPagasaTable('/water/table_list.do');

        if ($pagasaRows !== []) {
            $pagasaMap = [];
            foreach ($pagasaRows as $row) {
                if (is_array($row) && isset($row['obscd'])) {
                    $pagasaMap[(string) $row['obscd']] = $row;
                }
            }

            $basins = [];
            foreach (self::WATER_LEVEL_STATIONS as $meta) {
                $row = $pagasaMap[$meta['pagasaCode']] ?? null;
                if (! is_array($row)) {
                    continue;
                }

                [$waterLevelM, $carried] = $this->parsePagasaWaterValue($row['wl'] ?? null);
                if ($waterLevelM === null) {
                    continue;
                }

                [$alertM] = $this->parsePagasaWaterValue($row['alertwl'] ?? null);
                [$alarmM] = $this->parsePagasaWaterValue($row['alarmwl'] ?? null);
                [$criticalM] = $this->parsePagasaWaterValue($row['criticalwl'] ?? null);

                // Reject offline/zeroed river sensors when gauge thresholds indicate high datum elevations.
                if ($waterLevelM <= 0.01 && $alertM !== null && $alertM >= 5.0) {
                    continue;
                }

                [$wl30m] = $this->parsePagasaWaterValue($row['wl30m'] ?? null);
                [$wl1h] = $this->parsePagasaWaterValue($row['wl1h'] ?? null);
                $referenceM = $wl1h ?? $wl30m ?? $waterLevelM;
                $delta1hM = round($waterLevelM - $referenceM, 2);

                $trend = 'steady';
                if ($delta1hM >= 0.05) {
                    $trend = 'rising';
                } elseif ($delta1hM <= -0.05) {
                    $trend = 'subsiding';
                }

                $status = 'normal';
                if ($criticalM !== null && $waterLevelM >= $criticalM) {
                    $status = 'critical';
                } elseif ($alarmM !== null && $waterLevelM >= $alarmM) {
                    $status = 'alarm';
                } elseif ($alertM !== null && $waterLevelM >= $alertM) {
                    $status = 'alert';
                }

                $riskLevel = match ($status) {
                    'alarm', 'critical' => 'high',
                    'alert' => 'elevated',
                    default => 'normal',
                };

                $basins[] = [
                    'id' => $meta['id'],
                    'pagasaCode' => $meta['pagasaCode'],
                    'name' => $meta['name'],
                    'basin' => $meta['basin'],
                    'agency' => $meta['agency'],
                    'lat' => $meta['lat'],
                    'lng' => $meta['lng'],
                    'waterLevelM' => $waterLevelM,
                    'waterLevel30mM' => $wl30m,
                    'waterLevel1hM' => $wl1h,
                    'delta1hM' => $delta1hM,
                    'alertLevelM' => $alertM,
                    'alarmLevelM' => $alarmM,
                    'criticalLevelM' => $criticalM,
                    'status' => $status,
                    'isCarriedOver' => $carried,
                    'trend' => $trend,
                    'riskLevel' => $riskLevel,
                ];
            }

            if ($basins !== []) {
                $payload = [
                    'source' => 'live',
                    'telemetryType' => 'water-level',
                    'provider' => 'DOST-PAGASA / MMDA FFWS',
                    'fetchedAt' => now()->toIso8601String(),
                    'observedAt' => $pagasaSlotIso ?? now()->toIso8601String(),
                    'basins' => $basins,
                ];

                Cache::put(self::RIVERS_CACHE_KEY, $payload, now()->addMinutes($pagasaCacheMinutes));

                return $payload;
            }
        }

        return $this->fetchGlofasFallback();
    }

    public function estimateStreetFlood(string $slug, string $area, array $summary): ?array
    {
        $rainfall = is_array($summary['rainfall'] ?? null) ? $summary['rainfall'] : [];
        $rivers = is_array($summary['rivers'] ?? null) ? $summary['rivers'] : [];

        $hasRainfall = ($rainfall['source'] ?? null) === 'live' && ! empty($rainfall['stations']);
        $hasRivers = ($rivers['source'] ?? null) === 'live' && ! empty($rivers['basins']);

        if (! $hasRainfall && ! $hasRivers) {
            return null;
        }

        $mapping = self::CORRIDOR_HYDROLOGY_MAP[$slug] ?? $this->fallbackMappingForArea($area);
        $station = $this->findById($rainfall['stations'] ?? [], $mapping['stationId'])
            ?? ($rainfall['stations'][0] ?? null);

        $telemetryType = (string) ($rivers['telemetryType'] ?? 'discharge');
        $riverTargetId = $telemetryType === 'water-level'
            ? $mapping['riverId']
            : ($mapping['fallbackRiverId'] ?? $mapping['riverId']);

        $river = $this->findById($rivers['basins'] ?? [], $riverTargetId)
            ?? $this->findChannelFallbackRiver($rivers['basins'] ?? [], $telemetryType);

        $rateMmH = (float) ($station['precipitationMm'] ?? 0.0);
        $past3hMm = (float) ($station['observed3hMm'] ?? 0.0);
        $past6hMm = (float) ($station['observed6hMm'] ?? 0.0);

        $exceedanceM = 0.0;
        $riverReadout = null;
        $riverTrend = (string) ($river['trend'] ?? 'steady');

        if (is_array($river)) {
            if ($telemetryType === 'water-level') {
                $wl = (float) ($river['waterLevelM'] ?? 0.0);
                $alert = isset($river['alertLevelM']) ? (float) $river['alertLevelM'] : null;
                if ($alert !== null && $wl > $alert) {
                    $exceedanceM = round($wl - $alert, 2);
                }
                $riverReadout = sprintf('%s %.2f m', $river['name'], $wl);
            } else {
                $currentM3s = (float) ($river['currentM3s'] ?? 0.0);
                $meta = $this->findById(self::RIVER_BASINS, (string) ($river['id'] ?? ''));
                $elevated = (float) ($meta['elevatedThreshold'] ?? 100.0);
                $high = (float) ($meta['highThreshold'] ?? 200.0);
                if ($currentM3s > $elevated) {
                    $exceedanceM = round(($currentM3s - $elevated) / max(1.0, $high - $elevated), 2);
                }
                $riverReadout = sprintf('%s %.1f m³/s', $river['name'], $currentM3s);
            }
        }

        $stationLabel = $station['gaugeName'] ?? ($station['name'] ?? 'Metro Manila');
        $observedAt = $station['observedAt'] ?? ($rainfall['observedAt'] ?? ($rivers['observedAt'] ?? now()->toIso8601String()));
        $telemetrySource = ($station['stationSource'] ?? null) === 'pagasa-ffws' || $telemetryType === 'water-level'
            ? 'pagasa-live'
            : 'open-meteo-live';

        if ($rateMmH < 2.0 && $past3hMm < 5.0 && $past6hMm < 10.0 && $exceedanceM <= 0.0) {
            $advisory = sprintf(
                'Clear pavement; %s gauge %.1f mm/h%s.',
                $stationLabel,
                $rateMmH,
                $riverReadout ? " · {$riverReadout}" : ''
            );

            return [
                'waterDepthCm' => 0,
                'depthLabel' => 'Dry',
                'trend' => 'steady',
                'advisory' => $advisory,
                'observedAtIso' => $observedAt,
                'telemetrySource' => $telemetrySource,
            ];
        }

        $rainSignal = max(0.0, ($rateMmH - 2.0) * 1.15)
            + max(0.0, ($past3hMm - 5.0) * 0.45)
            + max(0.0, ($past6hMm - 12.0) * 0.18);
        $riverSignal = $exceedanceM > 0.0 ? ($exceedanceM * 28.0 + 10.0) : 0.0;
        $basinFactor = (float) ($mapping['basinFactor'] ?? 1.0);

        $cm = (int) min(120, max(0, round(($rainSignal + $riverSignal) * $basinFactor)));
        $depthLabel = FloodCorridor::depthLabelFor($cm);

        $trend = 'steady';
        if ($rateMmH >= 15.0 || $riverTrend === 'rising') {
            $trend = 'rising';
        } elseif ($rateMmH < 2.0 && $riverTrend === 'subsiding') {
            $trend = 'subsiding';
        }

        $advisory = sprintf(
            'Live telemetry: %s %.1f mm/h (3h: %.1f mm)%s.',
            $stationLabel,
            $rateMmH,
            $past3hMm,
            $riverReadout ? " · {$riverReadout}" : ''
        );

        return [
            'waterDepthCm' => $cm,
            'depthLabel' => $depthLabel,
            'trend' => $trend,
            'advisory' => $advisory,
            'observedAtIso' => $observedAt,
            'telemetrySource' => $telemetrySource,
        ];
    }

    private function fetchGlofasFallback(): array
    {
        $floodUrl = (string) config('services.open_meteo.flood_url', 'https://flood-api.open-meteo.com/v1/flood');
        $timeout = (int) config('services.open_meteo.timeout_seconds', 6);
        $cacheMinutes = max(1, (int) config('services.open_meteo.flood_cache_minutes', 15));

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
                'telemetryType' => 'discharge',
                'provider' => 'Open-Meteo Flood API (GloFAS)',
                'fetchedAt' => now()->toIso8601String(),
                'observedAt' => now()->toIso8601String(),
                'basins' => $basins,
            ];

            Cache::put(self::RIVERS_CACHE_KEY, $payload, now()->addMinutes($cacheMinutes));

            return $payload;
        } catch (Throwable) {
            return $this->unavailableRivers();
        }
    }

    private function fetchPagasaTable(string $path): array
    {
        $baseUrl = rtrim((string) config('services.pagasa_ffws.base_url', 'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph'), '/');
        $timeout = (int) config('services.pagasa_ffws.timeout_seconds', 6);
        $caBundle = config('services.pagasa_ffws.ca_bundle');

        foreach ([10, 20] as $lagMinutes) {
            $slot = now('Asia/Manila')->subMinutes($lagMinutes);
            $flooredMin = (int) (floor(((int) $slot->format('i')) / 10) * 10);
            $slot->setTime((int) $slot->format('H'), $flooredMin, 0);
            $ymdhm = $slot->format('YmdHi');

            try {
                $request = Http::timeout($timeout)->asForm();
                if (is_string($caBundle) && $caBundle !== '' && is_file($caBundle)) {
                    $request = $request->withOptions(['verify' => $caBundle]);
                }

                $response = $request->post("{$baseUrl}{$path}", ['ymdhm' => $ymdhm]);

                if (! $response->successful()) {
                    continue;
                }

                $rows = $response->json();
                if (! is_array($rows) || $rows === [] || ! $this->hasValidPagasaEntries($path, $rows)) {
                    continue;
                }

                return [$rows, $slot->toIso8601String()];
            } catch (Throwable) {
                continue;
            }
        }

        return [[], null];
    }

    private function hasValidPagasaEntries(string $path, array $rows): bool
    {
        $isWater = str_contains($path, '/water/');
        foreach ($rows as $row) {
            if (! is_array($row)) {
                continue;
            }
            if ($isWater) {
                [$val] = $this->parsePagasaWaterValue($row['wl'] ?? null);
                if ($val !== null) {
                    return true;
                }
            } elseif (is_numeric($row['rf'] ?? null) || is_numeric($row['rf01h'] ?? null) || ! empty($row['timestr'])) {
                return true;
            }
        }

        return false;
    }

    private function parsePagasaWaterValue(mixed $raw): array
    {
        if ($raw === null || $raw === '') {
            return [null, false];
        }

        $str = trim((string) $raw);
        $carried = str_contains($str, '(*)');
        $clean = trim((string) preg_replace('/\(\*\)$/', '', $str));

        if (! is_numeric($clean)) {
            return [null, $carried];
        }

        return [round((float) $clean, 2), $carried];
    }

    private function summarizeHourlyWindow(array $hourly, string $currentTime): array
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

        $past3h = 0.0;
        for ($i = max(0, $startIdx - 3); $i < $startIdx; $i++) {
            $past3h += (float) ($precips[$i] ?? 0.0);
        }

        $past6h = 0.0;
        for ($i = max(0, $startIdx - 6); $i < $startIdx; $i++) {
            $past6h += (float) ($precips[$i] ?? 0.0);
        }

        $next6h = 0.0;
        $maxProb = 0;
        $limit = min(count($precips), $startIdx + 6);
        for ($i = $startIdx; $i < $limit; $i++) {
            $next6h += (float) ($precips[$i] ?? 0.0);
            $prob = (int) ($probs[$i] ?? 0);
            if ($prob > $maxProb) {
                $maxProb = $prob;
            }
        }

        return [
            'currentHourPrecipMm' => round((float) ($precips[$startIdx] ?? 0.0), 2),
            'past3hRainMm' => round($past3h, 2),
            'past6hRainMm' => round($past6h, 2),
            'next6hRainMm' => round($next6h, 2),
            'next6hMaxProb' => $maxProb,
        ];
    }

    private function parseManilaTimestamp(string $value): ?string
    {
        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        try {
            return Carbon::parse($trimmed, 'Asia/Manila')->toIso8601String();
        } catch (Throwable) {
            return null;
        }
    }

    private function fallbackMappingForArea(string $area): array
    {
        $lower = strtolower($area);

        return match (true) {
            str_contains($lower, 'caloocan'),
            str_contains($lower, 'valenzuela'),
            str_contains($lower, 'malabon'),
            str_contains($lower, 'navotas') => [
                'stationId' => 'caloocan-valenzuela',
                'riverId' => 'tullahan-ugong',
                'fallbackRiverId' => 'tullahan-river',
                'basinFactor' => 1.15,
            ],
            str_contains($lower, 'san juan') => [
                'stationId' => 'mandaluyong',
                'riverId' => 'san-juan-river',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 1.05,
            ],
            str_contains($lower, 'taguig'),
            str_contains($lower, 'paranaque'),
            str_contains($lower, 'parañaque'),
            str_contains($lower, 'las pinas'),
            str_contains($lower, 'las piñas'),
            str_contains($lower, 'muntinlupa'),
            str_contains($lower, 'pateros') => [
                'stationId' => 'paranaque-taguig',
                'riverId' => 'pasig-pandacan',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 1.05,
            ],
            str_contains($lower, 'quezon') => [
                'stationId' => 'quezon-city',
                'riverId' => 'san-juan-river',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 1.0,
            ],
            str_contains($lower, 'marikina') => [
                'stationId' => 'marikina',
                'riverId' => 'marikina-sto-nino',
                'fallbackRiverId' => 'marikina-river',
                'basinFactor' => 1.15,
            ],
            str_contains($lower, 'mandaluyong') => [
                'stationId' => 'mandaluyong',
                'riverId' => 'pasig-pandacan',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 1.0,
            ],
            str_contains($lower, 'pasig') => [
                'stationId' => 'pasig',
                'riverId' => 'pasig-pandacan',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 1.0,
            ],
            str_contains($lower, 'makati'), str_contains($lower, 'pasay') => [
                'stationId' => 'makati-pasay',
                'riverId' => 'pasig-fort-santiago',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 0.95,
            ],
            default => [
                'stationId' => 'manila',
                'riverId' => 'pasig-fort-santiago',
                'fallbackRiverId' => 'pasig-river',
                'basinFactor' => 1.0,
            ],
        };
    }

    private function findById(array $items, string $id): ?array
    {
        foreach ($items as $item) {
            if (is_array($item) && ($item['id'] ?? null) === $id) {
                return $item;
            }
        }

        return null;
    }

    private function findChannelFallbackRiver(array $basins, string $telemetryType): ?array
    {
        foreach ($basins as $basin) {
            if (! is_array($basin)) {
                continue;
            }
            if ($telemetryType === 'water-level' && ($basin['id'] ?? '') === 'tullahan-lamesa') {
                continue;
            }

            return $basin;
        }

        return null;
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
            'provider' => 'DOST-PAGASA FFWS + Open-Meteo',
            'fetchedAt' => now()->toIso8601String(),
            'observedAt' => null,
            'alertLevel' => 'unknown',
            'maxPrecipitationMm' => null,
            'maxNext6hRainMm' => null,
            'maxNext6hProb' => null,
            'weatherSummary' => null,
            'stations' => [],
        ];
    }

    private function unavailableRivers(): array
    {
        return [
            'source' => 'unavailable',
            'telemetryType' => 'water-level',
            'provider' => 'DOST-PAGASA / MMDA FFWS',
            'fetchedAt' => now()->toIso8601String(),
            'observedAt' => null,
            'basins' => [],
        ];
    }
}
