/**
 * Acquire the highest-accuracy GNSS/location reading possible within maxWaitMs.
 * Uses watchPosition with enableHighAccuracy: true to refine initial coarse
 * fixes down to GPS precision, falling back to coarse getCurrentPosition only
 * if high-accuracy hardware/fix is unavailable.
 */
export function acquireAccuratePosition({
  targetAccuracyM = 25,
  maxWaitMs = 4500,
  signal,
} = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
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

    const settleResolve = (result) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(result)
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
        settleResolve(bestReading)
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => settleResolve(toResult(pos)),
        (err) => {
          if (err?.code === 1) {
            settleReject({ code: 'PERMISSION_DENIED' })
          } else {
            settleReject({ code: 'UNAVAILABLE' })
          }
        },
        { enableHighAccuracy: false, maximumAge: 30000, timeout: 6000 }
      )
    }

    waitTimer = window.setTimeout(() => {
      if (bestReading) {
        settleResolve(bestReading)
      } else {
        cleanup()
        // If no high-accuracy fix arrived in time, attempt single coarse fix
        navigator.geolocation.getCurrentPosition(
          (pos) => settleResolve(toResult(pos)),
          (err) => {
            if (err?.code === 1) {
              settleReject({ code: 'PERMISSION_DENIED' })
            } else {
              settleReject({ code: 'TIMEOUT' })
            }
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
          settleResolve(reading)
        }
      },
      (error) => {
        if (error?.code === 1) {
          settleReject({ code: 'PERMISSION_DENIED' })
          return
        }
        if (bestReading) {
          settleResolve(bestReading)
        } else {
          tryCoarseFallback()
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    )
  })
}
