import { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import {
  PUV_TERMINALS,
  RESCUE_STAGING_POINTS,
  TRANSIT_LINES,
} from './commuterData'
import { evaluatePassability } from './streetFloodData'
import { t, translatePassability } from '../../i18n/translations'

export default function CommuterAdvisoryPanel({
  floodRows,
  vehicle,
  lang = 'en',
}) {
  const rowByCode = new Map(floodRows.map((r) => [r.nodeCode, r]))

  return (
    <section
      className="flood-subpanel commuter-advisory-panel"
      aria-labelledby="commuter-advisory-heading"
    >
      <div className="subpanel-header">
        <div>
          <span className="subpanel-kicker">
            <SpatialUiIcon name="train" className="subpanel-icon" />
            <span>{t(lang, 'commuterKicker')}</span>
          </span>
          <h2 id="commuter-advisory-heading" className="subpanel-title">
            {t(lang, 'commuterTitle')}
          </h2>
        </div>
      </div>

      <div className="commuter-columns">
        {/* Rail & EDSA Bus Carousel */}
        <div className="commuter-col-block">
          <h3 className="commuter-col-title">
            {t(lang, 'railCarouselHeading')}
          </h3>
          <div className="commuter-item-list">
            {TRANSIT_LINES.map((line) => (
              <div key={line.id} className="commuter-card">
                <div className="commuter-card-top">
                  <strong>{line.name}</strong>
                  <span className={`transit-pill status-${line.status}`}>
                    {line.status === 'normal'
                      ? t(lang, 'filterPassable')
                      : t(lang, 'filterCaution')}
                  </span>
                </div>
                <p className="commuter-card-note">
                  {lang === 'fil' ? line.noteFil : line.noteEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* PUV Terminals */}
        <div className="commuter-col-block">
          <h3 className="commuter-col-title">
            {t(lang, 'puvTerminalsHeading')}
          </h3>
          <div className="commuter-item-list">
            {PUV_TERMINALS.map((term) => {
              const linked = rowByCode.get(term.corridorCode)
              const rawPass = linked
                ? evaluatePassability(linked.waterDepthCm, vehicle.maxSafeCm)
                : { status: 'passable', label: 'Passable' }
              const pass = linked
                ? translatePassability(
                    lang,
                    rawPass,
                    linked.waterDepthCm,
                    vehicle.maxSafeCm
                  )
                : rawPass

              return (
                <div key={term.id} className="commuter-card">
                  <div className="commuter-card-top">
                    <strong>{term.name}</strong>
                    <span className={`transit-pill status-${rawPass.status}`}>
                      {pass.label}
                    </span>
                  </div>
                  <div className="commuter-modes">{term.modes}</div>
                  <p className="commuter-card-note">
                    {lang === 'fil' ? term.noteFil : term.noteEn}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Libreng Sakay & LGU Rescue Staging */}
        <div className="commuter-col-block">
          <h3 className="commuter-col-title">
            {t(lang, 'librengSakayHeading')}
          </h3>
          <div className="commuter-item-list">
            {RESCUE_STAGING_POINTS.map((point) => (
              <div key={point.id} className="commuter-card">
                <div className="commuter-card-top">
                  <strong>{point.title}</strong>
                  <span className="transit-pill status-normal">Active</span>
                </div>
                <div className="commuter-modes">{point.location}</div>
                <p className="commuter-card-note">
                  {lang === 'fil' ? point.scheduleFil : point.scheduleEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
