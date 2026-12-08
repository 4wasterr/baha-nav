import { useEffect, useId, useRef, useState } from 'react'
import { SpatialUiIcon } from './VehicleIcon'
import { PH_EMERGENCY_HOTLINES } from '../FloodLevels/emergencyData'
import {
  closeTopLayer,
  isPointerOutsideDialog,
  supportsTopLayerExit,
} from './dialogSupport'
import { t } from '../../i18n/translations'
import './SosHotlinesDialog.css'

export default function SosHotlinesDialog({
  isOpen,
  lang = 'en',
  route = null,
  vehicle = null,
  onClose,
}) {
  const [copiedSms, setCopiedSms] = useState(false)
  const [gpsReading, setGpsReading] = useState('')
  const dialogRef = useRef(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      dialog.removeAttribute('data-closing')
      if (!dialog.open) {
        dialog.showModal()
      }
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setGpsReading(
              `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
            )
          },
          () => {},
          { enableHighAccuracy: false, timeout: 4000 }
        )
      }
    } else if (dialog.open) {
      closeTopLayer(dialog)
    }
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.removeAttribute('data-closing')
      dialog.returnValue = ''
      setCopiedSms(false)
      onCloseRef.current?.()
    }

    const handleCancel = (event) => {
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
        if (pressedOutside && isPointerOutsideDialog(event, dialog)) {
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
    }
  }, [])

  const requestClose = () => {
    const dialog = dialogRef.current
    if (dialog) closeTopLayer(dialog)
  }

  const buildSmsPayload = () => {
    const originPart = route?.origin || 'Unknown location'
    const destPart = route?.destination ? ` -> ${route.destination}` : ''
    const vehiclePart = vehicle?.name || 'Commuter'
    const gpsPart = gpsReading ? ` | GPS: ${gpsReading}` : ''
    const timePart = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
    return `[BAHA-NAV SOS] Stranded/Need assistance at: ${originPart}${destPart} | Vehicle: ${vehiclePart}${gpsPart} | Time: ${timePart}`
  }

  const handleCopySms = async () => {
    const text = buildSmsPayload()
    try {
      await navigator.clipboard.writeText(text)
      setCopiedSms(true)
      setTimeout(() => setCopiedSms(false), 3000)
    } catch {
      setCopiedSms(false)
    }
  }

  const smsHref = `sms:?body=${encodeURIComponent(buildSmsPayload())}`

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="spatial-dialog sos-dialog"
    >
      <div className="spatial-modal-window sos-modal-window">
        <span className="fui-bracket top-left" aria-hidden="true" />
        <span className="fui-bracket top-right" aria-hidden="true" />
        <span className="fui-bracket bottom-left" aria-hidden="true" />
        <span className="fui-bracket bottom-right" aria-hidden="true" />

        <div className="spatial-modal-header">
          <div className="spatial-modal-title-group">
            <span className="spatial-modal-kicker sos-kicker">
              <span className="kicker-dot sos-dot" aria-hidden="true" />
              {t(lang, 'sosKicker')}
            </span>
            <h1 id={titleId} className="spatial-modal-title">
              {t(lang, 'sosTitle')}
            </h1>
            <p className="spatial-modal-subtitle">{t(lang, 'sosSub')}</p>
          </div>

          <button
            type="button"
            className="spatial-modal-close"
            onClick={requestClose}
            aria-label={t(lang, 'closeSos')}
          >
            <SpatialUiIcon name="close" className="modal-close-icon" />
          </button>
        </div>

        <div className="sos-hotlines-list">
          {PH_EMERGENCY_HOTLINES.map((item) => (
            <a
              key={item.id}
              href={item.tel}
              className={`sos-hotline-card ${item.priority ? 'is-priority' : ''}`}
            >
              <div className="sos-hotline-meta">
                <strong className="sos-agency">{item.agency}</strong>
                <span className="sos-role">
                  {lang === 'fil' ? item.roleFil : item.roleEn}
                </span>
              </div>
              <span className="sos-call-pill">
                <SpatialUiIcon name="phone" className="sos-phone-icon" />
                <span>{item.number}</span>
              </span>
            </a>
          ))}
        </div>

        <div className="sos-offline-sms-box">
          <p className="sos-sms-preview">{buildSmsPayload()}</p>
          <div className="sos-sms-actions">
            <button
              type="button"
              className="spatial-btn-secondary sos-action-btn"
              onClick={handleCopySms}
            >
              <SpatialUiIcon name="copy" className="sos-phone-icon" />
              <span>
                {copiedSms ? t(lang, 'copiedSms') : t(lang, 'copySmsBtn')}
              </span>
            </button>

            <a
              href={smsHref}
              className="spatial-btn-confirm sos-action-btn sos-sms-link"
            >
              <SpatialUiIcon name="phone" className="sos-phone-icon" />
              <span>{t(lang, 'openSmsApp')}</span>
            </a>
          </div>
        </div>
      </div>
    </dialog>
  )
}
