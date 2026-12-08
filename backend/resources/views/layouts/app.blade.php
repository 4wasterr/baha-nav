<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>@yield('title', 'BAHA-NAV Staff Portal')</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      color-scheme: light;
      --bg: #f4f5f7;
      --surface: #ffffff;
      --subtle: #f1f3f6;
      --hover: #f8f9fb;
      --ink: #14171a;
      --ink-2: #525862;
      --muted: #5c636e;
      --border: rgba(20, 23, 26, 0.14);
      --border-strong: rgba(20, 23, 26, 0.34);
      --safe: #15803d;
      --caution: #a16207;
      --danger: #c81e1e;
      --mono: 'JetBrains Mono', ui-monospace, monospace;
      --sans: 'Space Grotesk', system-ui, -apple-system, sans-serif;
    }

    *, *::before, *::after { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100dvh;
      background-color: var(--bg);
      background-image: linear-gradient(to right, rgba(20,23,26,0.04) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(20,23,26,0.04) 1px, transparent 1px);
      background-size: 48px 48px;
      color: var(--ink);
      font-family: var(--sans);
      line-height: 1.5;
    }

    .shell {
      max-width: 1200px;
      margin: 0 auto;
      padding: 1.5rem;
    }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
      margin-bottom: 1.5rem;
    }

    .brand-group, .nav-actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.45rem 0.85rem;
      background: var(--surface);
      border: 1px solid var(--border);
      font-family: var(--mono);
      font-size: 0.74rem;
      color: var(--ink-2);
      text-decoration: none;
    }

    .pill.active {
      border-color: var(--ink);
      color: var(--ink);
      background: var(--subtle);
      font-weight: 500;
    }

    .pill strong { color: var(--ink); }

    .panel {
      position: relative;
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 1.5rem;
      margin-bottom: 1.25rem;
      box-shadow: 0 10px 30px rgba(20, 23, 26, 0.04);
    }

    .panel-kicker {
      font-family: var(--mono);
      font-size: 0.7rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 0.35rem;
    }

    h1 {
      margin: 0 0 0.4rem;
      font-size: clamp(1.5rem, 1.2rem + 1.2vw, 2.1rem);
      font-weight: 500;
      letter-spacing: -0.02em;
    }

    h2 {
      margin: 0 0 0.75rem;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .subtitle {
      margin: 0 0 1.25rem;
      color: var(--ink-2);
      font-size: 0.94rem;
    }

    .flash {
      padding: 0.75rem 1rem;
      border: 1px solid var(--safe);
      background: #f0fdf4;
      color: var(--safe);
      font-family: var(--mono);
      font-size: 0.8rem;
      margin-bottom: 1.25rem;
    }

    .error-box {
      padding: 0.75rem 1rem;
      border: 1px solid var(--danger);
      background: #fef2f2;
      color: var(--danger);
      font-size: 0.85rem;
      margin-bottom: 1.25rem;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 0.85rem;
      margin-bottom: 1.25rem;
    }

    .kpi-card {
      border: 1px solid var(--border);
      background: var(--hover);
      padding: 0.9rem 1rem;
    }

    .kpi-val {
      display: block;
      font-size: 1.6rem;
      font-weight: 600;
      margin-top: 0.25rem;
    }

    label {
      display: block;
      font-family: var(--mono);
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--ink-2);
      margin-bottom: 0.3rem;
    }

    input[type="text"],
    input[type="email"],
    input[type="password"],
    input[type="number"],
    select,
    textarea {
      width: 100%;
      min-height: 2.5rem;
      padding: 0.45rem 0.7rem;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 0.92rem;
    }

    textarea { min-height: 4rem; resize: vertical; }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      min-height: 2.4rem;
      padding: 0.45rem 0.95rem;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--ink);
      font-family: var(--mono);
      font-size: 0.75rem;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
    }

    .btn:hover { background: var(--subtle); }

    .btn-primary {
      background: var(--ink);
      border-color: var(--ink);
      color: #ffffff;
    }

    .btn-primary:hover { opacity: 0.88; background: var(--ink); }

    .btn-danger {
      border-color: var(--danger);
      color: var(--danger);
    }

    .btn-sm {
      min-height: 1.9rem;
      padding: 0.2rem 0.55rem;
      font-size: 0.7rem;
    }

    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--border);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.88rem;
    }

    th, td {
      padding: 0.75rem 0.85rem;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }

    thead th {
      background: var(--subtle);
      font-family: var(--mono);
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--ink-2);
      white-space: nowrap;
    }

    .badge {
      display: inline-block;
      padding: 0.12rem 0.5rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      font-family: var(--mono);
      font-size: 0.68rem;
      background: var(--subtle);
    }

    .badge-safe { color: var(--safe); border-color: rgba(21, 128, 61, 0.35); background: #f0fdf4; }
    .badge-caution { color: var(--caution); border-color: rgba(161, 98, 7, 0.35); background: #fefce8; }
    .badge-danger { color: var(--danger); border-color: rgba(200, 30, 30, 0.35); background: #fef2f2; }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.25rem;
    }

    .form-row { margin-bottom: 0.85rem; }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand-group">
        <span class="pill"><strong>BAHA-NAV</strong> / STAFF &amp; ADMIN</span>
        @auth
          <span class="pill">{{ strtoupper(auth()->user()->role) }} · {{ auth()->user()->name }}</span>
        @endauth
      </div>

      <nav class="nav-actions" aria-label="Portal navigation">
        <a class="pill" href="http://localhost:5173" target="_blank" rel="noopener">Public Commuter Site ↗</a>
        <a class="pill" href="{{ url('/api/flood-levels') }}" target="_blank" rel="noopener">JSON Feed</a>
        @auth
          <a class="pill {{ request()->routeIs('indicator.*') ? 'active' : '' }}" href="{{ route('indicator.dashboard') }}">Indicator Portal</a>
          @if(auth()->user()->isAdmin())
            <a class="pill {{ request()->routeIs('admin.*') ? 'active' : '' }}" href="{{ route('admin.dashboard') }}">Admin Portal</a>
          @endif
          <form method="POST" action="{{ route('logout') }}" style="margin:0;">
            @csrf
            <button type="submit" class="btn">Sign Out</button>
          </form>
        @endauth
      </nav>
    </header>

    @if(session('status'))
      <div class="flash" role="status">{{ session('status') }}</div>
    @endif

    @if($errors->any())
      <div class="error-box" role="alert">
        @foreach($errors->all() as $error)
          <div>{{ $error }}</div>
        @endforeach
      </div>
    @endif

    @yield('content')
  </div>
</body>
</html>
