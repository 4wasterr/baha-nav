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

const RIVER_RISK_KEY = {
  normal: 'riverNormal',
  elevated: 'riverElevated',
  high: 'riverHigh',
}

export default function LiveHydrologyPanel({
  hydrology,
  loading = false,
  lang = 'en',
  onLocateBasin,
}) {
  const rainfall = hydrology?.rainfall
  const rivers = hydrology?.rivers
  const hasRainfall = rainfall?.source === 'live' && rainfall?.stations?.length > 0
  const hasRivers = rivers?.source === 'live' && rivers?.basins?.length > 0

  const alertTier = rainfall?.alertLevel || 'unknown'
  const viaLabel =
    hydrology?.via === 'laravel'
      ? t(lang, 'viaLaravelCache')
      : hydrology?.via === 'direct-open-meteo'
        ? t(lang, 'viaDirectApi')
        : null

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
                    mm:
                      rainfall.stations[0]?.next6hRainMm ??
                      Math.max(...rainfall.stations.map((s) => s.next6hRainMm)),
                    prob: rainfall.maxNext6hProb ?? 0,
                  })}
                </span>
              </div>

              <div className="rainfall-station-grid">
                {rainfall.stations.map((station) => (
                  <div key={station.id} className="rainfall-station-chip">
                    <span className="station-name">{station.name}</span>
                    <strong className="station-mm">
                      {station.precipitationMm} mm/h
                    </strong>
                    <span className="station-next">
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

        {/* Major River Basins Card */}
        <div className="hydrology-card river-summary-card">
          <div className="hydrology-card-top">
            <h3 className="hydrology-card-title">
              {t(lang, 'riverBasinsHeading')}
            </h3>
            <span className="hydrology-provider-tag">GloFAS v4</span>
          </div>

          {hasRivers ? (
            <div className="river-basin-list">
              {rivers.basins.map((basin) => (
                <div key={basin.id} className="river-basin-row">
                  <div className="river-basin-info">
                    <div className="river-basin-title-line">
                      <strong>{basin.name}</strong>
                      <span className={`river-risk-pill risk-${basin.riskLevel}`}>
                        {t(lang, RIVER_RISK_KEY[basin.riskLevel] || 'riverNormal')}
                      </span>
                    </div>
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
                  </div>

                  {onLocateBasin && (
                    <button
                      type="button"
                      className="hospital-locate-btn river-locate-btn"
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
              ))}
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
