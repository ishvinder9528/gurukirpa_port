const COLOURS = ['#f4cf7c', '#fff3cf', '#ff5c93', '#6fd6ff', '#ffb35c']
const MOST = 700 // sparks at once, so cheap phones keep up

// Fireworks on a canvas. They pause while the canvas is off screen. Returns { burst, stop }.
export function startFireworks(canvas) {
  const draw = canvas.getContext('2d')
  const scale = Math.min(window.devicePixelRatio || 1, 1.5)
  let rockets = []
  let sparks = []
  let width = 0
  let height = 0
  let last = 0
  let wait = 0.3
  let frame = 0

  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * scale
    canvas.height = height * scale
    draw.setTransform(scale, 0, 0, scale, 0, 0)
  }
  const pick = () => COLOURS[Math.floor(Math.random() * COLOURS.length)]

  // x and y go from 0 to 1 across the canvas.
  function burst(x = Math.random(), y = 0.1 + Math.random() * 0.35, size = 1) {
    const colour = pick()
    const second = pick()
    const count = Math.min(Math.round((width < 640 ? 46 : 80) * size), MOST - sparks.length)
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const speed = (i % 3 ? 150 : 85) * size * (0.85 + Math.random() * 0.3)
      sparks.push({ x: x * width, y: y * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 1.1 + Math.random() * 0.8, colour: i % 3 ? colour : second })
    }
  }

  function step(time) {
    frame = requestAnimationFrame(step)
    const dt = Math.min((time - last) / 1000, 0.05)
    last = time
    wait -= dt
    if (wait < 0) {
      wait = 0.9 + Math.random() * 0.9
      rockets.push({ x: 0.08 + Math.random() * 0.84, y: 1, to: 0.08 + Math.random() * 0.36 })
    }
    draw.globalCompositeOperation = 'source-over'
    draw.clearRect(0, 0, width, height)
    draw.globalCompositeOperation = 'lighter'
    draw.lineWidth = 1.8
    draw.lineCap = 'round'
    const line = (x, y, toX, toY, colour, alpha) => {
      draw.globalAlpha = alpha
      draw.strokeStyle = colour
      draw.beginPath()
      draw.moveTo(x, y)
      draw.lineTo(toX, toY)
      draw.stroke()
    }
    rockets = rockets.filter((r) => {
      const y = r.y - dt * 0.75
      line(r.x * width, (y + 0.06) * height, r.x * width, y * height, '#f4cf7c', 0.6)
      r.y = y
      if (y > r.to) return true
      burst(r.x, y)
      return false
    })
    sparks = sparks.filter((s) => {
      const x = s.x + s.vx * dt
      const y = s.y + s.vy * dt
      const tail = Math.min(s.age, 0.16)
      line(x - s.vx * tail, y - s.vy * tail, x, y, s.colour, Math.max(0, 1 - s.age / s.life))
      s.x = x
      s.y = y
      s.vx *= 1 - 1.3 * dt
      s.vy = s.vy * (1 - 1.3 * dt) + 55 * dt
      s.age += dt
      return s.age < s.life
    })
  }

  resize()
  const sizes = new ResizeObserver(resize)
  sizes.observe(canvas)
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (!entry.isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(step)
  })
  seen.observe(canvas)
  return {
    burst,
    stop() {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
    },
  }
}
