import { useEffect, useId, useRef } from 'react'
import VehicleIcon, { SpatialUiIcon } from './VehicleIcon'
import {
  closeTopLayer,
  isPointerOutsideDialog,
  supportsTopLayerExit,
} from './dialogSupport'

export default function VehiclePopupDialog({
  isOpen,
  category,
  selectedVehicle,
  onSelectVehicle,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Sync open/close state with native modal top layer
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && category) {
      dialog.removeAttribute('data-closing')
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      closeTopLayer(dialog)
    }
  }, [isOpen, category])

  // Wire native close/cancel events and Safari closedby="any" light-dismiss fallback
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.removeAttribute('data-closing')
      dialog.returnValue = ''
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
    if (dialog) {
      closeTopLayer(dialog)
    }
  }

  const hasValidSelection = Boolean(
    category &&
      selectedVehicle &&
      category.vehicles.some((v) => v.id === selectedVehicle.id)
  )

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="spatial-dialog"
    >
      {category && (
        <div
          className="spatial-modal-window"
          style={{ '--dialog-accent': category.accent }}
        >
          <span className="fui-bracket top-left" aria-hidden="true" />
          <span className="fui-bracket top-right" aria-hidden="true" />
          <span className="fui-bracket bottom-left" aria-hidden="true" />
          <span className="fui-bracket bottom-right" aria-hidden="true" />

          <div className="spatial-modal-header">
            <div className="spatial-modal-title-group">
              <span className="spatial-modal-kicker">
                <span className="kicker-dot" aria-hidden="true" />
                {category.code} · {category.title}
              </span>
              <h1 id={titleId} className="spatial-modal-title">
                {category.dialogTitle}
              </h1>
              <p className="spatial-modal-subtitle">{category.dialogSubtitle}</p>
            </div>

            <button
              type="button"
              className="spatial-modal-close"
              onClick={requestClose}
              aria-label="Close vehicle selector"
            >
              <SpatialUiIcon name="close" className="modal-close-icon" />
            </button>
          </div>

          <div
            className={`spatial-vehicle-grid ${
              category.vehicles.length > 5 ? 'grid-dense' : 'grid-standard'
            }`}
          >
            {category.vehicles.map((vehicle, index) => {
              const isSelected = selectedVehicle?.id === vehicle.id
              const itemIndex = String(index + 1).padStart(2, '0')
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  ref={
                    index === 0
                      ? (el) => {
                          if (el) el.setAttribute('autofocus', '')
                        }
                      : undefined
                  }
                  aria-pressed={isSelected}
                  className={`spatial-vehicle-option-card ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  onClick={() => onSelectVehicle(vehicle)}
                >
                  <div className="vehicle-option-index-row">
                    <span className="vehicle-option-index">{itemIndex}</span>
                    {isSelected && (
                      <span className="selected-check-badge">
                        <SpatialUiIcon name="check" className="inline-check-icon" />
                        <span>Active</span>
                      </span>
                    )}
                  </div>

                  <div className="vehicle-option-top">
                    <div className="vehicle-option-icon-wrap">
                      <VehicleIcon type={vehicle.iconType} />
                    </div>
                    <span className="clearance-pill">{vehicle.clearance}</span>
                  </div>

                  <div className="vehicle-option-body">
                    <h2 className="vehicle-option-name">{vehicle.name}</h2>
                    <span className="vehicle-option-tier">{vehicle.riskTier}</span>
                    <p className="vehicle-option-desc">{vehicle.description}</p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="spatial-modal-footer">
            <div className="modal-selection-status">
              {hasValidSelection ? (
                <>
                  <span className="status-label">Selected:</span>
                  <strong className="status-value">{selectedVehicle.name}</strong>
                  <span className="status-clearance">
                    ({selectedVehicle.clearance})
                  </span>
                </>
              ) : (
                <span className="status-placeholder">
                  Select a vehicle profile above to calibrate routing
                </span>
              )}
            </div>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="spatial-btn-secondary"
                onClick={requestClose}
              >
                Back
              </button>
              <button
                type="button"
                className="spatial-btn-confirm"
                disabled={!hasValidSelection}
                onClick={() => {
                  onConfirm()
                  requestClose()
                }}
              >
                Confirm Vehicle
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
