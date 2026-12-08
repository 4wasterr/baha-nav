<?php

use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\IndicatorDashboardController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function (Request $request) {
    $user = $request->user();
    if ($user) {
        return redirect()->route($user->isAdmin() ? 'admin.dashboard' : 'indicator.dashboard');
    }

    return redirect()->route('login');
});

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'showLogin'])->name('login');
    Route::post('/login', [LoginController::class, 'login'])->name('login.attempt');
});

Route::post('/logout', [LoginController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

Route::middleware(['auth', 'role:indicator,admin'])
    ->prefix('indicator')
    ->name('indicator.')
    ->group(function () {
        Route::get('/', [IndicatorDashboardController::class, 'index'])->name('dashboard');
        Route::post('/corridors/{corridor}', [IndicatorDashboardController::class, 'updateCorridor'])
            ->name('corridors.update');
    });

Route::middleware(['auth', 'role:admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
        Route::post('/corridors', [AdminDashboardController::class, 'storeCorridor'])->name('corridors.store');
        Route::delete('/corridors/{corridor}', [AdminDashboardController::class, 'destroyCorridor'])->name('corridors.destroy');
        Route::post('/users', [AdminDashboardController::class, 'storeUser'])->name('users.store');
        Route::patch('/users/{user}/toggle', [AdminDashboardController::class, 'toggleUserStatus'])->name('users.toggle');
    });
