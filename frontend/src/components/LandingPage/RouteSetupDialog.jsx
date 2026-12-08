import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { SpatialUiIcon } from './VehicleIcon'
import { STREET_FLOOD_DATA } from '../FloodLevels/streetFloodData'
import {
  reverseGeocodeCoords,
  searchPlacesMetroManila,
} from '../FloodLevels/detourRouting'
import {
  closeTopLayer,
  isPointerOutsideDialog,
  supportsTopLayerExit,
} from './dialogSupport'
import { t } from '../../i18n/translations'
import './RouteSetupDialog.css'

export default function RouteSetupDialog({
  isOpen,
  initialRoute = null,
  lang = 'en',
  onConfirmRoute,
  onClose,
}) {
  const [step, setStep] = useState('input')
  const [origin, setOrigin] = useState(initialRoute?.origin ?? '')
  const [originCoords, setOriginCoords] = useState(
    initialRoute?.originCoords ?? null
  )
  const [destination, setDestination] = useState(
    initialRoute?.destination ?? ''
  )
  const [destCoords, setDestCoords] = useState(
    initialRoute?.destinationCoords ?? null
  )
  const [originSuggestions, setOriginSuggestions] = useState([])
  const [destSuggestions, setDestSuggestions] = useState([])
  const [originTouched, setOriginTouched] = useState(false)
  const [destTouched, setDestTouched] = useState(false)
  const [originError, setOriginError] = useState('')
  const [destError, setDestError] = useState('')
  const [geoStatus, setGeoStatus] = useState('')
  const [isLocating, setIsLocating] = useState(false)

  const dialogRef = useRef(null)
  const originInputRef = useRef(null)
  const destInputRef = useRef(null)
  const confirmHeadingRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const initialRouteRef = useRef(initialRoute)
  const confirmedInSessionRef = useRef(false)
  const originTimerRef = useRef(null)
  const destTimerRef = useRef(null)

  const titleId = useId()
  const locationsListId = useId()
  const originId = useId()
  const originHintId = useId()
  const originErrorId = useId()
  const destId = useId()
  const destHintId = useId()
  const destErrorId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    initialRouteRef.current = initialRoute
  }, [initialRoute])

  const locationSuggestions = useMemo(() => {
    const items = STREET_FLOOD_DATA.map((row) => `${row.street}, ${row.area}`)
    return Array.from(new Set(items))
  }, [])

  // Sync open/close state with native modal top layer
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      confirmedInSessionRef.current = false
      dialog.removeAttribute('data-closing')
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      closeTopLayer(dialog)
    }
  }, [isOpen])

  // Move focus to the Step 2 heading when advancing to confirmation
  useEffect(() => {
    if (step === 'confirm') {
      confirmHeadingRef.current?.focus()
    }
  }, [step])

  // Wire native close/cancel events and Safari closedby="any" light-dismiss fallback
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.removeAttribute('data-closing')
      dialog.returnValue = ''
      setStep('input')
      setOriginTouched(false)
      setDestTouched(false)
      setOriginError('')
      setDestError('')
      setGeoStatus('')
      setOriginSuggestions([])
      setDestSuggestions([])
      if (!confirmedInSessionRef.current) {
        setOrigin(initialRouteRef.current?.origin ?? '')
        setOriginCoords(initialRouteRef.current?.originCoords ?? null)
        setDestination(initialRouteRef.current?.destination ?? '')
        setDestCoords(initialRouteRef.current?.destinationCoords ?? null)
      }
      onCloseRef.current?.()
    }

    const handleCancel = (event) => {
      if (!initialRouteRef.current) {
        event.preventDefault()
        return
      }
      if (!supportsTopLayerExit()) {
        event.preventDefault()
        closeTopLayer(dialog)
      }
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('cancel', handleCancel)

    let cleanupLightDismiss = null
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false
      const handlePointerDown = (event) => {
        pressedOutside = isPointerOutsideDialog(event, dialog)
      }
      const handlePointerUp = (event) => {
        if (
          initialRouteRef.current &&
          pressedOutside &&
          isPointerOutsideDialog(event, dialog)
        ) {
          closeTopLayer(dialog)
        }
        pressedOutside = false
      }
      dialog.addEventListener('pointerdown', handlePointerDown)
      dialog.addEventListener('pointerup', handlePointerUp)
      cleanupLightDismiss = () => {
        dialog.removeEventListener('pointerdown', handlePointerDown)
        dialog.removeEventListener('pointerup', handlePointerUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('cancel', handleCancel)
      cleanupLightDismiss?.()
      clearTimeout(originTimerRef.current)
      clearTimeout(destTimerRef.current)
    }
  }, [])

  const validateOrigin = (value) => {
    const trimmed = value.trim()
    if (!trimmed || trimmed.length < 2) {
      return lang === 'fil'
        ? 'Ilagay ang kasalukuyang lokasyon (hindi bababa sa 2 letra).'
        : 'Please enter your current location (at least 2 characters).'
    }
    return ''
  }

  const validateDestination = (value, currentOrigin) => {
    const trimmed = value.trim()
    if (!trimmed || trimmed.length < 2) {
      return lang === 'fil'
        ? 'Ilagay ang destinasyon (hindi bababa sa 2 letra).'
        : 'Please enter your destination (at least 2 characters).'
    }
    if (trimmed.toLowerCase() === currentOrigin.trim().toLowerCase()) {
      return lang === 'fil'
        ? 'Dapat iba ang destinasyon sa kasalukuyang lokasyon.'
        : 'Destination must be different from your current location.'
    }
    return ''
  }

  const handleOriginChange = (e) => {
    const val = e.target.value
    setOrigin(val)
    setOriginCoords(null)
    if (originError) {
      setOriginError(validateOrigin(val))
    }
    if (destError && destination.trim()) {
      setDestError(validateDestination(destination, val))
    }

    clearTimeout(originTimerRef.current)
    if (val.trim().length >= 2) {
      originTimerRef.current = setTimeout(async () => {
        const results = await searchPlacesMetroManila(val)
        setOriginSuggestions(results)
      }, 280)
    } else {
      setOriginSuggestions([])
    }
  }

  const handleDestinationChange = (e) => {
    const val = e.target.value
    setDestination(val)
    setDestCoords(null)
    if (destError) {
      setDestError(validateDestination(val, origin))
    }

    clearTimeout(destTimerRef.current)
    if (val.trim().length >= 2) {
      destTimerRef.current = setTimeout(async () => {
        const results = await searchPlacesMetroManila(val)
        setDestSuggestions(results)
      }, 280)
    } else {
      setDestSuggestions([])
    }
  }

  const handlePickOriginSuggestion = (item) => {
    setOrigin(item.label)
    setOriginCoords({ lat: item.lat, lng: item.lng })
    setOriginSuggestions([])
    setOriginError('')
  }

  const handlePickDestSuggestion = (item) => {
    setDestination(item.label)
    setDestCoords({ lat: item.lat, lng: item.lng })
    setDestSuggestions([])
    setDestError('')
  }

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus(
        lang === 'fil'
          ? 'Hindi suportado ang GPS dito. I-type ang lokasyon.'
          : 'GPS is not supported on this device. Please type your location.'
      )
      return
    }
    setIsLocating(true)
    setGeoStatus('')
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        const resolvedLabel = await reverseGeocodeCoords(lat, lng)
        setOrigin(resolvedLabel)
        setOriginCoords({ lat, lng })
        setOriginSuggestions([])
        setOriginTouched(true)
        setOriginError('')
        setIsLocating(false)
        setGeoStatus(
          `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`
        )
      },
      () => {
        setIsLocating(false)
        setGeoStatus(
          lang === 'fil'
            ? 'Walang pahintulot sa GPS. I-type ang kalye o landmark.'
            : 'Location permission unavailable. Type your street or landmark instead.'
        )
      },
      { enableHighAccuracy: false, timeout: 7000 }
    )
  }

  const handleReviewSubmit = (e) => {
    e.preventDefault()
    const nextOriginErr = validateOrigin(origin)
    const nextDestErr = validateDestination(destination, origin)

    setOriginTouched(true)
    setDestTouched(true)
    setOriginError(nextOriginErr)
    setDestError(nextDestErr)

    if (nextOriginErr) {
      originInputRef.current?.focus()
      return
    }
    if (nextDestErr) {
      destInputRef.current?.focus()
      return
    }

    setOriginSuggestions([])
    setDestSuggestions([])
    setStep('confirm')
  }

  const handleEditStep = () => {
    setStep('input')
    requestAnimationFrame(() => {
      originInputRef.current?.focus()
    })
  }

  const requestClose = () => {
    const dialog = dialogRef.current
    if (dialog) {
      closeTopLayer(dialog)
    }
  }

  const handleConfirmFinal = () => {
    confirmedInSessionRef.current = true
    onConfirmRoute?.({
      origin: origin.trim(),
      originCoords,
      destination: destination.trim(),
      destinationCoords: destCoords,
    })
    requestClose()
  }

  const isRequiredSetup = !initialRoute

  return (
    <dialog
      ref={dialogRef}
      closedby={isRequiredSetup ? 'none' : 'any'}
      aria-labelledby={titleId}
      className="spatial-dialog route-setup-dialog"
    >
      <div className="spatial-modal-window route-modal-window">
        <span className="fui-bracket top-left" aria-hidden="true" />
        <span className="fui-bracket top-right" aria-hidden="true" />
        <span className="fui-bracket bottom-left" aria-hidden="true" />
        <span className="fui-bracket bottom-right" aria-hidden="true" />

        <div className="spatial-modal-header">
          <div className="spatial-modal-title-group">
            <span className="spatial-modal-kicker">
              <span className="kicker-dot" aria-hidden="true" />
              {t(lang, 'routeSetupKicker')}
            </span>
            {step === 'input' ? (
              <>
                <h1 id={titleId} className="spatial-modal-title">
                  {t(lang, 'routeStep1Title')}
                </h1>
                <p className="spatial-modal-subtitle">
                  {t(lang, 'routeStep1Sub')}
                </p>
              </>
            ) : (
              <>
                <h1
                  id={titleId}
                  ref={confirmHeadingRef}
                  tabIndex={-1}
                  className="spatial-modal-title"
                >
                  {t(lang, 'routeStep2Title')}
                </h1>
                <p className="spatial-modal-subtitle">
                  {t(lang, 'routeStep2Sub')}
                </p>
              </>
            )}
          </div>

          {!isRequiredSetup && (
            <button
              type="button"
              className="spatial-modal-close"
              onClick={requestClose}
              aria-label="Close route setup"
            >
              <SpatialUiIcon name="close" className="modal-close-icon" />
            </button>
          )}
        </div>

        <nav aria-label="Route setup steps" className="route-progress-nav">
          <ol className="route-progress-list">
            <li
              className={`route-progress-item ${
                step === 'input' ? 'is-current' : 'is-complete'
              }`}
              aria-current={step === 'input' ? 'step' : undefined}
            >
              <span className="step-num">01</span>
              <span>{t(lang, 'stepEnterRoute')}</span>
            </li>
            <li
              className={`route-progress-item ${
                step === 'confirm' ? 'is-current' : ''
              }`}
              aria-current={step === 'confirm' ? 'step' : undefined}
            >
              <span className="step-num">02</span>
              <span>{t(lang, 'stepConfirmDest')}</span>
            </li>
          </ol>
        </nav>

        <datalist id={locationsListId}>
          {locationSuggestions.map((loc) => (
            <option key={loc} value={loc} />
          ))}
        </datalist>

        {step === 'input' ? (
          <form
            noValidate
            aria-labelledby={titleId}
            onSubmit={handleReviewSubmit}
            className="route-form"
          >
            <div className="route-form-group">
              <div className="route-label-row">
                <label htmlFor={originId} className="route-field-label">
                  {t(lang, 'currentLocationLabel')}{' '}
                  <span aria-hidden="true">*</span>
                </label>
                <button
                  type="button"
                  className="route-geo-btn"
                  onClick={handleUseGps}
                  disabled={isLocating}
                >
                  <SpatialUiIcon name="locate" className="route-geo-icon" />
                  <span>
                    {isLocating ? t(lang, 'locating') : t(lang, 'useGps')}
                  </span>
                </button>
              </div>
              <span id={originHintId} className="route-field-hint">
                {t(lang, 'originHint')}
              </span>
              <div className="route-input-wrap">
                <SpatialUiIcon name="locate" className="route-input-icon" />
                <input
                  ref={(el) => {
                    originInputRef.current = el
                    if (el) el.setAttribute('autofocus', '')
                  }}
                  id={originId}
                  name="origin"
                  type="text"
                  list={locationsListId}
                  required
                  minLength={2}
                  autoComplete="street-address"
                  enterKeyHint="next"
                  value={origin}
                  onChange={handleOriginChange}
                  onBlur={() => {
                    if (originTouched || origin.trim()) {
                      setOriginTouched(true)
                      setOriginError(validateOrigin(origin))
                    }
                  }}
                  aria-invalid={originError ? 'true' : 'false'}
                  aria-describedby={
                    originError
                      ? `${originHintId} ${originErrorId}`
                      : originHintId
                  }
                  placeholder={t(lang, 'originPlaceholder')}
                  className={`route-text-input ${
                    originError ? 'has-error' : ''
                  }`}
                />
              </div>
              {originSuggestions.length > 0 && (
                <div className="route-suggestions-box" role="list">
                  {originSuggestions.map((item) => (
                    <button
                      key={`${item.label}-${item.lat}`}
                      type="button"
                      className="route-suggestion-item"
                      onClick={() => handlePickOriginSuggestion(item)}
                    >
                      <span>{item.label}</span>
                      <span className="suggestion-source">{item.source}</span>
                    </button>
                  ))}
                </div>
              )}
              {geoStatus && (
                <p className="route-geo-status" role="status">
                  {geoStatus}
                </p>
              )}
              {originError && (
                <div id={originErrorId} className="route-error-msg">
                  <SpatialUiIcon name="alert" className="route-error-icon" />
                  <span>{originError}</span>
                </div>
              )}
            </div>

            <div className="route-form-group">
              <label htmlFor={destId} className="route-field-label">
                {t(lang, 'destinationLabel')} <span aria-hidden="true">*</span>
              </label>
              <span id={destHintId} className="route-field-hint">
                {t(lang, 'destHint')}
              </span>
              <div className="route-input-wrap">
                <SpatialUiIcon name="mapPin" className="route-input-icon" />
                <input
                  ref={destInputRef}
                  id={destId}
                  name="destination"
                  type="text"
                  list={locationsListId}
                  required
                  minLength={2}
                  autoComplete="street-address"
                  enterKeyHint="done"
                  value={destination}
                  onChange={handleDestinationChange}
                  onBlur={() => {
                    if (destTouched || destination.trim()) {
                      setDestTouched(true)
                      setDestError(validateDestination(destination, origin))
                    }
                  }}
                  aria-invalid={destError ? 'true' : 'false'}
                  aria-describedby={
                    destError ? `${destHintId} ${destErrorId}` : destHintId
                  }
                  placeholder={t(lang, 'destPlaceholder')}
                  className={`route-text-input ${destError ? 'has-error' : ''}`}
                />
              </div>
              {destSuggestions.length > 0 && (
                <div className="route-suggestions-box" role="list">
                  {destSuggestions.map((item) => (
                    <button
                      key={`${item.label}-${item.lat}`}
                      type="button"
                      className="route-suggestion-item"
                      onClick={() => handlePickDestSuggestion(item)}
                    >
                      <span>{item.label}</span>
                      <span className="suggestion-source">{item.source}</span>
                    </button>
                  ))}
                </div>
              )}
              {destError && (
                <div id={destErrorId} className="route-error-msg">
                  <SpatialUiIcon name="alert" className="route-error-icon" />
                  <span>{destError}</span>
                </div>
              )}
            </div>

            <div className="spatial-modal-footer route-modal-footer">
              {!isRequiredSetup && (
                <button
                  type="button"
                  className="spatial-btn-secondary"
                  onClick={requestClose}
                >
                  {t(lang, 'cancel')}
                </button>
              )}
              <button type="submit" className="spatial-btn-confirm">
                {t(lang, 'reviewDest')}
              </button>
            </div>
          </form>
        ) : (
          <div className="route-confirm-stage">
            <div className="route-confirm-card">
              <div className="route-confirm-stop">
                <div className="stop-marker-col" aria-hidden="true">
                  <span className="stop-icon-box">
                    <SpatialUiIcon name="locate" className="stop-svg-icon" />
                  </span>
                  <span className="stop-connector-line" />
                </div>
                <div className="stop-details">
                  <span className="stop-kicker">
                    {t(lang, 'confirmFromLabel')}
                  </span>
                  <strong className="stop-value">{origin.trim()}</strong>
                </div>
              </div>

              <div className="route-confirm-stop is-destination">
                <div className="stop-marker-col" aria-hidden="true">
                  <span className="stop-icon-box is-pin">
                    <SpatialUiIcon name="mapPin" className="stop-svg-icon" />
                  </span>
                </div>
                <div className="stop-details">
                  <span className="stop-kicker">
                    {t(lang, 'confirmToLabel')}
                  </span>
                  <strong className="stop-value">{destination.trim()}</strong>
                </div>
              </div>
            </div>

            <p className="route-confirm-question">
              {t(lang, 'confirmQuestion')}
            </p>

            <div className="spatial-modal-footer route-modal-footer">
              <button
                type="button"
                className="spatial-btn-secondary"
                onClick={handleEditStep}
              >
                {t(lang, 'editLocation')}
              </button>
              <button
                type="button"
                className="spatial-btn-confirm"
                onClick={handleConfirmFinal}
              >
                {t(lang, 'confirmProceedVehicles')}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
