const RAINFALL_STATIONS = [
  { id: 'manila', name: 'Manila', lat: 14.5995, lng: 120.9842 },
  { id: 'quezon-city', name: 'Quezon City', lat: 14.676, lng: 121.0437 },
  { id: 'marikina', name: 'Marikina', lat: 14.6507, lng: 121.1029 },
  { id: 'makati-pasay', name: 'Makati / Pasay', lat: 14.5547, lng: 121.0244 },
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

function classifyPagasaTier(mmPerHour) {
  if (mmPerHour >= 30) return 'red'
  if (mmPerHour >= 15) return 'orange'
  if (mmPerHour >= 7.5) return 'yellow'
  if (mmPerHour > 0) return 'light'
  return 'clear'
}

function summarizeNext6Hours(hourly = {}, currentTime = '') {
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

  let sumRain = 0
  let maxProb = 0
  const limit = Math.min(precips.length, startIdx + 6)
  for (let i = startIdx; i < limit; i++) {
    sumRain += Number(precips[i] ?? 0)
    const prob = Number(probs[i] ?? 0)
    if (prob > maxProb) maxProb = prob
  }

  return {
    next6hRainMm: Math.round(sumRain * 100) / 100,
    next6hMaxProb: Math.round(maxProb),
  }
}

async function fetchDirectOpenMeteoWeather(signal) {
  const params = new URLSearchParams({
    latitude: RAINFALL_STATIONS.map((s) => s.lat).join(','),
    longitude: RAINFALL_STATIONS.map((s) => s.lng).join(','),
    current: 'precipitation,rain,showers,weather_code',
    hourly: 'precipitation,precipitation_probability',
    forecast_days: '1',
    timezone: 'Asia/Manila',
  })

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal,
  })
  if (!res.ok) throw new Error(`Weather HTTP ${res.status}`)
  const json = await res.json()
  const entries = Array.isArray(json) ? json : [json]

  let maxPrecipitationMm = 0
  let maxNext6hProb = 0
  let alertLevel = 'clear'
  const stations = []

  RAINFALL_STATIONS.forEach((meta, idx) => {
    const entry = entries[idx]
    if (!entry) return
    const current = entry.current || {}
    const hourly = entry.hourly || {}

    const precipitationMm = Math.round(Number(current.precipitation ?? 0) * 100) / 100
    const rainMm = Math.round(Number(current.rain ?? 0) * 100) / 100
    const showersMm = Math.round(Number(current.showers ?? 0) * 100) / 100
    const weatherCode = Number(current.weather_code ?? 0)
    const { next6hRainMm, next6hMaxProb } = summarizeNext6Hours(
      hourly,
      current.time || ''
    )
    const tier = classifyPagasaTier(precipitationMm)

    if (precipitationMm > maxPrecipitationMm) {
      maxPrecipitationMm = precipitationMm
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
      lat: meta.lat,
      lng: meta.lng,
      precipitationMm,
      rainMm,
      showersMm,
      weatherCode,
      next6hRainMm,
      next6hMaxProb,
      tier,
    })
  })

  return {
    source: stations.length > 0 ? 'live' : 'unavailable',
    provider: 'Open-Meteo Weather API',
    fetchedAt: new Date().toISOString(),
    alertLevel: stations.length > 0 ? alertLevel : 'unknown',
    maxPrecipitationMm:
      stations.length > 0 ? Math.round(maxPrecipitationMm * 100) / 100 : null,
    maxNext6hProb: stations.length > 0 ? maxNext6hProb : null,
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
    signal,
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
    provider: 'Open-Meteo Flood API (GloFAS)',
    fetchedAt: new Date().toISOString(),
    basins,
  }
}

export async function fetchLiveHydrology({ forceRefresh = false, signal } = {}) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
  const suffix = forceRefresh ? '?refresh=1' : ''

  try {
    const res = await fetch(`${baseUrl}/api/live-hydrology${suffix}`, { signal })
    if (res.ok) {
      const json = await res.json()
      if (json?.rainfall && json?.rivers) {
        return { ...json, via: 'laravel' }
      }
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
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
          alertLevel: 'unknown',
          maxPrecipitationMm: null,
          maxNext6hProb: null,
          stations: [],
        }

  const rivers =
    floodRes.status === 'fulfilled'
      ? floodRes.value
      : {
          source: 'unavailable',
          provider: 'Open-Meteo Flood API (GloFAS)',
          fetchedAt: new Date().toISOString(),
          basins: [],
        }

  return {
    updatedAt: new Date().toISOString(),
    via: 'direct-open-meteo',
    rainfall,
    rivers,
  }
}

export async function fetchRainViewerFrames({ signal } = {}) {
  const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
    signal,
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
