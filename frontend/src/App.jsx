import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import LandingPage from './components/LandingPage/LandingPage'
import RouteSetupDialog from './components/LandingPage/RouteSetupDialog'
import StreetFloodPage from './components/FloodLevels/StreetFloodPage'

export default function App() {
  const [activeView, setActiveView] = useState('landing')
  const [route, setRoute] = useState(null)
  const [isRouteDialogOpen, setIsRouteDialogOpen] = useState(true)
  const [showVehicleChoices, setShowVehicleChoices] = useState(false)
  const [confirmedVehicle, setConfirmedVehicle] = useState(null)
  const [isRainPaused, setIsRainPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  const landingHeadingRef = useRef(null)
  const floodHeadingRef = useRef(null)

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionChange = (event) => {
      if (event.matches) {
        setIsRainPaused(true)
      }
    }
    motionQuery.addEventListener('change', handleMotionChange)
    return () => motionQuery.removeEventListener('change', handleMotionChange)
  }, [])

  const navigateWithTransition = (nextView, nextVehicle = confirmedVehicle) => {
    const applyUpdate = () => {
      flushSync(() => {
        if (nextVehicle !== undefined) {
          setConfirmedVehicle(nextVehicle)
        }
        setActiveView(nextView)
      })
      document.title =
        nextView === 'flood-levels'
          ? 'Street Flood Levels — BAHA-NAV'
          : 'BAHA-NAV — Flood Navigation Interface'
      window.scrollTo({ top: 0 })
    }

    const focusDestination = () => {
      if (nextView === 'flood-levels') {
        floodHeadingRef.current?.focus()
      } else {
        landingHeadingRef.current?.focus()
      }
    }

    if (typeof document.startViewTransition !== 'function') {
      applyUpdate()
      focusDestination()
      return
    }

    const transition = document.startViewTransition(() => {
      applyUpdate()
    })
    transition.finished.finally(() => {
      focusDestination()
    })
  }

  const handleConfirmRoute = (confirmedRoute) => {
    setRoute(confirmedRoute)
    setShowVehicleChoices(true)
    setIsRouteDialogOpen(false)
  }

  return (
    <>
      {activeView === 'flood-levels' && confirmedVehicle ? (
        <StreetFloodPage
          vehicle={confirmedVehicle}
          route={route}
          onOpenRouteDialog={() => setIsRouteDialogOpen(true)}
          isRainPaused={isRainPaused}
          onToggleRain={() => setIsRainPaused((prev) => !prev)}
          onBack={() => navigateWithTransition('landing', confirmedVehicle)}
          headingRef={floodHeadingRef}
        />
      ) : (
        <LandingPage
          initialConfirmedVehicle={confirmedVehicle}
          route={route}
          onOpenRouteDialog={() => setIsRouteDialogOpen(true)}
          showVehicleChoices={showVehicleChoices}
          onToggleVehicleChoices={() => setShowVehicleChoices((prev) => !prev)}
          isRainPaused={isRainPaused}
          onToggleRain={() => setIsRainPaused((prev) => !prev)}
          onProceed={(vehicle) =>
            navigateWithTransition('flood-levels', vehicle)
          }
          headingRef={landingHeadingRef}
        />
      )}

      <RouteSetupDialog
        isOpen={isRouteDialogOpen}
        initialRoute={route}
        onConfirmRoute={handleConfirmRoute}
        onClose={() => setIsRouteDialogOpen(false)}
      />
    </>
  )
}
