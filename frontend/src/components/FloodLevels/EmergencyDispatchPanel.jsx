import { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import { METRO_HOSPITALS, evaluateHospitalIngress } from './emergencyData'
import { t } from '../../i18n/translations'

export default function EmergencyDispatchPanel({
  floodRows,
  vehicle,
  lang = 'en',
  onLocateHospital,
}) {
  return (
    <section
      className="flood-subpanel emergency-dispatch-panel"
      aria-labelledby="emergency-dispatch-heading"
    >
      <div className="subpanel-header">
        <div>
          <span className="subpanel-kicker emergency-kicker">
            <SpatialUiIcon name="hospital" className="subpanel-icon" />
            <span>{t(lang, 'emergencyDispatchKicker')}</span>
          </span>
          <h2 id="emergency-dispatch-heading" className="subpanel-title">
            {t(lang, 'emergencyDispatchTitle')}
          </h2>
        </div>
      </div>

      <div className="hospital-cards-grid">
        {METRO_HOSPITALS.map((hospital) => {
          const ingress = evaluateHospitalIngress(
            hospital,
            floodRows,
            vehicle.maxSafeCm
          )
          const statusText =
            ingress.status === 'clear'
              ? t(lang, 'emergencyClear')
              : ingress.status === 'caution'
                ? t(lang, 'emergencyCaution')
                : t(lang, 'emergencyUseDry')

          return (
            <div key={hospital.id} className="hospital-card">
              <div className="hospital-card-top">
                <span className="hospital-area-tag">{hospital.area}</span>
                <span className={`hospital-ingress-pill ingress-${ingress.status}`}>
                  {statusText}
                </span>
              </div>

              <h3 className="hospital-name">{hospital.name}</h3>

              <p className="hospital-approach">
                <strong>{t(lang, 'dryApproachLabel')}</strong>{' '}
                {lang === 'fil' ? hospital.dryApproachFil : hospital.dryApproach}
              </p>

              <div className="hospital-card-actions">
                <a href={hospital.erTel} className="hospital-er-link">
                  <SpatialUiIcon name="phone" className="subpanel-icon" />
                  <span>
                    {t(lang, 'callEr')} · {hospital.erPhone}
                  </span>
                </a>

                <button
                  type="button"
                  className="hospital-locate-btn"
                  onClick={() =>
                    onLocateHospital({
                      lat: hospital.lat,
                      lng: hospital.lng,
                      key: hospital.id + Date.now(),
                    })
                  }
                >
                  <SpatialUiIcon name="mapPin" className="subpanel-icon" />
                  <span>{t(lang, 'locateOnMap')}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
