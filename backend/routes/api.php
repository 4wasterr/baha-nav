<?php

use App\Http\Controllers\Api\FloodLevelController;
use App\Http\Controllers\Api\LiveHydrologyController;
use Illuminate\Support\Facades\Route;

Route::get('/health', [FloodLevelController::class, 'health']);
Route::get('/flood-levels', [FloodLevelController::class, 'index']);
Route::get('/live-hydrology', [LiveHydrologyController::class, 'index']);
Route::get('/rainfall', [LiveHydrologyController::class, 'rainfall']);
Route::get('/river-levels', [LiveHydrologyController::class, 'rivers']);
