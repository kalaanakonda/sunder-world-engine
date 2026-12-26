import { clamp, mix, sm, pi, tau } from './kit.js'
export const durations = { lift: 24, space: 26, entry: 22, land: 24, control: 5, end: 22 }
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
    get skyward() {
      return !!keys.KeyQ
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
    if (e.pointerType === 'mouse' && !document.pointerLockElement)
      canvas.requestPointerLock?.()?.catch(() => {})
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
