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
  clear: { densityScale: 0.18, speedScale: 0.72, alphaScale: 0.45 },
  unknown: { densityScale: 0.25, speedScale: 0.78, alphaScale: 0.55 },
  light: { densityScale: 0.48, speedScale: 0.88, alphaScale: 0.78 },
  yellow: { densityScale: 0.85, speedScale: 1.0, alphaScale: 1.0 },
  orange: { densityScale: 1.15, speedScale: 1.15, alphaScale: 1.18 },
  red: { densityScale: 1.45, speedScale: 1.28, alphaScale: 1.32 },
}

export default function RainCanvas({
  mouseOffset = { x: 0, y: 0 },
  paused = false,
  intensity = 'clear',
}) {
  const canvasRef = useRef(null)
  const mouseRef = useRef(mouseOffset)
  const preset = INTENSITY_PRESETS[intensity] || INTENSITY_PRESETS.clear

  useEffect(() => {
    mouseRef.current = mouseOffset
  }, [mouseOffset])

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

    const configureSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    configureSize()

    const baseDropCount = Math.min(160, Math.floor((width * height) / 8400))
    const dropCount = Math.max(12, Math.round(baseDropCount * preset.densityScale))
    const drops = Array.from({ length: dropCount }, () => createDrop(width, height, true))
    const ripples = []

    function createDrop(w, h, randomY = false) {
      const layer = Math.random() < 0.2 ? 2 : Math.random() < 0.6 ? 1 : 0
      const speedBase = (layer === 2 ? 14.5 : layer === 1 ? 10.5 : 7) * preset.speedScale
      const lengthBase = layer === 2 ? 28 : layer === 1 ? 19 : 11
      const alphaBase = (layer === 2 ? 0.11 : layer === 1 ? 0.075 : 0.045) * preset.alphaScale

      return {
        x: Math.random() * (w + 300) - 150,
        y: randomY ? Math.random() * h : -Math.random() * 120 - 30,
        layer,
        speedY: speedBase + Math.random() * 4,
        speedX: -1.1 - layer * 0.3,
        length: lengthBase + Math.random() * 9,
        thickness: layer === 2 ? 1.15 : layer === 1 ? 0.9 : 0.65,
        alpha: alphaBase + Math.random() * 0.03,
      }
    }

    function spawnRipple(x, y, layer) {
      if (ripples.length > 32) return
      ripples.push({
        x,
        y,
        radius: 1,
        maxRadius: layer === 2 ? 20 + Math.random() * 12 : 12 + Math.random() * 7,
        alpha: layer === 2 ? 0.1 : 0.06,
        speed: layer === 2 ? 0.5 : 0.38,
      })
    }

    const inkRgb = () => (darkMode ? '226, 232, 240' : '20, 23, 26')

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      const rgb = inkRgb()
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const grad = ctx.createLinearGradient(
          d.x,
          d.y,
          d.x + d.speedX * 1.5,
          d.y + d.length
        )
        grad.addColorStop(0, `rgba(${rgb}, 0)`)
        grad.addColorStop(0.55, `rgba(${rgb}, ${d.alpha * 0.6})`)
        grad.addColorStop(1, `rgba(${rgb}, ${d.alpha})`)

        ctx.strokeStyle = grad
        ctx.lineWidth = d.thickness
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.speedX * 1.5, d.y + d.length)
        ctx.stroke()
      }
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      const parallaxX = mouseRef.current.x * 8
      const rgb = inkRgb()

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        r.radius += r.speed
        r.alpha -= 0.0025

        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1)
          continue
        }

        ctx.save()
        ctx.beginPath()
        ctx.ellipse(
          r.x + parallaxX * 0.35,
          r.y,
          r.radius,
          r.radius * 0.28,
          0,
          0,
          Math.PI * 2
        )
        ctx.strokeStyle = `rgba(${rgb}, ${r.alpha})`
        ctx.lineWidth = 0.9
        ctx.stroke()
        ctx.restore()
      }

      ctx.lineCap = 'round'
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const layerParallax = (d.layer + 1) * 0.25 * parallaxX
        const drawX = d.x + layerParallax
        const drawY = d.y

        const grad = ctx.createLinearGradient(
          drawX,
          drawY,
          drawX + d.speedX * 1.5,
          drawY + d.length
        )
        grad.addColorStop(0, `rgba(${rgb}, 0)`)
        grad.addColorStop(0.55, `rgba(${rgb}, ${d.alpha * 0.65})`)
        grad.addColorStop(1, `rgba(${rgb}, ${d.alpha})`)

        ctx.strokeStyle = grad
        ctx.lineWidth = d.thickness
        ctx.beginPath()
        ctx.moveTo(drawX, drawY)
        ctx.lineTo(drawX + d.speedX * 1.5, drawY + d.length)
        ctx.stroke()

        d.x += d.speedX
        d.y += d.speedY

        const groundZone = height * (0.74 + d.layer * 0.07)
        if (d.y > groundZone && Math.random() < 0.12) {
          spawnRipple(d.x, d.y, d.layer)
        }

        if (d.y > height + 40 || d.x < -160) {
          Object.assign(d, createDrop(width, height, false))
        }
      }

      animationFrameId = requestAnimationFrame(render)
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
        render()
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
