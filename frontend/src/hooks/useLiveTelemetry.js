import { useCallback, useEffect, useRef, useState } from 'react'
import {
  STREET_FLOOD_DATA,
  enrichCorridorWithGeo,
} from '../components/FloodLevels/streetFloodData'
import {
  estimateCorridorsFromHydrology,
  fetchLiveFloodLevels,
  fetchLiveHydrology,
} from '../components/FloodLevels/liveHydrologyClient'

const POLL_INTERVAL_MS = 60_000

async function loadTelemetrySnapshot({ forceRefresh = false, signal }) {
  const [hydrologyRes, corridorsRes] = await Promise.allSettled([
    fetchLiveHydrology({ forceRefresh, signal }),
    fetchLiveFloodLevels({ forceRefresh, signal }),
  ])

  const nextHydrology =
    hydrologyRes.status === 'fulfilled' ? hydrologyRes.value : null
  const hasPagasaLive =
    String(nextHydrology?.rainfall?.provider || '').includes('PAGASA') ||
    nextHydrology?.rivers?.telemetryType === 'water-level'
  const hasAnyLiveHydrology =
    nextHydrology?.rainfall?.source === 'live' ||
    nextHydrology?.rivers?.source === 'live'

  let nextRows = null
  let nextSource = 'offline'

  if (
    corridorsRes.status === 'fulfilled' &&
    Array.isArray(corridorsRes.value?.data) &&
    corridorsRes.value.data.length > 0
  ) {
    nextRows = corridorsRes.value.data.map(enrichCorridorWithGeo)
    nextSource = hasPagasaLive ? 'pagasa-live' : 'live-api'
  } else if (hasAnyLiveHydrology) {
    nextRows = estimateCorridorsFromHydrology(
      STREET_FLOOD_DATA,
      nextHydrology
    ).map(enrichCorridorWithGeo)
    nextSource = 'direct-open-meteo'
  }

  return {
    nextHydrology,
    nextRows,
    nextSource,
    synced: corridorsRes.status === 'fulfilled' || hasAnyLiveHydrology,
  }
}

export function useLiveTelemetry() {
  const [hydrology, setHydrology] = useState(null)
  const [floodRows, setFloodRows] = useState(() =>
    STREET_FLOOD_DATA.map(enrichCorridorWithGeo)
  )
  const [dataSource, setDataSource] = useState('connecting')
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState(null)

  const lastSyncedAtRef = useRef(0)
  const activeControllerRef = useRef(null)

  const runSync = useCallback(async ({ forceRefresh = false } = {}) => {
    activeControllerRef.current?.abort()
    const controller = new AbortController()
    activeControllerRef.current = controller

    try {
      const snapshot = await loadTelemetrySnapshot({
        forceRefresh,
        signal: controller.signal,
      })

      if (controller.signal.aborted) return

      if (snapshot.nextHydrology) {
        setHydrology(snapshot.nextHydrology)
      }
      if (snapshot.nextRows) {
        setFloodRows(snapshot.nextRows)
      }
      setDataSource(snapshot.nextSource)

      if (snapshot.synced) {
        lastSyncedAtRef.current = Date.now()
        setLastSyncedAt(new Date().toISOString())
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setDataSource('offline')
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    activeControllerRef.current = controller

    loadTelemetrySnapshot({ forceRefresh: false, signal: controller.signal })
      .then((snapshot) => {
        if (!active || controller.signal.aborted) return
        if (snapshot.nextHydrology) {
          setHydrology(snapshot.nextHydrology)
        }
        if (snapshot.nextRows) {
          setFloodRows(snapshot.nextRows)
        }
        setDataSource(snapshot.nextSource)
        if (snapshot.synced) {
          lastSyncedAtRef.current = Date.now()
          setLastSyncedAt(new Date().toISOString())
        }
      })
      .catch((error) => {
        if (active && error?.name !== 'AbortError') {
          setDataSource('offline')
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      runSync({ forceRefresh: false })
    }, POLL_INTERVAL_MS)

    const handleVisibilityChange = () => {
      if (document.hidden) return
      if (Date.now() - lastSyncedAtRef.current > POLL_INTERVAL_MS) {
        runSync({ forceRefresh: false })
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      activeControllerRef.current?.abort()
    }
  }, [runSync])

  const refresh = useCallback(() => {
    setIsRefreshing(true)
    return runSync({ forceRefresh: true })
  }, [runSync])

  return {
    hydrology,
    floodRows,
    dataSource,
    isLoading,
    isRefreshing,
    lastSyncedAt,
    refresh,
  }
}
