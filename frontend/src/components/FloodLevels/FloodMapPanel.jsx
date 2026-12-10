import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { evaluatePassability } from './streetFloodData'
import { METRO_HOSPITALS, evaluateHospitalIngress } from './emergencyData'
import { fetchRainViewerFrames } from './liveHydrologyClient'
import { SpatialUiIcon } from '../LandingPage/VehicleIcon'
import {
  t,
  translateDepthLabel,
  translatePassability,
} from '../../i18n/translations'
import './FloodMapPanel.css'

const TILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

function statusColor(status, isDark) {
  if (status === 'passable') return isDark ? '#4ade80' : '#15803d'
  if (status === 'caution') return isDark ? '#fbbf24' : '#a16207'
  return isDark ? '#f87171' : '#c81e1e'
}

function riverColor(riskLevel, isDark) {
  if (riskLevel === 'high') return isDark ? '#f87171' : '#c81e1e'
  if (riskLevel === 'elevated') return isDark ? '#fbbf24' : '#a16207'
  return isDark ? '#38bdf8' : '#0284c7'
}

function buildCorridorPopupNode(row, passability, depthLabel) {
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
      basin.delta1hM != null ? ` · 1h ${deltaSign}${Number(basin.delta1hM).toFixed(2)} m` : ''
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

export default function FloodMapPanel({
  floodRows,
  vehicle,
  routePlan,
  hydrology = null,
  resolvedTheme = 'light',
  lang = 'en',
  focusedTarget = null,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const radarLayerRef = useRef(null)
  const routeLayerRef = useRef(null)
  const floodLayerRef = useRef(null)
  const riverLayerRef = useRef(null)
  const hospitalLayerRef = useRef(null)

  const [isRadarEnabled, setIsRadarEnabled] = useState(true)
  const [radarData, setRadarData] = useState(null)
  const [radarFrameIdx, setRadarFrameIdx] = useState(0)
  const [isRadarPlaying, setIsRadarPlaying] = useState(false)

  const isDark = resolvedTheme === 'dark'

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    const map = L.map(el, {
      center: [14.5995, 121.012],
      zoom: 12,
      zoomControl: true,
    })

    const radarPane = map.createPane('radarPane')
    radarPane.style.zIndex = '350'
    radarPane.style.pointerEvents = 'none'

    L.tileLayer(TILE_OSM, {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'fmap-base-tile',
      maxZoom: 19,
    }).addTo(map)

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
    }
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
      const popupNode = buildCorridorPopupNode(row, pass, depthLabel)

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

  // Sync live GloFAS river discharge markers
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
        fillOpacity: 0.9,
      })
      marker.bindPopup(buildRiverPopupNode(basin))
      marker.addTo(group)
    }
  }, [hydrology, isDark])

  // Sync route & safe dry detour bypass polylines
  useEffect(() => {
    const group = routeLayerRef.current
    const map = mapRef.current
    if (!group || !map) return
    group.clearLayers()

    if (!routePlan) return

    const directColor =
      routePlan.status === 'blocked'
        ? isDark
          ? '#f87171'
          : '#c81e1e'
        : isDark
          ? '#94a3b8'
          : '#334155'

    const directLine = L.polyline(routePlan.directPath, {
      color: directColor,
      weight: 4,
      opacity: routePlan.bypass ? 0.6 : 0.9,
      dashArray: routePlan.bypass ? '6 6' : undefined,
    }).addTo(group)

    if (routePlan.bypass?.path?.length) {
      L.polyline(routePlan.bypass.path, {
        color: isDark ? '#4ade80' : '#15803d',
        weight: 5,
        opacity: 0.95,
      }).addTo(group)
    }

    if (routePlan.originPt) {
      L.circleMarker([routePlan.originPt.lat, routePlan.originPt.lng], {
        radius: 7,
        color: isDark ? '#f1f5f9' : '#14171a',
        weight: 2.5,
        fillColor: isDark ? '#090b0f' : '#ffffff',
        fillOpacity: 1,
      }).addTo(group)
    }

    if (routePlan.destPt) {
      L.circleMarker([routePlan.destPt.lat, routePlan.destPt.lng], {
        radius: 7,
        color: isDark ? '#090b0f' : '#ffffff',
        weight: 2,
        fillColor: isDark ? '#f1f5f9' : '#14171a',
        fillOpacity: 1,
      }).addTo(group)
    }

    const bounds = directLine.getBounds()
    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.22), {
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      })
    }
  }, [routePlan, isDark])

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

  // Pan to focused corridor, river basin, or hospital
  useEffect(() => {
    const map = mapRef.current
    if (!map || !focusedTarget) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.flyTo([focusedTarget.lat, focusedTarget.lng], 15, {
      animate: !reduce,
      duration: 0.5,
    })
  }, [focusedTarget])

  const activeFrame = radarData?.frames?.[radarFrameIdx]
  const radarTimeLabel = activeFrame?.time
    ? new Date(activeFrame.time * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className={`flood-map-shell ${isDark ? 'is-dark' : ''}`}>
      <div
        ref={containerRef}
        className="flood-map-canvas"
        role="region"
        aria-label="Metro Manila live flood and rainfall radar map"
      />
      <div className="flood-map-legend">
        <div className="fmap-keys-group" aria-hidden="true">
          <span className="fmap-key">
            <i className="dot-safe" /> Passable
          </span>
          <span className="fmap-key">
            <i className="dot-caution" /> Caution
          </span>
          <span className="fmap-key">
            <i className="dot-danger" /> Impassable
          </span>
          <span className="fmap-key">
            <i className="dot-river" /> River
          </span>
          <span className="fmap-key">
            <i className="line-bypass" /> Dry Bypass
          </span>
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
      </div>
    </div>
  )
}
