<?php

namespace Database\Seeders;

use App\Models\FloodCorridor;
use App\Models\FloodReport;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@bahanav.ph'],
            [
                'name' => 'BAHA-NAV Admin',
                'password' => Hash::make('admin1234'),
                'role' => 'admin',
                'assigned_area' => 'Metro Manila',
                'is_active' => true,
            ]
        );

        $indicator = User::updateOrCreate(
            ['email' => 'indicator@bahanav.ph'],
            [
                'name' => 'Flood Indicator Staff',
                'password' => Hash::make('staff1234'),
                'role' => 'indicator',
                'assigned_area' => 'Manila',
                'is_active' => true,
            ]
        );

        $now = now();
        $defaultAdvisory = 'Live telemetry active; no flood accumulation detected.';

        $corridors = [
            [
                'slug' => 'espana-welcome',
                'node_code' => 'MNL-01',
                'street' => 'España Blvd',
                'segment' => 'Welcome Rotonda to Lacson Ave',
                'area' => 'Manila',
            ],
            [
                'slug' => 'taft-un',
                'node_code' => 'MNL-02',
                'street' => 'Taft Ave',
                'segment' => 'UN Ave to Pedro Gil',
                'area' => 'Manila',
            ],
            [
                'slug' => 'rpapa-rizal',
                'node_code' => 'MNL-03',
                'street' => 'R. Papa St',
                'segment' => 'Rizal Ave Extension',
                'area' => 'Manila',
            ],
            [
                'slug' => 'maysilo-circle',
                'node_code' => 'MDL-01',
                'street' => 'Maysilo Circle',
                'segment' => 'Boni Ave – City Hall Loop',
                'area' => 'Mandaluyong',
            ],
            [
                'slug' => 'edsa-ortigas',
                'node_code' => 'MDL-02',
                'street' => 'EDSA Underpass',
                'segment' => 'Ortigas Ave Interchange',
                'area' => 'Mandaluyong',
            ],
            [
                'slug' => 'araneta-quezon',
                'node_code' => 'QZN-01',
                'street' => 'Araneta Ave',
                'segment' => 'Quezon Ave to E. Rodriguez',
                'area' => 'Quezon City',
            ],
            [
                'slug' => 'aurora-katipunan',
                'node_code' => 'QZN-02',
                'street' => 'Aurora Blvd',
                'segment' => 'Katipunan Flyover Underpass',
                'area' => 'Quezon City',
            ],
            [
                'slug' => 'c5-bagong-ilog',
                'node_code' => 'PSG-01',
                'street' => 'C-5 Road',
                'segment' => 'Bagong Ilog Service Rd',
                'area' => 'Pasig / Makati',
            ],
            [
                'slug' => 'buendia-chino',
                'node_code' => 'MKT-01',
                'street' => 'Gil Puyat (Buendia)',
                'segment' => 'Chino Roces to Washington',
                'area' => 'Makati',
            ],
            [
                'slug' => 'roxas-vitocruz',
                'node_code' => 'PSY-01',
                'street' => 'Roxas Blvd',
                'segment' => 'Vito Cruz to Buendia',
                'area' => 'Pasay',
            ],
            [
                'slug' => 'marcos-marikina',
                'node_code' => 'MRK-01',
                'street' => 'Marcos Hwy',
                'segment' => 'SM Marikina to Santolan',
                'area' => 'Marikina',
            ],
            [
                'slug' => 'taft-edsa',
                'node_code' => 'PSY-02',
                'street' => 'Taft Ave',
                'segment' => 'EDSA Rotonda Intersection',
                'area' => 'Pasay',
            ],
        ];

        foreach ($corridors as $data) {
            $corridor = FloodCorridor::updateOrCreate(
                ['slug' => $data['slug']],
                array_merge($data, [
                    'water_depth_cm' => 0,
                    'depth_label' => 'Dry',
                    'trend' => 'steady',
                    'advisory' => $defaultAdvisory,
                    'observed_at' => $now->copy(),
                    'is_manual_override' => false,
                    'updated_by' => $indicator->id,
                ])
            );

            if ($corridor->reports()->count() === 0) {
                FloodReport::create([
                    'flood_corridor_id' => $corridor->id,
                    'user_id' => $indicator->id,
                    'water_depth_cm' => $corridor->water_depth_cm,
                    'depth_label' => $corridor->depth_label,
                    'trend' => $corridor->trend,
                    'advisory' => $corridor->advisory,
                ]);
            }
        }
    }
}
