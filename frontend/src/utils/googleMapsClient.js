const NCR_CENTER = { lat: 14.5995, lng: 121.012 }

let mapsLoadPromise = null
let activeSessionToken = null

function getApiKey() {
  return String(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY ?? '').trim()
}

export function hasGoogleMapsKey() {
  return getApiKey().length > 0
}

export function loadGoogleMapsApi() {
  const apiKey = getApiKey()
  if (!apiKey || typeof window === 'undefined') {
    return Promise.resolve(null)
  }

  if (window.google?.maps?.places) {
    return Promise.resolve(window.google.maps)
  }

  if (mapsLoadPromise) {
    return mapsLoadPromise
  }

  mapsLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-baha-gmaps="true"]')
    if (existing) {
      existing.addEventListener('load', () =>
        resolve(window.google?.maps ?? null)
      )
      existing.addEventListener('error', () => {
        mapsLoadPromise = null
        resolve(null)
      })
      return
    }

    const script = document.createElement('script')
    script.dataset.bahaGmaps = 'true'
    script.async = true
    script.defer = true
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places&region=PH&language=en&loading=async`
    script.onload = () => {
      const waitForPlaces = (attempt = 0) => {
        if (window.google?.maps?.places) {
          resolve(window.google.maps)
        } else if (attempt < 20) {
          window.setTimeout(() => waitForPlaces(attempt + 1), 50)
        } else {
          resolve(window.google?.maps ?? null)
        }
      }
      waitForPlaces()
    }
    script.onerror = () => {
      mapsLoadPromise = null
      resolve(null)
    }
    document.head.appendChild(script)
  })

  return mapsLoadPromise
}

export async function googleAutocompleteMetroManila(
  query,
  { biasCoords = null, limit = 5 } = {}
) {
  const clean = String(query ?? '').trim()
  if (clean.length < 2 || !hasGoogleMapsKey()) return []

  const maps = await loadGoogleMapsApi()
  if (!maps?.places?.AutocompleteService) return []

  if (!activeSessionToken && maps.places.AutocompleteSessionToken) {
    activeSessionToken = new maps.places.AutocompleteSessionToken()
  }

  const bias =
    biasCoords &&
    Number.isFinite(biasCoords.lat) &&
    Number.isFinite(biasCoords.lng)
      ? biasCoords
      : NCR_CENTER

  const maxResults = Math.min(Math.max(1, limit), 5)

  return new Promise((resolve) => {
    try {
      const service = new maps.places.AutocompleteService()
      const request = {
        input: clean,
        componentRestrictions: { country: 'ph' },
        sessionToken: activeSessionToken || undefined,
      }

      if (maps.Circle) {
        const bounds = new maps.Circle({
          center: bias,
          radius: 28000,
        }).getBounds()
        if (bounds) {
          request.locationRestriction = bounds
        }
      }

      service.getPlacePredictions(request, (predictions, status) => {
        if (
          status !== maps.places.PlacesServiceStatus.OK ||
          !Array.isArray(predictions)
        ) {
          resolve([])
          return
        }

        resolve(
          predictions.slice(0, maxResults).map((pred) => {
            const primary =
              pred.structured_formatting?.main_text || pred.description
            const secondary =
              pred.structured_formatting?.secondary_text || ''
            return {
              primary,
              secondary,
              label: secondary ? `${primary}, ${secondary}` : primary,
              placeId: pred.place_id,
              lat: null,
              lng: null,
              source: 'google',
            }
          })
        )
      })
    } catch {
      resolve([])
    }
  })
}

export async function googleResolvePlaceCoords(placeId) {
  if (!placeId || !hasGoogleMapsKey()) return null

  const maps = await loadGoogleMapsApi()
  if (!maps?.Geocoder) return null

  // Reset Places billing session after committing a place selection
  activeSessionToken = null

  return new Promise((resolve) => {
    try {
      const geocoder = new maps.Geocoder()
      geocoder.geocode({ placeId }, (results, status) => {
        if (
          status !== maps.GeocoderStatus.OK ||
          !Array.isArray(results) ||
          !results[0]?.geometry?.location
        ) {
          resolve(null)
          return
        }
        const loc = results[0].geometry.location
        resolve({
          lat: loc.lat(),
          lng: loc.lng(),
          label: results[0].formatted_address || '',
        })
      })
    } catch {
      resolve(null)
    }
  })
}

function formatGoogleAddressComponents(results) {
  const first = results?.[0]
  if (!first) return null

  const comps = Array.isArray(first.address_components)
    ? first.address_components
    : []
  const pick = (type) =>
    comps.find((c) => Array.isArray(c.types) && c.types.includes(type))
      ?.long_name || ''

  const streetNumber = pick('street_number')
  const route = pick('route')
  const streetLine = [streetNumber, route].filter(Boolean).join(' ')
  const primary =
    streetLine ||
    pick('premise') ||
    pick('point_of_interest') ||
    pick('establishment')
  const barangay =
    pick('sublocality_level_2') ||
    pick('sublocality_level_1') ||
    pick('neighborhood')
  const city = pick('locality') || pick('administrative_area_level_2')

  const parts = Array.from(
    new Set([primary, barangay, city].map((v) => v.trim()).filter(Boolean))
  )
  if (parts.length > 0) return parts.join(', ')

  return first.formatted_address
    ? first.formatted_address
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !/^metro manila$/i.test(s) && !/^philippines$/i.test(s))
        .slice(0, 3)
        .join(', ')
    : null
}

export async function googleReverseGeocode(lat, lng) {
  if (!hasGoogleMapsKey()) return null

  const maps = await loadGoogleMapsApi()
  if (!maps?.Geocoder) return null

  return new Promise((resolve) => {
    try {
      const geocoder = new maps.Geocoder()
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (
          status !== maps.GeocoderStatus.OK ||
          !Array.isArray(results) ||
          results.length === 0
        ) {
          resolve(null)
          return
        }
        resolve(formatGoogleAddressComponents(results))
      })
    } catch {
      resolve(null)
    }
  })
}

export async function googleGeolocateNetwork(signal) {
  const apiKey = getApiKey()
  if (!apiKey) return null

  try {
    const reqSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(4500)])
      : AbortSignal.timeout(4500)

    const res = await fetch(
      `https://www.googleapis.com/geolocation/v1/geolocate?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ considerIp: true }),
        signal: reqSignal,
      }
    )
    if (!res.ok) return null
    const json = await res.json()
    const lat = json?.location?.lat
    const lng = json?.location?.lng
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

    const accuracy = Math.round(Number(json?.accuracy ?? 500))
    return {
      lat,
      lng,
      accuracy,
      isCoarse: accuracy > 150,
    }
  } catch {
    return null
  }
}
