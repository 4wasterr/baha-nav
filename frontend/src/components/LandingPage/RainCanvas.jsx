import { useEffect, useRef } from 'react'

function isDarkSchemeActive() {
  if (typeof window === 'undefined') return false
  const meta = document.querySelector('meta[name="color-scheme"]')
  const content = meta?.getAttribute('content') || 'light dark'
  if (content === 'dark') return true
  if (content === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const INTENSITY_PRESETS = {
  clear: { densityScale: 0.16, speedScale: 0.72, alphaScale: 0.42 },
  unknown: { densityScale: 0.22, speedScale: 0.78, alphaScale: 0.5 },
  light: { densityScale: 0.42, speedScale: 0.88, alphaScale: 0.75 },
  yellow: { densityScale: 0.72, speedScale: 1.0, alphaScale: 0.95 },
  orange: { densityScale: 0.95, speedScale: 1.12, alphaScale: 1.1 },
  red: { densityScale: 1.15, speedScale: 1.22, alphaScale: 1.22 },
}

export default function RainCanvas({
  paused = false,
  intensity = 'clear',
}) {
  const canvasRef = useRef(null)
  const preset = INTENSITY_PRESETS[intensity] || INTENSITY_PRESETS.clear

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const schemeQuery = window.matchMedia('(prefers-color-scheme: dark)')

    let animationFrameId = null
    let width = window.innerWidth
    let height = window.innerHeight
    let darkMode = isDarkSchemeActive()
    let lastFrameTime = 0

    const isLowCore =
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4

    const configureSize = () => {
      const rawDpr = window.devicePixelRatio || 1
      const dpr = isLowCore ? 1 : Math.min(rawDpr, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    configureSize()

    const baseDropCount = Math.min(110, Math.floor((width * height) / 11000))
    const dropCount = Math.max(10, Math.round(baseDropCount * preset.densityScale))
    const drops = Array.from({ length: dropCount }, () =>
      createDrop(width, height, true)
    )
    const ripples = []

    function createDrop(w, h, randomY = false) {
      const layer = Math.random() < 0.2 ? 2 : Math.random() < 0.6 ? 1 : 0
      const speedBase =
        (layer === 2 ? 14.5 : layer === 1 ? 10.5 : 7) * preset.speedScale
      const lengthBase = layer === 2 ? 26 : layer === 1 ? 18 : 10
      const alphaBase =
        (layer === 2 ? 0.11 : layer === 1 ? 0.075 : 0.045) * preset.alphaScale

      return {
        x: Math.random() * (w + 300) - 150,
        y: randomY ? Math.random() * h : -Math.random() * 120 - 30,
        layer,
        speedY: speedBase + Math.random() * 4,
        speedX: -1.1 - layer * 0.3,
        length: lengthBase + Math.random() * 8,
        thickness: layer === 2 ? 1.1 : layer === 1 ? 0.85 : 0.65,
        alpha: alphaBase + Math.random() * 0.025,
      }
    }

    function spawnRipple(x, y, layer) {
      if (ripples.length > 20) return
      ripples.push({
        x,
        y,
        radius: 1,
        maxRadius:
          layer === 2 ? 18 + Math.random() * 10 : 11 + Math.random() * 6,
        alpha: layer === 2 ? 0.09 : 0.055,
        speed: layer === 2 ? 0.55 : 0.4,
      })
    }

    const inkRgb = () => (darkMode ? '226, 232, 240' : '20, 23, 26')

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      const rgb = inkRgb()
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        ctx.strokeStyle = `rgba(${rgb}, ${d.alpha})`
        ctx.lineWidth = d.thickness
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.speedX * 1.5, d.y + d.length)
        ctx.stroke()
      }
    }

    const render = (now) => {
      animationFrameId = requestAnimationFrame(render)
      if (now - lastFrameTime < 33) return
      lastFrameTime = now

      ctx.clearRect(0, 0, width, height)
      const rgb = inkRgb()

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        r.radius += r.speed
        r.alpha -= 0.003

        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1)
          continue
        }

        ctx.beginPath()
        ctx.ellipse(
          r.x,
          r.y,
          r.radius,
          r.radius * 0.28,
          0,
          0,
          Math.PI * 2
        )
        ctx.strokeStyle = `rgba(${rgb}, ${r.alpha})`
        ctx.lineWidth = 0.85
        ctx.stroke()
      }

      ctx.lineCap = 'round'
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        ctx.strokeStyle = `rgba(${rgb}, ${d.alpha})`
        ctx.lineWidth = d.thickness
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.speedX * 1.5, d.y + d.length)
        ctx.stroke()

        d.x += d.speedX * 1.6
        d.y += d.speedY * 1.6

        const groundZone = height * (0.74 + d.layer * 0.07)
        if (d.y > groundZone && Math.random() < 0.09) {
          spawnRipple(d.x, d.y, d.layer)
        }

        if (d.y > height + 40 || d.x < -160) {
          Object.assign(d, createDrop(width, height, false))
        }
      }
    }

    const syncLoop = () => {
      darkMode = isDarkSchemeActive()
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
      if (paused || motionQuery.matches || document.hidden) {
        drawStaticFrame()
      } else {
        lastFrameTime = 0
        animationFrameId = requestAnimationFrame(render)
      }
    }

    const handleResize = () => {
      configureSize()
      if (paused || motionQuery.matches) {
        drawStaticFrame()
      }
    }

    const meta = document.querySelector('meta[name="color-scheme"]')
    const metaObserver = meta
      ? new MutationObserver(() => {
          darkMode = isDarkSchemeActive()
          if (paused || motionQuery.matches) {
            drawStaticFrame()
          }
        })
      : null

    if (meta && metaObserver) {
      metaObserver.observe(meta, {
        attributes: true,
        attributeFilter: ['content'],
      })
    }

    window.addEventListener('resize', handleResize)
    document.addEventListener('visibilitychange', syncLoop)
    motionQuery.addEventListener('change', syncLoop)
    schemeQuery.addEventListener('change', syncLoop)
    syncLoop()

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
      }
      metaObserver?.disconnect()
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('visibilitychange', syncLoop)
      motionQuery.removeEventListener('change', syncLoop)
      schemeQuery.removeEventListener('change', syncLoop)
    }
  }, [paused, preset.alphaScale, preset.densityScale, preset.speedScale])

  return <canvas ref={canvasRef} className="spatial-rain-canvas" aria-hidden="true" />
}
