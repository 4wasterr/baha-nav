import { googleGeolocateNetwork, hasGoogleMapsKey } from './googleMapsClient'

/**
 * Acquire the highest-accuracy GNSS/location reading possible within maxWaitMs.
 * Uses watchPosition with enableHighAccuracy: true to refine initial coarse
 * fixes down to GPS precision, and checks Google Geolocation API (when enabled)
 * whenever the browser only provides a coarse IP/Wi-Fi reading.
 */
export function acquireAccuratePosition({
  targetAccuracyM = 20,
  maxWaitMs = 5000,
  signal,
} = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      if (hasGoogleMapsKey()) {
        googleGeolocateNetwork(signal).then((gPos) => {
          if (gPos) resolve(gPos)
          else reject({ code: 'UNSUPPORTED' })
        })
        return
      }
      reject({ code: 'UNSUPPORTED' })
      return
    }

    if (signal?.aborted) {
      reject({ code: 'ABORTED' })
      return
    }

    let settled = false
    let watchId = null
    let waitTimer = null
    let bestReading = null

    const cleanup = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId)
        watchId = null
      }
      if (waitTimer !== null) {
        window.clearTimeout(waitTimer)
        waitTimer = null
      }
      if (signal) {
        signal.removeEventListener('abort', handleAbort)
      }
    }

    const toResult = (position) => {
      const accuracy = Math.round(position.coords.accuracy || 0)
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy,
        isCoarse: accuracy > 150,
      }
    }

    const finalizeWithBest = async (candidate) => {
      if (settled) return
      settled = true
      cleanup()

      if (candidate && !candidate.isCoarse) {
        resolve(candidate)
        return
      }

      if (hasGoogleMapsKey()) {
        const gPos = await googleGeolocateNetwork(signal)
        if (gPos && (!candidate || gPos.accuracy < candidate.accuracy)) {
          resolve(gPos)
          return
        }
      }

      if (candidate) {
        resolve(candidate)
      } else {
        reject({ code: 'UNAVAILABLE' })
      }
    }

    const settleReject = (err) => {
      if (settled) return
      settled = true
      cleanup()
      reject(err)
    }

    const handleAbort = () => {
      settleReject({ code: 'ABORTED' })
    }

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true })
    }

    const tryCoarseFallback = () => {
      if (bestReading) {
        finalizeWithBest(bestReading)
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => finalizeWithBest(toResult(pos)),
        async (err) => {
          if (err?.code === 1) {
            settleReject({ code: 'PERMISSION_DENIED' })
            return
          }
          if (hasGoogleMapsKey()) {
            const gPos = await googleGeolocateNetwork(signal)
            if (gPos) {
              settled = true
              cleanup()
              resolve(gPos)
              return
            }
          }
          settleReject({ code: 'UNAVAILABLE' })
        },
        { enableHighAccuracy: false, maximumAge: 30000, timeout: 6000 }
      )
    }

    waitTimer = window.setTimeout(() => {
      if (bestReading) {
        finalizeWithBest(bestReading)
      } else {
        cleanup()
        navigator.geolocation.getCurrentPosition(
          (pos) => finalizeWithBest(toResult(pos)),
          async (err) => {
            if (err?.code === 1) {
              settleReject({ code: 'PERMISSION_DENIED' })
              return
            }
            if (hasGoogleMapsKey()) {
              const gPos = await googleGeolocateNetwork(signal)
              if (gPos) {
                settled = true
                cleanup()
                resolve(gPos)
                return
              }
            }
            settleReject({ code: 'TIMEOUT' })
          },
          { enableHighAccuracy: false, maximumAge: 30000, timeout: 5000 }
        )
      }
    }, maxWaitMs)

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const reading = toResult(position)
        if (!bestReading || reading.accuracy < bestReading.accuracy) {
          bestReading = reading
        }
        if (reading.accuracy > 0 && reading.accuracy <= targetAccuracyM) {
          finalizeWithBest(reading)
        }
      },
      (error) => {
        if (error?.code === 1) {
          settleReject({ code: 'PERMISSION_DENIED' })
          return
        }
        if (bestReading) {
          finalizeWithBest(bestReading)
        } else {
          tryCoarseFallback()
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    )
  })
}
