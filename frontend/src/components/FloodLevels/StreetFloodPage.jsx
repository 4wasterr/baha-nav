import { useEffect, useId, useMemo, useState } from 'react'
import RainCanvas from '../LandingPage/RainCanvas'
import VehicleIcon, { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import {
  STREET_FLOOD_DATA,
  cmToInches,
  evaluatePassability,
} from './streetFloodData'
import './StreetFloodPage.css'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'passable', label: 'Passable' },
  { value: 'caution', label: 'Caution' },
  { value: 'impassable', label: 'Impassable' },
]

const TREND_META = {
  rising: { icon: 'trendUp', label: 'Rising' },
  steady: { icon: 'trendFlat', label: 'Steady' },
  subsiding: { icon: 'trendDown', label: 'Subsiding' },
}

const PASSABILITY_ICON = {
  passable: 'check',
  caution: 'alert',
  impassable: 'close',
}

const MAX_GAUGE_CM = 80

function matchesRouteEndpoint(row, route) {
  if (!route) return false
  const haystack = `${route.origin} ${route.destination}`.toLowerCase()
  const streetLower = row.street.toLowerCase()
  const areaLower = row.area.toLowerCase()
  return haystack.includes(streetLower) || haystack.includes(areaLower)
}

export default function StreetFloodPage({
  vehicle,
  route = null,
  onOpenRouteDialog,
  isRainPaused,
  onToggleRain,
  onBack,
  headingRef,
}) {
  const [floodRows, setFloodRows] = useState(STREET_FLOOD_DATA)
  const [dataSource, setDataSource] = useState('connecting')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [areaFilter, setAreaFilter] = useState('all')
  const [sortBy, setSortBy] = useState('depth-desc')
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 })
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  const searchId = useId()
  const areaId = useId()
  const sortId = useId()
  const captionId = useId()

  useEffect(() => {
    const controller = new AbortController()
    const baseUrl = import.meta.env.VITE_API_BASE_URL || ''

    fetch(`${baseUrl}/api/flood-levels`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((payload) => {
        if (Array.isArray(payload?.data) && payload.data.length > 0) {
          setFloodRows(payload.data)
          setDataSource('live')
        } else {
          setDataSource('fallback')
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setDataSource('fallback')
        }
      })

    return () => controller.abort()
  }, [])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
    try {
      const res = await fetch(`${baseUrl}/api/flood-levels`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const payload = await res.json()
      if (Array.isArray(payload?.data) && payload.data.length > 0) {
        setFloodRows(payload.data)
        setDataSource('live')
      }
    } catch {
      setDataSource('fallback')
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionChange = (event) => {
      setPrefersReducedMotion(event.matches)
      if (event.matches) {
        setMouseOffset({ x: 0, y: 0 })
      }
    }
    motionQuery.addEventListener('change', handleMotionChange)
    return () => motionQuery.removeEventListener('change', handleMotionChange)
  }, [])

  const isMotionDisabled =
    isRainPaused ||
    prefersReducedMotion ||
    (typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches)

  const effectiveOffset = isMotionDisabled ? { x: 0, y: 0 } : mouseOffset

  const handleMouseMove = (e) => {
    if (isMotionDisabled) return
    const x = (e.clientX / window.innerWidth - 0.5) * 2
    const y = (e.clientY / window.innerHeight - 0.5) * 2
    setMouseOffset({ x, y })
  }

  const areas = useMemo(() => {
    const unique = new Set(floodRows.map((item) => item.area))
    return Array.from(unique).sort()
  }, [floodRows])

  const evaluatedRows = useMemo(() => {
    return floodRows.map((row) => ({
      ...row,
      passability: evaluatePassability(row.waterDepthCm, vehicle.maxSafeCm),
      onRoute: matchesRouteEndpoint(row, route),
    }))
  }, [floodRows, vehicle.maxSafeCm, route])

  const counts = useMemo(() => {
    return evaluatedRows.reduce(
      (acc, row) => {
        acc[row.passability.status] += 1
        return acc
      },
      { passable: 0, caution: 0, impassable: 0 }
    )
  }, [evaluatedRows])

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const matching = evaluatedRows.filter((row) => {
      if (statusFilter !== 'all' && row.passability.status !== statusFilter) {
        return false
      }
      if (areaFilter !== 'all' && row.area !== areaFilter) {
        return false
      }
      if (!query) return true
      return (
        row.street.toLowerCase().includes(query) ||
        row.segment.toLowerCase().includes(query) ||
        row.area.toLowerCase().includes(query) ||
        row.nodeCode.toLowerCase().includes(query) ||
        row.advisory.toLowerCase().includes(query)
      )
    })

    return [...matching].sort((a, b) => {
      if (sortBy === 'depth-desc') return b.waterDepthCm - a.waterDepthCm
      if (sortBy === 'depth-asc') return a.waterDepthCm - b.waterDepthCm
      return a.street.localeCompare(b.street)
    })
  }, [evaluatedRows, searchQuery, statusFilter, areaFilter, sortBy])

  const resetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setAreaFilter('all')
    setSortBy('depth-desc')
  }

  const vehicleThresholdPct = Math.min(
    100,
    Math.round((vehicle.maxSafeCm / MAX_GAUGE_CM) * 100)
  )

  return (
    <div
      className="spatial-landing-root"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setMouseOffset({ x: 0, y: 0 })}
    >
      {/* Layer 1: Whisper-Faint Technical Target Markers & Hairlines */}
      <div className="spatial-sky-backdrop" aria-hidden="true">
        <span className="fui-target-node node-top-left" />
        <span className="fui-target-node node-top-right" />
        <span className="fui-target-node node-bottom-right" />
        <span className="fui-hairline-crosshair" />
      </div>

      {/* Layer 2: 3D Perspective Coordinate Grid & Concentric Radar Arcs */}
      <div className="spatial-perspective-stage" aria-hidden="true">
        <div
          className="spatial-holo-grid"
          style={{
            transform: `rotateX(68deg) translate3d(${effectiveOffset.x * -10}px, 0, 0)`,
          }}
        >
          <div className="spatial-radar-ring ring-1" />
          <div className="spatial-radar-ring ring-2" />
          <div className="spatial-radar-ring ring-3" />
        </div>
      </div>

      {/* Layer 3: Subtle Atmospheric Rain & Surface Ripple Canvas */}
      <RainCanvas mouseOffset={effectiveOffset} paused={isRainPaused} />

      {/* Layer 4: Minimalist Street Flood Levels Shell */}
      <div className="spatial-ui-shell">
        <header className="spatial-hud-topbar">
          <div className="hud-nav-cluster">
            <button
              type="button"
              className="hud-pill hud-back-btn"
              onClick={onBack}
            >
              <SpatialUiIcon name="arrowLeft" className="hud-pill-icon" />
              <span>Change Vehicle</span>
            </button>

            <div className="hud-brand-pill">
              <span className="hud-pulse-dot" aria-hidden="true" />
              <span className="hud-brand-code">BAHA-NAV</span>
              <span className="hud-brand-divider" aria-hidden="true">
                /
              </span>
              <span className="hud-online-capsule">02 · Street Levels</span>
            </div>
          </div>

          <div className="hud-telemetry-pills">
            <div className="hud-pill hud-vehicle-pill">
              <VehicleIcon
                type={vehicle.iconType}
                className="hud-vehicle-svg"
              />
              <span>
                {vehicle.name} · Max {vehicle.maxSafeCm} cm
              </span>
            </div>

            <button
              type="button"
              className="hud-pill hud-motion-btn"
              onClick={onToggleRain}
            >
              <SpatialUiIcon
                name={isRainPaused ? 'play' : 'pause'}
                className="hud-pill-icon"
              />
              <span>{isRainPaused ? 'Play Rain' : 'Pause Rain'}</span>
            </button>
          </div>
        </header>

        <main className="flood-main-stage">
          <section className="flood-dashboard-panel">
            <span className="fui-bracket top-left" aria-hidden="true" />
            <span className="fui-bracket top-right" aria-hidden="true" />
            <span className="fui-bracket bottom-left" aria-hidden="true" />
            <span className="fui-bracket bottom-right" aria-hidden="true" />

            <div className="console-telemetry-strip">
              <span className="hero-spatial-badge">
                <SpatialUiIcon name="radar" className="badge-wave-icon" />
                <span>LIVE STREET WATER LEVELS · VEHICLE CALIBRATED</span>
              </span>
              <div className="telemetry-strip-actions">
                <span className={`telemetry-source-badge source-${dataSource}`}>
                  {dataSource === 'live'
                    ? 'Live API'
                    : dataSource === 'connecting'
                      ? 'Connecting…'
                      : 'Offline · Sample Data'}
                </span>
                <span className="telemetry-node-code">
                  {floodRows.length} CORRIDORS
                </span>
                <button
                  type="button"
                  className="telemetry-refresh-btn"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  {isRefreshing ? 'Syncing…' : 'Refresh'}
                </button>
              </div>
            </div>

            <div className="flood-dashboard-body">
              <div className="flood-heading-row">
                <div>
                  <h1
                    ref={headingRef}
                    tabIndex={-1}
                    className="flood-page-title"
                  >
                    Current Street Flood Levels
                  </h1>
                  <p className="flood-page-subtitle">
                    Live street water depth and passability calibrated for{' '}
                    <strong>{vehicle.name}</strong> ({vehicle.clearance}).
                  </p>
                </div>
              </div>

              {/* Confirmed Route Banner */}
              {route && (
                <div className="flood-route-banner">
                  <div className="flood-route-info">
                    <span className="flood-route-kicker">Route</span>
                    <span className="flood-route-path">
                      <SpatialUiIcon
                        name="locate"
                        className="route-bar-icon"
                      />
                      <strong>{route.origin}</strong>
                      <SpatialUiIcon
                        name="arrowRight"
                        className="route-bar-icon"
                      />
                      <SpatialUiIcon
                        name="mapPin"
                        className="route-bar-icon"
                      />
                      <strong>{route.destination}</strong>
                    </span>
                  </div>

                  {onOpenRouteDialog && (
                    <button
                      type="button"
                      className="route-edit-btn"
                      onClick={onOpenRouteDialog}
                    >
                      <SpatialUiIcon name="edit" className="route-bar-icon" />
                      <span>Edit Route</span>
                    </button>
                  )}
                </div>
              )}

              {/* 4 Summary KPI Cards */}
              <div className="flood-kpi-grid">
                <div className="flood-kpi-card">
                  <span className="kpi-kicker">01 · Active Vehicle</span>
                  <strong className="kpi-value kpi-vehicle-name">
                    {vehicle.name}
                  </strong>
                  <span className="kpi-meta">
                    Max Safe: {vehicle.maxSafeCm} cm (
                    {cmToInches(vehicle.maxSafeCm)}&quot;)
                  </span>
                </div>

                <div className="flood-kpi-card kpi-passable">
                  <span className="kpi-kicker">02 · Passable</span>
                  <strong className="kpi-value">{counts.passable}</strong>
                  <span className="kpi-meta">Streets within safe clearance</span>
                </div>

                <div className="flood-kpi-card kpi-caution">
                  <span className="kpi-kicker">03 · Caution</span>
                  <strong className="kpi-value">{counts.caution}</strong>
                  <span className="kpi-meta">Streets near clearance limit</span>
                </div>

                <div className="flood-kpi-card kpi-impassable">
                  <span className="kpi-kicker">04 · Impassable</span>
                  <strong className="kpi-value">{counts.impassable}</strong>
                  <span className="kpi-meta">
                    Exceeds {vehicle.maxSafeCm} cm limit
                  </span>
                </div>
              </div>

              {/* Search, Status Filter, Area & Sort Toolbar */}
              <div className="flood-toolbar">
                <div className="toolbar-search-group">
                  <label htmlFor={searchId} className="toolbar-field-label">
                    Search Street
                  </label>
                  <div className="toolbar-search-input-wrap">
                    <SpatialUiIcon
                      name="search"
                      className="toolbar-search-icon"
                    />
                    <input
                      id={searchId}
                      type="search"
                      className="toolbar-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search street, district, or landmark..."
                    />
                  </div>
                </div>

                <div className="toolbar-filter-group">
                  <span className="toolbar-field-label">Passability</span>
                  <div
                    className="status-filter-pills"
                    role="group"
                    aria-label="Filter by passability status"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={statusFilter === opt.value}
                        className={`status-filter-btn ${
                          statusFilter === opt.value ? 'is-selected' : ''
                        }`}
                        onClick={() => setStatusFilter(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="toolbar-select-pair">
                  <div className="toolbar-select-group">
                    <label htmlFor={areaId} className="toolbar-field-label">
                      Area
                    </label>
                    <select
                      id={areaId}
                      className="toolbar-select"
                      value={areaFilter}
                      onChange={(e) => setAreaFilter(e.target.value)}
                    >
                      <option value="all">All Areas</option>
                      {areas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="toolbar-select-group">
                    <label htmlFor={sortId} className="toolbar-field-label">
                      Sort
                    </label>
                    <select
                      id={sortId}
                      className="toolbar-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="depth-desc">Deepest First</option>
                      <option value="depth-asc">Shallowest First</option>
                      <option value="street-asc">Street A–Z</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Responsive Semantic Data Table */}
              {filteredRows.length > 0 ? (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby={captionId}
                  className="flood-table-wrapper"
                >
                  <table
                    className="flood-table"
                    style={{ '--label-4': `"For ${vehicle.name}"` }}
                  >
                    <caption id={captionId} className="visually-hidden">
                      Current street water levels calibrated for {vehicle.name}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Street / Corridor</th>
                        <th scope="col">Water Level</th>
                        <th scope="col">Trend</th>
                        <th scope="col">For {vehicle.name}</th>
                        <th scope="col">Advisory</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map((row) => {
                        const trendMeta = TREND_META[row.trend]
                        const depthPct = Math.min(
                          100,
                          Math.round((row.waterDepthCm / MAX_GAUGE_CM) * 100)
                        )
                        return (
                          <tr
                            key={row.id}
                            className={row.onRoute ? 'is-on-route-row' : ''}
                          >
                            <th scope="row" className="street-row-header">
                              <div className="street-title-line">
                                <span className="street-node-code">
                                  {row.nodeCode}
                                </span>
                                <span className="street-name">{row.street}</span>
                                {row.onRoute && (
                                  <span className="on-route-pill">On Route</span>
                                )}
                              </div>
                              <div className="street-meta-line">
                                <span>{row.segment}</span>
                                <span aria-hidden="true">·</span>
                                <span>{row.area}</span>
                              </div>
                            </th>

                            <td className="water-level-cell">
                              <div className="water-depth-readout">
                                <strong className="depth-cm">
                                  {row.waterDepthCm} cm
                                </strong>
                                <span className="depth-inches">
                                  ({cmToInches(row.waterDepthCm)}&quot;)
                                </span>
                                <span className="depth-tier-tag">
                                  {row.depthLabel}
                                </span>
                              </div>
                              <div
                                className="water-gauge-track"
                                aria-hidden="true"
                              >
                                <div
                                  className={`water-gauge-fill status-${row.passability.status}`}
                                  style={{ inlineSize: `${depthPct}%` }}
                                />
                                <span
                                  className="water-gauge-limit-tick"
                                  style={{
                                    insetInlineStart: `${vehicleThresholdPct}%`,
                                  }}
                                />
                              </div>
                            </td>

                            <td className="trend-cell">
                              <span className={`trend-pill trend-${row.trend}`}>
                                <SpatialUiIcon
                                  name={trendMeta.icon}
                                  className="trend-icon"
                                />
                                <span>{trendMeta.label}</span>
                              </span>
                            </td>

                            <td className="passability-cell">
                              <span
                                className={`passability-badge status-${row.passability.status}`}
                              >
                                <SpatialUiIcon
                                  name={PASSABILITY_ICON[row.passability.status]}
                                  className="passability-icon"
                                />
                                <span>{row.passability.label}</span>
                              </span>
                              <span className="passability-detail">
                                {row.passability.detail}
                              </span>
                            </td>

                            <td className="advisory-cell">
                              <span className="advisory-updated">
                                {row.updatedAt}
                              </span>
                              <p className="advisory-text">{row.advisory}</p>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flood-empty-state">
                  <p>
                    No monitored streets match your current search or filter
                    criteria.
                  </p>
                  <button
                    type="button"
                    className="flood-reset-btn"
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Bottom Minimalist Depth Reference Legend */}
        <footer className="spatial-hud-footer">
          <div className="footer-depth-legend">
            <span className="legend-title">Depth Reference</span>
            <span className="depth-chip">0 cm Dry</span>
            <span className="depth-chip">10–20 cm Gutter</span>
            <span className="depth-chip">25–45 cm Half-Tire / Knee</span>
            <span className="depth-chip">50–70+ cm Waist</span>
          </div>
        </footer>
      </div>

      {/* Polite live region for filter count announcements */}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        Showing {filteredRows.length} of {floodRows.length} monitored streets
        for {vehicle.name}.
      </div>
    </div>
  )
}
