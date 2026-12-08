import { useEffect, useId, useRef, useState } from 'react'
import RainCanvas from './RainCanvas'
import VehiclePopupDialog from './VehiclePopupDialog'
import VehicleIcon, { SpatialUiIcon } from './VehicleIcon'
import { VEHICLE_CATEGORIES } from './vehicleData'
import './LandingPage.css'

export default function LandingPage() {
  const [showVehicleChoices, setShowVehicleChoices] = useState(false)
  const [activeDialogCategory, setActiveDialogCategory] = useState(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [confirmedVehicle, setConfirmedVehicle] = useState(null)
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 })
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const [isRainPaused, setIsRainPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  const choicesPanelId = useId()
  const choicesPanelRef = useRef(null)

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionChange = (event) => {
      setPrefersReducedMotion(event.matches)
      if (event.matches) {
        setIsRainPaused(true)
        setMouseOffset({ x: 0, y: 0 })
      }
    }
    motionQuery.addEventListener('change', handleMotionChange)
    return () => motionQuery.removeEventListener('change', handleMotionChange)
  }, [])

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
      {/* Layer 1: Architectural Hairline & Wireframe Backdrop */}
      <div className="spatial-sky-backdrop" aria-hidden="true">
        <div className="brutal-frame-accent frame-top-right" />
        <div className="brutal-frame-accent frame-mid-right">
          <span className="brutal-overlap-square" />
        </div>
        <div className="brutal-dot-cluster" />
      </div>

      {/* Layer 2: 3D Perspective Wireframe Topography & Radar Grid */}
      <div className="spatial-perspective-stage" aria-hidden="true">
        <div
          className="spatial-holo-grid"
          style={{
            transform: `rotateX(68deg) translate3d(${effectiveOffset.x * -12}px, 0, 0)`,
          }}
        >
          <div className="spatial-radar-ring ring-1" />
          <div className="spatial-radar-ring ring-2" />
          <div className="spatial-radar-ring ring-3" />
        </div>
      </div>

      {/* Layer 3: Architectural Ink Rain & Surface Ripple Canvas */}
      <RainCanvas mouseOffset={effectiveOffset} paused={isRainPaused} />

      {/* Layer 4: Foreground Cyber-Brutalist Interface Shell */}
      <div className="spatial-ui-shell">
        <header className="spatial-hud-topbar">
          <div className="hud-brand-pill">
            <span className="hud-pulse-dot" aria-hidden="true" />
            <span className="hud-brand-code">BAHA-NAV // SYS_01</span>
            <span className="hud-online-capsule">ONLINE</span>
          </div>

          <div className="hud-telemetry-pills">
            <div className="hud-pill weather-pill">
              <SpatialUiIcon name="rainCloud" className="hud-pill-icon" />
              <span>PRECIPITATION // HEAVY</span>
            </div>
            <div className="hud-pill sensor-pill">
              <SpatialUiIcon name="radar" className="hud-pill-icon" />
              <span>TELEMETRY // LIVE</span>
            </div>
            <button
              type="button"
              className="hud-pill hud-motion-btn"
              onClick={() => setIsRainPaused((prev) => !prev)}
            >
              <SpatialUiIcon
                name={isRainPaused ? 'play' : 'pause'}
                className="hud-pill-icon"
              />
              <span>{isRainPaused ? 'PLAY RAIN' : 'PAUSE RAIN'}</span>
            </button>
          </div>
        </header>

        {/* Main Center Cyber-Brutalist Console */}
        <main className="spatial-center-stage">
          <section className="spatial-hero-console">
            {/* Corner Registration Marks */}
            <span className="corner-crosshair top-left" aria-hidden="true">
              +
            </span>
            <span className="corner-crosshair top-right" aria-hidden="true">
              +
            </span>
            <span className="corner-crosshair bottom-left" aria-hidden="true">
              +
            </span>
            <span className="corner-crosshair bottom-right" aria-hidden="true">
              +
            </span>

            {/* Cyber-Brutalist Top Technical Strip */}
            <div className="console-telemetry-strip">
              <div className="telemetry-strip-left">
                <span className="notched-bar" aria-hidden="true" />
                <span className="telemetry-node-code">NODE // PH-MNL-01</span>
              </div>
              <div className="telemetry-strip-right">
                <span className="hero-spatial-badge">
                  <SpatialUiIcon name="waves" className="badge-wave-icon" />
                  <span>PORTAL // FLOOD ADVISORY</span>
                </span>
                <span className="strip-dot-matrix" aria-hidden="true" />
              </div>
            </div>

            <div className="console-body">
              <h1 className="hero-spatial-title">
                Navigate Safely Through{' '}
                <span className="title-gradient-highlight">Flooded Roads</span>
              </h1>
              <p className="hero-spatial-description">
                Real-time spatial flood-depth mapping and passability
                intelligence calibrated to your vehicle&apos;s ground clearance
                and commuter corridor.
              </p>

              {/* Primary "Select Your Vehicle" Disclosure Trigger */}
              <div className="select-vehicle-trigger-zone">
                <button
                  type="button"
                  className={`spatial-select-vehicle-btn ${
                    showVehicleChoices ? 'is-active' : ''
                  }`}
                  onClick={() => setShowVehicleChoices((prev) => !prev)}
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
                        ? `ACTIVE: ${confirmedVehicle.name.toUpperCase()} (${confirmedVehicle.category.toUpperCase()})`
                        : 'PRIVATE // PUBLIC COMMUTING // EMERGENCY AMBULANCE'}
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
                      [01] VEHICLE CLASSIFICATION MATRIX
                    </span>
                    <span className="choices-instruction">
                      Select a vehicle module below to calibrate flood clearance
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
                                +{category.vehicles.length - 4} MORE
                              </span>
                            )}
                          </div>

                          <div className="cat-card-action-bar">
                            <span>
                              {category.hasDialog
                                ? 'OPEN OPTIONS'
                                : 'ACTIVATE PRIORITY'}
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
                        CHANGE TYPE
                      </button>
                    )}
                    <button
                      type="button"
                      className="spatial-launch-nav-btn"
                      onClick={() => {
                        setShowVehicleChoices(false)
                      }}
                    >
                      <span>PROCEED // {confirmedVehicle.name.toUpperCase()}</span>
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

        {/* Bottom Spatial Depth Telemetry Bar */}
        <footer className="spatial-hud-footer">
          <div className="footer-depth-legend">
            <span className="legend-title">CLEARANCE SCALE //</span>
            <span className="depth-chip safe">
              <i aria-hidden="true" /> SAFE: 0–15 CM (PASSABLE ALL)
            </span>
            <span className="depth-chip moderate">
              <i aria-hidden="true" /> MODERATE: 15–45 CM (SUV / JEEP / VAN)
            </span>
            <span className="depth-chip deep">
              <i aria-hidden="true" /> DEEP: 45–70 CM (PICK-UP / BUS / TRUCK / EMERGENCY)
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
