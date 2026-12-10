import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { reverseGeocodeCoords } from '../FloodLevels/detourRouting'
import { acquireAccuratePosition } from '../../utils/geolocation'
import { SpatialUiIcon } from './VehicleIcon'
import { t } from '../../i18n/translations'
import './RouteMapPicker.css'

const TILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const METRO_CENTER = [14.5995, 121.012]

function buildPinIcon(role, isReference = false) {
  const isStart = role === 'origin'
  const letter = isStart ? 'A' : 'B'
  const roleClass = isStart ? 'is-start' : 'is-end'
  const refClass = isReference ? 'is-ref' : ''

  return L.divIcon({
    className: 'rmp-pin-wrap',
    html: `<div class="rmp-pin-anchor ${roleClass} ${refClass}"><span class="rmp-pin-tag">${letter}</span><span class="rmp-pin-dot" aria-hidden="true"></span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

export default function RouteMapPicker({
  role = 'origin',
  initialCoords = null,
  initialLabel = '',
  otherCoords = null,
  otherRole = 'dest',
  accuracyM = null,
  resolvedTheme = 'light',
  isLiteMode = false,
  lang = 'en',
  onConfirm,
  onCancel,
}) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const activeMarkerRef = useRef(null)
  const otherMarkerRef = useRef(null)
  const accuracyCircleRef = useRef(null)
  const geocodeAbortRef = useRef(null)
  const gpsAbortRef = useRef(null)

  const [pickedCoords, setPickedCoords] = useState(initialCoords)
  const [pickedLabel, setPickedLabel] = useState(initialLabel || '')
  const [isResolving, setIsResolving] = useState(false)
  const [isGpsBusy, setIsGpsBusy] = useState(false)
  const [statusNote, setStatusNote] = useState('')

  const isDark = resolvedTheme === 'dark'

  const placeActivePin = (lat, lng, options = { resolve: true, panZoom: null }) => {
    const map = mapRef.current
    if (!map) return

    if (!activeMarkerRef.current) {
      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: buildPinIcon(role, false),
        zIndexOffset: 900,
      }).addTo(map)

      marker.on('dragend', () => {
        const pos = marker.getLatLng()
        if (accuracyCircleRef.current) {
          map.removeLayer(accuracyCircleRef.current)
          accuracyCircleRef.current = null
        }
        placeActivePin(pos.lat, pos.lng, { resolve: true, panZoom: null })
      })

      activeMarkerRef.current = marker
    } else {
      activeMarkerRef.current.setLatLng([lat, lng])
    }

    if (options.panZoom) {
      const animate =
        !isLiteMode &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.setView([lat, lng], options.panZoom, { animate })
    }

    setPickedCoords({ lat, lng })

    if (!options.resolve) return

    geocodeAbortRef.current?.abort()
    const controller = new AbortController()
    geocodeAbortRef.current = controller
    setIsResolving(true)

    reverseGeocodeCoords(lat, lng, controller.signal)
      .then((label) => {
        if (controller.signal.aborted) return
        setPickedLabel(label)
        setIsResolving(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setPickedLabel(`Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`)
        setIsResolving(false)
      })
  }

  const placeActivePinRef = useRef(placeActivePin)
  useEffect(() => {
    placeActivePinRef.current = placeActivePin
  })

  // Initialize Leaflet 1:1 map inside dialog
  useEffect(() => {
    const el = mapContainerRef.current
    if (!el || mapRef.current) return

    const startCenter = initialCoords
      ? [initialCoords.lat, initialCoords.lng]
      : otherCoords
        ? [otherCoords.lat, otherCoords.lng]
        : METRO_CENTER
    const startZoom = initialCoords ? 17 : otherCoords ? 14 : 12

    const map = L.map(el, {
      center: startCenter,
      zoom: startZoom,
      zoomControl: true,
      preferCanvas: true,
      fadeAnimation: !isLiteMode,
      zoomAnimation: !isLiteMode,
      markerZoomAnimation: !isLiteMode,
    })

    L.tileLayer(TILE_OSM, {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'rmp-base-tile',
      maxZoom: 19,
      maxNativeZoom: 19,
      detectRetina: !isLiteMode,
    }).addTo(map)

    L.control
      .scale({
        metric: true,
        imperial: false,
        maxWidth: 140,
        position: 'bottomleft',
      })
      .addTo(map)

    if (
      otherCoords &&
      Number.isFinite(otherCoords.lat) &&
      Number.isFinite(otherCoords.lng)
    ) {
      otherMarkerRef.current = L.marker([otherCoords.lat, otherCoords.lng], {
        interactive: false,
        icon: buildPinIcon(otherRole, true),
        zIndexOffset: 400,
      }).addTo(map)
    }

    if (
      initialCoords &&
      Number.isFinite(initialCoords.lat) &&
      Number.isFinite(initialCoords.lng)
    ) {
      mapRef.current = map
      placeActivePinRef.current(initialCoords.lat, initialCoords.lng, {
        resolve: !initialLabel,
        panZoom: null,
      })

      if (role === 'origin' && Number.isFinite(accuracyM) && accuracyM > 0) {
        accuracyCircleRef.current = L.circle(
          [initialCoords.lat, initialCoords.lng],
          {
            radius: Math.min(accuracyM, 5000),
            color: '#1d4ed8',
            weight: 1.5,
            fillColor: '#1d4ed8',
            fillOpacity: 0.1,
            interactive: false,
          }
        ).addTo(map)
      }
    } else {
      mapRef.current = map
    }

    map.on('click', (e) => {
      if (accuracyCircleRef.current) {
        map.removeLayer(accuracyCircleRef.current)
        accuracyCircleRef.current = null
      }
      setStatusNote('')
      placeActivePinRef.current(e.latlng.lat, e.latlng.lng, {
        resolve: true,
        panZoom: null,
      })
    })

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize()
    })
    resizeObserver.observe(el)

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize()
    })

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      geocodeAbortRef.current?.abort()
      gpsAbortRef.current?.abort()
      map.remove()
      mapRef.current = null
      activeMarkerRef.current = null
      otherMarkerRef.current = null
      accuracyCircleRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handlePickerGps = async () => {
    gpsAbortRef.current?.abort()
    const controller = new AbortController()
    gpsAbortRef.current = controller
    setIsGpsBusy(true)
    setStatusNote('')

    try {
      const pos = await acquireAccuratePosition({
        targetAccuracyM: 25,
        maxWaitMs: 4500,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return

      const map = mapRef.current
      if (map) {
        if (accuracyCircleRef.current) {
          map.removeLayer(accuracyCircleRef.current)
          accuracyCircleRef.current = null
        }
        accuracyCircleRef.current = L.circle([pos.lat, pos.lng], {
          radius: Math.min(pos.accuracy, 5000),
          color: '#1d4ed8',
          weight: 1.5,
          fillColor: '#1d4ed8',
          fillOpacity: 0.1,
          interactive: false,
        }).addTo(map)
      }

      placeActivePin(pos.lat, pos.lng, {
        resolve: true,
        panZoom: pos.isCoarse ? 14 : 17,
      })
      setStatusNote(
        pos.isCoarse
          ? t(lang, 'gpsAccuracyCoarse', { m: pos.accuracy })
          : t(lang, 'gpsAccuracyExact', {
              m: pos.accuracy,
              coords: `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`,
            })
      )
    } catch (err) {
      if (err?.code === 'ABORTED') return
      setStatusNote(
        err?.code === 'UNSUPPORTED'
          ? t(lang, 'gpsUnsupported')
          : t(lang, 'gpsDenied')
      )
    } finally {
      setIsGpsBusy(false)
    }
  }

  const handleUseLocation = () => {
    if (!pickedCoords) return
    const finalLabel =
      pickedLabel.trim() ||
      `Location (${pickedCoords.lat.toFixed(5)}, ${pickedCoords.lng.toFixed(5)})`
    onConfirm?.({
      label: finalLabel,
      lat: pickedCoords.lat,
      lng: pickedCoords.lng,
    })
  }

  return (
    <div className={`rmp-shell ${isDark ? 'is-dark' : ''}`}>
      <div className="rmp-toolbar">
        <div className="rmp-toolbar-copy">
          <strong className="rmp-title">
            {role === 'origin'
              ? t(lang, 'pickerTitleOrigin')
              : t(lang, 'pickerTitleDest')}
          </strong>
          <span className="rmp-sub">{t(lang, 'pickerSub')}</span>
        </div>

        <button
          type="button"
          className="route-geo-btn"
          onClick={handlePickerGps}
          disabled={isGpsBusy}
        >
          <SpatialUiIcon name="locate" className="route-geo-icon" />
          <span>{isGpsBusy ? t(lang, 'locating') : t(lang, 'pickerMyGps')}</span>
        </button>
      </div>

      <div
        ref={mapContainerRef}
        className="rmp-map-canvas"
        role="region"
        aria-label={
          role === 'origin'
            ? t(lang, 'pickerTitleOrigin')
            : t(lang, 'pickerTitleDest')
        }
      />

      <div className="rmp-readout" aria-live="polite">
        <div className="rmp-readout-row">
          <span
            className={`rmp-badge ${role === 'origin' ? 'is-start' : 'is-end'}`}
            aria-hidden="true"
          >
            {role === 'origin' ? 'A' : 'B'}
          </span>
          <div className="rmp-readout-text">
            <strong className="rmp-address">
              {isResolving
                ? t(lang, 'pickerResolving')
                : pickedLabel || t(lang, 'pickerTapPrompt')}
            </strong>
            {pickedCoords && (
              <span className="rmp-coords">
                {pickedCoords.lat.toFixed(5)}, {pickedCoords.lng.toFixed(5)}
              </span>
            )}
          </div>
        </div>
        {statusNote && <p className="rmp-note">{statusNote}</p>}
      </div>

      <div className="spatial-modal-footer route-modal-footer">
        <button
          type="button"
          className="spatial-btn-secondary"
          onClick={onCancel}
        >
          {t(lang, 'pickerBack')}
        </button>
        <button
          type="button"
          className="spatial-btn-confirm"
          onClick={handleUseLocation}
          disabled={!pickedCoords || isResolving}
        >
          {t(lang, 'pickerUseLocation')}
        </button>
      </div>
    </div>
  )
}
