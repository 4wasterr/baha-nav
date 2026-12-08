@extends('layouts.app')

@section('title', 'Flood Indicator Dashboard — BAHA-NAV')

@section('content')
  <main>
    <section class="panel">
      <div class="panel-kicker">FIELD TELEMETRY // FLOOD INDICATOR PORTAL</div>
      <h1>Street Flood Level Updates</h1>
      <p class="subtitle">
        Updates published here are stored in the shared database and served immediately to the public commuter site at <code>/api/flood-levels</code>.
      </p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Node / Street</th>
              <th>Current Depth</th>
              <th>Update Reading</th>
              <th>Last Reporter</th>
            </tr>
          </thead>
          <tbody>
            @foreach($corridors as $corridor)
              @php
                $badgeClass = $corridor->water_depth_cm >= 45
                    ? 'badge-danger'
                    : ($corridor->water_depth_cm >= 20 ? 'badge-caution' : 'badge-safe');
              @endphp
              <tr>
                <td>
                  <div><span class="badge">{{ $corridor->node_code }}</span> <strong>{{ $corridor->street }}</strong></div>
                  <div style="font-size: 0.8rem; color: var(--ink-2); margin-top: 0.2rem;">
                    {{ $corridor->segment }} · {{ $corridor->area }}
                  </div>
                </td>
                <td>
                  <div class="badge {{ $badgeClass }}">{{ $corridor->water_depth_cm }} cm · {{ $corridor->depth_label }}</div>
                  <div style="font-family: var(--mono); font-size: 0.72rem; color: var(--muted); margin-top: 0.25rem;">
                    Trend: {{ ucfirst($corridor->trend) }}
                  </div>
                </td>
                <td style="min-width: 340px;">
                  <form method="POST" action="{{ route('indicator.corridors.update', $corridor) }}">
                    @csrf
                    <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.45rem;">
                      @foreach([0 => 'Dry 0', 15 => 'Gutter 15', 30 => 'Tire 30', 48 => 'Knee 48', 70 => 'Waist 70'] as $presetCm => $presetText)
                        <button
                          type="button"
                          class="btn btn-sm"
                          onclick="this.form.querySelector('input[name=water_depth_cm]').value = {{ $presetCm }}"
                        >{{ $presetText }}</button>
                      @endforeach
                    </div>

                    <div style="display:grid; grid-template-columns: 95px 125px auto; gap:0.45rem; align-items:end; margin-bottom:0.45rem;">
                      <div>
                        <label for="depth-{{ $corridor->id }}">Depth (cm)</label>
                        <input id="depth-{{ $corridor->id }}" name="water_depth_cm" type="number" min="0" max="200" value="{{ $corridor->water_depth_cm }}" required>
                      </div>
                      <div>
                        <label for="trend-{{ $corridor->id }}">Trend</label>
                        <select id="trend-{{ $corridor->id }}" name="trend" required>
                          <option value="rising" @selected($corridor->trend === 'rising')>Rising</option>
                          <option value="steady" @selected($corridor->trend === 'steady')>Steady</option>
                          <option value="subsiding" @selected($corridor->trend === 'subsiding')>Subsiding</option>
                        </select>
                      </div>
                      <button type="submit" class="btn btn-primary">Publish</button>
                    </div>

                    <div>
                      <label for="adv-{{ $corridor->id }}">Advisory Note</label>
                      <input id="adv-{{ $corridor->id }}" name="advisory" type="text" value="{{ $corridor->advisory }}" maxlength="500">
                    </div>
                  </form>
                </td>
                <td style="font-family: var(--mono); font-size: 0.72rem; color: var(--ink-2);">
                  <div>{{ $corridor->updatedByUser?->name ?? 'System' }}</div>
                  <div>{{ $corridor->observed_at?->diffForHumans() ?? 'Just now' }}</div>
                </td>
              </tr>
            @endforeach
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-kicker">RECENT FIELD LOGS</div>
      <h2>Latest Flood Reports</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Corridor</th>
              <th>Reported Depth</th>
              <th>Trend</th>
              <th>Reporter</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            @foreach($recentReports as $report)
              <tr>
                <td><span class="badge">{{ $report->corridor?->node_code }}</span> {{ $report->corridor?->street }}</td>
                <td><strong>{{ $report->water_depth_cm }} cm</strong> ({{ $report->depth_label }})</td>
                <td>{{ ucfirst($report->trend) }}</td>
                <td>{{ $report->reporter?->name ?? 'System' }}</td>
                <td style="font-family: var(--mono); font-size: 0.74rem;">{{ $report->created_at->diffForHumans() }}</td>
              </tr>
            @endforeach
          </tbody>
        </table>
      </div>
    </section>
  </main>
@endsection
