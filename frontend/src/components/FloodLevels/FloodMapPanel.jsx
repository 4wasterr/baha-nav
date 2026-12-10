import { memo, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { evaluatePassability } from './streetFloodData'
import { METRO_HOSPITALS, evaluateHospitalIngress } from './emergencyData'
import { fetchRainViewerFrames } from './liveHydrologyClient'
import { reverseGeocodeCoords } from './detourRouting'
import { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import {
  t,
  translateDepthLabel,
  translatePassability,
  translateTrafficLevel,
} from '../../i18n/translations'
import './FloodMapPanel.css'

const TILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function truncatePinLabel(value, maxLen = 20) {
  const clean = String(value ?? '').trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen - 1)}…`
}

function statusColor(status, isDark) {
  if (status === 'passable') return isDark ? '#4ade80' : '#15803d'
  if (status === 'caution') return isDark ? '#fbbf24' : '#b45309'
  return isDark ? '#f87171' : '#c81e1e'
}

function riverColor(riskLevel, isDark) {
  if (riskLevel === 'high') return isDark ? '#f87171' : '#c81e1e'
  if (riskLevel === 'elevated') return isDark ? '#fbbf24' : '#b45309'
  return isDark ? '#38bdf8' : '#0284c7'
}

function buildCorridorPopupNode(row, passability, depthLabel, trafficLabel = '') {
  const wrap = document.createElement('div')
  wrap.className = 'fmap-popup'

  const title = document.createElement('strong')
  title.textContent = `${row.nodeCode} · ${row.street}`
  wrap.appendChild(title)

  const seg = document.createElement('div')
  seg.className = 'fmap-popup-sub'
  seg.textContent = `${row.segment} (${row.area})`
  wrap.appendChild(seg)

  const depth = document.createElement('div')
  depth.className = 'fmap-popup-metric'
  depth.textContent = `${row.waterDepthCm} cm · ${depthLabel} · ${passability.label}`
  wrap.appendChild(depth)

  if (trafficLabel) {
    const trafficLine = document.createElement('div')
    trafficLine.className = 'fmap-popup-sub'
    trafficLine.textContent = `Traffic: ${trafficLabel}`
    wrap.appendChild(trafficLine)
  }

  if (row.bypass?.note && passability.status === 'impassable') {
    const bypass = document.createElement('div')
    bypass.className = 'fmap-popup-bypass'
    bypass.textContent = row.bypass.note
    wrap.appendChild(bypass)
  }

  return wrap
}

function buildHospitalPopupNode(hospital, ingressStatus) {
  const wrap = document.createElement('div')
  wrap.className = 'fmap-popup'

  const title = document.createElement('strong')
  title.textContent = hospital.name
  wrap.appendChild(title)

  const sub = document.createElement('div')
  sub.className = 'fmap-popup-sub'
  sub.textContent = `ER: ${hospital.erPhone} · ${ingressStatus.toUpperCase()}`
  wrap.appendChild(sub)

  const approach = document.createElement('div')
  approach.className = 'fmap-popup-bypass'
  approach.textContent = hospital.dryApproach
  wrap.appendChild(approach)

  return wrap
}

function buildRiverPopupNode(basin) {
  const wrap = document.createElement('div')
  wrap.className = 'fmap-popup'

  const title = document.createElement('strong')
  title.textContent = basin.name
  wrap.appendChild(title)

  const metric = document.createElement('div')
  metric.className = 'fmap-popup-metric'

  const sub = document.createElement('div')
  sub.className = 'fmap-popup-sub'

  if (basin.waterLevelM != null) {
    const deltaSign = basin.delta1hM > 0 ? '+' : ''
    const deltaText =
      basin.delta1hM != null
        ? ` · 1h ${deltaSign}${Number(basin.delta1hM).toFixed(2)} m`
        : ''
    metric.textContent = `${Number(basin.waterLevelM).toFixed(2)} EL.m${deltaText}`

    const thresholdText =
      basin.alertLevelM != null
        ? ` · Alert ${Number(basin.alertLevelM).toFixed(2)} / Alarm ${Number(basin.alarmLevelM ?? basin.alertLevelM).toFixed(2)} / Crit ${Number(basin.criticalLevelM ?? basin.alarmLevelM ?? basin.alertLevelM).toFixed(2)} m`
        : ''
    const statusLabel = (basin.status || basin.riskLevel || 'normal').toUpperCase()
    sub.textContent = `${basin.agency || 'PAGASA'} (${statusLabel} · ${basin.trend}${thresholdText})`
  } else {
    metric.textContent = `${basin.currentM3s} m³/s · 7d peak ${basin.peak7dM3s} m³/s`
    sub.textContent = `GloFAS (${basin.riskLevel.toUpperCase()} · ${basin.trend})`
  }

  wrap.appendChild(metric)
  wrap.appendChild(sub)

  return wrap
}

function buildEndpointPopupNode({ role, label, coords, routePlan }) {
  const wrap = document.createElement('div')
  wrap.className = 'fmap-popup'

  const kicker = document.createElement('div')
  kicker.className = `fmap-popup-role ${role === 'origin' ? 'is-start' : 'is-end'}`
  kicker.textContent =
    role === 'origin' ? 'A · YOUR LOCATION (START)' : 'B · DESTINATION (ENDPOINT)'
  wrap.appendChild(kicker)

  const title = document.createElement('strong')
  title.textContent = label
  wrap.appendChild(title)

  const coordLine = document.createElement('div')
  coordLine.className = 'fmap-popup-sub'
  coordLine.textContent = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
  wrap.appendChild(coordLine)

  if (role === 'dest' && routePlan) {
    const metric = document.createElement('div')
    metric.className = 'fmap-popup-metric'
    metric.textContent = `${routePlan.directKm} km · ${routePlan.directEtaMins} min (${routePlan.status.toUpperCase()})`
    wrap.appendChild(metric)
  }

  return wrap
}

function FloodMapPanel({
  floodRows,
  vehicle,
  route = null,
  routePlan,
  selectedAltIndex = 0,
  onSelectAlternative = null,
  onUpdateRoute = null,
  onFocusEndpointRole = null,
  hydrology = null,
  resolvedTheme = 'light',
  lang = 'en',
  focusedTarget = null,
  isLiteMode = false,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const radarLayerRef = useRef(null)
  const routeLayerRef = useRef(null)
  const floodLayerRef = useRef(null)
  const riverLayerRef = useRef(null)
  const hospitalLayerRef = useRef(null)
  const originMarkerRef = useRef(null)
  const destMarkerRef = useRef(null)
  const routeBoundsRef = useRef(null)
  const pickAbortRef = useRef(null)
  const pickTimerRef = useRef(null)

  const [isRadarEnabled, setIsRadarEnabled] = useState(() => !isLiteMode)
  const [radarData, setRadarData] = useState(null)
  const [radarFrameIdx, setRadarFrameIdx] = useState(0)
  const [isRadarPlaying, setIsRadarPlaying] = useState(false)
  const [pickRole, setPickRole] = useState(null)
  const [isResolvingPick, setIsResolvingPick] = useState(false)
  const [isDraggingPick, setIsDraggingPick] = useState(false)
  const [pickCenterCoords, setPickCenterCoords] = useState(null)
  const [pickCenterLabel, setPickCenterLabel] = useState('')

  const isDark = resolvedTheme === 'dark'

  // Initialize Leaflet map once with canvas rendering for low-end device smoothness
  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    const map = L.map(el, {
      center: [14.5995, 121.012],
      zoom: 12,
      zoomControl: true,
      preferCanvas: true,
      fadeAnimation: !isLiteMode,
      zoomAnimation: !isLiteMode,
      markerZoomAnimation: !isLiteMode,
    })

    const radarPane = map.createPane('radarPane')
    radarPane.style.zIndex = '350'
    radarPane.style.pointerEvents = 'none'

    const endpointPane = map.createPane('endpointPane')
    endpointPane.style.zIndex = '650'

    L.tileLayer(TILE_OSM, {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'fmap-base-tile',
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

    const routeGroup = L.layerGroup().addTo(map)
    const floodGroup = L.layerGroup().addTo(map)
    const riverGroup = L.layerGroup().addTo(map)
    const hospitalGroup = L.layerGroup().addTo(map)

    mapRef.current = map
    routeLayerRef.current = routeGroup
    floodLayerRef.current = floodGroup
    riverLayerRef.current = riverGroup
    hospitalLayerRef.current = hospitalGroup

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize()
    })
    resizeObserver.observe(el)

    return () => {
      resizeObserver.disconnect()
      if (radarLayerRef.current) {
        map.removeLayer(radarLayerRef.current)
        radarLayerRef.current = null
      }
      map.remove()
      mapRef.current = null
      routeLayerRef.current = null
      floodLayerRef.current = null
      riverLayerRef.current = null
      hospitalLayerRef.current = null
      originMarkerRef.current = null
      destMarkerRef.current = null
      routeBoundsRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch & periodically refresh RainViewer live radar frames when radar overlay is enabled
  const hydrologyVersion = hydrology?.updatedAt || ''

  useEffect(() => {
    if (!isRadarEnabled) return undefined
    let active = true
    let activeController = null

    const loadRadar = () => {
      activeController?.abort()
      const controller = new AbortController()
      activeController = controller

      fetchRainViewerFrames({ signal: controller.signal })
        .then((data) => {
          if (!active) return
          setRadarData(data)
          setRadarFrameIdx(data.latestPastIdx ?? 0)
        })
        .catch(() => {
          // Ignore silent radar fetch failure so base map remains responsive
        })
    }

    loadRadar()
    const refreshTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      loadRadar()
    }, 300_000)

    return () => {
      active = false
      window.clearInterval(refreshTimer)
      activeController?.abort()
    }
  }, [isRadarEnabled, hydrologyVersion])

  // Sync RainViewer tile overlay onto Leaflet map
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current)
      radarLayerRef.current = null
    }

    if (!isRadarEnabled || !radarData?.frames?.length) return

    const frame =
      radarData.frames[radarFrameIdx] ||
      radarData.frames[radarData.frames.length - 1]
    if (!frame?.path) return

    const layer = L.tileLayer(
      `${radarData.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`,
      {
        pane: 'radarPane',
        tileSize: 256,
        opacity: 0.55,
        zIndex: 350,
        maxNativeZoom: 7,
        maxZoom: 19,
        attribution: '&copy; RainViewer',
      }
    )
    layer.addTo(map)
    radarLayerRef.current = layer
  }, [isRadarEnabled, radarData, radarFrameIdx])

  // Animate radar frames smoothly when playback is enabled
  useEffect(() => {
    if (!isRadarEnabled || !isRadarPlaying || !radarData?.frames?.length) {
      return undefined
    }
    const timer = setInterval(() => {
      setRadarFrameIdx((prev) => (prev + 1) % radarData.frames.length)
    }, 900)
    return () => clearInterval(timer)
  }, [isRadarEnabled, isRadarPlaying, radarData])

  // Sync flooded corridor polylines & sensor pins
  useEffect(() => {
    const group = floodLayerRef.current
    if (!group) return
    group.clearLayers()

    for (const row of floodRows) {
      const rawPass = evaluatePassability(row.waterDepthCm, vehicle.maxSafeCm)
      const pass = translatePassability(
        lang,
        rawPass,
        row.waterDepthCm,
        vehicle.maxSafeCm
      )
      const color = statusColor(rawPass.status, isDark)
      const depthLabel = translateDepthLabel(lang, row.depthLabel)
      const trafficLabel = row.traffic?.level
        ? translateTrafficLevel(lang, row.traffic.level)
        : ''
      const popupNode = buildCorridorPopupNode(
        row,
        pass,
        depthLabel,
        trafficLabel
      )

      if (Array.isArray(row.path) && row.path.length > 1) {
        const line = L.polyline(row.path, {
          color,
          weight: rawPass.status === 'impassable' ? 6 : 5,
          opacity: 0.85,
        })
        line.bindPopup(popupNode)
        line.addTo(group)
      }

      const marker = L.circleMarker([row.lat, row.lng], {
        radius: rawPass.status === 'impassable' ? 8 : 6.5,
        color: isDark ? '#090b0f' : '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.95,
      })
      marker.bindPopup(popupNode)
      marker.addTo(group)
    }
  }, [floodRows, vehicle.maxSafeCm, isDark, lang])

  // Sync live PAGASA / GloFAS river markers
  useEffect(() => {
    const group = riverLayerRef.current
    if (!group) return
    group.clearLayers()

    const basins = hydrology?.rivers?.basins
    if (!Array.isArray(basins) || basins.length === 0) return

    for (const basin of basins) {
      const color = riverColor(basin.riskLevel, isDark)
      const marker = L.circleMarker([basin.lat, basin.lng], {
        radius: 7.5,
        color: isDark ? '#090b0f' : '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      })
      marker.bindPopup(buildRiverPopupNode(basin))
      marker.addTo(group)
    }
  }, [hydrology, isDark])

  const onSelectAltRef = useRef(onSelectAlternative)
  useEffect(() => {
    onSelectAltRef.current = onSelectAlternative
  }, [onSelectAlternative])

  // Sync route, safe dry detour bypass polylines, and bold A/B Start & Endpoint pins
  useEffect(() => {
    const group = routeLayerRef.current
    const map = mapRef.current
    if (!group || !map) return
    group.clearLayers()
    originMarkerRef.current = null
    destMarkerRef.current = null
    routeBoundsRef.current = null

    if (!routePlan) return

    const onSelectAlt = (idx) => {
      onSelectAltRef.current?.(idx)
    }

    // Draw non-selected alternative routes underneath so users can compare or click to switch
    if (Array.isArray(routePlan.alternatives) && routePlan.alternatives.length > 1) {
      routePlan.alternatives.forEach((alt, idx) => {
        if (idx === selectedAltIndex || !alt?.directPath?.length) return
        const altLine = L.polyline(alt.directPath, {
          color: isDark ? '#94a3b8' : '#64748b',
          weight: 4,
          opacity: 0.55,
          dashArray: '6 6',
        }).addTo(group)
        altLine.bindTooltip(
          `${alt.viaLabel} · ${alt.directKm} km · ${alt.directEtaMins} min`,
          { sticky: true }
        )
        altLine.on('click', () => onSelectAlt(idx))
      })
    }

    const directColor =
      routePlan.status === 'blocked'
        ? isDark
          ? '#f87171'
          : '#c81e1e'
        : isDark
          ? '#60a5fa'
          : '#1d4ed8'

    // Outer casing line so route pops clearly over busy map streets
    L.polyline(routePlan.directPath, {
      color: isDark ? '#090b0f' : '#ffffff',
      weight: 8,
      opacity: 0.85,
    }).addTo(group)

    const directLine = L.polyline(routePlan.directPath, {
      color: directColor,
      weight: 4.5,
      opacity: routePlan.bypass ? 0.65 : 0.95,
      dashArray: routePlan.bypass ? '8 6' : undefined,
    }).addTo(group)

    if (routePlan.bypass?.path?.length) {
      L.polyline(routePlan.bypass.path, {
        color: isDark ? '#090b0f' : '#ffffff',
        weight: 8,
        opacity: 0.8,
      }).addTo(group)

      L.polyline(routePlan.bypass.path, {
        color: isDark ? '#4ade80' : '#15803d',
        weight: 5,
        opacity: 0.95,
      }).addTo(group)

      const midIdx = Math.floor(routePlan.bypass.path.length / 2)
      const midPt = routePlan.bypass.path[midIdx]
      if (midPt) {
        L.marker(midPt, {
          pane: 'endpointPane',
          interactive: false,
          icon: L.divIcon({
            className: 'fmap-bypass-tag-wrap',
            html: '<span class="fmap-bypass-tag">DRY DETOUR</span>',
            iconSize: [90, 20],
            iconAnchor: [45, 10],
          }),
        }).addTo(group)
      }
    }

    const originName = routePlan.originLabel || route?.origin || 'Start'
    const destName = routePlan.destLabel || route?.destination || 'Destination'

    if (routePlan.originPt) {
      const startIcon = L.divIcon({
        className: 'fmap-endpoint-pin-wrap',
        html: `<div class="fmap-endpoint-anchor is-start"><span class="fmap-ep-dot" aria-hidden="true"></span><div class="fmap-endpoint-marker is-start"><span class="fmap-ep-badge">A</span><span class="fmap-ep-tag">START · ${escapeHtml(truncatePinLabel(originName, 18))}</span></div></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })
      const startMarker = L.marker(
        [routePlan.originPt.lat, routePlan.originPt.lng],
        {
          pane: 'endpointPane',
          icon: startIcon,
          zIndexOffset: 900,
        }
      )
      startMarker.bindPopup(
        buildEndpointPopupNode({
          role: 'origin',
          label: originName,
          coords: routePlan.originPt,
          routePlan,
        })
      )
      startMarker.addTo(group)
      originMarkerRef.current = startMarker
    }

    if (routePlan.destPt) {
      const endIcon = L.divIcon({
        className: 'fmap-endpoint-pin-wrap',
        html: `<div class="fmap-endpoint-anchor is-end"><span class="fmap-ep-dot" aria-hidden="true"></span><div class="fmap-endpoint-marker is-end"><span class="fmap-ep-badge">B</span><span class="fmap-ep-tag">END · ${escapeHtml(truncatePinLabel(destName, 18))}</span></div></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      })
      const endMarker = L.marker(
        [routePlan.destPt.lat, routePlan.destPt.lng],
        {
          pane: 'endpointPane',
          icon: endIcon,
          zIndexOffset: 950,
        }
      )
      endMarker.bindPopup(
        buildEndpointPopupNode({
          role: 'dest',
          label: destName,
          coords: routePlan.destPt,
          routePlan,
        })
      )
      endMarker.addTo(group)
      destMarkerRef.current = endMarker
    }

    const bounds = directLine.getBounds()
    if (bounds.isValid()) {
      routeBoundsRef.current = bounds
      const reduce =
        isLiteMode ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.fitBounds(bounds.pad(0.18), {
        animate: !reduce,
        maxZoom: 16,
      })
    }
  }, [routePlan, route, selectedAltIndex, isDark, isLiteMode])

  // Sync hospital ER markers when Emergency Ambulance mode is active
  useEffect(() => {
    const group = hospitalLayerRef.current
    if (!group) return
    group.clearLayers()

    if (vehicle.id !== 'emergency-ambulance') return

    for (const h of METRO_HOSPITALS) {
      const ingress = evaluateHospitalIngress(h, floodRows, vehicle.maxSafeCm)
      const icon = L.divIcon({
        className: 'fmap-hospital-pin-wrap',
        html: '<span class="fmap-hospital-pin" aria-hidden="true">H</span>',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      })
      const marker = L.marker([h.lat, h.lng], { icon })
      marker.bindPopup(buildHospitalPopupNode(h, ingress.status))
      marker.addTo(group)
    }
  }, [vehicle.id, vehicle.maxSafeCm, floodRows])

  const shouldAnimatePan = () =>
    !isLiteMode &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const handleFocusEndpoint = (role) => {
    const map = mapRef.current
    if (!map) return
    const animate = shouldAnimatePan()

    if (role === 'fit' && routeBoundsRef.current?.isValid()) {
      map.fitBounds(routeBoundsRef.current.pad(0.18), { animate, maxZoom: 16 })
      return
    }

    const pt = role === 'origin' ? routePlan?.originPt : routePlan?.destPt
    const marker = role === 'origin' ? originMarkerRef.current : destMarkerRef.current
    if (!pt) return

    map.setView([pt.lat, pt.lng], 16, { animate })
    marker?.openPopup()
    if (role === 'origin' || role === 'dest') {
      onFocusEndpointRole?.(role)
    }
  }

  // Pan to focused corridor, river basin, hospital, or route endpoint
  useEffect(() => {
    const map = mapRef.current
    if (!map || !focusedTarget) return
    const animate =
      !isLiteMode &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (focusedTarget.role === 'fit' && routeBoundsRef.current?.isValid()) {
      map.fitBounds(routeBoundsRef.current.pad(0.24), { animate })
      return
    }

    map.setView([focusedTarget.lat, focusedTarget.lng], 15, { animate })
    if (focusedTarget.role === 'origin') {
      originMarkerRef.current?.openPopup()
    } else if (focusedTarget.role === 'dest') {
      destMarkerRef.current?.openPopup()
    }
  }, [focusedTarget, isLiteMode])

  // Grab / MoveIt style center-locked pinpoint mode for Pin A / Pin B
  useEffect(() => {
    const map = mapRef.current
    if (!map || !pickRole) return undefined

    const handleMoveStart = () => {
      setIsDraggingPick(true)
      clearTimeout(pickTimerRef.current)
      pickAbortRef.current?.abort()
    }

    const handleMoveEnd = () => {
      setIsDraggingPick(false)
      const center = map.getCenter()
      setPickCenterCoords({ lat: center.lat, lng: center.lng })

      clearTimeout(pickTimerRef.current)
      pickAbortRef.current?.abort()
      pickTimerRef.current = setTimeout(async () => {
        const controller = new AbortController()
        pickAbortRef.current = controller
        setIsResolvingPick(true)
        let label = `Location (${center.lat.toFixed(5)}, ${center.lng.toFixed(5)})`
        try {
          label = await reverseGeocodeCoords(
            center.lat,
            center.lng,
            controller.signal
          )
        } catch {
          // Keep fallback label
        }
        if (!controller.signal.aborted) {
          setPickCenterLabel(label)
          setIsResolvingPick(false)
        }
      }, 240)
    }

    const handleMapClick = (e) => {
      const animate =
        !isLiteMode &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.panTo(e.latlng, { animate })
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        clearTimeout(pickTimerRef.current)
        pickAbortRef.current?.abort()
        setIsDraggingPick(false)
        setIsResolvingPick(false)
        setPickRole(null)
      }
    }

    map.on('movestart', handleMoveStart)
    map.on('moveend', handleMoveEnd)
    map.on('click', handleMapClick)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      clearTimeout(pickTimerRef.current)
      pickAbortRef.current?.abort()
      map.off('movestart', handleMoveStart)
      map.off('moveend', handleMoveEnd)
      map.off('click', handleMapClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [pickRole, isLiteMode])

  const activeFrame = radarData?.frames?.[radarFrameIdx]
  const radarTimeLabel = activeFrame?.time
    ? new Date(activeFrame.time * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  const safeLimitCm = Math.max(0, vehicle.maxSafeCm - 8)
  const activeOriginLabel = routePlan?.originLabel || route?.origin
  const activeDestLabel = routePlan?.destLabel || route?.destination

  const togglePickRole = (role) => {
    clearTimeout(pickTimerRef.current)
    pickAbortRef.current?.abort()
    setIsDraggingPick(false)
    setIsResolvingPick(false)

    if (pickRole === role) {
      setPickRole(null)
      return
    }

    const map = mapRef.current
    const targetPt = role === 'origin' ? routePlan?.originPt : routePlan?.destPt
    const targetLabel =
      role === 'origin' ? activeOriginLabel || '' : activeDestLabel || ''

    if (map && targetPt) {
      const animate = shouldAnimatePan()
      map.setView([targetPt.lat, targetPt.lng], Math.max(map.getZoom(), 16), {
        animate,
      })
      setPickCenterCoords({ lat: targetPt.lat, lng: targetPt.lng })
    } else if (map) {
      const c = map.getCenter()
      setPickCenterCoords({ lat: c.lat, lng: c.lng })
    }

    setPickCenterLabel(targetLabel)
    setPickRole(role)
  }

  const handleConfirmMapPick = () => {
    const map = mapRef.current
    const coords =
      pickCenterCoords ||
      (map
        ? { lat: map.getCenter().lat, lng: map.getCenter().lng }
        : null)
    if (!coords || !pickRole) return

    const finalLabel =
      pickCenterLabel.trim() ||
      `Location (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})`

    const baseRoute = route || {}
    const fallbackOriginCoords =
      baseRoute.originCoords || routePlan?.originPt || null
    const fallbackDestCoords =
      baseRoute.destinationCoords || routePlan?.destPt || null

    const nextRoute =
      pickRole === 'origin'
        ? {
            ...baseRoute,
            origin: finalLabel,
            originCoords: coords,
            destination: baseRoute.destination || routePlan?.destLabel || '',
            destinationCoords: fallbackDestCoords,
          }
        : {
            ...baseRoute,
            origin: baseRoute.origin || routePlan?.originLabel || '',
            originCoords: fallbackOriginCoords,
            destination: finalLabel,
            destinationCoords: coords,
          }

    onUpdateRoute?.(nextRoute)
    clearTimeout(pickTimerRef.current)
    pickAbortRef.current?.abort()
    setIsDraggingPick(false)
    setIsResolvingPick(false)
    setPickRole(null)
  }

  return (
    <div className={`flood-map-shell ${isDark ? 'is-dark' : ''}`}>
      {routePlan?.originPt && routePlan?.destPt && (
        <div
          className="fmap-route-quickbar"
          role="region"
          aria-label="Route endpoints quick focus"
        >
          <button
            type="button"
            className="fmap-quick-pin-btn is-start"
            onClick={() => handleFocusEndpoint('origin')}
          >
            <span className="fmap-quick-badge is-start" aria-hidden="true">
              A
            </span>
            <span className="fmap-quick-text">
              {truncatePinLabel(activeOriginLabel || 'Start', 22)}
            </span>
          </button>

          <span className="fmap-quick-sep" aria-hidden="true">
            → {routePlan.directKm} km · {routePlan.directEtaMins}m →
          </span>

          <button
            type="button"
            className="fmap-quick-pin-btn is-end"
            onClick={() => handleFocusEndpoint('dest')}
          >
            <span className="fmap-quick-badge is-end" aria-hidden="true">
              B
            </span>
            <span className="fmap-quick-text">
              {truncatePinLabel(activeDestLabel || 'Destination', 22)}
            </span>
          </button>

          {onUpdateRoute && (
            <>
              <button
                type="button"
                className={`fmap-quick-edit-btn ${
                  pickRole === 'origin' ? 'is-active' : ''
                }`}
                aria-pressed={pickRole === 'origin'}
                onClick={() => togglePickRole('origin')}
              >
                {t(lang, 'pinStartBtn')}
              </button>
              <button
                type="button"
                className={`fmap-quick-edit-btn ${
                  pickRole === 'dest' ? 'is-active' : ''
                }`}
                aria-pressed={pickRole === 'dest'}
                onClick={() => togglePickRole('dest')}
              >
                {t(lang, 'pinEndBtn')}
              </button>
            </>
          )}

          <button
            type="button"
            className="fmap-quick-fit-btn"
            onClick={() => handleFocusEndpoint('fit')}
          >
            {t(lang, 'fitRouteBtn')}
          </button>
        </div>
      )}

      {pickRole && (
        <div
          className={`fmap-pick-banner ${pickRole === 'dest' ? 'is-end' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span>
            {isDraggingPick
              ? t(lang, 'pickerMovingPin')
              : isResolvingPick
                ? t(lang, 'pickerResolving')
                : pickCenterLabel
                  ? `${pickRole === 'origin' ? 'A' : 'B'}: ${pickCenterLabel}`
                  : pickRole === 'origin'
                    ? t(lang, 'mapPickBannerOrigin')
                    : t(lang, 'mapPickBannerDest')}
          </span>
          <div className="fmap-pick-banner-actions">
            <button
              type="button"
              className={`fmap-pin-confirm-btn ${
                pickRole === 'dest' ? 'is-end' : ''
              }`}
              onClick={handleConfirmMapPick}
            >
              {pickRole === 'origin'
                ? t(lang, 'confirmPinStart')
                : t(lang, 'confirmPinEnd')}
            </button>
            <button
              type="button"
              className="fmap-pick-cancel-btn"
              onClick={() => {
                clearTimeout(pickTimerRef.current)
                pickAbortRef.current?.abort()
                setIsDraggingPick(false)
                setIsResolvingPick(false)
                setPickRole(null)
              }}
            >
              {t(lang, 'cancelPickBtn')}
            </button>
          </div>
        </div>
      )}

      <div className="fmap-canvas-stage">
        <div
          ref={containerRef}
          className={`flood-map-canvas ${pickRole ? 'is-picking' : ''}`}
          role="region"
          aria-label="Metro Manila live flood and rainfall radar map"
        />

        {pickRole && (
          <div
            className={`fmap-center-pin ${
              pickRole === 'dest' ? 'is-end' : 'is-start'
            } ${isDraggingPick ? 'is-lifted' : ''}`}
            aria-hidden="true"
          >
            <span className="fmap-center-pill">
              {isDraggingPick
                ? t(lang, 'pickerMovingPin')
                : isResolvingPick
                  ? t(lang, 'pickerResolving')
                  : pickCenterLabel ||
                    (pickRole === 'origin'
                      ? t(lang, 'mapPickBannerOrigin')
                      : t(lang, 'mapPickBannerDest'))}
            </span>
            <span className="fmap-center-head">
              {pickRole === 'origin' ? 'A' : 'B'}
            </span>
            <span className="fmap-center-stem" />
            <span className="fmap-center-shadow" />
            <span className="fmap-center-ground-dot" />
          </div>
        )}
      </div>

      <section
        className="flood-map-legend"
        aria-label={t(lang, 'mapLegendAria')}
      >
        <div className="fmap-legend-groups">
          <div className="fmap-legend-group">
            <h3 className="fmap-legend-heading">
              {t(lang, 'legendGroupPassability', {
                vehicle: vehicle.name,
                cm: vehicle.maxSafeCm,
              })}
            </h3>
            <ul className="fmap-legend-list">
              <li className="fmap-key">
                <span className="fmap-sym bar-safe" aria-hidden="true">
                  ✓
                </span>
                <span>
                  {t(lang, 'legendPassableDesc', { max: safeLimitCm })}
                </span>
              </li>
              <li className="fmap-key">
                <span className="fmap-sym bar-caution" aria-hidden="true">
                  !
                </span>
                <span>
                  {t(lang, 'legendCautionDesc', { cm: vehicle.maxSafeCm })}
                </span>
              </li>
              <li className="fmap-key">
                <span className="fmap-sym bar-danger" aria-hidden="true">
                  ✕
                </span>
                <span>
                  {t(lang, 'legendImpassableDesc', { cm: vehicle.maxSafeCm })}
                </span>
              </li>
            </ul>
          </div>

          <div className="fmap-legend-group">
            <h3 className="fmap-legend-heading">
              {t(lang, 'legendGroupRoute')}
            </h3>
            <ul className="fmap-legend-list">
              <li className="fmap-key">
                <span className="fmap-sym pin-a" aria-hidden="true">
                  A
                </span>
                <span>
                  {t(lang, 'legendStartPin')}
                  {activeOriginLabel
                    ? `: ${truncatePinLabel(activeOriginLabel, 18)}`
                    : ''}
                </span>
              </li>
              <li className="fmap-key">
                <span className="fmap-sym pin-b" aria-hidden="true">
                  B
                </span>
                <span>
                  {t(lang, 'legendEndPin')}
                  {activeDestLabel
                    ? `: ${truncatePinLabel(activeDestLabel, 18)}`
                    : ''}
                </span>
              </li>
              <li className="fmap-key">
                <i className="line-route" aria-hidden="true" />
                <span>{t(lang, 'legendDirectRoute')}</span>
              </li>
              <li className="fmap-key">
                <i className="line-bypass" aria-hidden="true" />
                <span>{t(lang, 'legendDryDetour')}</span>
              </li>
              <li className="fmap-key">
                <i className="dot-river" aria-hidden="true" />
                <span>{t(lang, 'legendRiverGauge')}</span>
              </li>
              {vehicle.id === 'emergency-ambulance' && (
                <li className="fmap-key">
                  <span className="fmap-sym pin-h" aria-hidden="true">
                    H
                  </span>
                  <span>{t(lang, 'legendHospitalEr')}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="radar-controls">
          <button
            type="button"
            className={`radar-ctrl-btn ${isRadarEnabled ? 'is-active' : ''}`}
            aria-pressed={isRadarEnabled}
            onClick={() => {
              setIsRadarEnabled((prev) => {
                if (prev) setIsRadarPlaying(false)
                return !prev
              })
            }}
          >
            <SpatialUiIcon name="radar" className="radar-ctrl-icon" />
            <span>
              {isRadarEnabled
                ? t(lang, 'radarToggleOn')
                : t(lang, 'radarToggleOff')}
            </span>
          </button>

          {isRadarEnabled && radarData?.frames?.length > 1 && (
            <button
              type="button"
              className={`radar-ctrl-btn ${isRadarPlaying ? 'is-active' : ''}`}
              aria-pressed={isRadarPlaying}
              onClick={() => setIsRadarPlaying((prev) => !prev)}
            >
              <SpatialUiIcon
                name={isRadarPlaying ? 'pause' : 'play'}
                className="radar-ctrl-icon"
              />
              <span>
                {isRadarPlaying ? t(lang, 'radarPause') : t(lang, 'radarPlay')}
              </span>
            </button>
          )}

          {isRadarEnabled && radarTimeLabel && (
            <span className="radar-time-badge">
              {t(lang, 'radarLiveTime', { time: radarTimeLabel })}
            </span>
          )}
        </div>
      </section>
    </div>
  )
}

export default memo(FloodMapPanel)
