<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LiveHydrologyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveHydrologyController extends Controller
{
    public function index(Request $request, LiveHydrologyService $service): JsonResponse
    {
        return response()->json(
            $service->getSummary($request->boolean('refresh'))
        );
    }

    public function rainfall(Request $request, LiveHydrologyService $service): JsonResponse
    {
        return response()->json(
            $service->fetchRainfall($request->boolean('refresh'))
        );
    }

    public function rivers(Request $request, LiveHydrologyService $service): JsonResponse
    {
        return response()->json(
            $service->fetchRiverLevels($request->boolean('refresh'))
        );
    }
}
