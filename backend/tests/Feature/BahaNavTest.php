<?php

namespace Tests\Feature;

use App\Models\FloodCorridor;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BahaNavTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        Cache::flush();
    }

    private function makeOpenMeteoEntry(float $precip15m, int $prob = 20, array $hourlyPrecip = []): array
    {
        $times = [
            '2026-12-10T08:00',
            '2026-12-10T09:00',
            '2026-12-10T10:00',
            '2026-12-10T11:00',
            '2026-12-10T12:00',
            '2026-12-10T13:00',
            '2026-12-10T14:00',
            '2026-12-10T15:00',
            '2026-12-10T16:00',
            '2026-12-10T17:00',
            '2026-12-10T18:00',
            '2026-12-10T19:00',
        ];
        $precips = $hourlyPrecip !== [] ? $hourlyPrecip : array_fill(0, count($times), 0.0);

        return [
            'current' => [
                'time' => '2026-12-10T14:00',
                'interval' => 900,
                'precipitation' => $precip15m,
                'rain' => $precip15m,
                'showers' => 0.0,
                'weather_code' => $precip15m > 0 ? 63 : 1,
                'temperature_2m' => 31.4,
                'relative_humidity_2m' => 64,
                'wind_speed_10m' => 9.8,
            ],
            'hourly' => [
                'time' => $times,
                'precipitation' => $precips,
                'precipitation_probability' => array_fill(0, count($times), $prob),
            ],
        ];
    }

    private function fakeDryPagasaAndOpenMeteo(): void
    {
        Http::fake([
            'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph/rainfall/table_list.do*' => Http::response([
                ['obscd' => '11204301', 'obsnm' => 'Fort Santiago', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11203101', 'obsnm' => 'Science Garden', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11103107', 'obsnm' => 'Marikina (Youth Camp)', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11204101', 'obsnm' => 'Airport (PAGASA)', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11202102', 'obsnm' => 'Mandaluyong', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11202101', 'obsnm' => 'Napindan-2', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11303101', 'obsnm' => 'Valenzuela NHS', 'timestr' => '2026-12-10 13:40', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
            ], 200),
            'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph/water/table_list.do*' => Http::response([
                ['obscd' => '11104201', 'obsnm' => 'Sto.Nino(2nd)', 'wl' => '12.09(*)', 'wl30m' => '12.09(*)', 'wl1h' => '12.09(*)', 'alertwl' => '15.00', 'alarmwl' => '16.00', 'criticalwl' => '17.00'],
                ['obscd' => '11103203', 'obsnm' => 'Tumana Bridge', 'wl' => '12.87', 'wl30m' => '12.87', 'wl1h' => '12.87', 'alertwl' => '17.26', 'alarmwl' => '18.26', 'criticalwl' => '19.26'],
                ['obscd' => '11204201', 'obsnm' => 'Pandacan', 'wl' => '10.94(*)', 'wl30m' => '10.94(*)', 'wl1h' => '10.94(*)', 'alertwl' => '12.00', 'alarmwl' => '12.50', 'criticalwl' => '13.00'],
                ['obscd' => '11204202', 'obsnm' => 'Fort Santiago', 'wl' => '10.90(*)', 'wl30m' => '10.90', 'wl1h' => '10.78(*)', 'alertwl' => '12.00', 'alarmwl' => '12.50', 'criticalwl' => '13.00'],
                ['obscd' => '11203203', 'obsnm' => 'San Juan School', 'wl' => '10.75(*)', 'wl30m' => '10.75', 'wl1h' => '10.65(*)', 'alertwl' => '12.00', 'alarmwl' => '12.50', 'criticalwl' => '13.00'],
                ['obscd' => '11302201', 'obsnm' => 'La Mesa Dam', 'wl' => '79.43', 'wl30m' => '79.43', 'wl1h' => '79.44', 'alertwl' => '79.00', 'alarmwl' => '79.30', 'criticalwl' => '79.50'],
                ['obscd' => '11303201', 'obsnm' => 'Ugong', 'wl' => '13.21', 'wl30m' => '13.20', 'wl1h' => '13.21', 'alertwl' => '14.85', 'alarmwl' => '15.70', 'criticalwl' => '16.60'],
            ], 200),
            'https://api.open-meteo.com/v1/forecast*' => Http::response(
                array_fill(0, 8, $this->makeOpenMeteoEntry(0.0, 10)),
                200
            ),
        ]);
    }

    public function test_public_api_returns_seeded_flood_levels_without_auth(): void
    {
        $this->fakeDryPagasaAndOpenMeteo();

        $response = $this->getJson('/api/flood-levels');

        $response->assertOk()
            ->assertJsonPath('count', 22)
            ->assertJsonPath('telemetryStatus', 'live')
            ->assertJsonFragment([
                'nodeCode' => 'CAL-01',
                'area' => 'Caloocan',
                'telemetrySource' => 'pagasa-live',
            ])
            ->assertJsonStructure([
                'updatedAt',
                'telemetryStatus',
                'provider',
                'count',
                'data' => [
                    '*' => [
                        'id',
                        'nodeCode',
                        'street',
                        'segment',
                        'area',
                        'waterDepthCm',
                        'depthLabel',
                        'trend',
                        'updatedAt',
                        'observedAtIso',
                        'advisory',
                        'telemetrySource',
                    ],
                ],
            ]);
    }

    public function test_login_redirects_indicator_and_admin_to_portals_and_blocks_disabled_users(): void
    {
        $this->post('/login', [
            'email' => 'indicator@bahanav.ph',
            'password' => 'staff1234',
        ])->assertRedirect('/indicator');

        $this->post('/logout')->assertRedirect('/login');

        $this->post('/login', [
            'email' => 'admin@bahanav.ph',
            'password' => 'admin1234',
        ])->assertRedirect('/admin');

        $this->post('/logout')->assertRedirect('/login');

        $indicator = User::where('email', 'indicator@bahanav.ph')->firstOrFail();
        $indicator->update(['is_active' => false]);

        $this->post('/login', [
            'email' => 'indicator@bahanav.ph',
            'password' => 'staff1234',
        ])->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_indicator_can_update_corridor_and_public_api_reflects_change(): void
    {
        $this->fakeDryPagasaAndOpenMeteo();

        $indicator = User::where('email', 'indicator@bahanav.ph')->firstOrFail();
        $corridor = FloodCorridor::where('node_code', 'MNL-01')->firstOrFail();

        $this->actingAs($indicator)
            ->post("/indicator/corridors/{$corridor->id}", [
                'water_depth_cm' => 64,
                'trend' => 'rising',
                'advisory' => 'Updated live from field indicator.',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('flood_corridors', [
            'id' => $corridor->id,
            'water_depth_cm' => 64,
            'depth_label' => 'Waist Deep',
            'trend' => 'rising',
            'advisory' => 'Updated live from field indicator.',
            'is_manual_override' => true,
        ]);

        $this->getJson('/api/flood-levels')
            ->assertOk()
            ->assertJsonFragment([
                'nodeCode' => 'MNL-01',
                'waterDepthCm' => 64,
                'depthLabel' => 'Waist Deep',
                'telemetrySource' => 'field-verified',
            ]);
    }

    public function test_indicator_cannot_access_admin_portal(): void
    {
        $indicator = User::where('email', 'indicator@bahanav.ph')->firstOrFail();

        $this->actingAs($indicator)
            ->get('/admin')
            ->assertForbidden();
    }

    public function test_admin_can_create_staff_user_corridor_and_toggle_user_status(): void
    {
        $admin = User::where('email', 'admin@bahanav.ph')->firstOrFail();

        $this->actingAs($admin)
            ->post('/admin/users', [
                'name' => 'Maria Santos',
                'email' => 'maria@bahanav.ph',
                'password' => 'secret123',
                'role' => 'indicator',
                'assigned_area' => 'Quezon City',
            ])
            ->assertRedirect();

        $staff = User::where('email', 'maria@bahanav.ph')->firstOrFail();
        $this->assertTrue($staff->is_active);

        $this->actingAs($admin)
            ->patch("/admin/users/{$staff->id}/toggle")
            ->assertRedirect();

        $this->assertFalse($staff->fresh()->is_active);

        $this->actingAs($admin)
            ->post('/admin/corridors', [
                'node_code' => 'MNL-04',
                'street' => 'Quirino Ave',
                'segment' => 'Taft Ave to Otis',
                'area' => 'Manila',
                'water_depth_cm' => 25,
                'trend' => 'steady',
                'advisory' => 'Monitored south-bound curb.',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('flood_corridors', [
            'node_code' => 'MNL-04',
            'street' => 'Quirino Ave',
            'water_depth_cm' => 25,
            'depth_label' => 'Half-Tire',
        ]);
    }

    public function test_live_hydrology_returns_pagasa_ffws_water_levels_and_rainfall_with_open_meteo_enrichment(): void
    {
        Http::fake([
            'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph/rainfall/table_list.do*' => Http::response([
                ['obscd' => '11204301', 'obsnm' => 'Fort Santiago', 'timestr' => '2026-12-10 13:50', 'rf' => '3.5', 'rf01h' => '18.5', 'rf03h' => '32.0', 'rf06h' => '45.0', 'rf24h' => '60.0'],
                ['obscd' => '11203101', 'obsnm' => 'Science Garden', 'timestr' => '2026-12-10 13:50', 'rf' => '1.0', 'rf01h' => '8.5', 'rf03h' => '14.0', 'rf06h' => '20.0', 'rf24h' => '25.0'],
                ['obscd' => '11103107', 'obsnm' => 'Marikina (Youth Camp)', 'timestr' => '2026-12-10 13:50', 'rf' => '0.5', 'rf01h' => '3.0', 'rf03h' => '6.0', 'rf06h' => '9.0', 'rf24h' => '12.0'],
                ['obscd' => '11204101', 'obsnm' => 'Airport (PAGASA)', 'timestr' => '2026-12-10 13:50', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11202102', 'obsnm' => 'Mandaluyong', 'timestr' => '2026-12-10 13:50', 'rf' => '0.0', 'rf01h' => '1.5', 'rf03h' => '2.5', 'rf06h' => '3.5', 'rf24h' => '4.0'],
                ['obscd' => '11202101', 'obsnm' => 'Napindan-2', 'timestr' => '2026-12-10 13:50', 'rf' => '0.0', 'rf01h' => '0.0', 'rf03h' => '0.0', 'rf06h' => '0.0', 'rf24h' => '0.0'],
                ['obscd' => '11303101', 'obsnm' => 'Valenzuela NHS', 'timestr' => '2026-12-10 13:50', 'rf' => '1.8', 'rf01h' => '11.0', 'rf03h' => '19.0', 'rf06h' => '26.0', 'rf24h' => '31.0'],
            ], 200),
            'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph/water/table_list.do*' => Http::response([
                ['obscd' => '11104201', 'obsnm' => 'Sto.Nino(2nd)', 'wl' => '15.40(*)', 'wl30m' => '15.20(*)', 'wl1h' => '15.05(*)', 'alertwl' => '15.00', 'alarmwl' => '16.00', 'criticalwl' => '17.00'],
                ['obscd' => '11103203', 'obsnm' => 'Tumana Bridge', 'wl' => '16.80', 'wl30m' => '16.70', 'wl1h' => '16.65', 'alertwl' => '17.26', 'alarmwl' => '18.26', 'criticalwl' => '19.26'],
                ['obscd' => '11201201', 'obsnm' => 'Napindan-1', 'wl' => '0.00(*)', 'wl30m' => '0.00(*)', 'wl1h' => '0.00(*)', 'alertwl' => '13.50', 'alarmwl' => '14.00', 'criticalwl' => '14.50'],
                ['obscd' => '11204201', 'obsnm' => 'Pandacan', 'wl' => '11.40', 'wl30m' => '11.35', 'wl1h' => '11.30', 'alertwl' => '12.00', 'alarmwl' => '12.50', 'criticalwl' => '13.00'],
                ['obscd' => '11204202', 'obsnm' => 'Fort Santiago', 'wl' => '11.20', 'wl30m' => '11.15', 'wl1h' => '11.10', 'alertwl' => '12.00', 'alarmwl' => '12.50', 'criticalwl' => '13.00'],
                ['obscd' => '11203203', 'obsnm' => 'San Juan School', 'wl' => '12.25', 'wl30m' => '12.10', 'wl1h' => '11.95', 'alertwl' => '12.00', 'alarmwl' => '12.50', 'criticalwl' => '13.00'],
                ['obscd' => '11302201', 'obsnm' => 'La Mesa Dam', 'wl' => '79.43', 'wl30m' => '79.43', 'wl1h' => '79.44', 'alertwl' => '79.00', 'alarmwl' => '79.30', 'criticalwl' => '79.50'],
                ['obscd' => '11303201', 'obsnm' => 'Ugong', 'wl' => '13.45', 'wl30m' => '13.40', 'wl1h' => '13.38', 'alertwl' => '14.85', 'alarmwl' => '15.70', 'criticalwl' => '16.60'],
            ], 200),
            'https://api.open-meteo.com/v1/forecast*' => Http::response(
                array_fill(0, 8, $this->makeOpenMeteoEntry(1.2, 85, [0, 0, 0, 1.0, 2.0, 3.0, 4.0, 3.5, 2.5, 1.5, 1.0, 0.5])),
                200
            ),
        ]);

        $this->getJson('/api/live-hydrology')
            ->assertOk()
            ->assertJsonPath('rainfall.source', 'live')
            ->assertJsonPath('rainfall.provider', 'DOST-PAGASA FFWS + Open-Meteo')
            ->assertJsonPath('rainfall.alertLevel', 'orange') // 3.5 * 6 = 21.0 mm/h >= 15
            ->assertJsonPath('rainfall.maxPrecipitationMm', 21)
            ->assertJsonCount(8, 'rainfall.stations')
            ->assertJsonPath('rainfall.stations.0.stationSource', 'pagasa-ffws')
            ->assertJsonPath('rivers.source', 'live')
            ->assertJsonPath('rivers.telemetryType', 'water-level')
            ->assertJsonPath('rivers.provider', 'DOST-PAGASA / MMDA FFWS')
            ->assertJsonCount(7, 'rivers.basins')
            ->assertJsonPath('rivers.basins.0.waterLevelM', 15.4)
            ->assertJsonPath('rivers.basins.0.isCarriedOver', true)
            ->assertJsonPath('rivers.basins.0.status', 'alert')
            ->assertJsonPath('rivers.basins.0.trend', 'rising');

        // Heavy rain + alert river levels should produce realistic non-zero depths in Manila, QC & Caloocan, while Pasay stays 0 cm Dry
        $floodResponse = $this->getJson('/api/flood-levels')
            ->assertOk()
            ->assertJsonPath('telemetryStatus', 'live');

        $rows = collect($floodResponse->json('data'));
        $espana = $rows->firstWhere('nodeCode', 'MNL-01');
        $caloocan = $rows->firstWhere('nodeCode', 'CAL-02');
        $taftEdsa = $rows->firstWhere('nodeCode', 'PSY-02');

        $this->assertNotNull($espana);
        $this->assertGreaterThan(20, $espana['waterDepthCm']);
        $this->assertSame('pagasa-live', $espana['telemetrySource']);
        $this->assertNotNull($caloocan);
        $this->assertGreaterThan(10, $caloocan['waterDepthCm']);
        $this->assertStringContainsString('Valenzuela NHS', $caloocan['advisory']);
        $this->assertSame(0, $taftEdsa['waterDepthCm']);
        $this->assertSame('Dry', $taftEdsa['depthLabel']);
    }

    public function test_open_meteo_fallback_converts_15_minute_interval_to_hourly_rate_and_dry_corridors(): void
    {
        Http::fake([
            'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph/*' => Http::response([], 503),
            'https://api.open-meteo.com/v1/forecast*' => Http::response([
                $this->makeOpenMeteoEntry(0.0, 15), // Manila dry
                $this->makeOpenMeteoEntry(2.5, 80, [0, 0, 0, 2.0, 3.0, 5.0, 10.0, 4.0, 2.0, 1.0, 0.5, 0.0]), // QC: 2.5 * 4 = 10.0 mm/h (Yellow)
                $this->makeOpenMeteoEntry(0.0, 10),
                $this->makeOpenMeteoEntry(0.0, 10),
                $this->makeOpenMeteoEntry(0.0, 10),
                $this->makeOpenMeteoEntry(0.0, 10),
                $this->makeOpenMeteoEntry(0.0, 10),
                $this->makeOpenMeteoEntry(0.0, 10),
            ], 200),
            'https://flood-api.open-meteo.com/v1/flood*' => Http::response([
                ['daily' => ['river_discharge' => [80.0, 82.0, 81.0], 'river_discharge_max' => [85.0, 84.0, 83.0]]],
                ['daily' => ['river_discharge' => [5.0, 4.8, 4.5], 'river_discharge_max' => [6.0, 5.5, 5.0]]],
                ['daily' => ['river_discharge' => [4.0, 3.8, 3.5], 'river_discharge_max' => [5.0, 4.2, 4.0]]],
            ], 200),
        ]);

        $this->getJson('/api/live-hydrology')
            ->assertOk()
            ->assertJsonPath('rainfall.source', 'live')
            ->assertJsonPath('rainfall.provider', 'Open-Meteo Weather API')
            ->assertJsonPath('rainfall.alertLevel', 'yellow')
            ->assertJsonPath('rainfall.maxPrecipitationMm', 10)
            ->assertJsonPath('rivers.telemetryType', 'discharge');

        $rows = collect($this->getJson('/api/flood-levels')->assertOk()->json('data'));
        $araneta = $rows->firstWhere('nodeCode', 'QZN-01');
        $taftUn = $rows->firstWhere('nodeCode', 'MNL-02');

        $this->assertGreaterThan(0, $araneta['waterDepthCm']);
        $this->assertSame('open-meteo-live', $araneta['telemetrySource']);
        $this->assertSame(0, $taftUn['waterDepthCm']);
        $this->assertSame('Dry', $taftUn['depthLabel']);
    }

    public function test_live_hydrology_handles_upstream_failures_gracefully(): void
    {
        Http::fake([
            'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph/*' => Http::response(['error' => true], 503),
            'https://api.open-meteo.com/v1/forecast*' => Http::response(['error' => true], 503),
            'https://flood-api.open-meteo.com/v1/flood*' => Http::response(['error' => true], 503),
        ]);

        $this->getJson('/api/live-hydrology')
            ->assertOk()
            ->assertJsonPath('rainfall.source', 'unavailable')
            ->assertJsonPath('rainfall.stations', [])
            ->assertJsonPath('rivers.source', 'unavailable')
            ->assertJsonPath('rivers.basins', []);

        $this->getJson('/api/flood-levels')
            ->assertOk()
            ->assertJsonPath('telemetryStatus', 'database')
            ->assertJsonPath('count', 22);
    }
}
