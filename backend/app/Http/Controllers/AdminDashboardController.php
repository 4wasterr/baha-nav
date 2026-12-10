<?php

namespace App\Http\Controllers;

use App\Models\FloodCorridor;
use App\Models\FloodReport;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\View\View;

class AdminDashboardController extends Controller
{
    public function index(): View
    {
        $corridors = FloodCorridor::query()
            ->with('updatedByUser')
            ->orderByDesc('water_depth_cm')
            ->orderBy('street')
            ->get();

        $users = User::query()
            ->orderByRaw("CASE WHEN role = 'admin' THEN 0 ELSE 1 END")
            ->orderBy('name')
            ->get();

        $recentReports = FloodReport::query()
            ->with(['corridor', 'reporter'])
            ->latest()
            ->limit(12)
            ->get();

        $stats = [
            'corridors' => $corridors->count(),
            'severe' => $corridors->where('water_depth_cm', '>=', 45)->count(),
            'activeStaff' => $users->where('role', 'indicator')->where('is_active', true)->count(),
            'reportsToday' => FloodReport::whereDate('created_at', today())->count(),
        ];

        return view('admin.dashboard', [
            'corridors' => $corridors,
            'users' => $users,
            'recentReports' => $recentReports,
            'stats' => $stats,
        ]);
    }

    public function storeCorridor(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'node_code' => ['required', 'string', 'max:20', 'unique:flood_corridors,node_code'],
            'street' => ['required', 'string', 'max:120'],
            'segment' => ['required', 'string', 'max:160'],
            'area' => ['required', 'string', 'max:80'],
            'water_depth_cm' => ['required', 'integer', 'min:0', 'max:200'],
            'trend' => ['required', 'in:rising,steady,subsiding'],
            'advisory' => ['nullable', 'string', 'max:500'],
        ]);

        $depthCm = (int) $validated['water_depth_cm'];
        $depthLabel = FloodCorridor::depthLabelFor($depthCm);

        $baseSlug = Str::slug($validated['street'].'-'.$validated['node_code']);
        $slug = $baseSlug !== '' ? $baseSlug : Str::lower($validated['node_code']);

        $corridor = FloodCorridor::create([
            'slug' => $slug,
            'node_code' => Str::upper(trim($validated['node_code'])),
            'street' => trim($validated['street']),
            'segment' => trim($validated['segment']),
            'area' => trim($validated['area']),
            'water_depth_cm' => $depthCm,
            'depth_label' => $depthLabel,
            'trend' => $validated['trend'],
            'advisory' => trim((string) ($validated['advisory'] ?? 'Monitored corridor active.')),
            'updated_by' => $request->user()->id,
            'observed_at' => now(),
            'is_manual_override' => true,
        ]);

        FloodReport::create([
            'flood_corridor_id' => $corridor->id,
            'user_id' => $request->user()->id,
            'water_depth_cm' => $depthCm,
            'depth_label' => $depthLabel,
            'trend' => $corridor->trend,
            'advisory' => $corridor->advisory,
        ]);

        return back()->with('status', "Corridor {$corridor->node_code} ({$corridor->street}) added.");
    }

    public function destroyCorridor(FloodCorridor $corridor): RedirectResponse
    {
        $label = "{$corridor->node_code} ({$corridor->street})";
        $corridor->delete();

        return back()->with('status', "Corridor {$label} removed.");
    }

    public function storeUser(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', 'in:indicator,admin'],
            'assigned_area' => ['nullable', 'string', 'max:100'],
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => Str::lower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'assigned_area' => trim((string) ($validated['assigned_area'] ?? '')) ?: null,
            'is_active' => true,
        ]);

        return back()->with('status', "Account created for {$user->name} ({$user->role}).");
    }

    public function toggleUserStatus(Request $request, User $user): RedirectResponse
    {
        if ($request->user()->id === $user->id) {
            return back()->withErrors(['user' => 'You cannot disable your own active admin account.']);
        }

        $user->update(['is_active' => ! $user->is_active]);
        $state = $user->is_active ? 'enabled' : 'disabled';

        return back()->with('status', "Account {$user->email} {$state}.");
    }
}
