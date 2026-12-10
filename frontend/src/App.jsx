import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import LandingPage from './components/LandingPage/LandingPage'
import RouteSetupDialog from './components/LandingPage/RouteSetupDialog'
import SosHotlinesDialog from './components/LandingPage/SosHotlinesDialog'
import { useLiveTelemetry } from './hooks/useLiveTelemetry'
import { t } from './i18n/translations'

const StreetFloodPage = lazy(() =>
  import('./components/FloodLevels/StreetFloodPage')
)

function detectLowPowerDevice() {
  if (typeof window === 'undefined') return false
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const lowCores =
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4
  const lowMem =
    typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4
  const saveData = Boolean(navigator.connection?.saveData)
  return reducedMotion || lowCores || lowMem || saveData
}

function readInitialLiteMode() {
  try {
    const stored = localStorage.getItem('baha-nav-lite-mode')
    if (stored === 'on') return true
    if (stored === 'off') return false
  } catch {
    // Ignore storage access errors
  }
  return detectLowPowerDevice()
}

function readStoredScheme() {
  try {
    const val = localStorage.getItem('color-scheme')
    return val === 'light' || val === 'dark' ? val : null
  } catch {
    return null
  }
}

function getSystemDark() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function resolveScheme(stored, systemDark) {
  if (stored === 'light' || stored === 'dark') return stored
  return systemDark ? 'dark' : 'light'
}

export default function App() {
  const [activeView, setActiveView] = useState('landing')
  const [route, setRoute] = useState(null)
  const [routeRevision, setRouteRevision] = useState(0)
  const [isRouteDialogOpen, setIsRouteDialogOpen] = useState(true)
  const [isSosOpen, setIsSosOpen] = useState(false)
  const [showVehicleChoices, setShowVehicleChoices] = useState(false)
  const [confirmedVehicle, setConfirmedVehicle] = useState(null)
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('baha-nav-lang') === 'fil' ? 'fil' : 'en'
    } catch {
      return 'en'
    }
  })
  const [storedScheme, setStoredScheme] = useState(readStoredScheme)
  const [systemDark, setSystemDark] = useState(getSystemDark)
  const [isLiteMode, setIsLiteMode] = useState(readInitialLiteMode)
  const [isRainPaused, setIsRainPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  const landingHeadingRef = useRef(null)
  const floodHeadingRef = useRef(null)

  const {
    hydrology,
    floodRows,
    dataSource,
    isLoading: isTelemetryLoading,
    isRefreshing: isTelemetryRefreshing,
    lastSyncedAt,
    refresh: refreshTelemetry,
  } = useLiveTelemetry()

  const resolvedTheme = resolveScheme(storedScheme, systemDark)

  useEffect(() => {
    document.documentElement.lang = lang === 'fil' ? 'tl' : 'en'
    try {
      localStorage.setItem('baha-nav-lang', lang)
    } catch {
      // Ignore storage quota/privacy restrictions
    }
  }, [lang])

  useEffect(() => {
    document.documentElement.dataset.perf = isLiteMode ? 'lite' : 'full'
  }, [isLiteMode])

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta) {
      meta.setAttribute('content', storedScheme ?? 'light dark')
    }
  }, [storedScheme])

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotionChange = (event) => {
      if (event.matches) {
        setIsRainPaused(true)
      }
    }
    motionQuery.addEventListener('change', handleMotionChange)

    const schemeQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleSchemeChange = (event) => {
      setSystemDark(event.matches)
    }
    schemeQuery.addEventListener('change', handleSchemeChange)

    const handleStorage = (event) => {
      if (event.key === 'color-scheme') {
        setStoredScheme(readStoredScheme())
      }
    }
    window.addEventListener('storage', handleStorage)

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange)
      schemeQuery.removeEventListener('change', handleSchemeChange)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const toggleTheme = () => {
    const target = resolvedTheme === 'dark' ? 'light' : 'dark'
    const currentSystem = getSystemDark() ? 'dark' : 'light'
    try {
      if (target !== currentSystem) {
        localStorage.setItem('color-scheme', target)
        setStoredScheme(target)
      } else {
        localStorage.removeItem('color-scheme')
        setStoredScheme(null)
      }
    } catch {
      setStoredScheme(target !== currentSystem ? target : null)
    }
  }

  const toggleLang = () => {
    setLang((prev) => (prev === 'en' ? 'fil' : 'en'))
  }

  const toggleLiteMode = () => {
    setIsLiteMode((prev) => {
      const next = !prev
      try {
        localStorage.setItem('baha-nav-lite-mode', next ? 'on' : 'off')
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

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

    if (isLiteMode || typeof document.startViewTransition !== 'function') {
      applyUpdate()
      requestAnimationFrame(focusDestination)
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

  const handleUpdateRouteFromMap = (updatedRoute) => {
    setRoute(updatedRoute)
    setRouteRevision((prev) => prev + 1)
  }

  return (
    <>
      {activeView === 'flood-levels' && confirmedVehicle ? (
        <Suspense
          fallback={
            <div className="lazy-dashboard-fallback" role="status">
              {t(lang, 'loadingDashboard')}
            </div>
          }
        >
          <StreetFloodPage
            vehicle={confirmedVehicle}
            route={route}
            onUpdateRoute={handleUpdateRouteFromMap}
            onOpenRouteDialog={() => setIsRouteDialogOpen(true)}
            lang={lang}
            onToggleLang={toggleLang}
            resolvedTheme={resolvedTheme}
            onToggleTheme={toggleTheme}
            onOpenSos={() => setIsSosOpen(true)}
            isRainPaused={isRainPaused}
            onToggleRain={() => setIsRainPaused((prev) => !prev)}
            isLiteMode={isLiteMode}
            onToggleLiteMode={toggleLiteMode}
            floodRows={floodRows}
            dataSource={dataSource}
            liveHydrology={hydrology}
            isHydrologyLoading={isTelemetryLoading}
            isRefreshing={isTelemetryRefreshing}
            lastSyncedAt={lastSyncedAt}
            onRefresh={refreshTelemetry}
            onBack={() => navigateWithTransition('landing', confirmedVehicle)}
            headingRef={floodHeadingRef}
          />
        </Suspense>
      ) : (
        <LandingPage
          initialConfirmedVehicle={confirmedVehicle}
          route={route}
          onOpenRouteDialog={() => setIsRouteDialogOpen(true)}
          lang={lang}
          onToggleLang={toggleLang}
          resolvedTheme={resolvedTheme}
          onToggleTheme={toggleTheme}
          onOpenSos={() => setIsSosOpen(true)}
          showVehicleChoices={showVehicleChoices}
          onToggleVehicleChoices={() => setShowVehicleChoices((prev) => !prev)}
          isRainPaused={isRainPaused}
          onToggleRain={() => setIsRainPaused((prev) => !prev)}
          isLiteMode={isLiteMode}
          onToggleLiteMode={toggleLiteMode}
          hydrology={hydrology}
          dataSource={dataSource}
          isTelemetryLoading={isTelemetryLoading}
          lastSyncedAt={lastSyncedAt}
          onProceed={(vehicle) =>
            navigateWithTransition('flood-levels', vehicle)
          }
          headingRef={landingHeadingRef}
        />
      )}

      <RouteSetupDialog
        key={routeRevision}
        isOpen={isRouteDialogOpen}
        initialRoute={route}
        lang={lang}
        resolvedTheme={resolvedTheme}
        isLiteMode={isLiteMode}
        onConfirmRoute={handleConfirmRoute}
        onClose={() => setIsRouteDialogOpen(false)}
      />

      <SosHotlinesDialog
        isOpen={isSosOpen}
        lang={lang}
        route={route}
        vehicle={confirmedVehicle}
        onClose={() => setIsSosOpen(false)}
      />
    </>
  )
}
