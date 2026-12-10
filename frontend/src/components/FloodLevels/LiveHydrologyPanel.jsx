import { memo } from 'react'
import { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import { t, translateTrend } from '../../i18n/translations'

const RAIN_TIER_KEY = {
  clear: 'rainAlertClear',
  light: 'rainAlertLight',
  yellow: 'rainAlertYellow',
  orange: 'rainAlertOrange',
  red: 'rainAlertRed',
  unknown: 'rainAlertUnknown',
}

const RIVER_STATUS_KEY = {
  normal: 'riverStatusNormal',
  alert: 'riverStatusAlert',
  alarm: 'riverStatusAlarm',
  critical: 'riverStatusCritical',
}

const RIVER_RISK_KEY = {
  normal: 'riverNormal',
  elevated: 'riverElevated',
  high: 'riverHigh',
}

function formatObservedClock(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Manila',
  })
}

function LiveHydrologyPanel({
  hydrology,
  loading = false,
  lang = 'en',
  onLocateBasin,
}) {
  const rainfall = hydrology?.rainfall
  const rivers = hydrology?.rivers
  const hasRainfall = rainfall?.source === 'live' && rainfall?.stations?.length > 0
  const hasRivers = rivers?.source === 'live' && rivers?.basins?.length > 0
  const isWaterLevelMode = rivers?.telemetryType === 'water-level'

  const alertTier = rainfall?.alertLevel || 'unknown'
  const viaLabel =
    hydrology?.via === 'laravel'
      ? t(lang, 'viaLaravelCache')
      : hydrology?.via === 'direct-open-meteo'
        ? t(lang, 'viaDirectApi')
        : null

  const observedClock = formatObservedClock(
    rainfall?.observedAt || rivers?.observedAt || hydrology?.updatedAt
  )
  const maxNext6hRain =
    rainfall?.maxNext6hRainMm ??
    (hasRainfall
      ? Math.max(...rainfall.stations.map((s) => Number(s.next6hRainMm ?? 0)))
      : 0)
  const weatherSummary = rainfall?.weatherSummary

  return (
    <section
      className="flood-subpanel hydrology-panel"
      aria-labelledby="live-hydrology-heading"
    >
      <div className="subpanel-header hydrology-header">
        <div>
          <span className="subpanel-kicker">
            <SpatialUiIcon name="radar" className="subpanel-icon" />
            <span>{t(lang, 'hydrologyKicker')}</span>
          </span>
          <h2 id="live-hydrology-heading" className="subpanel-title">
            {t(lang, 'hydrologyTitle')}
          </h2>
        </div>

        <div className="hydrology-source-wrap">
          {observedClock && (
            <span className="hydrology-via-badge">
              {t(lang, 'observedAtLabel', { time: `${observedClock} PST` })}
            </span>
          )}
          {weatherSummary?.temperatureC != null && (
            <span className="hydrology-via-badge">
              {weatherSummary.temperatureC}°C · {weatherSummary.humidityPct ?? '--'}% RH ·{' '}
              {weatherSummary.windKmh ?? '--'} km/h
            </span>
          )}
          {loading && (
            <span className="hydrology-via-badge">{t(lang, 'hydrologyLoading')}</span>
          )}
          {!loading && viaLabel && (
            <span className="hydrology-via-badge is-live">{viaLabel}</span>
          )}
        </div>
      </div>

      <div className="hydrology-grid">
        {/* Rainfall Intensity Card */}
        <div className="hydrology-card rainfall-summary-card">
          <div className="hydrology-card-top">
            <h3 className="hydrology-card-title">{t(lang, 'rainfallHeading')}</h3>
            <span className={`rainfall-tier-pill tier-${alertTier}`}>
              {t(lang, RAIN_TIER_KEY[alertTier] || 'rainAlertUnknown')}
            </span>
          </div>

          {hasRainfall ? (
            <>
              <div className="rainfall-hero-metric">
                <strong>{rainfall.maxPrecipitationMm ?? 0} mm/h</strong>
                <span>
                  {t(lang, 'next6hRain', {
                    mm: maxNext6hRain,
                    prob: rainfall.maxNext6hProb ?? 0,
                  })}
                </span>
              </div>

              <div className="rainfall-station-grid">
                {rainfall.stations.map((station) => (
                  <div key={station.id} className="rainfall-station-chip">
                    <div className="station-chip-top">
                      <span className="station-name">{station.name}</span>
                      {station.gaugeName && (
                        <span className="station-gauge-tag">{station.gaugeName}</span>
                      )}
                    </div>
                    <strong className="station-mm">
                      {station.precipitationMm} mm/h
                    </strong>
                    <span className="station-next">
                      {station.observed3hMm != null
                        ? `3h: ${station.observed3hMm} mm · `
                        : ''}
                      6h: {station.next6hRainMm} mm ({station.next6hMaxProb}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="hydrology-fallback-note">
              {loading ? t(lang, 'hydrologyLoading') : t(lang, 'hydrologyUnavailable')}
            </p>
          )}
        </div>

        {/* Major River Water Levels / Basins Card */}
        <div className="hydrology-card river-summary-card">
          <div className="hydrology-card-top">
            <h3 className="hydrology-card-title">
              {t(
                lang,
                isWaterLevelMode ? 'riverBasinsHeading' : 'riverDischargeHeading'
              )}
            </h3>
            <span className="hydrology-provider-tag">
              {rivers?.provider || (isWaterLevelMode ? 'DOST-PAGASA / MMDA' : 'GloFAS v4')}
            </span>
          </div>

          {hasRivers ? (
            <div className="river-basin-list">
              {rivers.basins.map((basin) => {
                const statusKey = isWaterLevelMode
                  ? RIVER_STATUS_KEY[basin.status] || 'riverStatusNormal'
                  : RIVER_RISK_KEY[basin.riskLevel] || 'riverNormal'
                const deltaPrefix =
                  basin.delta1hM > 0 ? '+' : ''

                return (
                  <div key={basin.id} className="river-basin-row">
                    <div className="river-basin-info">
                      <div className="river-basin-title-line">
                        <strong>{basin.name}</strong>
                        <span
                          className={`river-risk-pill risk-${basin.riskLevel} status-${basin.status || basin.riskLevel}`}
                        >
                          {t(lang, statusKey)}
                        </span>
                        {basin.agency && (
                          <span className="hydrology-provider-tag">{basin.agency}</span>
                        )}
                      </div>
                      {isWaterLevelMode ? (
                        <div className="river-basin-metrics">
                          <span>
                            {t(lang, 'currentWaterLevel')}:{' '}
                            <strong>{Number(basin.waterLevelM).toFixed(2)} m</strong>
                          </span>
                          {basin.alertLevelM != null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {t(lang, 'waterThresholds', {
                                  alert: Number(basin.alertLevelM).toFixed(2),
                                  alarm: Number(basin.alarmLevelM ?? basin.alertLevelM).toFixed(2),
                                  crit: Number(basin.criticalLevelM ?? basin.alarmLevelM ?? basin.alertLevelM).toFixed(2),
                                })}
                              </span>
                            </>
                          )}
                          {basin.delta1hM != null && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                {t(lang, 'delta1hLabel', {
                                  delta: `${deltaPrefix}${Number(basin.delta1hM).toFixed(2)}`,
                                })}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{translateTrend(lang, basin.trend)}</span>
                        </div>
                      ) : (
                        <div className="river-basin-metrics">
                          <span>
                            {t(lang, 'currentDischarge')}:{' '}
                            <strong>{basin.currentM3s} m³/s</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t(lang, 'peak7dDischarge', { val: basin.peak7dM3s })}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{translateTrend(lang, basin.trend)}</span>
                        </div>
                      )}
                    </div>

                    {onLocateBasin && (
                      <button
                        type="button"
                        className="hospital-locate-btn river-locate-btn"
                        aria-label={t(lang, 'locateItemOnMap', { name: basin.name })}
                        onClick={() =>
                          onLocateBasin({
                            lat: basin.lat,
                            lng: basin.lng,
                            key: `${basin.id}-${Date.now()}`,
                          })
                        }
                      >
                        <SpatialUiIcon name="mapPin" className="subpanel-icon" />
                        <span>{t(lang, 'locateOnMap')}</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="hydrology-fallback-note">
              {loading ? t(lang, 'hydrologyLoading') : t(lang, 'hydrologyUnavailable')}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default memo(LiveHydrologyPanel)
