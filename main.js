import { escort } from './escort.js'
import { reflections } from './reflections.js'
import * as T from 'three'
import { V, pi, clamp, mix, sm } from './kit.js'
import { createCity } from './city.js'
import { createPeople } from './people.js'
import { createSky, planetElevation } from './sky.js'
import { bakeLight } from './irradiance.js'
import { optics } from './optics.js'
import { interior } from './interior.js'
import { incursion } from './incursion.js'
import { barrage } from './barrage.js'
import { launchSite } from './vehicle.js'
import { missionControl } from './mission-control.js'
import { deck } from './cabin.js'
import { controls, durations, trajectory } from './navigation.js'
import { mixer } from './sound.js'
const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map((o) => [o.id, o]))
const canvas = ui.world,
  body = document.body,
  touch = matchMedia('(pointer:coarse)').matches
const set = (o, txt) => {
  if (o.innerHTML !== txt) o.innerHTML = txt
}
const show = (o, b) => {
  o.style.display = b ? '' : 'none'
}
const audio = mixer(),
  input = controls(canvas, ui)
let method = touch ? 'FXAA' : 'TAA',
  ready = false,
  began = false,
  active = false,
  done = false,
  quality = 0,
  resScale = 1
let wing,
  mirror,
  command,
  scene,
  camera,
  renderer,
  sky,
  city,
  people,
  post,
  site,
  cabin,
  abyss,
  armada,
  volley,
  hemi,
  sun
let gaze = 0,
  tremor = 0,
  flashLamp,
  flightYaw = 0,
  time = 0,
  zoom = 0,
  phase = 'street',
  age = 0,
  p = 0,
  speed = 0,
  steps = 0,
  look = 0,
  pitch = 0.315,
  roll = 0,
  fade = 1,
  power = 0,
  heat = 0,
  deploy = 0,
  shake = 0,
  flight = false
let x = 0,
  y = 1.7,
  z = 42,
  vx = 0,
  vz = 0,
  aimX = 0,
  aimY = 0,
  err = 0,
  acc = 0,
  total = 0,
  cooldown = 0,
  warp = 0,
  pulse = 0,
  flags = new Set(),
  target = null,
  action = '',
  cue = '',
  keys = '',
  readout = '',
  progress = 0
const phaseNames = {
  street: 'Manhattan',
  brief: 'Meridian Space Center',
  lift: 'Launch',
  space: 'Transfer',
  entry: 'Atmospheric entry',
  land: 'Breach',
  walk: 'Core insertion',
  control: 'Light drive',
  end: 'Aftermath',
}
const flightSet = new Set(['lift', 'space', 'entry', 'land', 'walk', 'control', 'end'])
const key = (s) => '<kbd>' + s + '</kbd>'
const walkKeys = key('W A S D') + ' Move &nbsp; ' + key('Shift') + ' Run &nbsp; ' + key('Mouse') + ' Look'
const flyKeys = key('W A S D') + ' Steer &nbsp; ' + key('Mouse') + ' Look &nbsp; ' + key('R') + ' Center view'
function objective(s, o) {
  set(ui.sector, s)
  set(ui.task, o)
}
function mark(a, b, c, d) {
  target = { v: V(a, b, c), d }
}
function prompt(msg, k = 'E', f = 0) {
  action = (touch ? '' : key(k) + ' &nbsp;') + msg
  progress = f
}
function once(id, condition, fn) {
  if (condition && !flags.has(id)) {
    flags.add(id)
    fn()
  }
}
function at(id, when, fn) {
  once(id, age >= when, fn)
}
function change(next) {
  post.reset()
  warp = pulse = 0
  phase = next
  age = 0
  p = 0
  flags.clear()
  cooldown = 0
  cue = ''
  flight = flightSet.has(next)

  if (people.hands.parent !== (flight ? cabin.root : camera)) (flight ? cabin.root : camera).add(people.hands)
  cabin.root.visible = flight
  if (next === 'street') {
    volley.reset()
    city.damage.reset()
    gaze = 0
    tremor = 0
    flashLamp.intensity = 0
    x = 0
    y = 1.7
    z = 42
    look = 0
    pitch = 0.315
    speed = steps = zoom = 0
    aimX = aimY = err = 0
    roll = 0
    deploy = 0
    body.classList.remove('clean')

    vx = vz = 0
    acc = total = 0

    if (began) {
      audio.stop()
      audio.heli(true)
      audio.bed('street', 0.79)
      audio.bed('score', 0.28, 1, 2, 0, 16000, 27)
    }
  }
  if (next === 'brief') {
    body.classList.remove('clean')
    audio.heli(false)
    audio.bed('street', 0.21, 0.92, 0.8, 8, 1600, 17)
    audio.say('vale', 2)
  }
  if (next === 'lift') {
    audio.fx('hatch', 0.4)
    look = 0
    pitch = 0
    aimX = aimY = 0
    audio.bed('street', 0)
    audio.bed('score', 0.42, 1, 1, 8)
    audio.say('mara', 1)
  }
  if (next === 'space') {
    audio.bed('burn', 0.13, 0.53, 3, 5, 760, 22)
  }
  if (next === 'entry') {
    audio.bed('burn', 0.41, 0.84, 2, 4, 4300, 22)
    audio.bed('wind', 0.33, 1.43, 4)
    audio.say('mara', 3)
    heat = 0.08
    aimX = aimY = 0
  }
  if (next === 'land') {
    body.classList.remove('clean')
    audio.bed('burn', 0.29, 0.71, 1.6, 7, 1400, 22)
    audio.say('mara', 4)
    look = pitch = 0
    audio.bed('wind', 0.39, 0.66, 2)
  }
  if (next === 'walk') {
    deploy = 0
    look = pitch = 0
    body.classList.remove('clean')
    audio.say('mara', 5)
    audio.bed('burn', 0.17, 0.55, 1)
    audio.bed('wind', 0.23, 0.56, 1)
  }
  if (next === 'control') {
    audio.bed('burn', 0.92, 1.47, 0.5, 4)
    audio.bed('wind', 0.69, 1.8, 0.4)
    audio.impact(3.3, 112, 1.8)
    audio.fx('hatch', 0.3, 1.8)
  }
  if (next === 'end') {
    audio.bed('burn', 0, 1, 0.5)
    audio.bed('wind', 0, 1, 0.4)
    audio.bed('score', 0.52, 1, 1, 40)
    look = pitch = roll = 0
    audio.say('mara', 7)
  }
}
function stepWalk(dt, act) {
  let f = input.y,
    l = input.x,
    m = Math.max(1, Math.hypot(l, f)),
    rate = (input.run ? 7.8 : 4.46) / m
  const follow = 1 - Math.exp(-dt * 13)
  vx = mix(vx, (l * Math.cos(look) - f * Math.sin(look)) * rate, follow)
  vz = mix(vz, (-f * Math.cos(look) - l * Math.sin(look)) * rate, follow)
  x += vx * dt
  z += vz * dt
  {
    x = clamp(x, -(z < -52 ? 3.7 : 1.46), z < -52 ? 3.7 : 1.46)
    z = clamp(z, -59.8, 48)
  }
  speed = Math.hypot(vx, vz)
  steps += speed * dt * 2.04
  y = 1.69 + Math.sin(steps * 1.76) * clamp(speed / 4) * 0.035
  audio.foot(time, speed, false)
  keys = walkKeys + ' &nbsp; ' + key('Q') + ' Look up'
  {
    volley.advance(
      age,
      (point, power) => {
        if (!city.damage.strike(point.x, point.y, point.z, power)) return
        const dx = point.x - x,
          dz = point.z - z,
          d = Math.hypot(dx, dz, point.y - y)
        const pan = (dx * Math.cos(look) - dz * Math.sin(look)) / d
        const force = power * clamp(27 / d, 0.34, 1.12)
        audio.fx('blast', 0.88 * force, 1.1 - 0.22 * force, pan)
        audio.impact(2.2 * force, 122, 1.3)
        tremor = 1.64 * force
        flashLamp.position.copy(point)
        flashLamp.position.x *= 0.75
        flashLamp.intensity = 5900 * power
      },
      (side, power) => audio.fx('pass', 0.46 * power, side === 1 ? 1 : 0.89, 0.6 * side),
    )
    const response = city.damage.resolve(x, z, 0.35)
    x = response.x
    z = response.z
    if (response.hit > 0) {
      tremor += response.hit * 0.63
      vx *= 0.58
      vz *= 0.58
      audio.impact(0.77 * response.hit, 770, 0.31)
    }
    shake += tremor
    tremor *= Math.exp(-dt * 3.8)
    audio.pass(time, x, z, look)
    const d = Math.hypot(x + 1.2, z + 60.95)
    objective('01  /  MANHATTAN    ·    06:12', 'Reach Meridian Space Center')
    at(1, 0.21, () => audio.say('vale', 0))
    at(2, 6.5, () => audio.say('vale', 1))
    if (d > 4.55) mark(-1.2, 2.63, -61, d)
    else {
      prompt('Report to Vale')
      if (act) {
        change('brief')
        speed = 0
        vx = vz = 0
      }
    }
  }
}
function stepBrief(dt, act) {
  const ease = 1 - Math.exp(-dt * 3.2)
  if (age < 5.5) {
    x = mix(x, -0.77, ease)
    z = mix(z, -59.34, ease)
    y = 1.68
    look = mix(Math.atan2(Math.sin(look), Math.cos(look)), 0.26, ease)
    pitch = mix(pitch, -0.039, ease)
    objective('02  /  LAUNCH CONTROL', 'Take the reactor key')
  } else {
    let a = sm(5.6, 9.9, age)
    x = mix(-0.77, 0, a)
    z = mix(-59.34, -70, a)
    look = 0.26 * (1 - a)
    pitch = mix(-0.04, 0.43, a)
    y = 1.68 + Math.sin(a * 21) * 0.034
    if (a < 1) audio.foot(time, 2.8, false)
    at(2, 5.6, () => audio.say('mara', 0))
    objective('02  /  LAUNCH CONTROL', 'Board Meridian One')
    if (age > 10.6) {
      prompt('Board and launch')
      if (act && !flags.has('board')) {
        flags.add('board')
        cooldown = age
        audio.impact(2, 950, 0.48)
        audio.tick(660, 0.24)
      }
      if (flags.has('board')) {
        fade = 1 - sm(cooldown, cooldown + 0.72, age)
        if (age > cooldown + 0.74) change('lift')
      }
    }
  }
}
function track(dt, scalar, drift) {
  let a = trajectory(scalar),
    e = 1 - Math.exp(-dt * 8)
  aimX = clamp(aimX + dt * (input.x * 0.84 + Math.sin(age * 1.8) * drift), -1, 1)
  aimY = clamp(aimY + dt * (input.y * 0.84 + Math.cos(age * 1.1) * drift), -1, 1)
  err = Math.hypot(aimX - a.x, aimY - a.y)
  if (active && age > 1) {
    acc += dt * (1 - clamp(err * 1.3))
    total += dt
  }
  roll = mix(roll, -0.16 * input.x - 0.11 * (aimX - a.x), e)
  const s = Math.min(innerWidth * 0.24, innerHeight * 0.25),
    r = Math.max(30, s * 0.205)
  ui.bracket.style.width = ui.bracket.style.height = r * 2 + 'px'
  ui.bracket.style.left = a.x * s + 'px'
  ui.bracket.style.top = -a.y * s + 'px'
  ui.cursor.style.left = aimX * s + 'px'
  ui.cursor.style.top = -aimY * s + 'px'
  ui.bracket.style.color = err * s < r ? '#86ffe3' : '#fff9'
  show(ui.tracking, true)
  if (err < 0.2 && !flags.has('center')) {
    flags.add('center')
    audio.tick(1030)
  }
  if (err > 0.29) flags.delete('center')
}
function stepFlight(dt, act) {
  keys = flyKeys
  let base = 0,
    velocity = 0,
    heading = 0
  if (phase === 'lift') {
    objective('02  /  MERIDIAN ONE', 'Clear the atmosphere')
    fade = sm(0, 0.92, age)
    let f = clamp((age - 5.2) / 18.8)
    if (age < 5.25) {
      cue = 'T − 0' + Math.ceil(5.25 - age)
      keys = ''
    }
    at(1, 4.74, () => {
      audio.bed('burn', 0.88, 1, 0.23)
      audio.impact(2, 100, 1)
    })
    at('rocket', 7.3, () => audio.fx('pass', 0.36, 1.24))
    at('sky', 14.6, () => audio.fx('pass', 0.23, 1.57))
    at(2, 8.6, () => audio.say('vale', 3))
    if (f > 0) {
      track(dt, f * 0.42, 0.04)
      objective('02  /  MERIDIAN ONE', 'Steer the diamond into the ring')
    }
    power = 0.034 + 0.966 * sm(4.63, 5.55, age)
    y = 45 + (16000 - 45) * f ** 2.72
    velocity = 2308 * f ** 1.72
    z = -95 - f * 900
    x = aimX * 23 * f
    heading = pi * (1 - sm(0.17, 0.5, f))
    base = mix(-0.15, -0.45, sm(0.03, 0.24, f)) + 0.77 * sm(0.275, 0.64, f)
    shake = power * (0.22 + 0.72 * (1 - f))
    heat = 0.17 + 0.38 * Math.sin(pi * f)
    if (p >= 1) change('space')
  } else if (phase === 'space') {
    objective('03  /  ORBITAL TRANSFER', 'Steer the diamond into the ring')
    track(dt, 0.42 + p, 0.032)
    base = 0.32 * (1 - sm(0, 0.94, p))
    y = 16000 + 44750 * Math.sin(pi * p)
    power = 0.19 + 0.63 * Math.sin(pi * p) ** 2
    heat = 0.14
    velocity = 2370 + Math.sin(pi * p) * 8342
    for (let moment of [1, 9.4, 14.35, 19.73]) {
      at('intercept' + moment, moment, () => {
        audio.fx('pass', 0.16, 0.9 + 0.21 * Math.cos(moment))
        if (err > 0.39) {
          flags.add('hit' + moment)
          audio.fx('blast', 0.33, 1.31)
          audio.impact(1.6, 148, 0.93)
        } else audio.impact(0.62, 181, 0.57)
      })
      if (flags.has('hit' + moment) && age - moment < 1.38) {
        const j = Math.exp(-(age - moment) * 3.2)
        shake = j * 1.42
        heat += 0.62 * j
        cue = 'SHIELD HIT'
      }
    }
    at(1, 2.66, () => audio.say('mara', 2))
    if (p >= 1) change('entry')
  } else if (phase === 'entry') {
    objective('04  /  SECOND EARTH', 'Keep the shield aligned')
    track(dt, p, 0.115)
    base = -1.548 * sm(0.26, 0.98, p)
    y = 420 + 14040 * (1 - p) ** 2.15 + 1540 * (1 - p)
    x = aimX * 155 * (1 - p)
    z = 1460 * (1 - p) ** 1.68
    velocity = 1372 * (1 - p) ** 1.15 + 70
    heat = clamp(0.12 + (0.65 + Math.min(0.38, err * 0.42)) * Math.sin(pi * p))
    shake = heat * 0.88
    power = 0.23 + 0.52 * sm(0.4, 1, p)
    if (heat > 0.91) {
      cue = 'SHIELD TEMPERATURE HIGH'
      if (age > cooldown) {
        audio.tick(520, 0.18)
        cooldown = age + 0.56
      }
    }
    if (p >= 1) change('land')
  } else {
    base = -1.548
    keys = ''
    x = z = 0
    y = -4200
    roll *= Math.exp(-dt * 4)
    if (phase === 'land') {
      const layer = p < 0.29 ? 'CRUST' : p < 0.7 ? 'MANTLE' : 'OUTER CORE'
      objective('05  /  ' + layer, 'Guide the ship through the breach')
      keys = flyKeys
      track(dt, p * 1.53, 0.15)
      const d = p * p * (3 - 2 * p) + 0.4 * p * (1 - p) ** 2
      y = 420 - 4620 * d
      velocity = 192.5 * (6 * p * (1 - p) + 0.4 * (1 - p) * (1 - 3 * p))
      x = aimX * 96 * Math.sin(pi * p)
      z = -aimY * 96 * Math.sin(pi * p)
      heat = 0.22 + 0.48 * p + 0.2 * clamp(err)
      power = 0.45 + 0.23 * Math.sin(p * 16)
      shake = 0.16 + heat * 0.34
      readout =
        (y > 0 ? 'ALT   ' + Math.round(y) + ' M' : 'DEPTH   ' + Math.round(-y * 1.19) + ' KM') + '\n' + layer
      for (let [id, t] of [
        [1, 7],
        [2, 16.8],
      ])
        at(id, t, () => {
          audio.impact(1.9, 124, 0.88)
          audio.fx('pass', 0.47, 0.67)
        })
      if (p >= 1) change('walk')
    } else if (phase === 'walk') {
      heat = 0.4
      power = 0.12
      objective('06  /  INNER CORE', deploy === 1 ? 'Escape to orbit' : 'Deliver the reactor')
      if (!flags.has('released')) {
        prompt('Release reactor')
        if (act) {
          flags.add('released')
          cooldown = age
          audio.fx('hatch', 0.65)
          audio.impact(2, 310, 0.52)
        }
      }
      if (flags.has('released')) {
        const elapsed = age - cooldown
        deploy = clamp(elapsed / 5)
        if (deploy < 1) cue = 'REACTOR FREE   /   ' + Math.round(208 * (1 - deploy ** 2)) + ' M'
        else {
          once('contact', true, () => {
            audio.say('mara', 6)
            audio.impact(2.1, 159, 1.2)
            audio.bed('burn', 0.48, 0.77, 0.55)
          })
          pulse = Math.exp(-3 * (elapsed - 5))
          shake = 0.32 + pulse
          prompt('Engage light drive', 'Space')
          if (act) change('control')
        }
      }
    } else if (phase === 'control') {
      objective('07  /  LIGHT DRIVE', 'Returning to orbit')
      warp = sm(0, 0.39, p)
      y = -4200 + 20500 * p ** 3
      velocity = 12300 * p * p
      power = 1
      heat = 0.74 * (1 - p)
      shake = 0.6 + 0.46 * Math.sin(pi * p)
      pulse = sm(0.81, 1, p) * 2
      at('jump', 1.75, () => audio.fx('pass', 1, 0.63))
      if (p >= 1) change('end')
    } else if (phase === 'end') {
      base = -0.78
      y = 30000
      heat = roll = pitch = look = 0
      pulse =
        2 * (1 - sm(0, 0.77, age)) +
        1.34 * Math.exp(-((age - 4.38) ** 2) / 0.104) +
        0.58 * Math.exp(-((age - 17.66) ** 2) / 0.063)
      shake = 0.8 * Math.exp(-Math.abs(age - 4.94) * 1.7)
      at('wave', 2.22, () => audio.impact(2, 97, 1.73))
      at('collapse', 12.9, () => {
        audio.bed('score', 0.06, 1, 1)
        audio.fx('pass', 0.59, 0.49)
      })
      at('burst', 4.33, () => {
        audio.fx('blast', 0.87, 0.56)
        audio.impact(3.6, 97, 1.98)
        audio.bed('score', 0.6, 1, 2, 47)
      })
      at('pinch', 17.54, () => {
        audio.impact(2.26, 76, 0.66)
        audio.bed('score', 0, 1, 0.46)
      })
      if (age >= 22 && !done) {
        done = true
        active = input.active = false
        body.className = 'complete'
        document.exitPointerLock?.()
        set(
          ui.results,
          'REACTOR DELIVERED &nbsp; · &nbsp; GUIDANCE ' +
            Math.round((100 * acc) / Math.max(0.1, total)) +
            '%',
        )
      }
    }
    look *= Math.exp(-dt * 2)
    pitch *= Math.exp(-dt * 2)
  }
  look = mix(look, 0, dt * 0.16)
  pitch = mix(pitch, 0, dt * 0.16)
  if (phase === 'lift' || phase === 'entry' || phase === 'space') {
    base += aimY * 0.135 * (phase === 'entry' ? 1 - p : 1)
    heading -= aimX * 0.19 * (phase === 'entry' ? 1 - p : 1)
  }
  cabin.root.position.set(x, y, z)
  cabin.update(time, phase, y, velocity, heat, power, roll, base)
  cabin.root.rotation.y = heading
  flightYaw = heading
  return base
}
function renderUI() {
  const see = phase !== 'end' && phase !== 'control'
  show(ui.touch, see)
  if (touch)
    set(ui.hand, phase === 'walk' ? (deploy === 1 ? 'JUMP' : 'DROP') : phase === 'brief' ? 'BOARD' : 'ACT')
  show(ui.objective, see)
  show(ui.target, !!target)
  show(ui.action, !!action)
  show(ui.center, phase === 'street')
  set(ui.cue, cue)
  set(ui.readout, readout)
  set(ui.keys, keys)
  set(ui.action.lastElementChild, action)
  ui.action.firstElementChild.style.width = 100 * progress + '%'
  if (target) {
    let facing = target.v.clone().sub(camera.position).dot(camera.getWorldDirection(V()))
    let pt = target.v.project(camera)
    if (facing < 0) {
      pt.x = -Math.sign(pt.x || 1)
      pt.y = 0
    }
    ui.target.style.left = clamp(pt.x * 0.5 + 0.5, 0.06, 0.94) * 100 + '%'
    ui.target.style.top = clamp(0.5 - pt.y * 0.5, 0.15, 0.84) * 100 + '%'
    set(ui.target.lastElementChild, Math.round(target.d) + ' M')
  }
}
function frame(dt) {
  time += dt
  flashLamp.intensity *= Math.exp(-dt * 8.3)
  let base = 0
  fade = 1
  shake = 0
  power = 0
  cue = keys = action = readout = ''
  target = null
  progress = 0
  ui.action.style.top = '66%'
  if (!flight) heat = 0
  show(ui.tracking, false)
  if (active || done) {
    age += dt
    p = clamp(age / (durations[phase] || 1))
    if (phase === 'street' || flight) {
      const sensitivity = 0.0021 * (1 - 0.5 * zoom)
      look -= input.dx * sensitivity * (1 - gaze)
      pitch -= input.dy * sensitivity * (1 - gaze)
      if (flight) {
        look = clamp(look, -1.67, 1.67)
        pitch = clamp(pitch, -0.68, 0.69)
      } else pitch = clamp(pitch, -1.35, 1.47)
    }
    input.resetDelta()
    let act = input.consume()
    if (phase === 'street') stepWalk(dt, act)
    else if (phase === 'brief') stepBrief(dt, act)
    else if (flight) base = stepFlight(dt, act)
  } else if (!began) {
    look = 0.008 * Math.sin(time * 0.195)
    pitch = 0.315 + 0.005 * Math.sin(time * 0.43)
  }
  const orbital = phase === 'space' || phase === 'end',
    earth = ['street', 'brief', 'lift'].includes(phase)
  let night = earth ? sm(800, 14400, y) : 1,
    space = orbital ? 1 : sm(900, 13500, y)
  if (!flight) roll = 0
  zoom = mix(zoom, active && input.zoom && phase === 'street' ? 1 : 0, 1 - Math.exp(-dt * 9))
  const bob = phase === 'street' ? Math.sin(steps) * clamp(speed / 6) * 0.019 : 0
  const j = () => shake * (Math.random() - 0.5)
  camera.position.set(x + bob + j() * 0.022, y + j() * 0.019, z + j() * 0.01)
  gaze = mix(gaze, phase === 'street' && input.skyward ? 1 : 0, 1 - Math.exp(-dt * 10))
  const viewHeading = look - Math.atan2(Math.sin(look), Math.cos(look)) * gaze
  camera.rotation.set(
    base + mix(pitch, planetElevation(z), gaze) + j() * 0.014,
    viewHeading + (flight ? flightYaw : 0) + j() * 0.012,
    roll + j() * 0.013 + bob * 0.23,
    'YXZ',
  )
  camera.fov =
    70 +
    warp * 32 -
    zoom * 29 -
    (phase === 'brief' ? 23 * sm(0, 1.44, age) * (1 - sm(5.06, 6.43, age)) : 0) +
    (flight ? power * 3.1 : clamp(speed / 7.8) * 3) +
    shake * 0.78
  camera.near = flight ? 0.042 : 0.061
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  city.group.visible = earth && y < 3600
  site.root.visible = earth && phase !== 'lift'
  abyss.root.visible = ['entry', 'land', 'walk', 'control'].includes(phase) && y < 10400
  if (city.group.visible) city.update(time, dt, camera, phase === 'street' ? (began ? age : -1) : 90)
  armada(time, y, earth)
  wing(phase, age, camera)
  volley(time, phase, began ? age : -1, camera)
  command.root.visible = earth && y < 270
  if (command.root.visible) command.update(time)
  if (site.root.visible) site.update(time)
  if (abyss.root.visible) abyss.update(time, camera, deploy, phase, dt)
  people.update(time, dt, camera, phase, speed, audio.level('vale'), audio.level('mara'), input)

  scene.fog.color.setHex(earth ? 0x9a5335 : 0xad8d83)
  scene.fog.density = mix(earth ? 0.0056 : 0.00234, 0.00022, sm(10, 450, y))
  hemi.color.setHex(earth ? 0x92b3e4 : 0xb6c8ed)
  hemi.groundColor.setHex(earth ? 0xcd784c : 0x826457)
  hemi.intensity = (earth ? 0.88 : 1.53) * (1 - space * 0.59)
  sun.color.setHex(earth ? 0xff9e60 : 0xffbf96)
  sun.intensity = (earth ? 1.79 : 2.91) + space * 1.16
  let vec = earth ? V(-0.48, 0.23, -0.85) : V(0.55, 0.185, -0.818)
  sun.target.position.set(x, y, z - (flight ? 0 : 18))
  sun.position.copy(sun.target.position).addScaledVector(vec.normalize(), 138)
  if (phase === 'space' || phase === 'end') {
    hemi.intensity = 0.21
    sun.intensity = phase === 'space' ? 3.15 : 1.28
    sun.color.setHex(0xffefdc)
    sun.position.copy(sun.target.position).add(V(-112, 62, -95))
  }
  sun.castShadow = !flight && !orbital && quality !== 2
  scene.environmentIntensity = mix(0.16, 0.083, night)
  renderer.toneMappingExposure = mix(1.04, 0.98, night)
  sky.update(time, dt, camera, phase, p)
  let fire = phase === 'entry' ? heat * 0.79 : 0
  if (abyss.root.visible && y < 170) {
    sun.color.setHex(y < -2800 ? 0xffae57 : 0xff714d)
    sun.intensity = 2.3 + Math.sin(time * 9) * 0.22
    sun.position.copy(sun.target.position).add(V(25, -100, 16))
    hemi.groundColor.setHex(0xff8c52)
    hemi.color.setHex(0x747e98)
    scene.fog.density = 0.001
  }
  if (phase === 'end') {
    hemi.intensity += pulse * 3
    sun.intensity += pulse * 8
  }
  if (phase === 'walk' && deploy === 1) {
    hemi.groundColor.setHex(0x71ecff)
    sun.color.setHex(0x429dff)
    sun.intensity = 3 + Math.sin(time * 21) * 0.62
  }

  mirror.update(camera, phase, quality, time)
  post.render(scene, camera, time, {
    fire,
    night,
    fade,
    warp,
    pulse,
    dusk: earth ? 1 - sm(600, 3400, y) : 0,
    wave: phase === 'end' ? (age < 12 ? (age - 4.37) * 0.69 : (17.78 - age) * 0.28) : -1,
    flame: phase === 'walk' ? deploy * (1 - deploy) * 4 : 0,
    chrom: 0.032 + 0.64 * shake,
    boost: shake * 0.6,
  })
  if (active) renderUI()
}
function resize() {
  let w = innerWidth,
    h = innerHeight,
    cap = quality === 1 ? 2688 : quality === 2 ? 1040 : touch ? 1250 : 1830
  let k = Math.min(window.devicePixelRatio || 1, cap / Math.max(w, h)) * (quality ? 1 : resScale)
  w = Math.floor(w * k)
  h = Math.floor(h * k)
  renderer.setSize(w, h, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  post.resize(w, h, quality === 2 || resScale < 0.72, method)
  people?.setLow?.(quality === 2 || resScale < 0.72)
  sky?.setLow?.(quality === 2 || resScale < 0.72)
}
function environment() {
  const w = 256,
    h = 128,
    array = new Float32Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    let v = ((i / w) | 0) / h,
      u = (i % w) / w
    let a = Math.pow(Math.max(0, 1 - Math.abs(v - 0.5) * 2), 4)
    const s = Math.exp(-Math.pow((v - 0.568) * 33, 2) - Math.pow((u - 0.174) * 76, 2)) * 24
    const k = v < 0.5 ? 0.27 : 0.74
    array.set([k * 0.69 + a * 0.65 + s, k * 0.83 + a * 0.39 + s * 0.67, k + 0.16 * a + s * 0.32, 1], i * 4)
  }
  const tex = new T.DataTexture(array, w, h, T.RGBAFormat, T.FloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  const generator = new T.PMREMGenerator(renderer),
    env = generator.fromEquirectangular(tex)
  generator.dispose()
  tex.dispose()
  return env.texture
}
function pause() {
  if (!active) return
  active = input.active = false
  body.className = 'paused'
  input.clear()
  document.exitPointerLock?.()
  audio.pause()
  set(ui.label, 'RESUME')
  set(ui.pausedAt, phaseNames[phase])
  const steer = touch ? 'Use the left stick' : 'Use WASD or the arrow keys'
  const act = touch ? 'the action button' : 'E or Space'
  set(
    ui.help,
    {
      street:
        steer +
        ' to move toward the rocket. ' +
        (touch
          ? 'Drag to look around.'
          : 'Look with the mouse, hold Q to see the planet and hold Shift to run.') +
        ' Use ' +
        act +
        ' near Vale.',
      brief: 'Listen to Vale and follow the launch crew. Use ' + act + ' to board when the pad is ready.',
      lift:
        steer +
        ' to match the orange diamond to the flight ring. The ring turns green when you are on course.',
      space:
        steer +
        ' to guide the ship. ' +
        (touch
          ? 'Drag outside the stick to look around.'
          : 'Move the mouse to look around. Press R to center the view.'),
      entry:
        steer +
        ' to keep the diamond inside the ring. Straying too far from the entry path heats the shield.',
      land: steer + ' to follow the ring down through the breach.',
      walk: 'Use ' + act + ' to release the reactor. Once it reaches the core, press again to jump to orbit.',
      control: 'The light drive is active.',
      end: 'Watch the second Earth collapse.',
    }[phase],
  )
}
function play(reset) {
  if (!ready) return
  const init = reset || !began
  began = true
  active = true
  done = false
  input.clear()
  input.active = true
  body.className = ''
  audio.start()
  document.activeElement?.blur()
  if (!touch) canvas.requestPointerLock?.()?.catch(() => {})
  if (init) change('street')
  last = performance.now()
}
let last = performance.now(),
  samples = 0,
  span = 0,
  testing = location.hostname === '127.0.0.1' && location.search.includes('test')
function loop(now) {
  let raw = (now - last) * 0.001
  last = now
  if (active || done || !began) {
    let dt = Math.min(0.081, Math.max(0.001, raw))
    frame(dt)
    if (!quality && raw < 0.28 && ready) {
      samples++
      span += raw
      if (samples > 100) {
        const fps = samples / span
        let previous = resScale
        if (fps < 35) resScale = Math.max(0.6, resScale - 0.13)
        if (fps > 57) resScale = Math.min(1, resScale + 0.05)
        if (resScale !== previous) resize()
        samples = 0
        span = 0
      }
    }
  }
  requestAnimationFrame(loop)
}
async function start() {
  // Stream the destination while the pilot walks. Only the city, flight crew
  // and the visible disk of Vesper are needed to enter the opening shot.
  let finish,
    pending = 0,
    requested = 0
  const loading = new Promise((resolve) => {
    finish = resolve
  })
  const missing = []
  const firstScene = (url) => !/\/(basalt(?:-[nr])?\.jpg|earth\.png|ocean-weather\.webp)$/.test(url)
  const manager = T.DefaultLoadingManager
  const startItem = manager.itemStart.bind(manager)
  manager.itemStart = (url) => {
    if (firstScene(url)) {
      pending++
      requested++
    }
    startItem(url)
  }
  const updateProgress = () => {
    if (ready) return
    const pct = Math.round(9 + (83 * (requested - pending)) / Math.max(1, requested))
    ui.loadbar.style.width = pct + '%'
    set(ui.label, 'PREPARING FLIGHT   ' + pct + '%')
  }
  manager.onProgress = (url) => {
    if (firstScene(url)) pending--
    updateProgress()
    if (pending === 0) finish()
  }
  manager.onError = (url) => {
    if (firstScene(url)) missing.push(url)
    else console.warn('Destination texture unavailable', url)
  }
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(70, innerWidth / innerHeight, 0.057, 12500)
  scene.add(camera)
  scene.environment = environment()
  scene.fog = new T.FogExp2(0xffcfa4, 0.0026)
  sun = new T.DirectionalLight(0xffcf9d, 4.2)
  hemi = new T.HemisphereLight(0xe5efff, 0xfbb67b, 1.65)
  scene.add(sun, sun.target, hemi)
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 38, bottom: -38, near: 1, far: 265 })
  sun.shadow.normalBias = 0.026
  sun.shadow.bias = -0.00016
  post = optics(renderer)
  const modes = ['FXAA', 'TAA', 'TAAU', ...(post.samples ? ['MSAA'] : [])]
  set(ui.aliasing, method)
  ui.aliasing.onclick = () => {
    method = modes[(modes.indexOf(method) + 1) % modes.length]
    set(ui.aliasing, method)
    resize()
  }
  sky = createSky(scene, renderer)
  resize()
  city = createCity(scene)
  site = launchSite(scene)
  command = missionControl(scene)
  people = createPeople(scene, camera)
  cabin = deck(scene, people.mara)
  abyss = interior(scene)
  armada = incursion(scene)
  wing = escort(scene)
  volley = barrage(scene)
  flashLamp = new T.PointLight(0xff7227, 0, 53, 1.85)
  scene.add(flashLamp)
  updateProgress()
  await Promise.all([
    people.ready,
    loading,
    audio.ready,
    document.fonts.ready,
    bakeLight([city.group, command.root, site.root]).catch((e) => console.warn(e)),
  ])
  mirror = reflections(renderer, scene, city, site.root)
  if (missing.length) throw Error('Missing assets ' + missing.join(', '))
  ui.loadbar.style.width = '96%'
  frame(0.016)
  await new Promise(requestAnimationFrame)
  ready = true
  ui.play.disabled = false
  show(ui.loadbar, false)
  set(ui.label, 'BEGIN MISSION')
  body.classList.remove('loading')
  ui.pauseTouch.onclick = pause
  ui.play.onclick = () => play(false)
  ui.restart.onclick = ui.again.onclick = () => play(true)
  ui.audio.onclick = () => ui.audio.classList.toggle('off', audio.mute())
  ui.quality.onclick = () => {
    quality = (quality + 1) % 3
    set(ui.quality, ['AUTO', 'ULTRA', 'LOW'][quality])
    resize()
  }
  ui.fullscreen.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else body.requestFullscreen?.().catch(() => {})
  }
  window.addEventListener('resize', resize)
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && active && !touch && !testing) pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !testing) pause()
  })
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return
    if (e.code === 'KeyM') ui.audio.click()
    if (e.code === 'KeyH' && active && !touch) body.classList.toggle('clean')
    if (e.code === 'KeyF') ui.fullscreen.click()
    if (e.code === 'KeyR' && active) {
      look = 0
      pitch = flight ? 0 : 0.315
    }
    if (e.code === 'Escape' && active) {
      pause()
      return
    }
    if (e.code === 'KeyP') {
      if (active) pause()
      else if (began && !done) play(false)
    } else if (e.code === 'Enter' && !active) play(done)
  })
  if (testing)
    window.sim = {
      change,
      frame,
      play,
      pause,
      go(next, t = 0, px = 0, pz = 42, ax = 0, ay = 0) {
        began = true
        done = false
        active = true
        body.className = ''
        input.active = true
        input.clear()
        change(next)
        age = t
        if (next !== 'land') {
          x = px
          z = pz
          look = ax
          pitch = ay
          y = 1.7
        }
        frame(0.001)
      },
      state: () => ({
        phase,
        age,
        x,
        y,
        z,
        look,
        pitch,
        err,
        heat,
        warp,
        deploy,

        active,
        done,
        flags: [...flags],
        width: canvas.width,
        height: canvas.height,
      }),
      renderer,
      scene,
      camera,
      people,
      sky,
      abyss,
      cabin,
    }
  requestAnimationFrame(loop)
}
start().catch((e) => {
  console.error(e)
  ui.error.hidden = false
  ui.error.textContent =
    'Could not start the flight. ' + e.message + ' — Reload in a browser with WebGL 2 enabled.'
})
