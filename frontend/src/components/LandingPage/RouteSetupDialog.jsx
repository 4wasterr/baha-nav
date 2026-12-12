import { Suspense, lazy, useEffect, useId, useRef, useState } from 'react'
import { SpatialUiIcon } from './VehicleIcon'
import {
  resolvePickedPlaceCoords,
  reverseGeocodeCoords,
  searchPlacesMetroManila,
} from '../FloodLevels/detourRouting'
import { acquireAccuratePosition } from '../../utils/geolocation'
import {
  closeTopLayer,
  isPointerOutsideDialog,
  supportsTopLayerExit,
} from './dialogSupport'
import { t } from '../../i18n/translations'
import './RouteSetupDialog.css'

const RouteMapPicker = lazy(() => import('./RouteMapPicker'))

export default function RouteSetupDialog({
  isOpen,
  initialRoute = null,
  lang = 'en',
  resolvedTheme = 'light',
  isLiteMode = false,
  onConfirmRoute,
  onClose,
}) {
  const [step, setStep] = useState('input')
  const [origin, setOrigin] = useState(initialRoute?.origin ?? '')
  const [originCoords, setOriginCoords] = useState(
    initialRoute?.originCoords ?? null
  )
  const [originAccuracyM, setOriginAccuracyM] = useState(null)
  const [originIsCoarse, setOriginIsCoarse] = useState(false)
  const [destination, setDestination] = useState(
    initialRoute?.destination ?? ''
  )
  const [destCoords, setDestCoords] = useState(
    initialRoute?.destinationCoords ?? null
  )
  const [originSuggestions, setOriginSuggestions] = useState([])
  const [destSuggestions, setDestSuggestions] = useState([])
  const [activeOriginIdx, setActiveOriginIdx] = useState(-1)
  const [activeDestIdx, setActiveDestIdx] = useState(-1)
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
  const originSearchAbortRef = useRef(null)
  const destSearchAbortRef = useRef(null)
  const geoAbortRef = useRef(null)

  const titleId = useId()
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
      geoAbortRef.current?.abort()
      originSearchAbortRef.current?.abort()
      destSearchAbortRef.current?.abort()
      setIsLocating(false)
      setStep('input')
      setOriginTouched(false)
      setDestTouched(false)
      setOriginError('')
      setDestError('')
      setGeoStatus('')
      setOriginAccuracyM(null)
      setOriginIsCoarse(false)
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
      originSearchAbortRef.current?.abort()
      destSearchAbortRef.current?.abort()
      geoAbortRef.current?.abort()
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
    setOriginAccuracyM(null)
    setOriginIsCoarse(false)
    setGeoStatus('')
    setActiveOriginIdx(-1)
    if (originError) {
      setOriginError(validateOrigin(val))
    }
    if (destError && destination.trim()) {
      setDestError(validateDestination(destination, val))
    }

    clearTimeout(originTimerRef.current)
    originSearchAbortRef.current?.abort()
    if (val.trim().length >= 2) {
      originTimerRef.current = setTimeout(async () => {
        const controller = new AbortController()
        originSearchAbortRef.current = controller
        const results = await searchPlacesMetroManila(val, controller.signal, {
          biasCoords: destCoords,
          limit: 5,
        })
        if (!controller.signal.aborted) {
          setOriginSuggestions(results.slice(0, 5))
          setActiveOriginIdx(-1)
        }
      }, 220)
    } else {
      setOriginSuggestions([])
    }
  }

  const handleDestinationChange = (e) => {
    const val = e.target.value
    setDestination(val)
    setDestCoords(null)
    setActiveDestIdx(-1)
    if (destError) {
      setDestError(validateDestination(val, origin))
    }

    clearTimeout(destTimerRef.current)
    destSearchAbortRef.current?.abort()
    if (val.trim().length >= 2) {
      destTimerRef.current = setTimeout(async () => {
        const controller = new AbortController()
        destSearchAbortRef.current = controller
        const results = await searchPlacesMetroManila(val, controller.signal, {
          biasCoords: originCoords,
          limit: 5,
        })
        if (!controller.signal.aborted) {
          setDestSuggestions(results.slice(0, 5))
          setActiveDestIdx(-1)
        }
      }, 220)
    } else {
      setDestSuggestions([])
    }
  }

  const handlePickOriginSuggestion = async (item) => {
    setOrigin(item.label)
    setOriginSuggestions([])
    setActiveOriginIdx(-1)
    setOriginAccuracyM(null)
    setOriginIsCoarse(false)
    setOriginError('')

    const resolved = await resolvePickedPlaceCoords(item)
    if (resolved) {
      setOriginCoords({ lat: resolved.lat, lng: resolved.lng })
      setGeoStatus(
        `Pinned: ${resolved.lat.toFixed(5)}, ${resolved.lng.toFixed(5)}`
      )
    }
  }

  const handlePickDestSuggestion = async (item) => {
    setDestination(item.label)
    setDestSuggestions([])
    setActiveDestIdx(-1)
    setDestError('')

    const resolved = await resolvePickedPlaceCoords(item)
    if (resolved) {
      setDestCoords({ lat: resolved.lat, lng: resolved.lng })
    }
  }

  const formatSourceLabel = (source) => {
    if (source === 'google') return 'Google'
    if (source === 'maps') return 'Maps'
    if (source === 'osm') return 'OSM'
    return 'NCR'
  }

  const handleUseGps = async () => {
    geoAbortRef.current?.abort()
    const controller = new AbortController()
    geoAbortRef.current = controller

    setIsLocating(true)
    setGeoStatus('')
    setOriginSuggestions([])

    try {
      const pos = await acquireAccuratePosition({
        targetAccuracyM: 25,
        maxWaitMs: 4500,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return

      const resolvedLabel = await reverseGeocodeCoords(
        pos.lat,
        pos.lng,
        controller.signal
      )
      if (controller.signal.aborted) return

      setOrigin(resolvedLabel)
      setOriginCoords({ lat: pos.lat, lng: pos.lng })
      setOriginAccuracyM(pos.accuracy)
      setOriginIsCoarse(pos.isCoarse)
      setOriginSuggestions([])
      setOriginTouched(true)
      setOriginError('')
      setIsLocating(false)
      setGeoStatus(
        pos.isCoarse
          ? t(lang, 'gpsAccuracyCoarse', { m: pos.accuracy })
          : t(lang, 'gpsAccuracyExact', {
              m: pos.accuracy,
              coords: `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`,
            })
      )
    } catch (err) {
      if (err?.code === 'ABORTED') return
      setIsLocating(false)
      setOriginAccuracyM(null)
      setOriginIsCoarse(false)
      setGeoStatus(
        err?.code === 'UNSUPPORTED'
          ? t(lang, 'gpsUnsupported')
          : t(lang, 'gpsDenied')
      )
    }
  }

  const handleOpenPicker = (role) => {
    setOriginSuggestions([])
    setDestSuggestions([])
    setStep(role === 'origin' ? 'pick-origin' : 'pick-dest')
  }

  const handleMapPickConfirm = (role, picked) => {
    if (role === 'origin') {
      setOrigin(picked.label)
      setOriginCoords({ lat: picked.lat, lng: picked.lng })
      setOriginAccuracyM(null)
      setOriginIsCoarse(false)
      setOriginTouched(true)
      setOriginError('')
      setGeoStatus(`Pinned: ${picked.lat.toFixed(5)}, ${picked.lng.toFixed(5)}`)
    } else {
      setDestination(picked.label)
      setDestCoords({ lat: picked.lat, lng: picked.lng })
      setDestTouched(true)
      setDestError('')
    }
    setStep('input')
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
  const isPickingOnMap = step === 'pick-origin' || step === 'pick-dest'

  return (
    <dialog
      ref={dialogRef}
      closedby={isRequiredSetup ? 'none' : 'any'}
      aria-labelledby={titleId}
      className={`spatial-dialog route-setup-dialog ${
        isPickingOnMap ? 'is-picking' : ''
      }`}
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
            {step === 'confirm' ? (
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
            ) : (
              <>
                <h1 id={titleId} className="spatial-modal-title">
                  {t(lang, 'routeStep1Title')}
                </h1>
                <p className="spatial-modal-subtitle">
                  {t(lang, 'routeStep1Sub')}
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
                step !== 'confirm' ? 'is-current' : 'is-complete'
              }`}
              aria-current={step !== 'confirm' ? 'step' : undefined}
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

        {isPickingOnMap ? (
          <Suspense
            fallback={
              <div className="route-picker-loading" role="status">
                {t(lang, 'loadingDashboard')}
              </div>
            }
          >
            <RouteMapPicker
              key={step}
              role={step === 'pick-origin' ? 'origin' : 'dest'}
              initialCoords={step === 'pick-origin' ? originCoords : destCoords}
              initialLabel={step === 'pick-origin' ? origin : destination}
              otherCoords={step === 'pick-origin' ? destCoords : originCoords}
              otherRole={step === 'pick-origin' ? 'dest' : 'origin'}
              accuracyM={step === 'pick-origin' ? originAccuracyM : null}
              resolvedTheme={resolvedTheme}
              isLiteMode={isLiteMode}
              lang={lang}
              onConfirm={(picked) =>
                handleMapPickConfirm(
                  step === 'pick-origin' ? 'origin' : 'dest',
                  picked
                )
              }
              onCancel={() => setStep('input')}
            />
          </Suspense>
        ) : step === 'input' ? (
          <form
            noValidate
            autoComplete="off"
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
                <div className="route-label-actions">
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
                  <button
                    type="button"
                    className="route-geo-btn"
                    onClick={() => handleOpenPicker('origin')}
                  >
                    <SpatialUiIcon name="map" className="route-geo-icon" />
                    <span>{t(lang, 'pickOnMap')}</span>
                  </button>
                </div>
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
                  name="baha_origin_search"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={origin}
                  onChange={handleOriginChange}
                  onKeyDown={(e) => {
                    if (originSuggestions.length === 0) return
                    if (e.key === 'ArrowDown') {
                      e.preventDefault()
                      setActiveOriginIdx(
                        (prev) => (prev + 1) % originSuggestions.length
                      )
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault()
                      setActiveOriginIdx((prev) =>
                        prev <= 0 ? originSuggestions.length - 1 : prev - 1
                      )
                    } else if (e.key === 'Enter' && activeOriginIdx >= 0) {
                      e.preventDefault()
                      handlePickOriginSuggestion(
                        originSuggestions[activeOriginIdx]
                      )
                    } else if (e.key === 'Escape') {
                      e.stopPropagation()
                      setOriginSuggestions([])
                      setActiveOriginIdx(-1)
                    }
                  }}
                  onBlur={() => {
                    setOriginSuggestions([])
                    setActiveOriginIdx(-1)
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
                <div className="route-suggestions-box" role="listbox">
                  {originSuggestions.map((item, idx) => (
                    <button
                      key={`${item.label}-${item.placeId || `${item.lat}-${item.lng}`}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeOriginIdx}
                      className={`route-suggestion-item ${
                        idx === activeOriginIdx ? 'is-active' : ''
                      }`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handlePickOriginSuggestion(item)}
                    >
                      <span className="route-suggestion-main">
                        <span className="suggestion-primary">
                          {item.primary || item.label}
                        </span>
                        {item.secondary && (
                          <span className="suggestion-secondary">
                            {item.secondary}
                          </span>
                        )}
                      </span>
                      <span className="suggestion-source">
                        {formatSourceLabel(item.source)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {geoStatus && (
                <p
                  className={`route-geo-status ${
                    originIsCoarse ? 'is-coarse' : ''
                  }`}
                  role="status"
                >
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
              <div className="route-label-row">
                <label htmlFor={destId} className="route-field-label">
                  {t(lang, 'destinationLabel')}{' '}
                  <span aria-hidden="true">*</span>
                </label>
                <div className="route-label-actions">
                  <button
                    type="button"
                    className="route-geo-btn"
                    onClick={() => handleOpenPicker('dest')}
                  >
                    <SpatialUiIcon name="mapPin" className="route-geo-icon" />
                    <span>{t(lang, 'pickOnMap')}</span>
                  </button>
                </div>
              </div>
              <span id={destHintId} className="route-field-hint">
                {t(lang, 'destHint')}
              </span>
              <div className="route-input-wrap">
                <SpatialUiIcon name="mapPin" className="route-input-icon" />
                <input
                  ref={destInputRef}
                  id={destId}
                  name="baha_dest_search"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  value={destination}
                  onChange={handleDestinationChange}
                  onKeyDown={(e) => {
                    if (destSuggestions.length === 0) return
                    if (e.key === 'ArrowDown') {
                      e.preventDefault()
                      setActiveDestIdx(
                        (prev) => (prev + 1) % destSuggestions.length
                      )
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault()
                      setActiveDestIdx((prev) =>
                        prev <= 0 ? destSuggestions.length - 1 : prev - 1
                      )
                    } else if (e.key === 'Enter' && activeDestIdx >= 0) {
                      e.preventDefault()
                      handlePickDestSuggestion(destSuggestions[activeDestIdx])
                    } else if (e.key === 'Escape') {
                      e.stopPropagation()
                      setDestSuggestions([])
                      setActiveDestIdx(-1)
                    }
                  }}
                  onBlur={() => {
                    setDestSuggestions([])
                    setActiveDestIdx(-1)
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
                <div className="route-suggestions-box" role="listbox">
                  {destSuggestions.map((item, idx) => (
                    <button
                      key={`${item.label}-${item.placeId || `${item.lat}-${item.lng}`}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeDestIdx}
                      className={`route-suggestion-item ${
                        idx === activeDestIdx ? 'is-active' : ''
                      }`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handlePickDestSuggestion(item)}
                    >
                      <span className="route-suggestion-main">
                        <span className="suggestion-primary">
                          {item.primary || item.label}
                        </span>
                        {item.secondary && (
                          <span className="suggestion-secondary">
                            {item.secondary}
                          </span>
                        )}
                      </span>
                      <span className="suggestion-source">
                        {formatSourceLabel(item.source)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {destCoords && (
                <p className="route-geo-status">
                  Pinned: {destCoords.lat.toFixed(5)}, {destCoords.lng.toFixed(5)}
                </p>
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
                  {originCoords && (
                    <span className="stop-coords">
                      {originCoords.lat.toFixed(5)},{' '}
                      {originCoords.lng.toFixed(5)}
                    </span>
                  )}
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
                  {destCoords && (
                    <span className="stop-coords">
                      {destCoords.lat.toFixed(5)}, {destCoords.lng.toFixed(5)}
                    </span>
                  )}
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
