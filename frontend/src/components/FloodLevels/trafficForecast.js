const MAJOR_ARTERIALS = [
  'edsa',
  'c-5',
  'c5',
  'españa',
  'espana',
  'taft',
  'commonwealth',
  'quirino',
  'marcos',
  'samson',
  'macarthur',
  'roxas',
  'gil puyat',
  'buendia',
  'alabang',
  'aurora',
  'araneta',
  'maysilo',
  'santos',
  'sucat',
  'rizal ave',
  'c-4',
  'c4',
  'ortigas',
  'shaw',
]

export function getManilaClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(date)

  const getPart = (type) => parts.find((p) => p.type === type)?.value || ''
  const rawHour = parseInt(getPart('hour'), 10)
  const hour = Number.isFinite(rawHour) ? rawHour % 24 : date.getHours()
  const minute = parseInt(getPart('minute'), 10) || 0
  const weekday = getPart('weekday').toLowerCase()
  const isWeekend = weekday === 'sat' || weekday === 'sun'

  return { hour, minute, isWeekend }
}

function getTimeBaselineScore(clock) {
  const decimalHour = clock.hour + clock.minute / 60

  if (clock.isWeekend) {
    if (decimalHour >= 10 && decimalHour <= 20.5) return 1.0
    if (decimalHour >= 7 && decimalHour < 10) return 0.55
    return 0.2
  }

  // Weekday AM peak (06:30 - 09:30) or PM peak (16:30 - 20:30)
  if (
    (decimalHour >= 6.5 && decimalHour <= 9.5) ||
    (decimalHour >= 16.5 && decimalHour <= 20.5)
  ) {
    return 2.2
  }

  // Weekday midday / evening shoulder
  if (
    (decimalHour > 9.5 && decimalHour < 16.5) ||
    (decimalHour > 20.5 && decimalHour <= 22.0)
  ) {
    return 1.1
  }

  return 0.2
}

function resolveStationRain(row, hydrology) {
  const stations = hydrology?.rainfall?.stations
  if (Array.isArray(stations) && row?.stationId) {
    const matched = stations.find((s) => s.id === row.stationId)
    if (matched) {
      return {
        currentMmHr: Number(matched.currentMmHr ?? 0),
        next6hMm: Number(matched.next6hMm ?? 0),
      }
    }
  }
  return {
    currentMmHr: Number(hydrology?.rainfall?.currentMmHr ?? 0),
    next6hMm: Number(hydrology?.rainfall?.next6hMm ?? 0),
  }
}

function rainScore(mmHr) {
  if (mmHr >= 15) return 1.6
  if (mmHr >= 7.5) return 1.0
  if (mmHr >= 2.0) return 0.5
  return 0
}

function scoreToLevel(score) {
  if (score >= 2.65) return 'heavy'
  if (score >= 1.35) return 'moderate'
  return 'light'
}

function computeRowTrafficScore(row, hydrology, date, isForecastHour = false) {
  const clock = getManilaClock(date)
  let score = getTimeBaselineScore(clock)

  const streetLower = String(row?.street || '').toLowerCase()
  const isArterial = MAJOR_ARTERIALS.some((key) => streetLower.includes(key))
  score += isArterial ? 0.5 : 0.15

  const { currentMmHr, next6hMm } = resolveStationRain(row, hydrology)
  const effectiveMmHr = isForecastHour
    ? Math.max(currentMmHr, next6hMm / 6)
    : currentMmHr
  score += rainScore(effectiveMmHr)

  const depthCm = Number(row?.waterDepthCm ?? 0)
  const passStatus = row?.passability?.status
  if (depthCm >= 30 || passStatus === 'impassable') {
    score = Math.max(score + 2.0, 4.0)
  } else if (depthCm >= 15 || passStatus === 'caution') {
    score += 1.2
  } else if (depthCm >= 5) {
    score += 0.5
  }

  return score
}

export function estimateStreetTraffic(row, hydrology = null, date = new Date()) {
  const currentScore = computeRowTrafficScore(row, hydrology, date, false)
  const nextHourDate = new Date(date.getTime() + 60 * 60 * 1000)
  const nextScore = computeRowTrafficScore(row, hydrology, nextHourDate, true)

  return {
    level: scoreToLevel(currentScore),
    nextHourLevel: scoreToLevel(nextScore),
    score: currentScore,
  }
}

export function estimateRouteTraffic(
  routePlan,
  evaluatedRows,
  hydrology = null,
  date = new Date()
) {
  const routeRows = Array.isArray(evaluatedRows)
    ? evaluatedRows.filter((r) => r.onRoute || r.isRouteRoad)
    : []

  const aggregateFromList = (rows, isForecast) => {
    if (rows.length === 0) {
      const dummyRow = {
        street: `${routePlan?.originLabel || ''} ${routePlan?.destLabel || ''}`,
        waterDepthCm: routePlan?.status === 'blocked' ? 35 : 0,
        passability: { status: routePlan?.status === 'blocked' ? 'impassable' : 'passable' },
      }
      const fallbackDate = isForecast
        ? new Date(date.getTime() + 60 * 60 * 1000)
        : date
      return scoreToLevel(
        computeRowTrafficScore(dummyRow, hydrology, fallbackDate, isForecast)
      )
    }

    const levels = rows.map((r) =>
      isForecast
        ? r.traffic?.nextHourLevel ||
          estimateStreetTraffic(r, hydrology, date).nextHourLevel
        : r.traffic?.level || estimateStreetTraffic(r, hydrology, date).level
    )

    const heavyCount = levels.filter((lvl) => lvl === 'heavy').length
    const modCount = levels.filter((lvl) => lvl === 'moderate').length

    if (
      (!isForecast && routePlan?.status === 'blocked') ||
      heavyCount >= 1 && (heavyCount / levels.length >= 0.4 || rows.some((r) => r.passability?.status === 'impassable'))
    ) {
      return 'heavy'
    }
    if (heavyCount > 0 || modCount >= 1) {
      return heavyCount > 0 && rows.length === 1 ? 'heavy' : 'moderate'
    }
    return 'light'
  }

  return {
    level: aggregateFromList(routeRows, false),
    nextHourLevel: aggregateFromList(routeRows, true),
  }
}
