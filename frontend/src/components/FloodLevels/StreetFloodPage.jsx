import { useEffect, useId, useMemo, useState } from 'react'
import RainCanvas from '../LandingPage/RainCanvas'
import VehicleIcon, { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import {
  STREET_FLOOD_DATA,
  cmToInches,
  enrichCorridorWithGeo,
  evaluatePassability,
} from './streetFloodData'
import { computeFloodAwareRoute } from './detourRouting'
import FloodMapPanel from './FloodMapPanel'
import LiveHydrologyPanel from './LiveHydrologyPanel'
import EmergencyDispatchPanel from './EmergencyDispatchPanel'
import CommuterAdvisoryPanel from './CommuterAdvisoryPanel'
import {
  t,
  translateDepthLabel,
  translatePassability,
  translateTrend,
} from '../../i18n/translations'
import './StreetFloodPage.css'

const DEFAULT_FLOOD_ROWS = STREET_FLOOD_DATA.map(enrichCorridorWithGeo)

function formatSyncTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Manila',
  })
}

const TREND_ICON = {
  rising: 'trendUp',
  steady: 'trendFlat',
  subsiding: 'trendDown',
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
  lang = 'en',
  onToggleLang,
  resolvedTheme = 'light',
  onToggleTheme,
  onOpenSos,
  isRainPaused,
  onToggleRain,
  isLiteMode = false,
  onToggleLiteMode,
  floodRows = DEFAULT_FLOOD_ROWS,
  dataSource = 'connecting',
  liveHydrology = null,
  isHydrologyLoading = false,
  isRefreshing = false,
  lastSyncedAt = null,
  onRefresh,
  onBack,
  headingRef,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [areaFilter, setAreaFilter] = useState('all')
  const [sortBy, setSortBy] = useState('depth-desc')
  const [viewMode, setViewMode] = useState('split')
  const [routePlan, setRoutePlan] = useState(null)
  const [focusedTarget, setFocusedTarget] = useState(null)
  const [commuterOverride, setCommuterOverride] = useState(null)

  const searchId = useId()
  const areaId = useId()
  const sortId = useId()
  const captionId = useId()

  useEffect(() => {
    if (!route) return undefined
    const controller = new AbortController()
    let active = true

    computeFloodAwareRoute({
      route,
      vehicle,
      floodRows,
      signal: controller.signal,
    })
      .then((plan) => {
        if (active) setRoutePlan(plan)
      })
      .catch(() => {
        if (active) setRoutePlan(null)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [route, vehicle, floodRows])

  const activeRoutePlan = route ? routePlan : null

  const handleRefresh = () => {
    onRefresh?.()
  }

  const areas = useMemo(() => {
    const unique = new Set(floodRows.map((item) => item.area))
    return Array.from(unique).sort()
  }, [floodRows])

  const evaluatedRows = useMemo(() => {
    return floodRows.map((row) => {
      const rawPass = evaluatePassability(row.waterDepthCm, vehicle.maxSafeCm)
      const localizedPass = translatePassability(
        lang,
        rawPass,
        row.waterDepthCm,
        vehicle.maxSafeCm
      )
      const onRoute =
        activeRoutePlan?.onRouteIds?.has(row.id) ||
        matchesRouteEndpoint(row, route)
      return {
        ...row,
        passability: localizedPass,
        onRoute,
      }
    })
  }, [floodRows, vehicle.maxSafeCm, route, lang, activeRoutePlan])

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

    return matching.toSorted((a, b) => {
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

  const handleFocusCoords = (lat, lng, idKey, role) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    setViewMode((prev) => (prev === 'list' ? 'split' : prev))
    setFocusedTarget({ lat, lng, role, key: `${idKey}-${Date.now()}` })
  }

  const handleFitRoute = () => {
    if (!activeRoutePlan?.originPt) return
    setViewMode((prev) => (prev === 'list' ? 'split' : prev))
    setFocusedTarget({
      lat: activeRoutePlan.originPt.lat,
      lng: activeRoutePlan.originPt.lng,
      role: 'fit',
      key: `fit-route-${Date.now()}`,
    })
  }

  const statusOptions = [
    { value: 'all', label: t(lang, 'filterAll') },
    { value: 'passable', label: t(lang, 'filterPassable') },
    { value: 'caution', label: t(lang, 'filterCaution') },
    { value: 'impassable', label: t(lang, 'filterImpassable') },
  ]

  const viewModes = [
    { value: 'split', label: t(lang, 'viewSplit'), icon: 'map' },
    { value: 'map', label: t(lang, 'viewMap'), icon: 'globe' },
    { value: 'list', label: t(lang, 'viewList'), icon: 'list' },
  ]

  const isEmergencyVehicle = vehicle.id === 'emergency-ambulance'
  const isCommuterVehicle = vehicle.category === 'Public Commuting Vehicles'
  const isCommuterOpen =
    commuterOverride?.vehicleId === vehicle.id
      ? commuterOverride.open
      : isCommuterVehicle

  const vehicleThresholdPct = Math.min(
    100,
    Math.round((vehicle.maxSafeCm / MAX_GAUGE_CM) * 100)
  )

  const syncClock = formatSyncTime(
    liveHydrology?.rainfall?.observedAt ||
      liveHydrology?.rivers?.observedAt ||
      lastSyncedAt
  )
  const isLiveSource =
    dataSource === 'pagasa-live' ||
    dataSource === 'live-api' ||
    dataSource === 'direct-open-meteo'
  const sourceBadgeClass = isLiveSource
    ? 'source-live'
    : dataSource === 'connecting'
      ? 'source-connecting'
      : 'source-fallback'
  const sourceBadgeText =
    dataSource === 'pagasa-live'
      ? t(lang, 'pagasaLiveBadge', { time: syncClock || 'Live' })
      : dataSource === 'live-api'
        ? t(lang, 'liveApiBadge', { time: syncClock || 'Live' })
        : dataSource === 'direct-open-meteo'
          ? t(lang, 'openMeteoBadge', { time: syncClock || 'Live' })
          : dataSource === 'connecting'
            ? t(lang, 'connectingApi')
            : t(lang, 'offlineSample')

  return (
    <div className="spatial-landing-root">
      {!isLiteMode && (
        <>
          {/* Layer 1: Whisper-Faint Technical Target Markers & Hairlines */}
          <div className="spatial-sky-backdrop" aria-hidden="true">
            <span className="fui-target-node node-top-left" />
            <span className="fui-target-node node-top-right" />
            <span className="fui-target-node node-bottom-right" />
            <span className="fui-hairline-crosshair" />
          </div>

          {/* Layer 2: 3D Perspective Coordinate Grid & Concentric Radar Arcs */}
          <div className="spatial-perspective-stage" aria-hidden="true">
            <div className="spatial-holo-grid">
              <div className="spatial-radar-ring ring-1" />
              <div className="spatial-radar-ring ring-2" />
              <div className="spatial-radar-ring ring-3" />
            </div>
          </div>

          {/* Layer 3: Subtle Atmospheric Rain & Surface Ripple Canvas */}
          <RainCanvas
            paused={isRainPaused}
            intensity={liveHydrology?.rainfall?.alertLevel || 'clear'}
          />
        </>
      )}

      {/* Layer 4: Minimalist Street Flood Levels Shell */}
      <div className="spatial-ui-shell">
        <a href="#main-content" className="skip-link visually-hidden">
          {t(lang, 'skipToMain')}
        </a>
        <header className="spatial-hud-topbar">
          <div className="hud-nav-cluster">
            <button
              type="button"
              className="hud-pill hud-back-btn"
              onClick={onBack}
            >
              <SpatialUiIcon name="arrowLeft" className="hud-pill-icon" />
              <span>{t(lang, 'changeVehicle')}</span>
            </button>

            <div className="hud-brand-pill">
              <span className="hud-pulse-dot" aria-hidden="true" />
              <span className="hud-brand-code">BAHA-NAV</span>
              <span className="hud-brand-divider" aria-hidden="true">
                /
              </span>
              <span className="hud-online-capsule">
                {t(lang, 'brandFloodStatus')}
              </span>
            </div>
          </div>

          <div className="hud-telemetry-pills">
            <div className="hud-pill hud-vehicle-pill">
              <VehicleIcon
                type={vehicle.iconType}
                className="hud-vehicle-svg"
              />
              <span>
                {vehicle.name} ·{' '}
                {t(lang, 'maxShort', { cm: vehicle.maxSafeCm })}
              </span>
            </div>

            {onToggleLang && (
              <button
                type="button"
                className="hud-pill hud-motion-btn"
                onClick={onToggleLang}
                aria-label="Toggle language between English and Filipino"
              >
                <SpatialUiIcon name="globe" className="hud-pill-icon" />
                <span>{lang === 'en' ? 'EN | FIL' : 'FIL | EN'}</span>
              </button>
            )}

            {onToggleTheme && (
              <button
                type="button"
                className="hud-pill hud-motion-btn"
                onClick={onToggleTheme}
                aria-pressed={resolvedTheme === 'dark'}
              >
                <SpatialUiIcon
                  name={resolvedTheme === 'dark' ? 'sun' : 'moon'}
                  className="hud-pill-icon"
                />
                <span>
                  {resolvedTheme === 'dark'
                    ? t(lang, 'dayLight')
                    : t(lang, 'nightStorm')}
                </span>
              </button>
            )}

            {onToggleLiteMode && (
              <button
                type="button"
                className={`hud-pill hud-motion-btn ${isLiteMode ? 'is-lite-active' : ''}`}
                onClick={onToggleLiteMode}
                aria-pressed={isLiteMode}
              >
                <SpatialUiIcon name="waves" className="hud-pill-icon" />
                <span>{isLiteMode ? t(lang, 'liteModeOn') : t(lang, 'liteModeOff')}</span>
              </button>
            )}

            {!isLiteMode && (
              <button
                type="button"
                className="hud-pill hud-motion-btn"
                onClick={onToggleRain}
              >
                <SpatialUiIcon
                  name={isRainPaused ? 'play' : 'pause'}
                  className="hud-pill-icon"
                />
                <span>
                  {isRainPaused ? t(lang, 'playRain') : t(lang, 'pauseRain')}
                </span>
              </button>
            )}

            {onOpenSos && (
              <button
                type="button"
                className="hud-pill hud-sos-btn"
                onClick={onOpenSos}
              >
                <SpatialUiIcon name="phone" className="hud-pill-icon" />
                <span>{t(lang, 'sosFullLabel')}</span>
              </button>
            )}
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flood-main-stage">
          <section className="flood-dashboard-panel">
            <span className="fui-bracket top-left" aria-hidden="true" />
            <span className="fui-bracket top-right" aria-hidden="true" />
            <span className="fui-bracket bottom-left" aria-hidden="true" />
            <span className="fui-bracket bottom-right" aria-hidden="true" />

            <div className="console-telemetry-strip">
              <span className="hero-spatial-badge">
                <SpatialUiIcon name="radar" className="badge-wave-icon" />
                <span>{t(lang, 'floodStripTitle')}</span>
              </span>
              <div className="telemetry-strip-actions">
                <span className={`telemetry-source-badge ${sourceBadgeClass}`}>
                  {sourceBadgeText}
                </span>
                <span className="telemetry-node-code">
                  {t(lang, 'corridorsCount', { count: floodRows.length })}
                </span>
                <button
                  type="button"
                  className="telemetry-refresh-btn"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  {isRefreshing ? t(lang, 'syncing') : t(lang, 'refresh')}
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
                    {t(lang, 'floodPageTitle')}
                  </h1>
                  <p className="flood-page-subtitle">
                    {t(lang, 'floodPageSub', {
                      name: vehicle.name,
                      clearance: vehicle.clearance,
                    })}
                  </p>
                </div>

                {/* Map + List Split View Switch */}
                <div
                  className="view-mode-switch"
                  role="group"
                  aria-label="Layout view mode"
                >
                  {viewModes.map((mode) => (
                    <button
                      key={mode.value}
                      type="button"
                      aria-pressed={viewMode === mode.value}
                      className={`view-mode-btn ${
                        viewMode === mode.value ? 'is-selected' : ''
                      }`}
                      onClick={() => setViewMode(mode.value)}
                    >
                      <SpatialUiIcon
                        name={mode.icon}
                        className="view-mode-icon"
                      />
                      <span>{mode.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Confirmed Visual A -> B Route Journey Card */}
              {route && (
                <div className="flood-route-banner">
                  <div className="route-journey-visual">
                    <div className="route-endpoint-card is-start">
                      <span className="route-pin-badge pin-start" aria-hidden="true">
                        A
                      </span>
                      <div className="route-endpoint-text">
                        <span className="route-endpoint-kicker">
                          {t(lang, 'startPinLabel')}
                        </span>
                        <strong className="route-endpoint-name">
                          {route.origin}
                        </strong>
                      </div>
                      {activeRoutePlan?.originPt && (
                        <button
                          type="button"
                          className="route-focus-btn"
                          onClick={() =>
                            handleFocusCoords(
                              activeRoutePlan.originPt.lat,
                              activeRoutePlan.originPt.lng,
                              'route-origin',
                              'origin'
                            )
                          }
                        >
                          {t(lang, 'focusStartPin')}
                        </button>
                      )}
                    </div>

                    <div className="route-journey-connector" aria-hidden="true">
                      <span className="route-connector-bar" />
                      {activeRoutePlan && (
                        <span className="route-connector-metric">
                          {activeRoutePlan.directKm} km · {activeRoutePlan.directEtaMins} min
                        </span>
                      )}
                      <span className="route-connector-bar" />
                    </div>

                    <div className="route-endpoint-card is-end">
                      <span className="route-pin-badge pin-end" aria-hidden="true">
                        B
                      </span>
                      <div className="route-endpoint-text">
                        <span className="route-endpoint-kicker">
                          {t(lang, 'endPinLabel')}
                        </span>
                        <strong className="route-endpoint-name">
                          {route.destination}
                        </strong>
                      </div>
                      {activeRoutePlan?.destPt && (
                        <button
                          type="button"
                          className="route-focus-btn"
                          onClick={() =>
                            handleFocusCoords(
                              activeRoutePlan.destPt.lat,
                              activeRoutePlan.destPt.lng,
                              'route-dest',
                              'dest'
                            )
                          }
                        >
                          {t(lang, 'focusEndPin')}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="route-banner-actions">
                    {activeRoutePlan?.originPt && activeRoutePlan?.destPt && (
                      <button
                        type="button"
                        className="route-focus-btn"
                        onClick={handleFitRoute}
                      >
                        {t(lang, 'fitRouteBtn')}
                      </button>
                    )}
                    {onOpenRouteDialog && (
                      <button
                        type="button"
                        className="route-edit-btn"
                        onClick={onOpenRouteDialog}
                      >
                        <SpatialUiIcon name="edit" className="route-bar-icon" />
                        <span>{t(lang, 'editRoute')}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Detour & Flood-Adjusted ETA Verdict Banner */}
              {activeRoutePlan && (
                <div
                  className={`detour-verdict-banner status-${activeRoutePlan.status}`}
                >
                  <div className="detour-verdict-main">
                    <div className="detour-kicker-row">
                      <SpatialUiIcon
                        name="route"
                        className="detour-verdict-icon"
                      />
                      <span className="detour-kicker">
                        {t(lang, 'detourHeader')}
                      </span>
                    </div>
                    <strong className="detour-headline">
                      {activeRoutePlan.status === 'blocked'
                        ? t(lang, 'detourStatusBlocked', {
                            cm: vehicle.maxSafeCm,
                          })
                        : activeRoutePlan.status === 'caution'
                          ? t(lang, 'detourStatusCaution')
                          : t(lang, 'detourStatusSafe', { name: vehicle.name })}
                    </strong>

                    {activeRoutePlan.bypass && (
                      <p className="detour-bypass-summary">
                        <strong>{t(lang, 'bypassSuggested')}</strong>{' '}
                        {activeRoutePlan.bypass.name} —{' '}
                        {activeRoutePlan.bypass.note}{' '}
                        <span className="detour-avoided">
                          (
                          {t(lang, 'avoidingStreets', {
                            streets:
                              activeRoutePlan.bypass.avoidedStreets.join(', '),
                          })}
                          )
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="detour-eta-chips">
                    <span className="detour-eta-chip">
                      {t(lang, 'directEta', {
                        mins: activeRoutePlan.directEtaMins,
                        km: activeRoutePlan.directKm,
                      })}
                    </span>
                    {activeRoutePlan.bypass && (
                      <span className="detour-eta-chip chip-bypass">
                        {t(lang, 'bypassEta', {
                          mins: activeRoutePlan.bypass.etaMins,
                          km: activeRoutePlan.bypass.totalKm,
                        })}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 4 Summary KPI Cards */}
              <div className="flood-kpi-grid">
                <div className="flood-kpi-card">
                  <span className="kpi-kicker">{t(lang, 'kpiVehicle')}</span>
                  <strong className="kpi-value kpi-vehicle-name">
                    {vehicle.name}
                  </strong>
                  <span className="kpi-meta">
                    {t(lang, 'kpiMaxSafe', {
                      cm: vehicle.maxSafeCm,
                      inches: cmToInches(vehicle.maxSafeCm),
                    })}
                  </span>
                </div>

                <div className="flood-kpi-card kpi-passable">
                  <span className="kpi-kicker">{t(lang, 'kpiPassable')}</span>
                  <strong className="kpi-value">{counts.passable}</strong>
                  <span className="kpi-meta">{t(lang, 'kpiPassableSub')}</span>
                </div>

                <div className="flood-kpi-card kpi-caution">
                  <span className="kpi-kicker">{t(lang, 'kpiCaution')}</span>
                  <strong className="kpi-value">{counts.caution}</strong>
                  <span className="kpi-meta">{t(lang, 'kpiCautionSub')}</span>
                </div>

                <div className="flood-kpi-card kpi-impassable">
                  <span className="kpi-kicker">
                    {t(lang, 'kpiImpassable')}
                  </span>
                  <strong className="kpi-value">{counts.impassable}</strong>
                  <span className="kpi-meta">
                    {t(lang, 'kpiImpassableSub', { cm: vehicle.maxSafeCm })}
                  </span>
                </div>
              </div>

              {/* Live Rainfall & Major River Basin Hydrology */}
              <LiveHydrologyPanel
                hydrology={liveHydrology}
                loading={isHydrologyLoading}
                lang={lang}
                onLocateBasin={(target) =>
                  handleFocusCoords(target.lat, target.lng, target.key)
                }
              />

              {/* Dedicated Emergency Ambulance Ingress Panel */}
              {isEmergencyVehicle && (
                <EmergencyDispatchPanel
                  floodRows={floodRows}
                  vehicle={vehicle}
                  lang={lang}
                  onLocateHospital={(target) =>
                    handleFocusCoords(target.lat, target.lng, target.key)
                  }
                />
              )}

              {/* Search, Status Filter, Area & Sort Toolbar */}
              <div className="flood-toolbar">
                <div className="toolbar-search-group">
                  <label htmlFor={searchId} className="toolbar-field-label">
                    {t(lang, 'searchStreet')}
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
                      placeholder={t(lang, 'searchPlaceholder')}
                    />
                  </div>
                </div>

                <div className="toolbar-filter-group">
                  <span className="toolbar-field-label">
                    {t(lang, 'passabilityLabel')}
                  </span>
                  <div
                    className="status-filter-pills"
                    role="group"
                    aria-label={t(lang, 'passabilityLabel')}
                  >
                    {statusOptions.map((opt) => (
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
                      {t(lang, 'areaLabel')}
                    </label>
                    <select
                      id={areaId}
                      className="toolbar-select"
                      value={areaFilter}
                      onChange={(e) => setAreaFilter(e.target.value)}
                    >
                      <option value="all">{t(lang, 'allAreas')}</option>
                      {areas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="toolbar-select-group">
                    <label htmlFor={sortId} className="toolbar-field-label">
                      {t(lang, 'sortLabel')}
                    </label>
                    <select
                      id={sortId}
                      className="toolbar-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    >
                      <option value="depth-desc">
                        {t(lang, 'sortDeepest')}
                      </option>
                      <option value="depth-asc">
                        {t(lang, 'sortShallowest')}
                      </option>
                      <option value="street-asc">{t(lang, 'sortAlpha')}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Interactive Map + Responsive Street Table */}
              <div className={`flood-split-layout mode-${viewMode}`}>
                {viewMode !== 'list' && (
                  <div className="flood-map-pane">
                    <FloodMapPanel
                      floodRows={filteredRows}
                      vehicle={vehicle}
                      route={route}
                      routePlan={activeRoutePlan}
                      hydrology={liveHydrology}
                      resolvedTheme={resolvedTheme}
                      lang={lang}
                      focusedTarget={focusedTarget}
                      isLiteMode={isLiteMode}
                    />
                  </div>
                )}

                {viewMode !== 'map' && (
                  <div className="flood-list-pane">
                    {filteredRows.length > 0 ? (
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby={captionId}
                        className="flood-table-wrapper"
                      >
                        <table
                          className="flood-table"
                          style={{
                            '--label-2': `"${t(lang, 'colWaterLevel')}"`,
                            '--label-3': `"${t(lang, 'colTrend')}"`,
                            '--label-4': `"${t(lang, 'colForVehicle', {
                              name: vehicle.name,
                            })}"`,
                            '--label-5': `"${t(lang, 'colAdvisory')}"`,
                          }}
                        >
                          <caption id={captionId} className="visually-hidden">
                            {t(lang, 'floodPageSub', {
                              name: vehicle.name,
                              clearance: vehicle.clearance,
                            })}
                          </caption>
                          <thead>
                            <tr>
                              <th scope="col">{t(lang, 'colStreet')}</th>
                              <th scope="col">{t(lang, 'colWaterLevel')}</th>
                              <th scope="col">{t(lang, 'colTrend')}</th>
                              <th scope="col">
                                {t(lang, 'colForVehicle', {
                                  name: vehicle.name,
                                })}
                              </th>
                              <th scope="col">{t(lang, 'colAdvisory')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredRows.map((row) => {
                              const depthPct = Math.min(
                                100,
                                Math.round((row.waterDepthCm / MAX_GAUGE_CM) * 100)
                              )
                              return (
                                <tr
                                  key={row.id}
                                  className={
                                    row.onRoute ? 'is-on-route-row' : ''
                                  }
                                >
                                  <th scope="row" className="street-row-header">
                                    <div className="street-title-line">
                                      <span className="street-node-code">
                                        {row.nodeCode}
                                      </span>
                                      <button
                                        type="button"
                                        className="street-locate-btn"
                                        onClick={() =>
                                          handleFocusCoords(
                                            row.lat,
                                            row.lng,
                                            row.id
                                          )
                                        }
                                        aria-label={t(lang, 'locateItemOnMap', {
                                          name: `${row.street}, ${row.area}`,
                                        })}
                                      >
                                        {row.street}
                                      </button>
                                      {row.onRoute && (
                                        <span className="on-route-pill">
                                          {t(lang, 'onRoute')}
                                        </span>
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
                                        {translateDepthLabel(
                                          lang,
                                          row.depthLabel
                                        )}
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
                                    <span
                                      className={`trend-pill trend-${row.trend}`}
                                    >
                                      <SpatialUiIcon
                                        name={TREND_ICON[row.trend] || 'trendFlat'}
                                        className="trend-icon"
                                      />
                                      <span>
                                        {translateTrend(lang, row.trend)}
                                      </span>
                                    </span>
                                  </td>

                                  <td className="passability-cell">
                                    <span
                                      className={`passability-badge status-${row.passability.status}`}
                                    >
                                      <SpatialUiIcon
                                        name={
                                          PASSABILITY_ICON[
                                            row.passability.status
                                          ]
                                        }
                                        className="passability-icon"
                                      />
                                      <span>{row.passability.label}</span>
                                    </span>
                                    <span className="passability-detail">
                                      {row.passability.detail}
                                    </span>
                                  </td>

                                  <td className="advisory-cell">
                                    <div className="advisory-meta-row">
                                      <span className="advisory-updated">
                                        {row.updatedAt}
                                      </span>
                                      {row.telemetrySource === 'field-verified' && (
                                        <span className="field-verified-pill">
                                          {t(lang, 'fieldVerifiedTag')}
                                        </span>
                                      )}
                                    </div>
                                    <p className="advisory-text">
                                      {row.advisory}
                                    </p>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="flood-empty-state">
                        <p>{t(lang, 'emptyMessage')}</p>
                        <button
                          type="button"
                          className="flood-reset-btn"
                          onClick={resetFilters}
                        >
                          {t(lang, 'resetFilters')}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* PUV & Stranded Commuter Advisories */}
              {!isCommuterVehicle && (
                <div className="commuter-toggle-bar">
                  <button
                    type="button"
                    className="commuter-toggle-btn"
                    aria-expanded={isCommuterOpen}
                    onClick={() =>
                      setCommuterOverride({
                        vehicleId: vehicle.id,
                        open: !isCommuterOpen,
                      })
                    }
                  >
                    <SpatialUiIcon name="train" className="subpanel-icon" />
                    <span>
                      {isCommuterOpen
                        ? t(lang, 'hideCommuterAdvisories')
                        : t(lang, 'showCommuterAdvisories')}
                    </span>
                  </button>
                </div>
              )}

              {isCommuterOpen && (
                <CommuterAdvisoryPanel
                  floodRows={floodRows}
                  vehicle={vehicle}
                  lang={lang}
                />
              )}
            </div>
          </section>
        </main>

        {/* Bottom Clear Visual Depth Reference Legend */}
        <footer className="spatial-hud-footer">
          <section
            className="footer-depth-legend footer-depth-cards"
            aria-label={t(lang, 'depthReference')}
          >
            <span className="legend-title">{t(lang, 'depthReference')}</span>
            <ul className="depth-swatch-list">
              <li className="depth-chip swatch-dry">
                <i aria-hidden="true" />
                <span>{t(lang, 'depthDryRef')}</span>
              </li>
              <li className="depth-chip swatch-gutter">
                <i aria-hidden="true" />
                <span>{t(lang, 'depthGutterRef')}</span>
              </li>
              <li className="depth-chip swatch-knee">
                <i aria-hidden="true" />
                <span>{t(lang, 'depthKneeRef')}</span>
              </li>
              <li className="depth-chip swatch-waist">
                <i aria-hidden="true" />
                <span>{t(lang, 'depthWaistRef')}</span>
              </li>
            </ul>
          </section>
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
