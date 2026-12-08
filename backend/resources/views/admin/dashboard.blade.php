@extends('layouts.app')

@section('title', 'Admin Command Center — BAHA-NAV')

@section('content')
  <main>
    <section class="panel">
      <div class="panel-kicker">OPERATIONS // ADMIN COMMAND CENTER</div>
      <h1>System Overview &amp; Access Control</h1>
      <p class="subtitle">
        Manage monitored flood corridors, provision Flood Indicator staff accounts, and review published field telemetry.
      </p>

      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="panel-kicker">01 · Monitored Corridors</span>
          <span class="kpi-val">{{ $stats['corridors'] }}</span>
        </div>
        <div class="kpi-card">
          <span class="panel-kicker">02 · Deep Flood (&ge; 45 cm)</span>
          <span class="kpi-val" style="color: var(--danger);">{{ $stats['severe'] }}</span>
        </div>
        <div class="kpi-card">
          <span class="panel-kicker">03 · Active Indicators</span>
          <span class="kpi-val">{{ $stats['activeStaff'] }}</span>
        </div>
        <div class="kpi-card">
          <span class="panel-kicker">04 · Reports Today</span>
          <span class="kpi-val">{{ $stats['reportsToday'] }}</span>
        </div>
      </div>
    </section>

    <div class="grid-2">
      <section class="panel">
        <div class="panel-kicker">CORRIDOR REGISTRY</div>
        <h2>Add Monitored Street</h2>
        <form method="POST" action="{{ route('admin.corridors.store') }}">
          @csrf
          <div class="grid-2" style="gap:0.65rem;">
            <div class="form-row">
              <label for="node_code">Node Code</label>
              <input id="node_code" name="node_code" type="text" placeholder="e.g. MNL-04" required>
            </div>
            <div class="form-row">
              <label for="area">City / Area</label>
              <input id="area" name="area" type="text" placeholder="e.g. Manila" required>
            </div>
          </div>

          <div class="form-row">
            <label for="street">Street Name</label>
            <input id="street" name="street" type="text" placeholder="e.g. Quirino Ave" required>
          </div>

          <div class="form-row">
            <label for="segment">Corridor Segment</label>
            <input id="segment" name="segment" type="text" placeholder="e.g. Taft Ave to Otis" required>
          </div>

          <div class="grid-2" style="gap:0.65rem;">
            <div class="form-row">
              <label for="water_depth_cm">Initial Depth (cm)</label>
              <input id="water_depth_cm" name="water_depth_cm" type="number" min="0" max="200" value="0" required>
            </div>
            <div class="form-row">
              <label for="trend">Trend</label>
              <select id="trend" name="trend" required>
                <option value="steady">Steady</option>
                <option value="rising">Rising</option>
                <option value="subsiding">Subsiding</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <label for="advisory">Advisory</label>
            <input id="advisory" name="advisory" type="text" placeholder="Optional road advisory">
          </div>

          <button type="submit" class="btn btn-primary">Add Corridor</button>
        </form>
      </section>

      <section class="panel">
        <div class="panel-kicker">STAFF PROVISIONING</div>
        <h2>Create Indicator / Admin Account</h2>
        <form method="POST" action="{{ route('admin.users.store') }}">
          @csrf
          <div class="form-row">
            <label for="staff_name">Full Name</label>
            <input id="staff_name" name="name" type="text" placeholder="e.g. Juan Dela Cruz" required>
          </div>

          <div class="form-row">
            <label for="staff_email">Email Address</label>
            <input id="staff_email" name="email" type="email" placeholder="juan@bahanav.ph" required>
          </div>

          <div class="grid-2" style="gap:0.65rem;">
            <div class="form-row">
              <label for="staff_password">Temporary Password</label>
              <input id="staff_password" name="password" type="password" minlength="6" required>
            </div>
            <div class="form-row">
              <label for="staff_role">Role</label>
              <select id="staff_role" name="role" required>
                <option value="indicator">Flood Indicator</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <label for="assigned_area">Assigned Area</label>
            <input id="assigned_area" name="assigned_area" type="text" placeholder="e.g. Quezon City">
          </div>

          <button type="submit" class="btn btn-primary">Create Account</button>
        </form>
      </section>
    </div>

    <section class="panel">
      <div class="panel-kicker">ACCOUNTS</div>
      <h2>Staff &amp; Admin Directory</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Assigned Area</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @foreach($users as $account)
              <tr>
                <td><strong>{{ $account->name }}</strong></td>
                <td style="font-family: var(--mono); font-size: 0.78rem;">{{ $account->email }}</td>
                <td><span class="badge">{{ strtoupper($account->role) }}</span></td>
                <td>{{ $account->assigned_area ?? '—' }}</td>
                <td>
                  <span class="badge {{ $account->is_active ? 'badge-safe' : 'badge-danger' }}">
                    {{ $account->is_active ? 'Active' : 'Disabled' }}
                  </span>
                </td>
                <td>
                  @if(auth()->id() !== $account->id)
                    <form method="POST" action="{{ route('admin.users.toggle', $account) }}" style="margin:0;">
                      @csrf
                      @method('PATCH')
                      <button type="submit" class="btn btn-sm">
                        {{ $account->is_active ? 'Disable' : 'Enable' }}
                      </button>
                    </form>
                  @else
                    <span style="font-family: var(--mono); font-size: 0.72rem; color: var(--muted);">Current</span>
                  @endif
                </td>
              </tr>
            @endforeach
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-kicker">CORRIDORS</div>
      <h2>Monitored Flood Streets</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Street &amp; Segment</th>
              <th>Area</th>
              <th>Water Level</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @foreach($corridors as $corridor)
              <tr>
                <td><span class="badge">{{ $corridor->node_code }}</span></td>
                <td>
                  <strong>{{ $corridor->street }}</strong>
                  <div style="font-size: 0.8rem; color: var(--ink-2);">{{ $corridor->segment }}</div>
                </td>
                <td>{{ $corridor->area }}</td>
                <td><strong>{{ $corridor->water_depth_cm }} cm</strong> ({{ $corridor->depth_label }})</td>
                <td>
                  <form method="POST" action="{{ route('admin.corridors.destroy', $corridor) }}" style="margin:0;" onsubmit="return confirm('Remove {{ $corridor->node_code }}?')">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="btn btn-sm btn-danger">Remove</button>
                  </form>
                </td>
              </tr>
            @endforeach
          </tbody>
        </table>
      </div>
    </section>
  </main>
@endsection
