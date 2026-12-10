const RAINFALL_STATIONS = [
  {
    id: 'manila',
    name: 'Manila',
    gaugeName: 'Fort Santiago',
    lat: 14.5944,
    lng: 120.9704,
  },
  {
    id: 'quezon-city',
    name: 'Quezon City',
    gaugeName: 'Science Garden',
    lat: 14.6448,
    lng: 121.0445,
  },
  {
    id: 'marikina',
    name: 'Marikina',
    gaugeName: 'Marikina (Youth Camp)',
    lat: 14.6507,
    lng: 121.1029,
  },
  {
    id: 'makati-pasay',
    name: 'Makati / Pasay',
    gaugeName: 'Airport (PAGASA)',
    lat: 14.5176,
    lng: 121.0198,
  },
  {
    id: 'mandaluyong',
    name: 'Mandaluyong',
    gaugeName: 'Mandaluyong',
    lat: 14.5794,
    lng: 121.0359,
  },
  {
    id: 'pasig',
    name: 'Pasig',
    gaugeName: 'Napindan-2',
    lat: 14.5572,
    lng: 121.0748,
  },
  {
    id: 'caloocan-valenzuela',
    name: 'Caloocan / Valenzuela',
    gaugeName: 'Valenzuela NHS',
    lat: 14.682,
    lng: 120.982,
  },
  {
    id: 'paranaque-taguig',
    name: 'Taguig / Parañaque',
    gaugeName: 'Airport (PAGASA)',
    lat: 14.489,
    lng: 121.028,
  },
]

const RIVER_BASINS = [
  {
    id: 'pasig-river',
    name: 'Pasig River',
    lat: 14.5794,
    lng: 121.0359,
    elevatedThreshold: 150,
    highThreshold: 280,
  },
  {
    id: 'marikina-river',
    name: 'Marikina River',
    lat: 14.6333,
    lng: 121.1,
    elevatedThreshold: 15,
    highThreshold: 45,
  },
  {
    id: 'tullahan-river',
    name: 'Tullahan River',
    lat: 14.682,
    lng: 121.0,
    elevatedThreshold: 10,
    highThreshold: 30,
  },
]

const TIER_PRIORITY = {
  clear: 0,
  light: 1,
  yellow: 2,
  orange: 3,
  red: 4,
}

function createTimedSignal(userSignal, timeoutMs = 10_000) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  return userSignal ? AbortSignal.any([userSignal, timeoutSignal]) : timeoutSignal
}

function classifyPagasaTier(mmPerHour) {
  if (mmPerHour >= 30) return 'red'
  if (mmPerHour >= 15) return 'orange'
  if (mmPerHour >= 7.5) return 'yellow'
  if (mmPerHour > 0) return 'light'
  return 'clear'
}

function depthLabelForCm(cm) {
  if (cm <= 0) return 'Dry'
  if (cm <= 20) return 'Gutter Deep'
  if (cm <= 38) return 'Half-Tire'
  if (cm <= 55) return 'Knee Deep'
  return 'Waist Deep'
}

function toManilaIso(timeStr) {
  const clean = String(timeStr || '').trim()
  if (!clean) return null
  if (clean.includes('+') || clean.endsWith('Z')) return clean
  return clean.length === 16 ? `${clean}:00+08:00` : `${clean}+08:00`
}

function summarizeHourlyWindow(hourly = {}, currentTime = '') {
  const times = Array.isArray(hourly.time) ? hourly.time : []
  const precips = Array.isArray(hourly.precipitation)
    ? hourly.precipitation
    : []
  const probs = Array.isArray(hourly.precipitation_probability)
    ? hourly.precipitation_probability
    : []

  let startIdx = 0
  const prefix = String(currentTime).slice(0, 13)
  if (prefix && times.length > 0) {
    const found = times.findIndex((slot) => String(slot).startsWith(prefix))
    if (found >= 0) startIdx = found
  }

  let past3h = 0
  for (let i = Math.max(0, startIdx - 3); i < startIdx; i++) {
    past3h += Number(precips[i] ?? 0)
  }

  let past6h = 0
  for (let i = Math.max(0, startIdx - 6); i < startIdx; i++) {
    past6h += Number(precips[i] ?? 0)
  }

  let next6h = 0
  let maxProb = 0
  const limit = Math.min(precips.length, startIdx + 6)
  for (let i = startIdx; i < limit; i++) {
    next6h += Number(precips[i] ?? 0)
    const prob = Number(probs[i] ?? 0)
    if (prob > maxProb) maxProb = prob
  }

  return {
    currentHourPrecipMm: Math.round(Number(precips[startIdx] ?? 0) * 100) / 100,
    observed3hMm: Math.round(past3h * 100) / 100,
    observed6hMm: Math.round(past6h * 100) / 100,
    next6hRainMm: Math.round(next6h * 100) / 100,
    next6hMaxProb: Math.round(maxProb),
  }
}

async function fetchDirectOpenMeteoWeather(signal) {
  const params = new URLSearchParams({
    latitude: RAINFALL_STATIONS.map((s) => s.lat).join(','),
    longitude: RAINFALL_STATIONS.map((s) => s.lng).join(','),
    current:
      'precipitation,rain,showers,weather_code,temperature_2m,relative_humidity_2m,wind_speed_10m',
    hourly: 'precipitation,precipitation_probability',
    past_hours: '6',
    forecast_hours: '6',
    timezone: 'Asia/Manila',
  })

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: createTimedSignal(signal, 10_000),
  })
  if (!res.ok) throw new Error(`Weather HTTP ${res.status}`)
  const json = await res.json()
  const entries = Array.isArray(json) ? json : [json]

  let maxPrecipitationMm = 0
  let maxNext6hRainMm = 0
  let maxNext6hProb = 0
  let alertLevel = 'clear'
  let observedAt = null
  let weatherSummary = null
  const stations = []

  RAINFALL_STATIONS.forEach((meta, idx) => {
    const entry = entries[idx]
    if (!entry) return
    const current = entry.current || {}
    const hourly = entry.hourly || {}

    const interval = Math.max(60, Number(current.interval ?? 900))
    const rateMultiplier = 3600 / interval
    const currentRateMmH =
      Math.round(Number(current.precipitation ?? 0) * rateMultiplier * 100) / 100
    const rainMm =
      Math.round(Number(current.rain ?? 0) * rateMultiplier * 100) / 100
    const showersMm =
      Math.round(Number(current.showers ?? 0) * rateMultiplier * 100) / 100
    const weatherCode = Number(current.weather_code ?? 0)

    const {
      currentHourPrecipMm,
      observed3hMm,
      observed6hMm,
      next6hRainMm,
      next6hMaxProb,
    } = summarizeHourlyWindow(hourly, current.time || '')

    const precipitationMm =
      Math.round(Math.max(currentRateMmH, currentHourPrecipMm) * 100) / 100
    const stationObservedAt = toManilaIso(current.time)
    if (stationObservedAt && (!observedAt || stationObservedAt > observedAt)) {
      observedAt = stationObservedAt
    }

    if (!weatherSummary && current.temperature_2m != null) {
      weatherSummary = {
        temperatureC: Math.round(Number(current.temperature_2m) * 10) / 10,
        humidityPct:
          current.relative_humidity_2m != null
            ? Math.round(Number(current.relative_humidity_2m))
            : null,
        windKmh:
          current.wind_speed_10m != null
            ? Math.round(Number(current.wind_speed_10m) * 10) / 10
            : null,
        weatherCode,
      }
    }

    const tier = classifyPagasaTier(precipitationMm)

    if (precipitationMm > maxPrecipitationMm) {
      maxPrecipitationMm = precipitationMm
    }
    if (next6hRainMm > maxNext6hRainMm) {
      maxNext6hRainMm = next6hRainMm
    }
    if (next6hMaxProb > maxNext6hProb) {
      maxNext6hProb = next6hMaxProb
    }
    if ((TIER_PRIORITY[tier] ?? 0) > (TIER_PRIORITY[alertLevel] ?? 0)) {
      alertLevel = tier
    }

    stations.push({
      id: meta.id,
      name: meta.name,
      gaugeName: meta.gaugeName,
      lat: meta.lat,
      lng: meta.lng,
      precipitationMm,
      rainMm,
      showersMm,
      observed10mMm: null,
      observed1hMm: precipitationMm,
      observed3hMm,
      observed6hMm,
      observed24hMm: null,
      weatherCode,
      next6hRainMm,
      next6hMaxProb,
      observedAt: stationObservedAt,
      stationSource: 'open-meteo',
      tier,
    })
  })

  return {
    source: stations.length > 0 ? 'live' : 'unavailable',
    provider: 'Open-Meteo Weather API',
    fetchedAt: new Date().toISOString(),
    observedAt,
    alertLevel: stations.length > 0 ? alertLevel : 'unknown',
    maxPrecipitationMm:
      stations.length > 0 ? Math.round(maxPrecipitationMm * 100) / 100 : null,
    maxNext6hRainMm:
      stations.length > 0 ? Math.round(maxNext6hRainMm * 100) / 100 : null,
    maxNext6hProb: stations.length > 0 ? maxNext6hProb : null,
    weatherSummary,
    stations,
  }
}

async function fetchDirectOpenMeteoFlood(signal) {
  const params = new URLSearchParams({
    latitude: RIVER_BASINS.map((b) => b.lat).join(','),
    longitude: RIVER_BASINS.map((b) => b.lng).join(','),
    daily: 'river_discharge,river_discharge_max',
    past_days: '1',
    forecast_days: '7',
  })

  const res = await fetch(`https://flood-api.open-meteo.com/v1/flood?${params}`, {
    signal: createTimedSignal(signal, 10_000),
  })
  if (!res.ok) throw new Error(`Flood HTTP ${res.status}`)
  const json = await res.json()
  const entries = Array.isArray(json) ? json : [json]
  const basins = []

  RIVER_BASINS.forEach((meta, idx) => {
    const entry = entries[idx]
    const daily = entry?.daily || {}
    const discharges = Array.isArray(daily.river_discharge)
      ? daily.river_discharge
      : []
    const dischargeMaxes = Array.isArray(daily.river_discharge_max)
      ? daily.river_discharge_max
      : []
    if (discharges.length === 0) return

    const yesterdayM3s = Math.round(Number(discharges[0] ?? 0) * 100) / 100
    const currentM3s =
      Math.round(Number(discharges[1] ?? discharges[0] ?? 0) * 100) / 100

    const pool = (dischargeMaxes.length > 0 ? dischargeMaxes : discharges).filter(
      (v) => typeof v === 'number' && Number.isFinite(v)
    )
    const peak7dM3s =
      pool.length > 0 ? Math.round(Math.max(...pool) * 100) / 100 : currentM3s

    let trend = 'steady'
    if (currentM3s > yesterdayM3s * 1.15 && currentM3s - yesterdayM3s > 0.5) {
      trend = 'rising'
    } else if (
      currentM3s < yesterdayM3s * 0.85 &&
      yesterdayM3s - currentM3s > 0.5
    ) {
      trend = 'subsiding'
    }

    let riskLevel = 'normal'
    if (currentM3s >= meta.highThreshold) {
      riskLevel = 'high'
    } else if (currentM3s >= meta.elevatedThreshold) {
      riskLevel = 'elevated'
    }

    basins.push({
      id: meta.id,
      name: meta.name,
      lat: meta.lat,
      lng: meta.lng,
      yesterdayM3s,
      currentM3s,
      peak7dM3s,
      trend,
      riskLevel,
    })
  })

  return {
    source: basins.length > 0 ? 'live' : 'unavailable',
    telemetryType: 'discharge',
    provider: 'Open-Meteo Flood API (GloFAS)',
    fetchedAt: new Date().toISOString(),
    observedAt: new Date().toISOString(),
    basins,
  }
}

export async function fetchLiveHydrology({ forceRefresh = false, signal } = {}) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
  const suffix = forceRefresh ? '?refresh=1' : ''

  try {
    const res = await fetch(`${baseUrl}/api/live-hydrology${suffix}`, {
      signal: createTimedSignal(signal, 10_000),
    })
    if (res.ok) {
      const json = await res.json()
      if (json?.rainfall && json?.rivers) {
        return { ...json, via: 'laravel' }
      }
    }
  } catch (error) {
    if (error?.name === 'AbortError' && signal?.aborted) throw error
  }

  const [weatherRes, floodRes] = await Promise.allSettled([
    fetchDirectOpenMeteoWeather(signal),
    fetchDirectOpenMeteoFlood(signal),
  ])

  const rainfall =
    weatherRes.status === 'fulfilled'
      ? weatherRes.value
      : {
          source: 'unavailable',
          provider: 'Open-Meteo Weather API',
          fetchedAt: new Date().toISOString(),
          observedAt: null,
          alertLevel: 'unknown',
          maxPrecipitationMm: null,
          maxNext6hRainMm: null,
          maxNext6hProb: null,
          weatherSummary: null,
          stations: [],
        }

  const rivers =
    floodRes.status === 'fulfilled'
      ? floodRes.value
      : {
          source: 'unavailable',
          telemetryType: 'discharge',
          provider: 'Open-Meteo Flood API (GloFAS)',
          fetchedAt: new Date().toISOString(),
          observedAt: null,
          basins: [],
        }

  return {
    updatedAt: new Date().toISOString(),
    via: 'direct-open-meteo',
    rainfall,
    rivers,
  }
}

export async function fetchLiveFloodLevels({ forceRefresh = false, signal } = {}) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
  const suffix = forceRefresh ? '?refresh=1' : ''

  const res = await fetch(`${baseUrl}/api/flood-levels${suffix}`, {
    signal: createTimedSignal(signal, 10_000),
  })
  if (!res.ok) {
    throw new Error(`Flood levels HTTP ${res.status}`)
  }
  return res.json()
}

export function estimateSingleCorridorFromHydrology(row, hydrology) {
  const rainfall = hydrology?.rainfall
  const rivers = hydrology?.rivers
  const hasRainfall =
    rainfall?.source === 'live' &&
    Array.isArray(rainfall.stations) &&
    rainfall.stations.length > 0
  const hasRivers =
    rivers?.source === 'live' &&
    Array.isArray(rivers.basins) &&
    rivers.basins.length > 0

  if (!hasRainfall && !hasRivers) {
    return row
  }

  const stations = rainfall?.stations || []
  const basins = rivers?.basins || []
  const telemetryType = rivers?.telemetryType || 'discharge'
  const isPagasa =
    String(rainfall?.provider || '').includes('PAGASA') ||
    telemetryType === 'water-level'

  const station =
    stations.find((s) => s.id === row.stationId) || stations[0] || null
  const riverTargetId =
    telemetryType === 'water-level'
      ? row.riverId
      : row.fallbackRiverId || row.riverId
  const river =
    basins.find((b) => b.id === riverTargetId) ||
    basins.find((b) => b.id !== 'tullahan-lamesa') ||
    null

  const rateMmH = Number(station?.precipitationMm ?? 0)
  const past3hMm = Number(station?.observed3hMm ?? 0)
  const past6hMm = Number(station?.observed6hMm ?? 0)

  let exceedance = 0
  let riverReadout = ''
  if (river) {
    if (telemetryType === 'water-level') {
      const wl = Number(river.waterLevelM ?? 0)
      const alert =
        river.alertLevelM != null ? Number(river.alertLevelM) : null
      if (alert != null && wl > alert) {
        exceedance = wl - alert
      }
      riverReadout = `${river.name} ${wl.toFixed(2)} m`
    } else {
      const currentM3s = Number(river.currentM3s ?? 0)
      const meta = RIVER_BASINS.find((b) => b.id === river.id)
      const elevated = meta?.elevatedThreshold ?? 100
      const high = meta?.highThreshold ?? 200
      if (currentM3s > elevated) {
        exceedance = (currentM3s - elevated) / Math.max(1, high - elevated)
      }
      riverReadout = `${river.name} ${currentM3s.toFixed(1)} m³/s`
    }
  }

  const stationLabel = station?.gaugeName || station?.name || 'Metro Manila'
  const observedAtIso =
    station?.observedAt ||
    rainfall?.observedAt ||
    rivers?.observedAt ||
    new Date().toISOString()
  const telemetrySource = isPagasa ? 'pagasa-live' : 'open-meteo-live'

  if (rateMmH < 2 && past3hMm < 5 && past6hMm < 10 && exceedance <= 0) {
    return {
      ...row,
      waterDepthCm: 0,
      depthLabel: 'Dry',
      trend: 'steady',
      updatedAt: 'Live',
      observedAtIso,
      telemetrySource,
      advisory: `Clear pavement; ${stationLabel} ${rateMmH.toFixed(1)} mm/h${riverReadout ? ` · ${riverReadout}` : ''}.`,
    }
  }

  const rainSignal =
    Math.max(0, (rateMmH - 2) * 1.15) +
    Math.max(0, (past3hMm - 5) * 0.45) +
    Math.max(0, (past6hMm - 12) * 0.18)
  const riverSignal = exceedance > 0 ? exceedance * 28 + 10 : 0
  const basinFactor = Number(row.basinFactor ?? 1)
  const waterDepthCm = Math.min(
    120,
    Math.max(0, Math.round((rainSignal + riverSignal) * basinFactor))
  )

  let trend = 'steady'
  if (rateMmH >= 15 || river?.trend === 'rising') {
    trend = 'rising'
  } else if (rateMmH < 2 && river?.trend === 'subsiding') {
    trend = 'subsiding'
  }

  return {
    ...row,
    waterDepthCm,
    depthLabel: depthLabelForCm(waterDepthCm),
    trend,
    updatedAt: 'Live',
    observedAtIso,
    telemetrySource,
    advisory: `Live telemetry: ${stationLabel} ${rateMmH.toFixed(1)} mm/h (3h: ${past3hMm.toFixed(1)} mm)${riverReadout ? ` · ${riverReadout}` : ''}.`,
  }
}

export function estimateCorridorsFromHydrology(baseCorridors, hydrology) {
  const rainfall = hydrology?.rainfall
  const rivers = hydrology?.rivers
  const hasRainfall =
    rainfall?.source === 'live' &&
    Array.isArray(rainfall.stations) &&
    rainfall.stations.length > 0
  const hasRivers =
    rivers?.source === 'live' &&
    Array.isArray(rivers.basins) &&
    rivers.basins.length > 0

  if (!hasRainfall && !hasRivers) {
    return baseCorridors
  }

  return baseCorridors.map((row) =>
    estimateSingleCorridorFromHydrology(row, hydrology)
  )
}

export async function fetchRainViewerFrames({ signal } = {}) {
  const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
    signal: createTimedSignal(signal, 10_000),
  })
  if (!res.ok) throw new Error(`RainViewer HTTP ${res.status}`)
  const data = await res.json()
  const host = data?.host || 'https://tilecache.rainviewer.com'
  const past = Array.isArray(data?.radar?.past) ? data.radar.past : []
  const nowcast = Array.isArray(data?.radar?.nowcast) ? data.radar.nowcast : []
  const frames = [...past, ...nowcast]
  const latestPastIdx = past.length > 0 ? past.length - 1 : 0

  return {
    host,
    frames,
    latestPastIdx,
  }
}
