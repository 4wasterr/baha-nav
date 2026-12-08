import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { evaluatePassability } from './streetFloodData'
import { METRO_HOSPITALS, evaluateHospitalIngress } from './emergencyData'
import { translateDepthLabel, translatePassability } from '../../i18n/translations'
import './FloodMapPanel.css'

const TILE_LIGHT =
  'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
const TILE_DARK =
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'

function statusColor(status, isDark) {
  if (status === 'passable') return isDark ? '#4ade80' : '#15803d'
  if (status === 'caution') return isDark ? '#fbbf24' : '#a16207'
  return isDark ? '#f87171' : '#c81e1e'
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

export default function FloodMapPanel({
  floodRows,
  vehicle,
  routePlan,
  resolvedTheme = 'light',
  lang = 'en',
  focusedTarget = null,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const tileLayerRef = useRef(null)
  const routeLayerRef = useRef(null)
  const floodLayerRef = useRef(null)
  const hospitalLayerRef = useRef(null)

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

    const tileLayer = L.tileLayer(isDark ? TILE_DARK : TILE_LIGHT, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map)

    const routeGroup = L.layerGroup().addTo(map)
    const floodGroup = L.layerGroup().addTo(map)
    const hospitalGroup = L.layerGroup().addTo(map)

    mapRef.current = map
    tileLayerRef.current = tileLayer
    routeLayerRef.current = routeGroup
    floodLayerRef.current = floodGroup
    hospitalLayerRef.current = hospitalGroup

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize()
    })
    resizeObserver.observe(el)

    return () => {
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      routeLayerRef.current = null
      floodLayerRef.current = null
      hospitalLayerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync map tile theme
  useEffect(() => {
    const tileLayer = tileLayerRef.current
    if (!tileLayer) return
    tileLayer.setUrl(isDark ? TILE_DARK : TILE_LIGHT)
  }, [isDark])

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

  // Pan to focused corridor or hospital
  useEffect(() => {
    const map = mapRef.current
    if (!map || !focusedTarget) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.flyTo([focusedTarget.lat, focusedTarget.lng], 15, {
      animate: !reduce,
      duration: 0.5,
    })
  }, [focusedTarget])

  return (
    <div className="flood-map-shell">
      <div
        ref={containerRef}
        className="flood-map-canvas"
        role="region"
        aria-label="Metro Manila live flood map"
      />
      <div className="flood-map-legend" aria-hidden="true">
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
          <i className="line-bypass" /> Dry Bypass
        </span>
      </div>
    </div>
  )
}
