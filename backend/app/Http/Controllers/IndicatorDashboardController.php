<?php

namespace App\Http\Controllers;

use App\Models\FloodCorridor;
use App\Models\FloodReport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class IndicatorDashboardController extends Controller
{
    public function index(): View
    {
        $corridors = FloodCorridor::query()
            ->with('updatedByUser')
            ->orderByDesc('water_depth_cm')
            ->orderBy('street')
            ->get();

        $recentReports = FloodReport::query()
            ->with(['corridor', 'reporter'])
            ->latest()
            ->limit(10)
            ->get();

        return view('indicator.dashboard', [
            'corridors' => $corridors,
            'recentReports' => $recentReports,
        ]);
    }

    public function updateCorridor(Request $request, FloodCorridor $corridor): RedirectResponse
    {
        $validated = $request->validate([
            'water_depth_cm' => ['required', 'integer', 'min:0', 'max:200'],
            'trend' => ['required', 'in:rising,steady,subsiding'],
            'advisory' => ['nullable', 'string', 'max:500'],
        ]);

        $depthCm = (int) $validated['water_depth_cm'];
        $depthLabel = FloodCorridor::depthLabelFor($depthCm);
        $advisory = trim((string) ($validated['advisory'] ?? ''));

        $corridor->update([
            'water_depth_cm' => $depthCm,
            'depth_label' => $depthLabel,
            'trend' => $validated['trend'],
            'advisory' => $advisory !== '' ? $advisory : $corridor->advisory,
            'updated_by' => $request->user()->id,
            'observed_at' => now(),
            'is_manual_override' => true,
        ]);

        FloodReport::create([
            'flood_corridor_id' => $corridor->id,
            'user_id' => $request->user()->id,
            'water_depth_cm' => $depthCm,
            'depth_label' => $depthLabel,
            'trend' => $validated['trend'],
            'advisory' => $advisory !== '' ? $advisory : $corridor->advisory,
        ]);

        return back()->with('status', "{$corridor->node_code} ({$corridor->street}) updated to {$depthCm} cm ({$depthLabel}).");
    }
}
