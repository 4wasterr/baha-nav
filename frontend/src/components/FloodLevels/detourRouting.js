import { STREET_FLOOD_DATA, evaluatePassability } from './streetFloodData'

const NCR_CENTER = { lat: 14.5995, lng: 121.012 }

export function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export async function searchPlacesMetroManila(query, signal) {
  const clean = query.trim()
  if (clean.length < 2) return []

  // Local instant matches first
  const localMatches = STREET_FLOOD_DATA.filter(
    (c) =>
      c.street.toLowerCase().includes(clean.toLowerCase()) ||
      c.area.toLowerCase().includes(clean.toLowerCase()) ||
      c.segment.toLowerCase().includes(clean.toLowerCase())
  ).map((c) => ({
    label: `${c.street}, ${c.area}`,
    lat: c.lat,
    lng: c.lng,
    source: 'corridor',
  }))

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      clean
    )}&bbox=120.85,14.35,121.20,14.80&limit=5`
    const res = await fetch(url, { signal })
    if (!res.ok) return localMatches.slice(0, 5)
    const json = await res.json()
    const features = Array.isArray(json?.features) ? json.features : []
    const photonPlaces = features
      .map((f) => {
        const coords = f?.geometry?.coordinates
        const props = f?.properties || {}
        if (!Array.isArray(coords) || coords.length < 2) return null
        const parts = [
          props.name,
          props.street,
          props.district || props.city || props.state,
        ].filter(Boolean)
        const label = Array.from(new Set(parts)).join(', ')
        if (!label) return null
        return {
          label,
          lat: coords[1],
          lng: coords[0],
          source: 'photon',
        }
      })
      .filter(Boolean)

    const merged = [...localMatches, ...photonPlaces]
    const seen = new Set()
    return merged
      .filter((item) => {
        const key = item.label.toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, 6)
  } catch {
    return localMatches.slice(0, 5)
  }
}

export async function reverseGeocodeCoords(lat, lng) {
  const nearest = findNearestCorridor(lat, lng, STREET_FLOOD_DATA)
  const fallbackLabel = nearest
    ? `Near ${nearest.street}, ${nearest.area}`
    : `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`

  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`,
      { signal: AbortSignal.timeout(3500) }
    )
    if (!res.ok) return fallbackLabel
    const json = await res.json()
    const props = json?.features?.[0]?.properties
    if (!props) return fallbackLabel
    const parts = [
      props.name || props.street,
      props.district || props.city,
    ].filter(Boolean)
    return parts.length > 0 ? parts.join(', ') : fallbackLabel
  } catch {
    return fallbackLabel
  }
}

export function findNearestCorridor(lat, lng, corridors) {
  let best = null
  let bestDist = Infinity
  for (const c of corridors) {
    if (typeof c.lat !== 'number' || typeof c.lng !== 'number') continue
    const d = haversineKm({ lat, lng }, { lat: c.lat, lng: c.lng })
    if (d < bestDist) {
      bestDist = d
      best = c
    }
  }
  return best
}

function hasLocalCoordMatch(label, explicitCoords, floodRows) {
  if (
    explicitCoords &&
    typeof explicitCoords.lat === 'number' &&
    typeof explicitCoords.lng === 'number'
  ) {
    return true
  }

  const text = (label || '').toLowerCase()
  if (/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/.test(text)) {
    return true
  }

  if (
    floodRows.some(
      (r) =>
        text.includes(r.street.toLowerCase().replace('ñ', 'n')) ||
        text.includes(r.street.toLowerCase())
    )
  ) {
    return true
  }

  return floodRows.some((r) =>
    r.area
      .toLowerCase()
      .split('/')
      .some((part) => text.includes(part.trim()))
  )
}

export function resolveEndpointCoords(label, explicitCoords, floodRows) {
  if (
    explicitCoords &&
    typeof explicitCoords.lat === 'number' &&
    typeof explicitCoords.lng === 'number'
  ) {
    return explicitCoords
  }

  const text = (label || '').toLowerCase()
  const gpsMatch = text.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/)
  if (gpsMatch) {
    return { lat: parseFloat(gpsMatch[1]), lng: parseFloat(gpsMatch[2]) }
  }

  const byStreet = floodRows.find((r) =>
    text.includes(r.street.toLowerCase().replace('ñ', 'n')) ||
    text.includes(r.street.toLowerCase())
  )
  if (byStreet) return { lat: byStreet.lat, lng: byStreet.lng }

  const byArea = floodRows.find((r) =>
    r.area
      .toLowerCase()
      .split('/')
      .some((part) => text.includes(part.trim()))
  )
  if (byArea) return { lat: byArea.lat, lng: byArea.lng }

  return NCR_CENTER
}

function pointToSegmentDistKm(p, a, b) {
  const dx = b.lat - a.lat
  const dy = b.lng - a.lng
  if (dx === 0 && dy === 0) return haversineKm(p, a)
  const t = Math.max(
    0,
    Math.min(1, ((p.lat - a.lat) * dx + (p.lng - a.lng) * dy) / (dx * dx + dy * dy))
  )
  return haversineKm(p, { lat: a.lat + t * dx, lng: a.lng + t * dy })
}

function minDistToPolylineKm(point, polyline) {
  let min = Infinity
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = pointToSegmentDistKm(
      point,
      { lat: polyline[i][0], lng: polyline[i][1] },
      { lat: polyline[i + 1][0], lng: polyline[i + 1][1] }
    )
    if (d < min) min = d
  }
  return min
}

export async function computeFloodAwareRoute({
  route,
  vehicle,
  floodRows,
  signal,
}) {
  if (!route) return null

  let originCoords = route.originCoords ?? null
  let destCoords = route.destinationCoords ?? null

  const needsOriginGeocode =
    !hasLocalCoordMatch(route.origin, originCoords, floodRows) &&
    Boolean(route.origin?.trim())
  const needsDestGeocode =
    !hasLocalCoordMatch(route.destination, destCoords, floodRows) &&
    Boolean(route.destination?.trim())

  if (needsOriginGeocode || needsDestGeocode) {
    const [originMatches, destMatches] = await Promise.all([
      needsOriginGeocode
        ? searchPlacesMetroManila(route.origin, signal).catch(() => [])
        : Promise.resolve([]),
      needsDestGeocode
        ? searchPlacesMetroManila(route.destination, signal).catch(() => [])
        : Promise.resolve([]),
    ])
    if (originMatches[0]) {
      originCoords = { lat: originMatches[0].lat, lng: originMatches[0].lng }
    }
    if (destMatches[0]) {
      destCoords = { lat: destMatches[0].lat, lng: destMatches[0].lng }
    }
  }

  const originPt = resolveEndpointCoords(
    route.origin,
    originCoords,
    floodRows
  )
  const destPt = resolveEndpointCoords(
    route.destination,
    destCoords,
    floodRows
  )

  let directPath = [
    [originPt.lat, originPt.lng],
    [destPt.lat, destPt.lng],
  ]
  let directKm = Math.max(1.2, haversineKm(originPt, destPt) * 1.28)
  let baseMins = Math.max(6, Math.round((directKm / 22) * 60))

  try {
    const osrmSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(3800)])
      : AbortSignal.timeout(3800)

    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originPt.lng},${originPt.lat};${destPt.lng},${destPt.lat}?overview=full&geometries=geojson`
    const res = await fetch(osrmUrl, { signal: osrmSignal })

    if (res.ok) {
      const json = await res.json()
      const osrmRoute = json?.routes?.[0]
      if (osrmRoute?.geometry?.coordinates?.length > 1) {
        directPath = osrmRoute.geometry.coordinates.map(([lng, lat]) => [
          lat,
          lng,
        ])
        directKm = Math.max(0.5, osrmRoute.distance / 1000)
        baseMins = Math.max(4, Math.round(osrmRoute.duration / 60))
      }
    }
  } catch {
    // Offline or timeout: keep geometric fallback path
  }

  // Find flooded corridors along or near the route
  const onRouteCorridors = floodRows.filter((c) => {
    const dist = minDistToPolylineKm({ lat: c.lat, lng: c.lng }, directPath)
    if (dist <= 1.6) return true
    const text = `${route.origin} ${route.destination}`.toLowerCase()
    return text.includes(c.street.toLowerCase())
  })

  const evaluated = onRouteCorridors.map((c) => ({
    ...c,
    passability: evaluatePassability(c.waterDepthCm, vehicle.maxSafeCm),
  }))

  const blocked = evaluated.filter((c) => c.passability.status === 'impassable')
  const caution = evaluated.filter((c) => c.passability.status === 'caution')

  // Rain & wading slowdown factor
  const rainDelayMins = Math.round(directKm * 1.4) + caution.length * 4
  const directFloodAdjustedMins = baseMins + rainDelayMins

  let bypass = null
  if (blocked.length > 0) {
    const primaryBlocked = blocked[0]
    const bypassMeta = primaryBlocked.bypass
    const extraKm = bypassMeta?.distanceKm ?? 1.8
    const extraMins = bypassMeta?.extraMinutes ?? 8

    // Build safe bypass polyline routing around blocked node via bypass waypoints
    const bypassPoints = bypassMeta?.path?.length
      ? bypassMeta.path
      : [
          [originPt.lat, originPt.lng],
          [primaryBlocked.lat + 0.008, primaryBlocked.lng + 0.008],
          [destPt.lat, destPt.lng],
        ]

    bypass = {
      path: [
        [originPt.lat, originPt.lng],
        ...bypassPoints,
        [destPt.lat, destPt.lng],
      ],
      name: bypassMeta?.name || 'Elevated Dry Detour Corridor',
      note:
        bypassMeta?.note ||
        `Avoid ${primaryBlocked.street} via elevated dry parallel street.`,
      totalKm: Number((directKm + extraKm).toFixed(1)),
      etaMins: baseMins + Math.round(directKm * 0.9) + extraMins,
      avoidedStreets: blocked.map((b) => b.street),
    }
  }

  return {
    originLabel: route.origin,
    destLabel: route.destination,
    originPt,
    destPt,
    directPath,
    directKm: Number(directKm.toFixed(1)),
    directEtaMins: directFloodAdjustedMins,
    blocked,
    caution,
    onRouteIds: new Set(onRouteCorridors.map((c) => c.id)),
    bypass,
    status:
      blocked.length > 0
        ? 'blocked'
        : caution.length > 0
          ? 'caution'
          : 'safe',
  }
}
