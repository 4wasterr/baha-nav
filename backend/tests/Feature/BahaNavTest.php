<?php

namespace Tests\Feature;

use App\Models\FloodCorridor;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BahaNavTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_public_api_returns_seeded_flood_levels_without_auth(): void
    {
        $response = $this->getJson('/api/flood-levels');

        $response->assertOk()
            ->assertJsonPath('count', 12)
            ->assertJsonStructure([
                'updatedAt',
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
        ]);

        $this->getJson('/api/flood-levels')
            ->assertOk()
            ->assertJsonFragment([
                'nodeCode' => 'MNL-01',
                'waterDepthCm' => 64,
                'depthLabel' => 'Waist Deep',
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
}
