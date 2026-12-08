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
        $admin = User::updateOrCreate(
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

        $corridors = [
            [
                'slug' => 'espana-welcome',
                'node_code' => 'MNL-01',
                'street' => 'España Blvd',
                'segment' => 'Welcome Rotonda to Lacson Ave',
                'area' => 'Manila',
                'water_depth_cm' => 48,
                'depth_label' => 'Knee Deep',
                'trend' => 'rising',
                'advisory' => 'Eastbound inner lane submerged; slow runoff near drainage basin.',
                'observed_at' => $now->copy()->subMinutes(2),
            ],
            [
                'slug' => 'taft-un',
                'node_code' => 'MNL-02',
                'street' => 'Taft Ave',
                'segment' => 'UN Ave to Pedro Gil',
                'area' => 'Manila',
                'water_depth_cm' => 28,
                'depth_label' => 'Half-Tire',
                'trend' => 'steady',
                'advisory' => 'Moderate surface water along northbound LRT-1 pillars.',
                'observed_at' => $now->copy(),
            ],
            [
                'slug' => 'rpapa-rizal',
                'node_code' => 'MNL-03',
                'street' => 'R. Papa St',
                'segment' => 'Rizal Ave Extension',
                'area' => 'Manila',
                'water_depth_cm' => 72,
                'depth_label' => 'Waist Deep',
                'trend' => 'rising',
                'advisory' => 'Severe basin accumulation; detour via A. Bonifacio elevated ramp.',
                'observed_at' => $now->copy()->subMinute(),
            ],
            [
                'slug' => 'maysilo-circle',
                'node_code' => 'MDL-01',
                'street' => 'Maysilo Circle',
                'segment' => 'Boni Ave – City Hall Loop',
                'area' => 'Mandaluyong',
                'water_depth_cm' => 54,
                'depth_label' => 'Knee Deep',
                'trend' => 'steady',
                'advisory' => 'Deep perimeter pooling; high-clearance units proceed with caution.',
                'observed_at' => $now->copy()->subMinutes(3),
            ],
            [
                'slug' => 'edsa-ortigas',
                'node_code' => 'MDL-02',
                'street' => 'EDSA Underpass',
                'segment' => 'Ortigas Ave Interchange',
                'area' => 'Mandaluyong',
                'water_depth_cm' => 14,
                'depth_label' => 'Gutter Deep',
                'trend' => 'subsiding',
                'advisory' => 'Pumps active; light gutter runoff on southbound approach.',
                'observed_at' => $now->copy(),
            ],
            [
                'slug' => 'araneta-quezon',
                'node_code' => 'QZN-01',
                'street' => 'Araneta Ave',
                'segment' => 'Quezon Ave to E. Rodriguez',
                'area' => 'Quezon City',
                'water_depth_cm' => 62,
                'depth_label' => 'Waist Deep',
                'trend' => 'rising',
                'advisory' => 'Creek overflow near Talayan; avoid low-clearance crossings.',
                'observed_at' => $now->copy()->subMinutes(2),
            ],
            [
                'slug' => 'aurora-katipunan',
                'node_code' => 'QZN-02',
                'street' => 'Aurora Blvd',
                'segment' => 'Katipunan Flyover Underpass',
                'area' => 'Quezon City',
                'water_depth_cm' => 0,
                'depth_label' => 'Dry',
                'trend' => 'steady',
                'advisory' => 'Clear carriageway; normal traffic flow across all lanes.',
                'observed_at' => $now->copy(),
            ],
            [
                'slug' => 'c5-bagong-ilog',
                'node_code' => 'PSG-01',
                'street' => 'C-5 Road',
                'segment' => 'Bagong Ilog Service Rd',
                'area' => 'Pasig / Makati',
                'water_depth_cm' => 34,
                'depth_label' => 'Half-Tire',
                'trend' => 'subsiding',
                'advisory' => 'Receding slowly; center lanes remain clearer than service apron.',
                'observed_at' => $now->copy()->subMinutes(4),
            ],
            [
                'slug' => 'buendia-chino',
                'node_code' => 'MKT-01',
                'street' => 'Gil Puyat (Buendia)',
                'segment' => 'Chino Roces to Washington',
                'area' => 'Makati',
                'water_depth_cm' => 18,
                'depth_label' => 'Gutter Deep',
                'trend' => 'steady',
                'advisory' => 'Curbside ponding only; center lanes passable at low speed.',
                'observed_at' => $now->copy(),
            ],
            [
                'slug' => 'roxas-vitocruz',
                'node_code' => 'PSY-01',
                'street' => 'Roxas Blvd',
                'segment' => 'Vito Cruz to Buendia',
                'area' => 'Pasay',
                'water_depth_cm' => 10,
                'depth_label' => 'Gutter Deep',
                'trend' => 'subsiding',
                'advisory' => 'Light rainwater sheet; coastal pumps operating normally.',
                'observed_at' => $now->copy()->subMinutes(5),
            ],
            [
                'slug' => 'marcos-marikina',
                'node_code' => 'MRK-01',
                'street' => 'Marcos Hwy',
                'segment' => 'SM Marikina to Santolan',
                'area' => 'Marikina',
                'water_depth_cm' => 42,
                'depth_label' => 'Knee Deep',
                'trend' => 'rising',
                'advisory' => 'Water rising near river approach; monitor Marikina Bridge gauge.',
                'observed_at' => $now->copy()->subMinutes(2),
            ],
            [
                'slug' => 'taft-edsa',
                'node_code' => 'PSY-02',
                'street' => 'Taft Ave',
                'segment' => 'EDSA Rotonda Intersection',
                'area' => 'Pasay',
                'water_depth_cm' => 0,
                'depth_label' => 'Dry',
                'trend' => 'steady',
                'advisory' => 'Dry pavement; clear primary south corridor terminal.',
                'observed_at' => $now->copy(),
            ],
        ];

        foreach ($corridors as $data) {
            $corridor = FloodCorridor::updateOrCreate(
                ['slug' => $data['slug']],
                array_merge($data, ['updated_by' => $indicator->id])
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
