import { useRef, useEffect } from 'react'

const COUNT = 5000

function rand(a, b) { return a + Math.random() * (b - a) }

function lerp(a, b, t) { return a + (b - a) * t }

function createParticle(i, total, W, H) {
  const arm = i % 3
  const t = (i / total) * Math.PI * 10 + arm * (Math.PI * 2 / 3)
  const r = (i / total) * Math.min(W, H) * 0.38 + rand(-20, 20)
  const gx = W / 2 + Math.cos(t) * r + rand(-15, 15)
  const gy = H / 2 + Math.sin(t) * r * 0.55 + rand(-15, 15)

  return {
    x: rand(0, W),
    y: rand(0, H),
    vx: rand(-0.5, 0.5),
    vy: rand(-0.5, 0.5),
    gx,
    gy,
    size: rand(0.4, 2),
    hue: rand(200, 280),
    alpha: rand(0.5, 1),
    exploded: false,
  }
}

const PALETTE = {
  galaxy: [210, 280],
  vortex: [165, 210],
  web: [270, 330],
  ripple: [20, 70],
  fireworks: null,
}

// ── Physics ──────────────────────────────────────────────────────────────────

function updateGalaxy(p, mx, my) {
  p.vx += (p.gx - p.x) * 0.003
  p.vy += (p.gy - p.y) * 0.003

  const dx = mx - p.x
  const dy = my - p.y
  const d = Math.sqrt(dx * dx + dy * dy) + 1
  if (d < 200) {
    const f = ((200 - d) / 200) * 3
    p.vx += (dx / d) * f
    p.vy += (dy / d) * f
  }

  p.vx *= 0.94
  p.vy *= 0.94
  p.x += p.vx
  p.y += p.vy
}

function updateVortex(p, mx, my, W, H) {
  const dx = mx - p.x
  const dy = my - p.y
  const d = Math.sqrt(dx * dx + dy * dy) + 1

  const tx = -dy / d
  const ty = dx / d
  const orbitF = Math.min(3.5, 220 / d)
  const radialF = (d - 110) * 0.002

  p.vx += tx * orbitF + (dx / d) * radialF
  p.vy += ty * orbitF + (dy / d) * radialF

  const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
  if (spd > 10) { p.vx *= 10 / spd; p.vy *= 10 / spd }

  p.vx *= 0.97
  p.vy *= 0.97
  p.x += p.vx
  p.y += p.vy
  wrapEdges(p, W, H)
}

function updateWeb(p, mx, my, W, H) {
  const dx = mx - p.x
  const dy = my - p.y
  const d = Math.sqrt(dx * dx + dy * dy) + 1
  if (d < 180) {
    p.vx += (dx / d) * 0.35
    p.vy += (dy / d) * 0.35
  }
  p.vx += rand(-0.12, 0.12)
  p.vy += rand(-0.12, 0.12)
  p.vx *= 0.95
  p.vy *= 0.95
  p.x += p.vx
  p.y += p.vy
  wrapEdges(p, W, H)
}

function updateRipple(p, mx, my, W, H, frame) {
  const dx = p.x - W / 2
  const dy = p.y - H / 2
  const angle = Math.atan2(dy, dx)
  const dist = Math.sqrt(dx * dx + dy * dy)
  const flowAngle = angle + Math.PI / 2 + dist * 0.004 + frame * 0.004
  p.vx += Math.cos(flowAngle) * 0.07
  p.vy += Math.sin(flowAngle) * 0.07

  const mdx = p.x - mx
  const mdy = p.y - my
  const md = Math.sqrt(mdx * mdx + mdy * mdy) + 1
  if (md < 130) {
    const push = (130 - md) * 0.035
    p.vx += (mdx / md) * push
    p.vy += (mdy / md) * push
  }

  p.vx *= 0.97
  p.vy *= 0.97
  p.x += p.vx
  p.y += p.vy
  wrapEdges(p, W, H)
}

function updateFireworks(p, W, H) {
  p.vy += 0.07
  p.vx *= 0.993
  p.vy *= 0.993
  p.x += p.vx
  p.y += p.vy

  if (!p.exploded && p.vy >= -0.5) {
    p.exploded = true
    const angle = rand(0, Math.PI * 2)
    const spd = rand(1.5, 7)
    p.vx = Math.cos(angle) * spd
    p.vy = Math.sin(angle) * spd
    p.hue = rand(0, 360)
    p.size = rand(0.5, 1.8)
  }

  if (p.exploded) {
    p.alpha -= 0.012
  }

  if (p.alpha <= 0 || p.y > H + 40) {
    p.x = W * 0.1 + rand(0, W * 0.8)
    p.y = H + rand(0, 30)
    p.vx = rand(-1.5, 1.5)
    p.vy = -rand(9, 17)
    p.alpha = rand(0.7, 1)
    p.exploded = false
    p.hue = rand(35, 55)
    p.size = rand(1, 2.5)
  }
}

function wrapEdges(p, W, H) {
  if (p.x < -10) p.x = W + 10
  if (p.x > W + 10) p.x = -10
  if (p.y < -10) p.y = H + 10
  if (p.y > H + 10) p.y = -10
}

// ── Web connections ───────────────────────────────────────────────────────────

function drawConnections(ctx, particles, mx, my) {
  const nearby = []
  const reach = 220 * 220
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    const dx = p.x - mx
    const dy = p.y - my
    if (dx * dx + dy * dy < reach) {
      nearby.push(p)
      if (nearby.length === 70) break
    }
  }

  ctx.save()
  ctx.lineWidth = 0.6
  const maxD = 110
  for (let i = 0; i < nearby.length; i++) {
    for (let j = i + 1; j < nearby.length; j++) {
      const dx = nearby[i].x - nearby[j].x
      const dy = nearby[i].y - nearby[j].y
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d < maxD) {
        const a = (1 - d / maxD) * 0.65
        ctx.strokeStyle = `hsla(${(nearby[i].hue + nearby[j].hue) / 2}, 100%, 80%, ${a})`
        ctx.beginPath()
        ctx.moveTo(nearby[i].x, nearby[i].y)
        ctx.lineTo(nearby[j].x, nearby[j].y)
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Canvas({ mode }) {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)

  // Keep stateRef.mode in sync without restarting the loop
  useEffect(() => {
    if (stateRef.current) stateRef.current.mode = mode
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    let W = (canvas.width = window.innerWidth)
    let H = (canvas.height = window.innerHeight)

    const particles = Array.from({ length: COUNT }, (_, i) => createParticle(i, COUNT, W, H))
    const mouse = { x: W / 2, y: H / 2, down: false }
    let frame = 0
    let animId

    const state = { mode: 'galaxy', particles, mouse }
    stateRef.current = state

    const onResize = () => {
      W = canvas.width = window.innerWidth
      H = canvas.height = window.innerHeight
      particles.forEach((p, i) => {
        const np = createParticle(i, COUNT, W, H)
        p.gx = np.gx
        p.gy = np.gy
      })
    }

    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY }
    const onDown = (e) => {
      mouse.down = true
      if (state.mode === 'fireworks') {
        const burst = Math.floor(COUNT * 0.08)
        for (let i = 0; i < burst; i++) {
          const p = particles[Math.floor(Math.random() * COUNT)]
          const angle = rand(0, Math.PI * 2)
          const spd = rand(2, 10)
          p.x = e.clientX
          p.y = e.clientY
          p.vx = Math.cos(angle) * spd
          p.vy = Math.sin(angle) * spd
          p.alpha = 1
          p.hue = rand(0, 360)
          p.exploded = true
          p.size = rand(0.5, 2)
        }
      }
    }
    const onUp = () => { mouse.down = false }
    const onLeave = () => { mouse.x = W / 2; mouse.y = H / 2 }

    const animate = () => {
      frame++
      const m = state.mode
      const palette = PALETTE[m]

      ctx.fillStyle = m === 'fireworks'
        ? 'rgba(8, 8, 20, 0.10)'
        : 'rgba(8, 8, 20, 0.18)'
      ctx.fillRect(0, 0, W, H)

      if (m === 'web') {
        drawConnections(ctx, particles, mouse.x, mouse.y)
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        // Nudge hue toward mode palette
        if (palette) {
          const targetHue = palette[0] + ((i % 100) / 100) * (palette[1] - palette[0])
          p.hue = lerp(p.hue, targetHue, 0.008)
        }

        switch (m) {
          case 'galaxy':    updateGalaxy(p, mouse.x, mouse.y); break
          case 'vortex':    updateVortex(p, mouse.x, mouse.y, W, H); break
          case 'web':       updateWeb(p, mouse.x, mouse.y, W, H); break
          case 'ripple':    updateRipple(p, mouse.x, mouse.y, W, H, frame); break
          case 'fireworks': updateFireworks(p, W, H); break
        }

        const a = Math.max(0, Math.min(1, p.alpha))

        // Glow halo
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${a * 0.08})`
        ctx.fill()

        // Core
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 100%, 80%, ${a})`
        ctx.fill()
      }

      animId = requestAnimationFrame(animate)
    }
    animate()

    window.addEventListener('resize', onResize)
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mousedown', onDown)
    canvas.addEventListener('mouseup', onUp)
    canvas.addEventListener('mouseleave', onLeave)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('mousedown', onDown)
      canvas.removeEventListener('mouseup', onUp)
      canvas.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', top: 0, left: 0, cursor: 'crosshair' }}
    />
  )
}
