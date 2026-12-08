import { useEffect, useRef } from 'react'

export default function RainCanvas({ mouseOffset = { x: 0, y: 0 }, paused = false }) {
  const canvasRef = useRef(null)
  const mouseRef = useRef(mouseOffset)

  useEffect(() => {
    mouseRef.current = mouseOffset
  }, [mouseOffset])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    let animationFrameId = null
    let width = window.innerWidth
    let height = window.innerHeight

    const configureSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    configureSize()

    // Multi-layered neutral raindrops (depth layers: 0 = far, 1 = mid, 2 = near)
    const dropCount = Math.min(200, Math.floor((width * height) / 7000))
    const drops = Array.from({ length: dropCount }, () => createDrop(width, height, true))
    const ripples = []

    function createDrop(w, h, randomY = false) {
      const layer = Math.random() < 0.2 ? 2 : Math.random() < 0.6 ? 1 : 0
      const speedBase = layer === 2 ? 16 : layer === 1 ? 11.5 : 7.5
      const lengthBase = layer === 2 ? 32 : layer === 1 ? 22 : 12
      const alphaBase = layer === 2 ? 0.34 : layer === 1 ? 0.2 : 0.1

      return {
        x: Math.random() * (w + 300) - 150,
        y: randomY ? Math.random() * h : -Math.random() * 120 - 30,
        layer,
        speedY: speedBase + Math.random() * 4.5,
        speedX: -1.4 - layer * 0.35,
        length: lengthBase + Math.random() * 10,
        thickness: layer === 2 ? 1.5 : layer === 1 ? 1.05 : 0.75,
        alpha: alphaBase + Math.random() * 0.1,
      }
    }

    function spawnRipple(x, y, layer) {
      if (ripples.length > 40) return
      ripples.push({
        x,
        y,
        radius: 1,
        maxRadius: layer === 2 ? 22 + Math.random() * 14 : 12 + Math.random() * 8,
        alpha: layer === 2 ? 0.26 : 0.16,
        speed: layer === 2 ? 0.55 : 0.4,
      })
    }

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const grad = ctx.createLinearGradient(
          d.x,
          d.y,
          d.x + d.speedX * 1.6,
          d.y + d.length
        )
        grad.addColorStop(0, 'rgba(220, 224, 230, 0)')
        grad.addColorStop(0.55, `rgba(225, 229, 235, ${d.alpha * 0.55})`)
        grad.addColorStop(1, `rgba(244, 246, 248, ${d.alpha * 0.75})`)

        ctx.strokeStyle = grad
        ctx.lineWidth = d.thickness
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.speedX * 1.6, d.y + d.length)
        ctx.stroke()
      }
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      const parallaxX = mouseRef.current.x * 12

      // Subtle neutral surface ripples on the lower spatial plane
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        r.radius += r.speed
        r.alpha -= 0.006

        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1)
          continue
        }

        ctx.save()
        ctx.beginPath()
        ctx.ellipse(
          r.x + parallaxX * 0.4,
          r.y,
          r.radius,
          r.radius * 0.28,
          0,
          0,
          Math.PI * 2
        )
        ctx.strokeStyle = `rgba(215, 220, 228, ${r.alpha})`
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.restore()
      }

      // Draw neutral silver raindrops with spatial depth
      ctx.lineCap = 'round'
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i]
        const layerParallax = (d.layer + 1) * 0.3 * parallaxX
        const drawX = d.x + layerParallax
        const drawY = d.y

        const grad = ctx.createLinearGradient(
          drawX,
          drawY,
          drawX + d.speedX * 1.6,
          drawY + d.length
        )
        grad.addColorStop(0, 'rgba(220, 224, 230, 0)')
        grad.addColorStop(0.55, `rgba(225, 229, 235, ${d.alpha * 0.65})`)
        grad.addColorStop(1, `rgba(244, 246, 248, ${d.alpha})`)

        ctx.strokeStyle = grad
        ctx.lineWidth = d.thickness
        ctx.beginPath()
        ctx.moveTo(drawX, drawY)
        ctx.lineTo(drawX + d.speedX * 1.6, drawY + d.length)
        ctx.stroke()

        d.x += d.speedX
        d.y += d.speedY

        const groundZone = height * (0.74 + d.layer * 0.07)
        if (d.y > groundZone && Math.random() < 0.14) {
          spawnRipple(d.x, d.y, d.layer)
        }

        if (d.y > height + 40 || d.x < -160) {
          Object.assign(d, createDrop(width, height, false))
        }
      }

      animationFrameId = requestAnimationFrame(render)
    }

    const syncLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
      if (paused || motionQuery.matches) {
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

    window.addEventListener('resize', handleResize)
    motionQuery.addEventListener('change', syncLoop)
    syncLoop()

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId)
      }
      window.removeEventListener('resize', handleResize)
      motionQuery.removeEventListener('change', syncLoop)
    }
  }, [paused])

  return <canvas ref={canvasRef} className="spatial-rain-canvas" aria-hidden="true" />
}
