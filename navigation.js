import { clamp, mix, sm, pi, tau } from './kit.js'
export const durations = { lift: 24, space: 26, entry: 22, land: 20, end: 22 }
export function trajectory(p) {
  // Angles are normalized fractions of the gimbal's mechanical range.
  return { x: 0.44 * Math.sin(6.7 * p) + 0.13 * Math.sin(17 * p), y: 0.31 * Math.sin(p * 9 - 0.2) }
}
export function controls(canvas, buttons) {
  let keys = {},
    down = {},
    touchX = 0,
    touchY = 0,
    drag = null,
    sx = 0,
    sy = 0
  const input = {
    active: false,
    dx: 0,
    dy: 0,
    get x() {
      return clamp(+!!(keys.KeyD || keys.ArrowRight) - !!(keys.KeyA || keys.ArrowLeft) + touchX, -1, 1)
    },
    get y() {
      return clamp(+!!(keys.KeyW || keys.ArrowUp) - !!(keys.KeyS || keys.ArrowDown) + touchY, -1, 1)
    },
    get run() {
      return !!(keys.ShiftLeft || keys.ShiftRight || Math.hypot(touchX, touchY) > 0.83)
    },
    get zoom() {
      return !!keys.KeyZ
    },
    get held() {
      return !!(keys.Space || keys.KeyE || keys.Act)
    },
    consume() {
      let v = down.KeyE || down.Space || down.Act
      down = {}
      return !!v
    },
    clear() {
      keys = {}
      down = {}
      touchX = touchY = this.dx = this.dy = 0
      drag = null
      buttons.stick.firstChild.style.transform = 'none'
    },
    resetDelta() {
      this.dx = this.dy = 0
    },
  }
  window.addEventListener('keydown', (e) => {
    if (!input.active) return
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    keys[e.code] = true
    if (!e.repeat) down[e.code] = true
  })
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false
  })
  document.addEventListener('mousemove', (e) => {
    if (input.active && document.pointerLockElement === canvas) {
      input.dx += e.movementX
      input.dy += e.movementY
    }
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (!input.active) return
    if (e.pointerType === 'mouse' && !document.pointerLockElement) canvas.requestPointerLock?.()?.catch(() => {})
    drag = e.pointerId
    sx = e.clientX
    sy = e.clientY
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (input.active && !document.pointerLockElement && drag === e.pointerId) {
      input.dx += (e.clientX - sx) * 1.6
      input.dy += (e.clientY - sy) * 1.6
      sx = e.clientX
      sy = e.clientY
    }
  })
  canvas.addEventListener('pointerup', () => (drag = null))
  buttons.hand.onpointerdown = (e) => {
    buttons.hand.setPointerCapture(e.pointerId)
    keys.Act = down.Act = true
  }
  buttons.hand.onpointerup = buttons.hand.onpointercancel = () => (keys.Act = false)
  function joystick(e) {
    const b = buttons.stick.getBoundingClientRect()
    const x = e.clientX - b.left - b.width * 0.5,
      y = e.clientY - b.top - b.height * 0.5,
      d = Math.max(35, Math.hypot(x, y))
    touchX = x / d
    touchY = -y / d
    buttons.stick.firstChild.style.transform = 'translate(' + touchX * 35 + 'px,' + -touchY * 35 + 'px)'
  }
  buttons.stick.onpointerdown = (e) => {
    buttons.stick.setPointerCapture(e.pointerId)
    joystick(e)
  }
  buttons.stick.onpointermove = (e) => {
    if (buttons.stick.hasPointerCapture(e.pointerId)) joystick(e)
  }
  buttons.stick.onpointerup = buttons.stick.onpointercancel = () => {
    buttons.stick.firstChild.style.transform = 'none'
    touchX = touchY = 0
  }
  return input
}
export function pathDisplay(canvas) {
  const c = canvas.getContext('2d')
  const off = '#f29356',
    ink = '#acdadf',
    ready = '#7effc3'
  const txt = (s, x, y, size, color = ink, align = 'left') => {
    c.textAlign = align
    c.font = size + 'px Unit,monospace'
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  function circle(x, y, r, col, w = 1, fill = false, a = 0, b = tau) {
    c.beginPath()
    c.arc(x, y, r, a, b)
    c.strokeStyle = col
    c.lineWidth = w
    c.fillStyle = col
    if (fill) c.fill()
    else c.stroke()
  }
  function draw(t, values, goal, fire) {
    c.fillStyle = '#07131cef'
    c.fillRect(0, 0, 1024, 530)
    c.fillStyle = '#172c36'
    c.fillRect(0, 0, 1024, 64)
    txt('01    /    MAGNETIC CAPTURE', 31, 41, 23, '#f0f5ef')
    txt(fire > 0 ? 'BURN SEQUENCE' : 'MANUAL', 993, 40, 19, off, 'right')
    for (let j = 0; j < 2; j++) {
      const x = 260 + j * 504,
        y = 250,
        q = values[j],
        v = goal[j],
        lock = Math.abs(q - v) < 0.052
      const shade = lock ? ready : off
      let grad = c.createRadialGradient(x, y, 0, x, y, 135)
      grad.addColorStop(0, j ? '#ffc08944' : '#60e4ff44')
      grad.addColorStop(1, 'transparent')
      circle(x, y, 135, grad, 1, true)
      for (let i = 0; i < 72; i++) {
        c.save()
        c.translate(x, y)
        c.rotate((i * pi) / 36)
        c.fillStyle = i % 3 ? '#2a414c' : '#667b7f'
        c.fillRect(151, -1, i % 3 ? 5 : 9, 2)
        c.restore()
      }
      circle(x, y, 118, '#364b5d', 2)
      const a = q * tau - pi * 0.5,
        b = v * tau - pi * 0.5
      circle(x, y, 118, '#76ffbe3d', 32, false, b - 0.327, b + 0.327)
      circle(x, y, 118, ready, 3, false, b - 0.327, b + 0.327)
      circle(x, y, 49, j ? '#e79964' : '#63b7cd', 1, true)
      circle(x - 8, y - 9, 35, j ? '#fdc584' : '#aedbe9', 1, true)
      let px = x + 118 * Math.cos(a),
        py = y + 118 * Math.sin(a)
      circle(px, py, 14, shade, 2)
      circle(px, py, 8, shade, 1, true)
      circle(x, y, 118, shade, 2, false, a - 0.84, a)
      txt(
        (j ? 'VESPER   ' : 'EARTH    ') + String(Math.round(q * 100)).padStart(2, '0') + '%',
        x,
        448,
        27,
        shade,
        'center',
      )
      txt(lock ? 'CAPTURED' : j ? 'W / S     TRIM' : 'A / D     TRIM', x, 486, 19, lock ? ready : ink, 'center')
    }
    c.fillStyle = '#233842'
    c.fillRect(512, 94, 1, 400)
    c.fillStyle = off
    c.fillRect(0, 523, 1024 * fire, 7)
  }
  return draw
}
