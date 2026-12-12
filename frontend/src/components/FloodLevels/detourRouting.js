import { STREET_FLOOD_DATA, evaluatePassability } from './streetFloodData'
import {
  googleAutocompleteMetroManila,
  googleResolvePlaceCoords,
  googleReverseGeocode,
  hasGoogleMapsKey,
} from '../../utils/googleMapsClient'

const NCR_CENTER = { lat: 14.5995, lng: 121.012 }

export const NCR_CITY_CENTROIDS = [
  {
    key: 'north caloocan',
    lat: 14.7485,
    lng: 121.0458,
    area: 'Caloocan',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'monumento',
    lat: 14.6572,
    lng: 120.9838,
    area: 'Caloocan',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'sangandaan',
    lat: 14.6592,
    lng: 120.9685,
    area: 'Caloocan',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'caloocan',
    lat: 14.6572,
    lng: 120.9838,
    area: 'Caloocan',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'valenzuela',
    lat: 14.6915,
    lng: 120.9772,
    area: 'Valenzuela',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'malabon',
    lat: 14.6625,
    lng: 120.9567,
    area: 'Malabon / Navotas',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'navotas',
    lat: 14.6667,
    lng: 120.9417,
    area: 'Malabon / Navotas',
    stationId: 'caloocan-valenzuela',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'novaliches',
    lat: 14.7285,
    lng: 121.0448,
    area: 'Quezon City',
    stationId: 'quezon-city',
    riverId: 'tullahan-ugong',
    fallbackRiverId: 'tullahan-river',
  },
  {
    key: 'cubao',
    lat: 14.6195,
    lng: 121.0532,
    area: 'Quezon City',
    stationId: 'quezon-city',
    riverId: 'san-juan-river',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'quezon city',
    lat: 14.6448,
    lng: 121.0445,
    area: 'Quezon City',
    stationId: 'quezon-city',
    riverId: 'san-juan-river',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'marikina',
    lat: 14.6347,
    lng: 121.0942,
    area: 'Marikina',
    stationId: 'marikina',
    riverId: 'marikina-sto-nino',
    fallbackRiverId: 'marikina-river',
  },
  {
    key: 'san juan',
    lat: 14.6042,
    lng: 121.0285,
    area: 'San Juan',
    stationId: 'mandaluyong',
    riverId: 'san-juan-river',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'ortigas',
    lat: 14.5872,
    lng: 121.0567,
    area: 'Mandaluyong',
    stationId: 'mandaluyong',
    riverId: 'san-juan-river',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'mandaluyong',
    lat: 14.5794,
    lng: 121.0359,
    area: 'Mandaluyong',
    stationId: 'mandaluyong',
    riverId: 'pasig-pandacan',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'pasig',
    lat: 14.5764,
    lng: 121.0851,
    area: 'Pasig / Makati',
    stationId: 'pasig',
    riverId: 'pasig-pandacan',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'manila',
    lat: 14.5995,
    lng: 120.9842,
    area: 'Manila',
    stationId: 'manila',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'makati',
    lat: 14.5547,
    lng: 121.0244,
    area: 'Makati',
    stationId: 'makati-pasay',
    riverId: 'pasig-pandacan',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'bgc',
    lat: 14.5504,
    lng: 121.0492,
    area: 'Taguig',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-pandacan',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'taguig',
    lat: 14.5243,
    lng: 121.0692,
    area: 'Taguig',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-pandacan',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'pateros',
    lat: 14.5446,
    lng: 121.0686,
    area: 'Taguig',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-pandacan',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'pasay',
    lat: 14.5378,
    lng: 121.0014,
    area: 'Pasay',
    stationId: 'makati-pasay',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'sucat',
    lat: 14.4628,
    lng: 121.0245,
    area: 'Parañaque',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'paranaque',
    lat: 14.4793,
    lng: 121.0198,
    area: 'Parañaque',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'parañaque',
    lat: 14.4793,
    lng: 121.0198,
    area: 'Parañaque',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'las pinas',
    lat: 14.4445,
    lng: 120.9939,
    area: 'Las Piñas / Muntinlupa',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'las piñas',
    lat: 14.4445,
    lng: 120.9939,
    area: 'Las Piñas / Muntinlupa',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'alabang',
    lat: 14.4222,
    lng: 121.0295,
    area: 'Las Piñas / Muntinlupa',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
  {
    key: 'muntinlupa',
    lat: 14.4081,
    lng: 121.0415,
    area: 'Las Piñas / Muntinlupa',
    stationId: 'paranaque-taguig',
    riverId: 'pasig-fort-santiago',
    fallbackRiverId: 'pasig-river',
  },
]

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

export function inferNearestCityMeta(lat, lng) {
  let best = NCR_CITY_CENTROIDS[15] // Manila fallback
  let bestDist = Infinity
  for (const item of NCR_CITY_CENTROIDS) {
    const d = haversineKm({ lat, lng }, item)
    if (d < bestDist) {
      bestDist = d
      best = item
    }
  }
  return {
    area: best.area,
    stationId: best.stationId,
    riverId: best.riverId,
    fallbackRiverId: best.fallbackRiverId,
  }
}

function formatNominatimLabel(address, displayName) {
  if (address && typeof address === 'object') {
    const streetLine = [
      address.house_number,
      address.road || address.pedestrian || address.footway || address.path,
    ]
      .filter(Boolean)
      .join(' ')
    const primary =
      streetLine ||
      address.amenity ||
      address.building ||
      address.shop ||
      address.neighbourhood ||
      ''
    const locality =
      address.quarter ||
      address.suburb ||
      address.village ||
      address.neighbourhood ||
      ''
    const city =
      address.city || address.town || address.municipality || address.state || ''

    const parts = Array.from(
      new Set([primary, locality, city].map((v) => String(v || '').trim()).filter(Boolean))
    )
    if (parts.length > 0) {
      return parts.join(', ')
    }
  }

  if (displayName) {
    return String(displayName)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(', ')
  }

  return ''
}

function isInsideNcrBounds(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 14.28 &&
    lat <= 14.88 &&
    lng >= 120.82 &&
    lng <= 121.28
  )
}

function cleanArcGisSecondary(raw) {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(
      (s) =>
        s &&
        !/^national capital region$/i.test(s) &&
        !/^metro manila$/i.test(s) &&
        !/^phl$/i.test(s) &&
        !/^philippines$/i.test(s)
    )
    .join(', ')
}

function formatArcGisCandidate(cand) {
  const lat = Number(cand?.location?.y)
  const lng = Number(cand?.location?.x)
  if (!isInsideNcrBounds(lat, lng)) return null

  const attrs = cand?.attributes || {}
  const placeName = String(attrs.PlaceName || '').trim()
  const matchAddr = String(attrs.Match_addr || cand?.address || '').trim()
  const placeAddr = String(attrs.Place_addr || '').trim()

  let primary = placeName
  let secondary = ''

  if (primary) {
    secondary = cleanArcGisSecondary(placeAddr || matchAddr)
  } else if (matchAddr) {
    const parts = matchAddr.split(',').map((s) => s.trim()).filter(Boolean)
    primary = parts[0] || ''
    secondary = cleanArcGisSecondary(parts.slice(1).join(', '))
  }

  if (!primary) return null
  const label = secondary ? `${primary}, ${secondary}` : primary
  return {
    primary,
    secondary,
    label,
    lat,
    lng,
    source: 'maps',
  }
}

function formatArcGisReverse(addr) {
  if (!addr || typeof addr !== 'object') return ''
  const primary =
    String(addr.PlaceName || '').trim() ||
    String(addr.Address || '').trim() ||
    String(addr.ShortLabel || '').trim()
  const barangay = String(addr.Neighborhood || addr.District || '').trim()
  const city = String(addr.City || addr.Subregion || '').trim()

  const parts = Array.from(
    new Set([primary, barangay, city].filter(Boolean))
  )
  return parts.join(', ')
}

export async function resolvePickedPlaceCoords(item) {
  if (!item) return null
  if (Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
    return { lat: item.lat, lng: item.lng, label: item.label || '' }
  }
  if (item.placeId) {
    const resolved = await googleResolvePlaceCoords(item.placeId)
    if (resolved) return resolved
  }
  return null
}

export async function searchPlacesMetroManila(
  query,
  signal,
  { biasCoords = null, limit = 5 } = {}
) {
  const clean = query.trim()
  if (clean.length < 2) return []

  const maxResults = Math.min(Math.max(1, limit), 5)
  const bias =
    biasCoords &&
    Number.isFinite(biasCoords.lat) &&
    Number.isFinite(biasCoords.lng)
      ? biasCoords
      : NCR_CENTER

  // Tier 1: Native Google Maps Places Autocomplete (when VITE_GOOGLE_MAPS_API_KEY is configured)
  if (hasGoogleMapsKey()) {
    const googleResults = await googleAutocompleteMetroManila(clean, {
      biasCoords: bias,
      limit: maxResults,
    })
    if (signal?.aborted) return []
    if (googleResults.length > 0) {
      return googleResults.slice(0, maxResults)
    }
  }

  const lower = clean.toLowerCase()
  const localMatches = STREET_FLOOD_DATA.filter(
    (c) =>
      c.street.toLowerCase().includes(lower) ||
      c.area.toLowerCase().includes(lower) ||
      c.segment.toLowerCase().includes(lower)
  ).map((c) => ({
    primary: c.street,
    secondary: c.area,
    label: `${c.street}, ${c.area}`,
    lat: c.lat,
    lng: c.lng,
    source: 'corridor',
  }))

  // Tier 2: Parallel zero-key rooftop + prefix predictions (ArcGIS World + Location-biased Photon)
  const arcGisPromise = (async () => {
    const arcSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
      : AbortSignal.timeout(3500)
    const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&SingleLine=${encodeURIComponent(
      clean
    )}&countryCode=PHL&searchExtent=120.85,14.30,121.25,14.85&location=${bias.lng},${bias.lat}&maxLocations=5&outFields=PlaceName,Place_addr,Match_addr,Addr_type`
    const res = await fetch(arcUrl, { signal: arcSignal })
    if (!res.ok) return []
    const json = await res.json()
    const candidates = Array.isArray(json?.candidates) ? json.candidates : []
    return candidates
      .filter((c) => Number(c?.score ?? 0) >= 65)
      .map(formatArcGisCandidate)
      .filter(Boolean)
  })()

  const photonPromise = (async () => {
    const photonSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
      : AbortSignal.timeout(3500)
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      clean
    )}&lat=${bias.lat}&lon=${bias.lng}&bbox=120.85,14.30,121.25,14.85&limit=5`
    const res = await fetch(url, { signal: photonSignal })
    if (!res.ok) return []
    const json = await res.json()
    const features = Array.isArray(json?.features) ? json.features : []
    return features
      .map((f) => {
        const coords = f?.geometry?.coordinates
        const props = f?.properties || {}
        if (!Array.isArray(coords) || coords.length < 2) return null
        const lat = coords[1]
        const lng = coords[0]
        if (!isInsideNcrBounds(lat, lng)) return null
        const primary = String(props.name || props.street || '').trim()
        if (!primary) return null
        const secondaryParts = Array.from(
          new Set(
            [
              props.name && props.street !== props.name ? props.street : '',
              props.district,
              props.city,
            ]
              .map((s) => String(s || '').trim())
              .filter(Boolean)
          )
        )
        const secondary = secondaryParts.join(', ')
        const label = secondary ? `${primary}, ${secondary}` : primary
        return {
          primary,
          secondary,
          label,
          lat,
          lng,
          source: 'osm',
        }
      })
      .filter(Boolean)
  })()

  const [arcOutcome, photonOutcome] = await Promise.allSettled([
    arcGisPromise,
    photonPromise,
  ])

  if (signal?.aborted) return []

  const arcPlaces = arcOutcome.status === 'fulfilled' ? arcOutcome.value : []
  const photonPlaces =
    photonOutcome.status === 'fulfilled' ? photonOutcome.value : []

  let onlinePlaces = [...arcPlaces, ...photonPlaces]

  // Tier 3: Nominatim fallback only if ArcGIS + Photon both returned 0 results
  if (onlinePlaces.length === 0) {
    try {
      const nominatimSignal = signal
        ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
        : AbortSignal.timeout(3500)
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        clean
      )}&countrycodes=ph&viewbox=120.85,14.85,121.25,14.30&bounded=1&addressdetails=1&limit=5&accept-language=en`
      const res = await fetch(nominatimUrl, { signal: nominatimSignal })
      if (res.ok) {
        const items = await res.json()
        if (Array.isArray(items)) {
          onlinePlaces = items
            .map((item) => {
              const lat = parseFloat(item?.lat)
              const lng = parseFloat(item?.lon)
              if (!isInsideNcrBounds(lat, lng)) return null
              const label = formatNominatimLabel(item.address, item.display_name)
              if (!label) return null
              const [primary, ...rest] = label.split(',').map((s) => s.trim())
              return {
                primary,
                secondary: rest.join(', '),
                label,
                lat,
                lng,
                source: 'osm',
              }
            })
            .filter(Boolean)
        }
      }
    } catch {
      if (signal?.aborted) return []
    }
  }

  const merged = onlinePlaces.length > 0 ? onlinePlaces : localMatches

  const deduped = []
  for (const item of merged) {
    const dup = deduped.some((existing) => {
      if (existing.label.toLowerCase() === item.label.toLowerCase()) return true
      if (
        existing.primary.toLowerCase() === item.primary.toLowerCase() &&
        Number.isFinite(existing.lat) &&
        Number.isFinite(item.lat) &&
        haversineKm(existing, item) < 0.08
      ) {
        return true
      }
      return false
    })
    if (!dup) {
      deduped.push(item)
      if (deduped.length >= maxResults) break
    }
  }

  return deduped
}

export async function reverseGeocodeCoords(lat, lng, signal) {
  const nearest = findNearestCorridor(lat, lng, STREET_FLOOD_DATA)
  const nearestDist = nearest
    ? haversineKm({ lat, lng }, { lat: nearest.lat, lng: nearest.lng })
    : Infinity
  const fallbackLabel =
    nearest && nearestDist <= 1.5
      ? `Near ${nearest.street}, ${nearest.area}`
      : `Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`

  // Tier 1: Google Maps Geocoder (when VITE_GOOGLE_MAPS_API_KEY is set)
  if (hasGoogleMapsKey()) {
    const gLabel = await googleReverseGeocode(lat, lng)
    if (signal?.aborted) return fallbackLabel
    if (gLabel) return gLabel
  }

  // Tier 2: ArcGIS World Reverse Geocode (rooftop/street/POI)
  try {
    const arcSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
      : AbortSignal.timeout(3500)
    const arcRes = await fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=json&location=${lng},${lat}&langCode=en&featureTypes=PointAddress,StreetAddress,POI,StreetName`,
      { signal: arcSignal }
    )
    if (arcRes.ok) {
      const arcJson = await arcRes.json()
      const arcLabel = formatArcGisReverse(arcJson?.address)
      if (arcLabel) return arcLabel
    }
  } catch {
    if (signal?.aborted) return fallbackLabel
  }

  // Tier 3: OpenStreetMap Nominatim reverse (zoom=18 for street/barangay precision)
  try {
    const nominatimSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
      : AbortSignal.timeout(3500)
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`,
      { signal: nominatimSignal }
    )
    if (res.ok) {
      const json = await res.json()
      const label = formatNominatimLabel(json?.address, json?.display_name)
      if (label) return label
    }
  } catch {
    if (signal?.aborted) return fallbackLabel
  }

  // Tier 4: Photon reverse
  try {
    const photonSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
      : AbortSignal.timeout(3500)
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`,
      { signal: photonSignal }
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

function findMatchingCentroid(text) {
  const lower = (text || '').toLowerCase()
  if (!lower) return null
  const sorted = NCR_CITY_CENTROIDS.toSorted(
    (a, b) => b.key.length - a.key.length
  )
  return sorted.find((c) => lower.includes(c.key)) || null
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

  return Boolean(findMatchingCentroid(text))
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

  const byStreet = floodRows.find(
    (r) =>
      text.includes(r.street.toLowerCase().replace('ñ', 'n')) ||
      text.includes(r.street.toLowerCase())
  )
  if (byStreet) return { lat: byStreet.lat, lng: byStreet.lng }

  const centroid = findMatchingCentroid(text)
  if (centroid) return { lat: centroid.lat, lng: centroid.lng }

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
    Math.min(
      1,
      ((p.lat - a.lat) * dx + (p.lng - a.lng) * dy) / (dx * dx + dy * dy)
    )
  )
  return haversineKm(p, { lat: a.lat + t * dx, lng: a.lng + t * dy })
}

export function minDistToPolylineKm(point, polyline) {
  if (!Array.isArray(polyline) || polyline.length === 0) return Infinity
  if (polyline.length === 1) {
    return haversineKm(point, { lat: polyline[0][0], lng: polyline[0][1] })
  }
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

function formatSegmentDist(meters) {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`
  }
  return `${Math.max(50, Math.round(meters / 10) * 10)} m`
}

function extractRouteRoadsFromSteps(steps, floodRows) {
  if (!Array.isArray(steps) || steps.length === 0) {
    return { routeRoads: [], matchedCorridorOrders: new Map() }
  }

  // Merge consecutive steps sharing the same street name
  const mergedSteps = []
  for (const step of steps) {
    const rawName = String(step?.name || '').trim()
    if (!rawName) continue

    const coords = Array.isArray(step?.geometry?.coordinates)
      ? step.geometry.coordinates.map(([lng, lat]) => [lat, lng])
      : []
    const fallbackLoc = Array.isArray(step?.maneuver?.location)
      ? [step.maneuver.location[1], step.maneuver.location[0]]
      : null
    const path = coords.length > 0 ? coords : fallbackLoc ? [fallbackLoc] : []
    if (path.length === 0) continue

    const prev = mergedSteps.at(-1)
    if (prev && prev.name.toLowerCase() === rawName.toLowerCase()) {
      prev.distance += Number(step.distance ?? 0)
      prev.path.push(...path)
    } else {
      mergedSteps.push({
        name: rawName,
        distance: Number(step.distance ?? 0),
        path,
      })
    }
  }

  // Deduplicate by normalized street name, preferring longer segments
  const significant = mergedSteps.filter((s) => s.distance >= 80)
  const candidatePool = significant.length >= 2 ? significant : mergedSteps

  const seenNames = new Set()
  const uniqueOrdered = []
  for (const item of candidatePool) {
    const norm = item.name.toLowerCase().replace(/\s+/g, ' ').trim()
    if (seenNames.has(norm)) continue
    seenNames.add(norm)
    uniqueOrdered.push(item)
  }

  const matchedCorridorOrders = new Map()
  const routeRoads = []

  uniqueOrdered.forEach((step, idx) => {
    const midPt = step.path[Math.floor(step.path.length / 2)] || step.path[0]
    const lat = midPt[0]
    const lng = midPt[1]
    const stepLower = step.name.toLowerCase()

    const matchingCorridor = floodRows.find((c) => {
      const cLower = c.street.toLowerCase()
      const nameMatch =
        cLower.includes(stepLower) || stepLower.includes(cLower)
      const distKm = haversineKm({ lat, lng }, { lat: c.lat, lng: c.lng })
      return (nameMatch && distKm <= 3.0) || distKm <= 0.45
    })

    if (matchingCorridor) {
      if (!matchedCorridorOrders.has(matchingCorridor.id)) {
        matchedCorridorOrders.set(matchingCorridor.id, idx)
      }
      return
    }

    if (routeRoads.length >= 8) return

    const meta = inferNearestCityMeta(lat, lng)
    const slug = step.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    routeRoads.push({
      id: `route-road-${idx}-${slug || 'seg'}`,
      nodeCode: `RTE-${String(routeRoads.length + 1).padStart(2, '0')}`,
      street: step.name,
      segment: `On your route · ${formatSegmentDist(step.distance)}`,
      area: meta.area,
      stationId: meta.stationId,
      riverId: meta.riverId,
      fallbackRiverId: meta.fallbackRiverId,
      basinFactor: 1.0,
      lat,
      lng,
      path: step.path.length > 1 ? step.path : [midPt, midPt],
      waterDepthCm: 0,
      depthLabel: 'Dry',
      trend: 'steady',
      updatedAt: 'Live',
      advisory: 'Live telemetry monitoring along your active route.',
      isRouteRoad: true,
      routeOrder: idx,
    })
  })

  return { routeRoads, matchedCorridorOrders }
}

function extractPrimaryViaLabel(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return 'Direct street route'
  const byName = new Map()
  for (const step of steps) {
    const name = String(step?.name || '').trim()
    if (!name) continue
    byName.set(name, (byName.get(name) || 0) + Number(step?.distance ?? 0))
  }
  const topNames = Array.from(byName.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name)
  return topNames.length > 0 ? `via ${topNames.join(' & ')}` : 'Direct street route'
}

function computeLateralWaypoints(originPt, destPt) {
  const distKm = haversineKm(originPt, destPt)
  const midLat = (originPt.lat + destPt.lat) / 2
  const midLng = (originPt.lng + destPt.lng) / 2
  const cosLat = Math.cos((midLat * Math.PI) / 180) || 1
  const dLatKm = (destPt.lat - originPt.lat) * 111
  const dLngKm = (destPt.lng - originPt.lng) * 111 * cosLat
  const lenKm = Math.hypot(dLatKm, dLngKm) || 1

  const offsetKm = Math.max(0.55, Math.min(1.35, distKm * 0.16))
  const perpLatKm = (-dLngKm / lenKm) * offsetKm
  const perpLngKm = (dLatKm / lenKm) * offsetKm

  const dLat = perpLatKm / 111
  const dLng = perpLngKm / (111 * cosLat)

  return [
    { lat: midLat + dLat, lng: midLng + dLng },
    { lat: midLat - dLat, lng: midLng - dLng },
  ]
}

async function evaluateRouteCandidate({
  osrmRoute,
  fallbackPath,
  fallbackKm,
  fallbackMins,
  originPt,
  destPt,
  route,
  vehicle,
  floodRows,
  signal,
  id,
  includeBypass = true,
}) {
  let directPath = fallbackPath
  let directKm = fallbackKm
  let baseMins = fallbackMins
  let routeRoads = []
  let corridorOrderMap = new Map()
  let turnCount = 2
  let viaLabel = 'Direct street route'

  if (osrmRoute) {
    if (osrmRoute.geometry?.coordinates?.length > 1) {
      directPath = osrmRoute.geometry.coordinates.map(([lng, lat]) => [
        lat,
        lng,
      ])
      directKm = Math.max(0.5, osrmRoute.distance / 1000)
      baseMins = Math.max(4, Math.round(osrmRoute.duration / 60))
    }
    const allSteps = Array.isArray(osrmRoute.legs)
      ? osrmRoute.legs.flatMap((leg) => leg?.steps || [])
      : []
    if (allSteps.length > 0) {
      turnCount = Math.max(
        1,
        allSteps.filter((s) => Number(s?.distance ?? 0) >= 30).length
      )
      viaLabel = extractPrimaryViaLabel(allSteps)
      const extracted = extractRouteRoadsFromSteps(allSteps, floodRows)
      routeRoads = extracted.routeRoads
      corridorOrderMap = extracted.matchedCorridorOrders
    }
  }

  const onRouteCorridors = floodRows.filter((c) => {
    if (corridorOrderMap.has(c.id)) return true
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

  const rainDelayMins = Math.round(directKm * 1.4) + caution.length * 4
  const directFloodAdjustedMins = baseMins + rainDelayMins
  const easeScore =
    directFloodAdjustedMins +
    turnCount * 0.8 +
    caution.length * 6 +
    blocked.length * 45

  let bypass = null
  if (includeBypass && blocked.length > 0) {
    const primaryBlocked = blocked[0]
    const bypassMeta = primaryBlocked.bypass
    const extraKm = bypassMeta?.distanceKm ?? 1.8
    const extraMins = bypassMeta?.extraMinutes ?? 8

    const bypassPoints = bypassMeta?.path?.length
      ? bypassMeta.path
      : [[primaryBlocked.lat + 0.008, primaryBlocked.lng + 0.008]]

    const viaPoint =
      bypassPoints[Math.floor(bypassPoints.length / 2)] || bypassPoints[0]

    let bypassPath = [
      [originPt.lat, originPt.lng],
      ...bypassPoints,
      [destPt.lat, destPt.lng],
    ]
    let bypassKm = Number((directKm + extraKm).toFixed(1))
    let bypassEta = baseMins + Math.round(directKm * 0.9) + extraMins

    if (Array.isArray(viaPoint) && viaPoint.length >= 2) {
      try {
        const bypassSignal = signal
          ? AbortSignal.any([signal, AbortSignal.timeout(4000)])
          : AbortSignal.timeout(4000)
        const bypassUrl = `https://router.project-osrm.org/route/v1/driving/${originPt.lng},${originPt.lat};${viaPoint[1]},${viaPoint[0]};${destPt.lng},${destPt.lat}?overview=full&geometries=geojson`
        const bypassRes = await fetch(bypassUrl, { signal: bypassSignal })
        if (bypassRes.ok) {
          const bypassJson = await bypassRes.json()
          const osrmBypass = bypassJson?.routes?.[0]
          if (osrmBypass?.geometry?.coordinates?.length > 1) {
            bypassPath = osrmBypass.geometry.coordinates.map(([lng, lat]) => [
              lat,
              lng,
            ])
            const km = Math.max(0.5, osrmBypass.distance / 1000)
            bypassKm = Number(km.toFixed(1))
            bypassEta = Math.max(
              5,
              Math.round(osrmBypass.duration / 60) + Math.round(km * 0.9)
            )
          }
        }
      } catch {
        // Fallback to geometric bypass waypoints when OSRM is unreachable
      }
    }

    bypass = {
      path: bypassPath,
      name: bypassMeta?.name || 'Elevated Dry Detour Corridor',
      note:
        bypassMeta?.note ||
        `Avoid ${primaryBlocked.street} via elevated dry parallel street.`,
      totalKm: bypassKm,
      etaMins: bypassEta,
      avoidedStreets: blocked.map((b) => b.street),
    }
  }

  return {
    id,
    directPath,
    directKm: Number(directKm.toFixed(1)),
    directEtaMins: directFloodAdjustedMins,
    turnCount,
    viaLabel,
    easeScore,
    blocked,
    caution,
    onRouteIds: new Set(onRouteCorridors.map((c) => c.id)),
    corridorOrderMap,
    routeRoads,
    bypass,
    status:
      blocked.length > 0
        ? 'blocked'
        : caution.length > 0
          ? 'caution'
          : 'safe',
  }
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
      const resolvedOrigin = await resolvePickedPlaceCoords(originMatches[0])
      if (resolvedOrigin) {
        originCoords = { lat: resolvedOrigin.lat, lng: resolvedOrigin.lng }
      }
    }
    if (destMatches[0]) {
      const resolvedDest = await resolvePickedPlaceCoords(destMatches[0])
      if (resolvedDest) {
        destCoords = { lat: resolvedDest.lat, lng: resolvedDest.lng }
      }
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

  const fallbackPath = [
    [originPt.lat, originPt.lng],
    [destPt.lat, destPt.lng],
  ]
  const fallbackKm = Math.max(1.2, haversineKm(originPt, destPt) * 1.28)
  const fallbackMins = Math.max(6, Math.round((fallbackKm / 22) * 60))

  let osrmCandidates = []

  try {
    const osrmSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(4500)])
      : AbortSignal.timeout(4500)

    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originPt.lng},${originPt.lat};${destPt.lng},${destPt.lat}?overview=full&geometries=geojson&steps=true&alternatives=3`
    const res = await fetch(osrmUrl, { signal: osrmSignal })

    if (res.ok) {
      const json = await res.json()
      if (Array.isArray(json?.routes)) {
        osrmCandidates = json.routes.filter(
          (r) => r?.geometry?.coordinates?.length > 1
        )
      }
    }
  } catch {
    // Offline or timeout: keep geometric fallback path
  }

  // If OSRM returns only 1 route for trips >= 1.2 km, request lateral alternatives
  if (osrmCandidates.length === 1 && haversineKm(originPt, destPt) >= 1.2) {
    const viaPts = computeLateralWaypoints(originPt, destPt)
    const viaResults = await Promise.allSettled(
      viaPts.map(async (via) => {
        const viaSignal = signal
          ? AbortSignal.any([signal, AbortSignal.timeout(3500)])
          : AbortSignal.timeout(3500)
        const url = `https://router.project-osrm.org/route/v1/driving/${originPt.lng},${originPt.lat};${via.lng},${via.lat};${destPt.lng},${destPt.lat}?overview=full&geometries=geojson&steps=true`
        const res = await fetch(url, { signal: viaSignal })
        if (!res.ok) return null
        const json = await res.json()
        return json?.routes?.[0] || null
      })
    )
    for (const outcome of viaResults) {
      if (
        outcome.status === 'fulfilled' &&
        outcome.value?.geometry?.coordinates?.length > 1
      ) {
        osrmCandidates.push(outcome.value)
      }
    }
  }

  const evaluatedCandidates =
    osrmCandidates.length > 0
      ? await Promise.all(
          osrmCandidates.map((osrmRoute, idx) =>
            evaluateRouteCandidate({
              osrmRoute,
              fallbackPath,
              fallbackKm,
              fallbackMins,
              originPt,
              destPt,
              route,
              vehicle,
              floodRows,
              signal,
              id: `alt-${idx}`,
              includeBypass: idx === 0,
            })
          )
        )
      : [
          await evaluateRouteCandidate({
            osrmRoute: null,
            fallbackPath,
            fallbackKm,
            fallbackMins,
            originPt,
            destPt,
            route,
            vehicle,
            floodRows,
            signal,
            id: 'alt-0',
            includeBypass: true,
          }),
        ]

  // Deduplicate by viaLabel & near-identical length, filter huge detours (> 2.2x shortest)
  const minKm = Math.min(...evaluatedCandidates.map((c) => c.directKm))
  const unique = []
  for (const cand of evaluatedCandidates) {
    if (unique.length > 0 && cand.directKm > minKm * 2.2) continue
    const duplicate = unique.some(
      (prev) =>
        prev.viaLabel === cand.viaLabel &&
        Math.abs(prev.directKm - cand.directKm) <= 0.25
    )
    if (!duplicate) {
      unique.push(cand)
    }
  }

  const sorted = unique
    .toSorted((a, b) => a.easeScore - b.easeScore)
    .slice(0, 3)

  const hasBlockedAlt = sorted.some((c) => c.status === 'blocked')
  const best = sorted[0]

  const taggedAlternatives = sorted.map((cand, idx) => {
    let tagKey = 'routeTagAlternative'
    if (idx === 0) {
      tagKey =
        cand.status !== 'blocked' && hasBlockedAlt
          ? 'routeTagSafestEasiest'
          : 'routeTagEasiest'
    } else if (cand.status === 'blocked') {
      tagKey = 'routeTagFlooded'
    } else if (cand.turnCount < best.turnCount) {
      tagKey = 'routeTagFewestTurns'
    } else if (cand.directEtaMins < best.directEtaMins) {
      tagKey = 'routeTagFastest'
    }
    return {
      ...cand,
      isEasiest: idx === 0,
      tagKey,
    }
  })

  const primary = taggedAlternatives[0]

  return {
    originLabel: route.origin,
    destLabel: route.destination,
    originPt,
    destPt,
    directPath: primary.directPath,
    directKm: primary.directKm,
    directEtaMins: primary.directEtaMins,
    turnCount: primary.turnCount,
    viaLabel: primary.viaLabel,
    blocked: primary.blocked,
    caution: primary.caution,
    onRouteIds: primary.onRouteIds,
    corridorOrderMap: primary.corridorOrderMap,
    routeRoads: primary.routeRoads,
    bypass: primary.bypass,
    status: primary.status,
    alternatives: taggedAlternatives,
  }
}
