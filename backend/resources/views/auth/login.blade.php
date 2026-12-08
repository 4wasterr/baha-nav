@extends('layouts.app')

@section('title', 'Staff & Admin Login — BAHA-NAV')

@section('content')
  <main style="max-width: 460px; margin: 2.5rem auto;">
    <section class="panel">
      <div class="panel-kicker">AUTHENTICATION // STAFF &amp; ADMIN PORTAL</div>
      <h1>Sign In to BAHA-NAV</h1>
      <p class="subtitle">
        Public commuters do not need an account. Authorized Flood Indicators and Administrators sign in here to publish live street flood levels.
      </p>

      <form method="POST" action="{{ route('login.attempt') }}">
        @csrf

        <div class="form-row">
          <label for="email">Email Address</label>
          <input id="email" name="email" type="email" value="{{ old('email') }}" required autofocus autocomplete="email" placeholder="indicator@bahanav.ph">
        </div>

        <div class="form-row">
          <label for="password">Password</label>
          <input id="password" name="password" type="password" required autocomplete="current-password">
        </div>

        <div class="form-row" style="display:flex; align-items:center; gap:0.5rem;">
          <input id="remember" name="remember" type="checkbox" value="1" style="width:auto; min-height:auto;">
          <label for="remember" style="margin:0;">Keep session active</label>
        </div>

        <button type="submit" class="btn btn-primary" style="width:100%;">Sign In</button>
      </form>

      <div style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--border); font-family: var(--mono); font-size: 0.72rem; color: var(--ink-2);">
        <div><strong>Demo Flood Indicator:</strong> indicator@bahanav.ph / staff1234</div>
        <div><strong>Demo Admin:</strong> admin@bahanav.ph / admin1234</div>
      </div>
    </section>
  </main>
@endsection
