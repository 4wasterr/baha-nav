import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  resolvePickedPlaceCoords,
  reverseGeocodeCoords,
  searchPlacesMetroManila,
} from '../FloodLevels/detourRouting'
import { acquireAccuratePosition } from '../../utils/geolocation'
import { SpatialUiIcon } from './VehicleIcon'
import { t } from '../../i18n/translations'
import './RouteMapPicker.css'

const TILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const METRO_CENTER = { lat: 14.5995, lng: 121.012 }

function buildRefPinIcon(role) {
  const isStart = role === 'origin'
  const letter = isStart ? 'A' : 'B'
  const roleClass = isStart ? 'is-start' : 'is-end'

  return L.divIcon({
    className: 'rmp-pin-wrap',
    html: `<div class="rmp-pin-anchor ${roleClass} is-ref"><span class="rmp-pin-tag">${letter}</span><span class="rmp-pin-dot" aria-hidden="true"></span></div>`,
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
  const previewLineRef = useRef(null)
  const accuracyCircleRef = useRef(null)
  const geocodeAbortRef = useRef(null)
  const geocodeTimerRef = useRef(null)
  const searchAbortRef = useRef(null)
  const searchTimerRef = useRef(null)
  const gpsAbortRef = useRef(null)

  const startingPoint = initialCoords || METRO_CENTER

  const [pickedCoords, setPickedCoords] = useState(startingPoint)
  const [pickedLabel, setPickedLabel] = useState(initialLabel || '')
  const [isDraggingMap, setIsDraggingMap] = useState(false)
  const [isResolving, setIsResolving] = useState(false)
  const [isGpsBusy, setIsGpsBusy] = useState(false)
  const [statusNote, setStatusNote] = useState('')
  const [jumpQuery, setJumpQuery] = useState('')
  const [jumpResults, setJumpResults] = useState([])

  const isDark = resolvedTheme === 'dark'

  const scheduleReverseGeocode = (lat, lng) => {
    clearTimeout(geocodeTimerRef.current)
    geocodeAbortRef.current?.abort()

    geocodeTimerRef.current = setTimeout(async () => {
      const controller = new AbortController()
      geocodeAbortRef.current = controller
      setIsResolving(true)
      try {
        const label = await reverseGeocodeCoords(lat, lng, controller.signal)
        if (!controller.signal.aborted) {
          setPickedLabel(label)
          setIsResolving(false)
        }
      } catch {
        if (!controller.signal.aborted) {
          setPickedLabel(`Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`)
          setIsResolving(false)
        }
      }
    }, 240)
  }

  const updatePreviewLine = (centerLat, centerLng) => {
    if (!previewLineRef.current || !otherCoords) return
    previewLineRef.current.setLatLngs([
      [centerLat, centerLng],
      [otherCoords.lat, otherCoords.lng],
    ])
  }

  const handlersRef = useRef(null)
  useEffect(() => {
    handlersRef.current = { scheduleReverseGeocode, updatePreviewLine }
  })

  // Initialize Grab/MoveIt style map where the center crosshair stays locked
  useEffect(() => {
    const el = mapContainerRef.current
    if (!el || mapRef.current) return

    const startZoom = initialCoords ? 17 : otherCoords ? 14 : 13

    const map = L.map(el, {
      center: [startingPoint.lat, startingPoint.lng],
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
      L.marker([otherCoords.lat, otherCoords.lng], {
        interactive: false,
        icon: buildRefPinIcon(otherRole),
        zIndexOffset: 400,
      }).addTo(map)

      previewLineRef.current = L.polyline(
        [
          [startingPoint.lat, startingPoint.lng],
          [otherCoords.lat, otherCoords.lng],
        ],
        {
          color: role === 'origin' ? '#2563eb' : '#dc2626',
          weight: 2.5,
          opacity: 0.65,
          dashArray: '5 6',
        }
      ).addTo(map)
    }

    if (
      initialCoords &&
      role === 'origin' &&
      Number.isFinite(accuracyM) &&
      accuracyM > 0
    ) {
      accuracyCircleRef.current = L.circle(
        [initialCoords.lat, initialCoords.lng],
        {
          radius: Math.min(accuracyM, 5000),
          color: '#2563eb',
          weight: 1.5,
          fillColor: '#2563eb',
          fillOpacity: 0.08,
          interactive: false,
        }
      ).addTo(map)
    }

    mapRef.current = map

    map.on('movestart', () => {
      setIsDraggingMap(true)
      clearTimeout(geocodeTimerRef.current)
      geocodeAbortRef.current?.abort()
    })

    map.on('move', () => {
      const center = map.getCenter()
      handlersRef.current?.updatePreviewLine(center.lat, center.lng)
    })

    map.on('moveend', () => {
      setIsDraggingMap(false)
      const center = map.getCenter()
      setPickedCoords({ lat: center.lat, lng: center.lng })
      handlersRef.current?.updatePreviewLine(center.lat, center.lng)
      handlersRef.current?.scheduleReverseGeocode(center.lat, center.lng)
    })

    // Tapping a spot smoothly centers that exact coordinate under the fixed pin
    map.on('click', (e) => {
      if (accuracyCircleRef.current) {
        map.removeLayer(accuracyCircleRef.current)
        accuracyCircleRef.current = null
      }
      setStatusNote('')
      const animate =
        !isLiteMode &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.panTo(e.latlng, { animate })
    })

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize()
    })
    resizeObserver.observe(el)

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize()
      if (!initialLabel) {
        handlersRef.current?.scheduleReverseGeocode(
          startingPoint.lat,
          startingPoint.lng
        )
      }
    })

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      clearTimeout(geocodeTimerRef.current)
      clearTimeout(searchTimerRef.current)
      geocodeAbortRef.current?.abort()
      searchAbortRef.current?.abort()
      gpsAbortRef.current?.abort()
      map.remove()
      mapRef.current = null
      previewLineRef.current = null
      accuracyCircleRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleJumpSearchChange = (e) => {
    const val = e.target.value
    setJumpQuery(val)
    clearTimeout(searchTimerRef.current)
    searchAbortRef.current?.abort()

    if (val.trim().length < 2) {
      setJumpResults([])
      return
    }

    searchTimerRef.current = setTimeout(async () => {
      const controller = new AbortController()
      searchAbortRef.current = controller
      const c = mapRef.current?.getCenter()
      const biasCoords = c ? { lat: c.lat, lng: c.lng } : pickedCoords
      const results = await searchPlacesMetroManila(val, controller.signal, {
        biasCoords,
        limit: 5,
      })
      if (!controller.signal.aborted) {
        setJumpResults(results.slice(0, 5))
      }
    }, 220)
  }

  const handleSelectJumpResult = async (item) => {
    setJumpQuery(item.label)
    setJumpResults([])
    setPickedLabel(item.label)
    setStatusNote('')

    const resolved = await resolvePickedPlaceCoords(item)
    const lat = resolved?.lat ?? item.lat
    const lng = resolved?.lng ?? item.lng
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

    const map = mapRef.current
    if (!map) return
    if (accuracyCircleRef.current) {
      map.removeLayer(accuracyCircleRef.current)
      accuracyCircleRef.current = null
    }
    const animate =
      !isLiteMode &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.setView([lat, lng], 17, { animate })
  }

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
          color: '#2563eb',
          weight: 1.5,
          fillColor: '#2563eb',
          fillOpacity: 0.08,
          interactive: false,
        }).addTo(map)

        const animate =
          !isLiteMode &&
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        map.setView([pos.lat, pos.lng], pos.isCoarse ? 15 : 18, { animate })
      }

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

  const isStartRole = role === 'origin'
  const floatingPillText = isDraggingMap
    ? t(lang, 'pickerMovingPin')
    : isResolving
      ? t(lang, 'pickerResolving')
      : pickedLabel || t(lang, 'pickerTapPrompt')

  return (
    <div className={`rmp-shell ${isDark ? 'is-dark' : ''}`}>
      <div className="rmp-toolbar">
        <div className="rmp-toolbar-copy">
          <strong className="rmp-title">
            {isStartRole
              ? t(lang, 'pickerTitleOrigin')
              : t(lang, 'pickerTitleDest')}
          </strong>
          <span className="rmp-sub">{t(lang, 'pickerSub')}</span>
        </div>
      </div>

      {/* Quick Landmark / Street Jump Search inside Pin Picker */}
      <div className="rmp-search-wrap">
        <SpatialUiIcon name="search" className="rmp-search-icon" />
        <input
          type="text"
          value={jumpQuery}
          onChange={handleJumpSearchChange}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && jumpResults.length > 0) {
              e.stopPropagation()
              setJumpResults([])
            }
          }}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t(lang, 'pickerSearchPlaceholder')}
          className="rmp-search-input"
          aria-label={t(lang, 'pickerSearchPlaceholder')}
        />
        {jumpResults.length > 0 && (
          <div className="rmp-jump-results" role="list">
            {jumpResults.map((item) => (
              <button
                key={`${item.label}-${item.placeId || `${item.lat}-${item.lng}`}`}
                type="button"
                className="rmp-jump-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelectJumpResult(item)}
              >
                <span className="rmp-jump-primary">
                  {item.primary || item.label}
                </span>
                {item.secondary && (
                  <span className="rmp-jump-secondary">{item.secondary}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Grab / Angkas / MoveIt Center-Locked Pinpoint Stage */}
      <div className="rmp-map-stage">
        <div
          ref={mapContainerRef}
          className="rmp-map-canvas"
          role="region"
          aria-label={
            isStartRole
              ? t(lang, 'pickerTitleOrigin')
              : t(lang, 'pickerTitleDest')
          }
        />

        <div
          className={`rmp-center-pin ${isStartRole ? 'is-start' : 'is-end'} ${
            isDraggingMap ? 'is-lifted' : ''
          }`}
          aria-hidden="true"
        >
          <span className="rmp-pin-pill">{floatingPillText}</span>
          <span className="rmp-pin-head">{isStartRole ? 'A' : 'B'}</span>
          <span className="rmp-pin-stem" />
          <span className="rmp-pin-shadow" />
          <span className="rmp-ground-dot" />
        </div>

        <button
          type="button"
          className="rmp-float-gps-btn"
          onClick={handlePickerGps}
          disabled={isGpsBusy}
          aria-label={t(lang, 'pickerMyGps')}
          title={t(lang, 'pickerMyGps')}
        >
          <SpatialUiIcon name="locate" className="rmp-float-gps-icon" />
          <span>{isGpsBusy ? t(lang, 'locating') : t(lang, 'pickerMyGps')}</span>
        </button>
      </div>

      <div className="rmp-readout" aria-live="polite">
        <div className="rmp-readout-row">
          <span
            className={`rmp-badge ${isStartRole ? 'is-start' : 'is-end'}`}
            aria-hidden="true"
          >
            {isStartRole ? 'A' : 'B'}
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
          disabled={!pickedCoords}
        >
          {isStartRole
            ? t(lang, 'pickerConfirmStart')
            : t(lang, 'pickerConfirmEnd')}
        </button>
      </div>
    </div>
  )
}
