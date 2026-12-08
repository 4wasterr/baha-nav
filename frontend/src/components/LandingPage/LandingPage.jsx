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

  const isTiltDisabled =
    isRainPaused ||
    prefersReducedMotion ||
    (typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches)

  const handleMouseMove = (e) => {
    if (isTiltDisabled) return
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

  const effectiveOffset = isTiltDisabled ? { x: 0, y: 0 } : mouseOffset

  return (
    <div
      className="spatial-landing-root"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Layer 1: Neutral Dark Atmospheric Sky & Spatial Ambient Mist */}
      <div className="spatial-sky-backdrop" aria-hidden="true">
        <div
          className="spatial-aurora-orb orb-mist-primary"
          style={{
            transform: `translate3d(${effectiveOffset.x * -22}px, ${effectiveOffset.y * -18}px, 0)`,
          }}
        />
        <div
          className="spatial-aurora-orb orb-mist-secondary"
          style={{
            transform: `translate3d(${effectiveOffset.x * 26}px, ${effectiveOffset.y * 20}px, 0)`,
          }}
        />
        <div className="spatial-storm-clouds" />
      </div>

      {/* Layer 2: 3D Perspective Spatial Topography & Neutral Radar Grid */}
      <div className="spatial-perspective-stage" aria-hidden="true">
        <div
          className="spatial-holo-grid"
          style={{
            transform: `rotateX(68deg) translate3d(${effectiveOffset.x * -14}px, 0, 0)`,
          }}
        >
          <div className="spatial-radar-ring ring-1" />
          <div className="spatial-radar-ring ring-2" />
          <div className="spatial-radar-ring ring-3" />
        </div>
      </div>

      {/* Layer 3: Animated Neutral Rain & Water Ripple Canvas */}
      <RainCanvas mouseOffset={effectiveOffset} paused={isRainPaused} />

      {/* Layer 4: Foreground Spatial UI Environment */}
      <div className="spatial-ui-shell">
        <header className="spatial-hud-topbar">
          <div className="hud-brand-pill">
            <span className="hud-pulse-dot" aria-hidden="true" />
            <span className="hud-brand-code">BAHA-NAV</span>
            <span className="hud-divider" aria-hidden="true">
              /
            </span>
            <span className="hud-brand-tag">SPATIAL FLOOD NAVIGATION</span>
          </div>

          <div className="hud-telemetry-pills">
            <div className="hud-pill weather-pill">
              <SpatialUiIcon name="rainCloud" className="hud-pill-icon" />
              <span>PRECIPITATION: HEAVY RAIN</span>
            </div>
            <div className="hud-pill sensor-pill">
              <span className="sensor-dot" aria-hidden="true" />
              <SpatialUiIcon name="radar" className="hud-pill-icon" />
              <span>FLOOD TELEMETRY: LIVE</span>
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
              <span>{isRainPaused ? 'Play Rain' : 'Pause Rain'}</span>
            </button>
          </div>
        </header>

        {/* Main Center Spatial Frosted-Glass Console */}
        <main className="spatial-center-stage">
          <section
            className="spatial-hero-console"
            style={{
              transform: isTiltDisabled
                ? 'none'
                : `perspective(1200px) rotateX(${effectiveOffset.y * -1.8}deg) rotateY(${effectiveOffset.x * 2.2}deg)`,
            }}
          >
            <div className="spatial-console-glare" aria-hidden="true" />

            <div className="hero-spatial-badge">
              <SpatialUiIcon name="waves" className="badge-wave-icon" />
              <span>USER NAVIGATION PORTAL • REAL-TIME FLOOD ADVISORY</span>
            </div>

            <h1 className="hero-spatial-title">
              Navigate Safely Through{' '}
              <span className="title-gradient-highlight">Flooded Roads</span>
            </h1>
            <p className="hero-spatial-description">
              Real-time spatial flood-depth mapping and passability intelligence
              tailored to your vehicle&apos;s ground clearance and commuter route.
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
                  <SpatialUiIcon name="vehicle" className="trigger-vehicle-svg" />
                </span>
                <span className="btn-text-group">
                  <span className="btn-main-label">Select Your Vehicle</span>
                  <span className="btn-sub-label">
                    {confirmedVehicle
                      ? `Current: ${confirmedVehicle.name} (${confirmedVehicle.category})`
                      : 'Choose Private, Public Commuting, or Emergency Ambulance'}
                  </span>
                </span>
                <span
                  className={`btn-chevron ${showVehicleChoices ? 'rotated' : ''}`}
                  aria-hidden="true"
                >
                  <SpatialUiIcon name="chevron" className="trigger-chevron-svg" />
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
                  <span className="choices-step-tag">VEHICLE CLASSIFICATION</span>
                  <span className="choices-instruction">
                    Select a vehicle category below to configure flood clearance
                  </span>
                </div>

                <div className="spatial-category-cards-grid">
                  {VEHICLE_CATEGORIES.map((category) => {
                    const isCategoryActive =
                      confirmedVehicle &&
                      category.vehicles.some((v) => v.id === confirmedVehicle.id)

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
                          <span className="cat-count-badge">
                            {category.badge}
                          </span>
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
                              ? 'Open Vehicle Options'
                              : 'Activate Emergency Mode'}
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
                          cat.vehicles.some((v) => v.id === confirmedVehicle.id)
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
                      setShowVehicleChoices(false)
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
          </section>
        </main>

        {/* Bottom Spatial Depth Telemetry Bar */}
        <footer className="spatial-hud-footer">
          <div className="footer-depth-legend">
            <span className="legend-title">FLOOD DEPTH CLEARANCE SCALE:</span>
            <span className="depth-chip safe">
              <i aria-hidden="true" /> Safe: 0–15 cm (Passable All)
            </span>
            <span className="depth-chip moderate">
              <i aria-hidden="true" /> Moderate: 15–45 cm (SUV / Jeep / Van)
            </span>
            <span className="depth-chip deep">
              <i aria-hidden="true" /> Deep: 45–70 cm (Pick-up / Bus / Truck / Emergency)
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
