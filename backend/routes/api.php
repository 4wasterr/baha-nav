<?php

use App\Http\Controllers\Api\FloodLevelController;
use Illuminate\Support\Facades\Route;

Route::get('/health', [FloodLevelController::class, 'health']);
Route::get('/flood-levels', [FloodLevelController::class, 'index']);
