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
  const hasSignificantFlood = floodRows.some((r) => r.waterDepthCm >= 25)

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
            {TRANSIT_LINES.map((line) => {
              const linked = rowByCode.get(line.corridorCode)
              const isCaution =
                linked != null && linked.waterDepthCm >= line.cautionThresholdCm
              const note = isCaution
                ? lang === 'fil'
                  ? line.cautionNoteFil
                  : line.cautionNoteEn
                : lang === 'fil'
                  ? line.normalNoteFil
                  : line.normalNoteEn

              return (
                <div key={line.id} className="commuter-card">
                  <div className="commuter-card-top">
                    <strong>{line.name}</strong>
                    <span
                      className={`transit-pill status-${isCaution ? 'caution' : 'normal'}`}
                    >
                      {isCaution ? t(lang, 'filterCaution') : t(lang, 'filterPassable')}
                    </span>
                  </div>
                  <p className="commuter-card-note">{note}</p>
                </div>
              )
            })}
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
              const isFlooded = (linked?.waterDepthCm ?? 0) >= 20
              const note = isFlooded
                ? lang === 'fil'
                  ? term.floodNoteFil
                  : term.floodNoteEn
                : lang === 'fil'
                  ? term.dryNoteFil
                  : term.dryNoteEn

              return (
                <div key={term.id} className="commuter-card">
                  <div className="commuter-card-top">
                    <strong>{term.name}</strong>
                    <span className={`transit-pill status-${rawPass.status}`}>
                      {pass.label}
                    </span>
                  </div>
                  <div className="commuter-modes">{term.modes}</div>
                  <p className="commuter-card-note">{note}</p>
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
            {RESCUE_STAGING_POINTS.map((point) => {
              const schedule = hasSignificantFlood
                ? lang === 'fil'
                  ? point.activeScheduleFil
                  : point.activeScheduleEn
                : lang === 'fil'
                  ? point.standbyScheduleFil
                  : point.standbyScheduleEn

              return (
                <div key={point.id} className="commuter-card">
                  <div className="commuter-card-top">
                    <strong>{point.title}</strong>
                    <span
                      className={`transit-pill status-${hasSignificantFlood ? 'normal' : 'caution'}`}
                    >
                      {hasSignificantFlood
                        ? t(lang, 'rescueActive')
                        : t(lang, 'rescueStandby')}
                    </span>
                  </div>
                  <div className="commuter-modes">{point.location}</div>
                  <p className="commuter-card-note">{schedule}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
