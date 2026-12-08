import { useEffect, useId, useRef, useState } from 'react'
import RainCanvas from './RainCanvas'
import VehiclePopupDialog from './VehiclePopupDialog'
import VehicleIcon, { SpatialUiIcon } from './VehicleIcon'
import { VEHICLE_CATEGORIES } from './vehicleData'
import './LandingPage.css'

export default function LandingPage({
  initialConfirmedVehicle = null,
  route = null,
  onOpenRouteDialog,
  showVehicleChoices: controlledShowChoices,
  onToggleVehicleChoices,
  isRainPaused: controlledRainPaused,
  onToggleRain,
  onProceed,
  headingRef,
}) {
  const [localShowChoices, setLocalShowChoices] = useState(false)
  const [activeDialogCategory, setActiveDialogCategory] = useState(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState(initialConfirmedVehicle)
  const [confirmedVehicle, setConfirmedVehicle] = useState(
    initialConfirmedVehicle
  )
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 })
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const [localRainPaused, setLocalRainPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  const showVehicleChoices = controlledShowChoices ?? localShowChoices
  const toggleVehicleChoices =
    onToggleVehicleChoices ?? (() => setLocalShowChoices((prev) => !prev))

  const isRainPaused = controlledRainPaused ?? localRainPaused
  const toggleRain =
    onToggleRain ?? (() => setLocalRainPaused((prev) => !prev))

  const choicesPanelId = useId()
  const choicesPanelRef = useRef(null)

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionChange = (event) => {
      setPrefersReducedMotion(event.matches)
      if (event.matches) {
        if (controlledRainPaused === undefined) {
          setLocalRainPaused(true)
        }
        setMouseOffset({ x: 0, y: 0 })
      }
    }
    motionQuery.addEventListener('change', handleMotionChange)
    return () => motionQuery.removeEventListener('change', handleMotionChange)
  }, [controlledRainPaused])

  // Synchronize intrinsic height expansion and hidden state for keyboard/AT tree
  useEffect(() => {
    const panel = choicesPanelRef.current
    if (!panel) return

    let frameId = null
    if (showVehicleChoices) {
      panel.hidden = false
      frameId = requestAnimationFrame(() => {
        panel.classList.add('is-expanded')
      })
    } else {
      panel.classList.remove('is-expanded')
      const transitions = panel
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition)

      if (transitions.length === 0) {
        panel.hidden = true
      } else {
        Promise.allSettled(transitions.map((t) => t.finished)).then(() => {
          if (!panel.classList.contains('is-expanded')) {
            panel.hidden = true
          }
        })
      }
    }

    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId)
    }
  }, [showVehicleChoices])

  const isMotionDisabled =
    isRainPaused ||
    prefersReducedMotion ||
    (typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches)

  const handleMouseMove = (e) => {
    if (isMotionDisabled) return
    const x = (e.clientX / window.innerWidth - 0.5) * 2
    const y = (e.clientY / window.innerHeight - 0.5) * 2
    setMouseOffset({ x, y })
  }

  const handleMouseLeave = () => {
    setMouseOffset({ x: 0, y: 0 })
  }

  const handleCategoryClick = (category) => {
    if (category.hasDialog) {
      setActiveDialogCategory(category)
      setIsDialogOpen(true)
    } else {
      const emergencyVehicle = category.vehicles[0]
      setSelectedVehicle(emergencyVehicle)
      setConfirmedVehicle(emergencyVehicle)
    }
  }

  const handleSelectInDialog = (vehicle) => {
    setSelectedVehicle(vehicle)
  }

  const handleConfirmDialog = () => {
    if (selectedVehicle) {
      setConfirmedVehicle(selectedVehicle)
    }
    setIsDialogOpen(false)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
  }

  const effectiveOffset = isMotionDisabled ? { x: 0, y: 0 } : mouseOffset

  return (
    <div
      className="spatial-landing-root"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Layer 1: Whisper-Faint Technical Target Markers & Hairlines */}
      <div className="spatial-sky-backdrop" aria-hidden="true">
        <span className="fui-target-node node-top-left" />
        <span className="fui-target-node node-top-right" />
        <span className="fui-target-node node-bottom-right" />
        <span className="fui-hairline-crosshair" />
      </div>

      {/* Layer 2: 3D Perspective Coordinate Grid & Concentric Radar Arcs */}
      <div className="spatial-perspective-stage" aria-hidden="true">
        <div
          className="spatial-holo-grid"
          style={{
            transform: `rotateX(68deg) translate3d(${effectiveOffset.x * -10}px, 0, 0)`,
          }}
        >
          <div className="spatial-radar-ring ring-1" />
          <div className="spatial-radar-ring ring-2" />
          <div className="spatial-radar-ring ring-3" />
        </div>
      </div>

      {/* Layer 3: Subtle Atmospheric Rain & Surface Ripple Canvas */}
      <RainCanvas mouseOffset={effectiveOffset} paused={isRainPaused} />

      {/* Layer 4: Minimalist Foreground Technical HUD Shell */}
      <div className="spatial-ui-shell">
        <header className="spatial-hud-topbar">
          <div className="hud-brand-pill">
            <span className="hud-pulse-dot" aria-hidden="true" />
            <span className="hud-brand-code">BAHA-NAV</span>
            <span className="hud-brand-divider" aria-hidden="true">
              /
            </span>
            <span className="hud-online-capsule">01 · Online</span>
          </div>

          <div className="hud-telemetry-pills">
            <div className="hud-pill weather-pill">
              <SpatialUiIcon name="rainCloud" className="hud-pill-icon" />
              <span>Precipitation · Heavy</span>
            </div>
            <div className="hud-pill sensor-pill">
              <SpatialUiIcon name="radar" className="hud-pill-icon" />
              <span>Telemetry · Live</span>
            </div>
            <button
              type="button"
              className="hud-pill hud-motion-btn"
              onClick={toggleRain}
            >
              <SpatialUiIcon
                name={isRainPaused ? 'play' : 'pause'}
                className="hud-pill-icon"
              />
              <span>{isRainPaused ? 'Play Rain' : 'Pause Rain'}</span>
            </button>
          </div>
        </header>

        {/* Main Center Minimalist Aerospace FUI Console */}
        <main className="spatial-center-stage">
          <section className="spatial-hero-console">
            {/* Delicate Corner L-Bracket Accents */}
            <span className="fui-bracket top-left" aria-hidden="true" />
            <span className="fui-bracket top-right" aria-hidden="true" />
            <span className="fui-bracket bottom-left" aria-hidden="true" />
            <span className="fui-bracket bottom-right" aria-hidden="true" />

            {/* Whisper-Thin Top Metadata Divider */}
            <div className="console-telemetry-strip">
              <span className="hero-spatial-badge">
                <SpatialUiIcon name="waves" className="badge-wave-icon" />
                <span>USER NAVIGATION PORTAL · REAL-TIME ADVISORY</span>
              </span>
              <span className="telemetry-node-code">PH-MNL-01</span>
            </div>

            <div className="console-body">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="hero-spatial-title"
              >
                Navigate Safely Through{' '}
                <span className="title-gradient-highlight">Flooded Roads</span>
              </h1>
              <p className="hero-spatial-description">
                Real-time spatial flood-depth mapping and passability
                intelligence calibrated to your vehicle&apos;s ground clearance
                and commuter corridor.
              </p>

              {/* Confirmed Route Summary Bar */}
              {onOpenRouteDialog && (
                <div className="active-route-bar">
                  {route ? (
                    <div className="active-route-summary">
                      <span className="route-stop-chip">
                        <SpatialUiIcon
                          name="locate"
                          className="route-bar-icon"
                        />
                        <span className="route-stop-label">From:</span>
                        <strong>{route.origin}</strong>
                      </span>
                      <span className="route-arrow-sep" aria-hidden="true">
                        <SpatialUiIcon
                          name="arrowRight"
                          className="route-bar-icon"
                        />
                      </span>
                      <span className="route-stop-chip">
                        <SpatialUiIcon
                          name="mapPin"
                          className="route-bar-icon"
                        />
                        <span className="route-stop-label">To:</span>
                        <strong>{route.destination}</strong>
                      </span>
                    </div>
                  ) : (
                    <span className="route-empty-note">
                      No route set yet — specify your origin and destination
                    </span>
                  )}

                  <button
                    type="button"
                    className="route-edit-btn"
                    onClick={onOpenRouteDialog}
                  >
                    <SpatialUiIcon name="edit" className="route-bar-icon" />
                    <span>{route ? 'Edit Route' : 'Set Route'}</span>
                  </button>
                </div>
              )}

              {/* Primary "Select Your Vehicle" Disclosure Trigger */}
              <div className="select-vehicle-trigger-zone">
                <button
                  type="button"
                  className={`spatial-select-vehicle-btn ${
                    showVehicleChoices ? 'is-active' : ''
                  }`}
                  onClick={toggleVehicleChoices}
                  aria-expanded={showVehicleChoices}
                  aria-controls={choicesPanelId}
                >
                  <span className="btn-vehicle-icon" aria-hidden="true">
                    <SpatialUiIcon
                      name="vehicle"
                      className="trigger-vehicle-svg"
                    />
                  </span>
                  <span className="btn-text-group">
                    <span className="btn-main-label">Select Your Vehicle</span>
                    <span className="btn-sub-label">
                      {confirmedVehicle
                        ? `Current: ${confirmedVehicle.name} (${confirmedVehicle.category})`
                        : 'Private · Public Commuting · Emergency Ambulance'}
                    </span>
                  </span>
                  <span
                    className={`btn-chevron ${showVehicleChoices ? 'rotated' : ''}`}
                    aria-hidden="true"
                  >
                    <SpatialUiIcon
                      name="chevron"
                      className="trigger-chevron-svg"
                    />
                  </span>
                </button>
              </div>

              {/* 3 Vehicle Category Choices Panel */}
              <div
                id={choicesPanelId}
                ref={choicesPanelRef}
                className="spatial-category-choices-panel"
                hidden
              >
                <div className="choices-panel-inner">
                  <div className="choices-panel-header">
                    <span className="choices-step-tag">
                      VEHICLE CLASSIFICATION
                    </span>
                    <span className="choices-instruction">
                      Select a category below to calibrate flood clearance
                    </span>
                  </div>

                  <div className="spatial-category-cards-grid">
                    {VEHICLE_CATEGORIES.map((category) => {
                      const isCategoryActive =
                        confirmedVehicle &&
                        category.vehicles.some(
                          (v) => v.id === confirmedVehicle.id
                        )

                      return (
                        <button
                          key={category.id}
                          type="button"
                          className={`spatial-category-btn category-${category.id} ${
                            isCategoryActive ? 'has-confirmed-vehicle' : ''
                          }`}
                          style={{ '--cat-accent': category.accent }}
                          onClick={() => handleCategoryClick(category)}
                        >
                          <div className="cat-card-meta-bar">
                            <span className="cat-module-code">
                              {category.code}
                            </span>
                            <span className="cat-count-badge">
                              {category.badge}
                            </span>
                          </div>

                          <div className="cat-card-top">
                            <div className="cat-icon-orb">
                              {category.id === 'private' && (
                                <VehicleIcon type="suv" />
                              )}
                              {category.id === 'public' && (
                                <VehicleIcon type="jeep" />
                              )}
                              {category.id === 'emergency' && (
                                <VehicleIcon type="ambulance" />
                              )}
                            </div>
                          </div>

                          <div className="cat-card-content">
                            <h2 className="cat-card-title">{category.title}</h2>
                            <p className="cat-card-subtitle">
                              {category.subtitle}
                            </p>
                          </div>

                          <div className="cat-preview-chips">
                            {category.vehicles.slice(0, 4).map((v) => (
                              <span key={v.id} className="preview-chip">
                                {v.name}
                              </span>
                            ))}
                            {category.vehicles.length > 4 && (
                              <span className="preview-chip more-chip">
                                +{category.vehicles.length - 4} more
                              </span>
                            )}
                          </div>

                          <div className="cat-card-action-bar">
                            <span>
                              {category.hasDialog
                                ? 'Open Options'
                                : 'Activate Priority'}
                            </span>
                            <span className="action-arrow" aria-hidden="true">
                              <SpatialUiIcon
                                name="arrowRight"
                                className="inline-arrow-icon"
                              />
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Active Confirmed Vehicle Telemetry Dock */}
              {confirmedVehicle && (
                <div
                  className={`spatial-confirmed-vehicle-dock ${
                    confirmedVehicle.id === 'emergency-ambulance'
                      ? 'is-emergency'
                      : ''
                  }`}
                >
                  <div className="confirmed-vehicle-info">
                    <div className="confirmed-icon-box">
                      <VehicleIcon type={confirmedVehicle.iconType} />
                    </div>
                    <div className="confirmed-details">
                      <div className="confirmed-meta-row">
                        <span className="confirmed-category-tag">
                          {confirmedVehicle.category}
                        </span>
                        <span className="confirmed-clearance-tag">
                          <SpatialUiIcon
                            name="check"
                            className="inline-check-icon"
                          />
                          <span>{confirmedVehicle.clearance}</span>
                        </span>
                      </div>
                      <h3 className="confirmed-vehicle-title">
                        {confirmedVehicle.name} Profile Ready
                      </h3>
                      <p className="confirmed-vehicle-desc">
                        {confirmedVehicle.description}
                      </p>
                    </div>
                  </div>

                  <div className="confirmed-dock-actions">
                    {confirmedVehicle.id !== 'emergency-ambulance' && (
                      <button
                        type="button"
                        className="spatial-change-type-btn"
                        onClick={() => {
                          const parentCat = VEHICLE_CATEGORIES.find((cat) =>
                            cat.vehicles.some(
                              (v) => v.id === confirmedVehicle.id
                            )
                          )
                          if (parentCat?.hasDialog) {
                            setActiveDialogCategory(parentCat)
                            setIsDialogOpen(true)
                          }
                        }}
                      >
                        Change Type
                      </button>
                    )}
                    <button
                      type="button"
                      className="spatial-launch-nav-btn"
                      onClick={() => {
                        if (onProceed) {
                          onProceed(confirmedVehicle)
                        } else if (!controlledShowChoices) {
                          setLocalShowChoices(false)
                        }
                      }}
                    >
                      <span>Proceed with {confirmedVehicle.name}</span>
                      <SpatialUiIcon
                        name="arrowUpRight"
                        className="inline-arrow-icon"
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Bottom Minimalist Clearance Legend */}
        <footer className="spatial-hud-footer">
          <div className="footer-depth-legend">
            <span className="legend-title">Clearance Scale</span>
            <span className="depth-chip safe">
              <i aria-hidden="true" /> 0–15 cm Safe (Passable All)
            </span>
            <span className="depth-chip moderate">
              <i aria-hidden="true" /> 15–45 cm Moderate (SUV / Jeep / Van)
            </span>
            <span className="depth-chip deep">
              <i aria-hidden="true" /> 45–70 cm Deep (Pick-up / Bus / Truck / Emergency)
            </span>
          </div>
        </footer>
      </div>

      {/* Single polite live region for profile selection announcements */}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {confirmedVehicle
          ? `${confirmedVehicle.name} profile ready. ${confirmedVehicle.clearance}.`
          : ''}
      </div>

      {/* Native <dialog> Pop-up for Private Vehicle or Public Commuting Vehicles */}
      <VehiclePopupDialog
        isOpen={isDialogOpen}
        category={activeDialogCategory}
        selectedVehicle={selectedVehicle}
        onSelectVehicle={handleSelectInDialog}
        onConfirm={handleConfirmDialog}
        onClose={handleCloseDialog}
      />
    </div>
  )
}
