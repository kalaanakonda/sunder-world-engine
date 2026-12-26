import * as T from 'three'
import { V, pi, clamp, mix, sm } from './kit.js'
import { createCity } from './city.js'
import { createPeople } from './people.js'
import { createSky } from './sky.js'
import { bakeLight } from './irradiance.js'
import { optics } from './optics.js'
import { desert, height } from './vesper.js'
import { launchSite } from './vehicle.js'
import { missionControl } from './mission-control.js'
import { deck } from './cabin.js'
import { controls, pathDisplay, durations, trajectory } from './navigation.js'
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
  input = controls(canvas, ui),
  drawPath = pathDisplay(ui.orbit)
let ready = false,
  began = false,
  active = false,
  done = false,
  quality = 0,
  resScale = 1
let command, scene, camera, renderer, sky, city, people, post, site, cabin, arid, hemi, sun
let flightYaw = 0,
  time = 0,
  zoom = 0,
  phase = 'street',
  age = 0,
  p = 0,
  speed = 0,
  steps = 0,
  look = 0,
  pitch = 0.26,
  roll = 0,
  hold = 0,
  fade = 1,
  power = 0,
  heat = 0,
  burn = 0,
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
  vertical = 0,
  landed = false,
  brake = 0,
  arming = 0,
  warning = '',
  cooldown = 0,
  retry = 0,
  resetting = 0
let approachScale = 1,
  gimbals = [0.19, 0.81],
  goals = [0.68, 0.29],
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
  land: 'Landing',
  walk: 'Vesper',
  control: 'World engine',
  end: 'Separation',
}
const flightSet = new Set(['lift', 'space', 'entry', 'land'])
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
  if (next === 'land') {
    body.classList.remove('clean')
    // Sustained alignment reduces lateral error delivered to the terminal approach.
    const precision = total > 0 ? acc / total : 0.5
    approachScale = clamp(1.28 - 0.56 * precision - 0.11 * Math.min(2, retry), 0.68, 1.24)
  }
  phase = next
  age = 0
  p = 0
  hold = 0
  flags.clear()
  cooldown = 0
  cue = ''
  flight = flightSet.has(next)
  warning = ''
  resetting = 0
  if (people.hands.parent !== (flight ? cabin.root : camera)) (flight ? cabin.root : camera).add(people.hands)
  cabin.root.visible = flight
  if (next === 'street') {
    x = 0
    y = 1.7
    z = 42
    look = 0
    pitch = 0.26
    speed = steps = zoom = 0
    roll = 0
    burn = deploy = arming = 0
    body.classList.remove('clean')
    gimbals = [0.19, 0.81]
    vx = vz = 0
    acc = total = 0
    retry = 0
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
    audio.bed('burn', 0.29, 0.71, 1.6, 7, 1400, 22)
    audio.say('mara', 4)
    y = 420
    x = -9 * approachScale
    z = 14 * approachScale
    vx = 0.15
    vz = -0.16
    vertical = 34
    landed = false
    brake = 0
    aimX = aimY = 0
    look = 0
    pitch = 0
  }
  if (next === 'walk') {
    x = 0
    y = 1.7
    z = 5
    vx = vz = 0
    speed = 0
    pitch = 0.19
    look = 0
    audio.say('mara', 5)
    audio.bed('wind', 0.76)
    audio.bed('burn', 0)
    audio.bed('score', 0.32, 1, 3, 10)
  }
  if (next === 'control') {
    body.classList.remove('clean')
    audio.bed('wind', 0.42, 1, 1, 0, 2700)
    audio.bed('score', 0.49, 1, 1.4, 22)
    audio.tick(720, 0.22)
  }
  if (next === 'end') {
    audio.bed('burn', 0, 1, 2)
    audio.bed('wind', 0)
    audio.bed('score', 0.69, 1, 1, 40)
    look = pitch = 0
  }
}
function stepWalk(dt, act) {
  const desert = phase === 'walk'
  if (desert && arming > 0) {
    arming += dt
    deploy = sm(0, 4.5, arming)
    shake = 0.5 * Math.sin(deploy * pi)
    pitch = mix(pitch, 0.38, 1 - Math.exp(-dt * 3))
    look = mix(look, 0, 1 - Math.exp(-dt * 3))
    objective('05  /  VESPER', 'Bore through the crust')
    cue = 'ANCHOR DEPTH   ' + Math.round(64 * deploy) + ' M'
    if (arming >= 4.5) {
      arming = 0
      audio.bed('burn', 0)
      audio.impact(2, 170, 0.8)
      change('control')
    }
    return
  }
  let f = input.y,
    l = input.x,
    m = Math.max(1, Math.hypot(l, f)),
    rate = (input.run ? 7.8 : 4.46) / m
  const follow = 1 - Math.exp(-dt * 13)
  vx = mix(vx, (l * Math.cos(look) - f * Math.sin(look)) * rate, follow)
  vz = mix(vz, (-f * Math.cos(look) - l * Math.sin(look)) * rate, follow)
  x += vx * dt
  z += vz * dt
  if (desert) {
    x = clamp(x, -14, 14)
    z = clamp(z, -19.02, 17)
  } else {
    x = clamp(x, -(z < -52 ? 3.7 : 1.46), z < -52 ? 3.7 : 1.46)
    z = clamp(z, -59.8, 48)
  }
  speed = Math.hypot(vx, vz)
  steps += speed * dt * 2.04
  y = 1.69 + (desert ? height(x, z) : 0) + Math.sin(steps * 1.76) * clamp(speed / 4) * 0.035
  audio.foot(time, speed, desert)
  keys = walkKeys + (age < 8 ? ' &nbsp; ' + key('Z') + ' Zoom' : '')
  if (desert) {
    fade = sm(0, 1.1, age)
    at(1, 6.3, () => audio.say('vale', 4))
    let d = Math.hypot(x, z + 19.7)
    objective('05  /  VESPER    ·    SALT BASIN', 'Anchor the world engine')
    if (d > 3.2) mark(0, 2.2, -19.75, d)
    else {
      hold = clamp(hold + (input.held ? dt : -dt * 2))
      prompt('Hold to deploy anchors', 'E', hold)
      if (hold >= 1) {
        arming = 0.001
        audio.fx('drill', 0.66)
        audio.bed('burn', 0.43, 0.6, 0.3, 5, 380, 15)
        audio.impact(1.5, 230, 0.7)
      }
    }
  } else {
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
    objective('02  /  LAUNCH CONTROL', 'Receive the final engine')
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
function stepFlight(dt) {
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
    at(1, 2.66, () => audio.say('mara', 2))
    if (p >= 1) change('entry')
  } else if (phase === 'entry') {
    objective('04  /  VESPER', 'Keep the shield aligned')
    track(dt, p, 0.115)
    base = -0.33 * sm(0, 0.93, p)
    y = 420 + 15580 * (1 - p) ** 2.15
    const trim = clamp(1.28 - (0.56 * acc) / Math.max(0.1, total), 0.68, 1.24)
    x = aimX * 260 * (1 - p) - 9 * trim
    z = 14 * trim + 1460 * (1 - p) ** 1.46
    velocity = 1522 * (1 - p) ** 1.15 + 34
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
    objective('04  /  SALT BASIN', 'Align and brake for touchdown')
    keys = key('W A S D') + ' Steer &nbsp; ' + key('Space') + ' Brake'
    if (!landed && !resetting) {
      let force = input.held ? 1 : 0
      brake = mix(brake, force, 1 - Math.exp(-dt * 5))
      vx += dt * (input.x * 6.1 + Math.sin(age * 0.91) * 0.5 + 0.23 - vx * 1.65)
      vz += dt * (-input.y * 6.1 + Math.sin(age * 0.66) * 0.44 - vz * 1.65)
      x = clamp(x + vx * dt, -33, 33)
      z = clamp(z + vz * dt, -33, 33)
      let terminal = (10 + 24 * sm(0, 255, y)) * (1 - 0.85 * brake)
      vertical = mix(vertical, terminal, 1 - Math.exp(-dt * 1.94))
      y -= vertical * dt
      if (y <= 3) {
        y = 3
        if (Math.hypot(x, z) > 5.6 || vertical > 5.2) {
          resetting = age
          retry++
          warning = vertical > 5.2 ? 'Hard landing · Hold brake below 35 m' : 'Off target · Center the diamond'
          audio.impact(2.1, 100, 1.3)
        } else {
          landed = true
          cooldown = age
          audio.impact(1.9, 172, 0.69)
          audio.bed('burn', 0, 1, 2)
        }
      }
    }
    power = landed ? 0.044 : 0.25 + 0.68 * brake
    velocity = landed ? 0 : vertical
    shake = power * 0.29
    heat = 0.15
    base = mix(0.083, -0.31, sm(4, 130, y))
    roll = mix(roll, -0.041 * vx, 1 - Math.exp(-dt * 5))
    once('payload', y < 17, () => {
      audio.impact(1.61, 136, 0.74)
      audio.tick(780, 0.13)
    })
    let d = Math.hypot(x, z),
      s = Math.min(innerWidth, innerHeight) * 0.012
    show(ui.tracking, !landed && !resetting)
    ui.bracket.style.width = ui.bracket.style.height = s * 11.2 + 'px'
    ui.bracket.style.left = ui.bracket.style.top = 0
    ui.bracket.style.color = d < 5.6 ? '#8fffe0' : '#fff9'
    ui.cursor.style.left = x * s + 'px'
    ui.cursor.style.top = z * s + 'px'
    cue = landed
      ? 'CONTACT   /   ENGINES OFF'
      : resetting
        ? warning
        : y < 45
          ? 'HOLD BRAKE   ·   BELOW 5 M/S'
          : d < 5.6
            ? 'ON TARGET   ·   BRAKE BELOW 35 M'
            : 'CENTER THE DIAMOND'
    readout =
      'ALT   ' + Math.round(y - 3) + ' M\nSINK   ' + velocity.toFixed(1) + ' M/S\nDRIFT   ' + d.toFixed(1) + ' M'
    if (landed) {
      fade = 1 - sm(cooldown + 0.6, cooldown + 1.94, age)
      if (age > cooldown + 2) change('walk')
    }
    if (resetting) {
      fade = 1 - sm(resetting + 0.86, resetting + 2.27, age)
      if (age > resetting + 2.34) change('land')
    }
    if (retry && age < 0.9) fade = sm(0, 0.86, age)
  }
  look = mix(look, 0, dt * 0.16)
  pitch = mix(pitch, 0, dt * 0.16)
  if (phase === 'lift' || phase === 'entry' || phase === 'space') {
    base += aimY * 0.135
    heading -= aimX * 0.19
  }
  cabin.root.position.set(x, y, z)
  cabin.update(time, phase, y, velocity, heat, power, roll, base)
  cabin.root.rotation.y = heading
  flightYaw = heading
  return base
}
function stepControl(dt) {
  let locked = gimbals.every((q, j) => Math.abs(q - goals[j]) < 0.052)
  if (burn === 0) {
    gimbals[0] = clamp(gimbals[0] + input.x * 0.253 * dt, 0.02, 0.98)
    gimbals[1] = clamp(gimbals[1] + input.y * 0.253 * dt, 0.02, 0.98)
    locked = gimbals.every((q, j) => Math.abs(q - goals[j]) < 0.052)
    if (locked && !flags.has(1)) {
      audio.tick(1030, 0.33)
      flags.add(1)
    }
    if (!locked) flags.delete(1)
    objective(
      '06  /  DUAL THRUST',
      locked ? 'Hold to ignite both engines' : 'Move both markers into the green arcs',
    )
    hold = clamp(hold + (input.held && locked ? dt * 0.56 : -dt))
    keys = touch ? 'Use the stick to trim both orbits' : key('A D') + ' Earth &nbsp; ' + key('W S') + ' Vesper'
    if (locked) {
      prompt('Hold to fire', 'Space', hold)
      ui.action.style.top = '87%'
    }
    drawPath(time, gimbals, goals, hold)
    if (hold >= 1) {
      burn = 0.001
      cooldown = age
      audio.bed('burn', 0.95, 0.67, 0.36)
      audio.impact(2.2, 130, 1.2)
    }
  } else {
    let s = age - cooldown
    burn = sm(0, 2, s) + 0.001
    shake = burn * 0.97
    pitch = mix(0.35, 1.11, sm(0.02, 3.5, s))
    objective('06  /  DUAL THRUST', 'Separating worlds')
    fade = 1 - sm(4.3, 5.16, s)
    if (s > 5.23) change('end')
  }
}
function stepEnd() {
  x = y = z = 0
  roll = 0
  pitch = look = 0
  fade = sm(0, 1.26, age)
  at(1, 1.56, () => audio.say('vale', 5))
  at(2, 10.74, () => audio.say('mara', 6))
  if (age >= 17 && !done) {
    done = true
    active = false
    input.active = false
    body.className = 'complete'
    document.exitPointerLock?.()
    set(
      ui.results,
      'GUIDANCE ' +
        Math.round((100 * acc) / Math.max(0.1, total)) +
        '% &nbsp; · &nbsp; ' +
        (retry + 1) +
        ' LANDING ' +
        (retry ? 'ATTEMPTS' : 'ATTEMPT'),
    )
  }
}
function renderUI() {
  const see = phase !== 'end'
  show(ui.touch, see)
  if (touch)
    set(
      ui.hand,
      phase === 'land'
        ? 'BRAKE'
        : phase === 'control'
          ? 'FIRE'
          : phase === 'walk'
            ? 'DRILL'
            : phase === 'brief'
              ? 'BOARD'
              : 'ACT',
    )
  show(ui.objective, see)
  show(ui.target, !!target)
  show(ui.action, !!action)
  show(ui.orbit, phase === 'control' && !burn)
  show(ui.center, (phase === 'street' || phase === 'walk') && !arming)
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
    if (phase === 'street' || phase === 'walk' || flight) {
      const sensitivity = 0.0021 * (1 - 0.5 * zoom)
      look -= input.dx * sensitivity
      pitch -= input.dy * sensitivity
      if (flight) {
        look = clamp(look, -1.67, 1.67)
        pitch = clamp(pitch, -0.68, 0.69)
      } else pitch = clamp(pitch, -1.35, 1.47)
    }
    input.resetDelta()
    let act = input.consume()
    if (phase === 'street' || phase === 'walk') stepWalk(dt, act)
    else if (phase === 'brief') stepBrief(dt, act)
    else if (flight) base = stepFlight(dt)
    else if (phase === 'control') stepControl(dt)
    else if (phase === 'end') stepEnd()
  } else if (!began) {
    look = 0.008 * Math.sin(time * 0.195)
    pitch = 0.26 + 0.005 * Math.sin(time * 0.43)
  }
  const orbital = phase === 'space' || phase === 'end',
    earth = ['street', 'brief', 'lift'].includes(phase)
  let night = earth ? sm(800, 14400, y) : 1,
    space = orbital ? 1 : sm(900, 13500, y)
  if (!flight) roll = 0
  zoom = mix(zoom, active && input.zoom && (phase === 'street' || phase === 'walk') ? 1 : 0, 1 - Math.exp(-dt * 9))
  const bob = phase === 'street' || phase === 'walk' ? Math.sin(steps) * clamp(speed / 6) * 0.019 : 0
  const j = () => shake * (Math.random() - 0.5)
  camera.position.set(x + bob + j() * 0.022, y + j() * 0.019, z + j() * 0.01)
  camera.rotation.set(
    base + pitch + j() * 0.014,
    look + (flight ? flightYaw : 0) + j() * 0.012,
    roll + j() * 0.013 + bob * 0.23,
    'YXZ',
  )
  camera.fov =
    70 -
    zoom * 29 -
    (phase === 'brief' ? 23 * sm(0, 1.44, age) * (1 - sm(5.06, 6.43, age)) : 0) +
    (flight ? power * 3.1 : clamp(speed / 7.8) * 3) +
    shake * 0.78
  camera.near = flight ? 0.042 : 0.061
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  city.group.visible = earth && y < 3600
  site.root.visible = earth && phase !== 'lift'
  arid.root.visible = !earth && !orbital && y < 3580
  if (city.group.visible) city.update(time, dt, camera)
  command.root.visible = earth && y < 270
  if (command.root.visible) command.update(time)
  if (site.root.visible) site.update(time)
  if (arid.root.visible) arid.update(time, dt, camera, deploy, burn, phase, age)
  people.update(time, dt, camera, phase, speed, audio.level('vale'), audio.level('mara'), input)

  scene.fog.color.setHex(earth ? 0xffcf9f : 0xad8d83)
  scene.fog.density = mix(earth ? 0.0026 : 0.00234, 0.00022, sm(10, 450, y))
  hemi.color.setHex(earth ? 0xdde9ff : 0xb6c8ed)
  hemi.groundColor.setHex(earth ? 0xf6b888 : 0x826457)
  hemi.intensity = (earth ? 1.65 : 1.53) * (1 - space * 0.59)
  sun.color.setHex(earth ? 0xffd1a0 : 0xffbf96)
  sun.intensity = (earth ? 4.2 : 2.91) + space * 1.16
  let vec = earth ? V(-0.48, 0.23, -0.85) : V(0.55, 0.185, -0.818)
  sun.target.position.set(x, y, z - (flight ? 0 : 18))
  sun.position.copy(sun.target.position).addScaledVector(vec.normalize(), 138)
  sun.castShadow = !flight && !orbital && quality !== 2
  scene.environmentIntensity = mix(0.48, 0.24, night)
  renderer.toneMappingExposure = mix(1.04, 0.98, night)
  sky.update(time, dt, camera, phase, p)
  let fire = phase === 'entry' ? heat * 0.79 : 0
  post.setJets(arid.tender, phase === 'land', camera)
  post.render(scene, camera, time, {
    fire,
    night,
    fade,
    flame: phase === 'control' ? burn : 0,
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
  post.resize(w, h, quality === 2 || resScale < 0.72)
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
        (touch ? 'Drag to look around.' : 'Look with the mouse and hold Shift to run.') +
        ' Use ' +
        act +
        ' near Vale.',
      brief: 'Listen to Vale and follow the launch crew. Use ' + act + ' to board when the pad is ready.',
      lift:
        steer + ' to match the orange diamond to the flight ring. The ring turns green when you are on course.',
      space:
        steer +
        ' to guide the ship. ' +
        (touch
          ? 'Drag outside the stick to look around.'
          : 'Move the mouse to look around. Press R to center the view.'),
      entry:
        steer + ' to keep the diamond inside the ring. Straying too far from the entry path heats the shield.',
      land:
        steer +
        ' to center the diamond. Below 35 metres, hold ' +
        (touch ? 'Brake' : 'Space') +
        ' to keep the descent below 5 metres per second.',
      walk: 'Follow the marker to the pedestal. Hold ' + act + ' to anchor the engine in solid rock.',
      control:
        (touch
          ? 'Move the stick left or right for Earth and up or down for Vesper.'
          : 'Use A and D for Earth and W and S for Vesper.') +
        ' Move both dots into the green arcs and hold ' +
        (touch ? 'Fire' : 'Space') +
        '.',
      end: 'The two worlds are separating.',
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
  const firstScene = (url) =>
    !/\/(sand(?:-[nr])?\.jpg|basalt(?:-[nr])?\.jpg|earth\.png|ocean-weather\.webp)$/.test(url)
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
  renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false })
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
  sky = createSky(scene, renderer)
  resize()
  city = createCity(scene)
  site = launchSite(scene)
  command = missionControl(scene)
  people = createPeople(scene, camera)
  cabin = deck(scene, people.mara)
  arid = desert(scene)
  updateProgress()
  await Promise.all([
    people.ready,
    loading,
    audio.ready,
    document.fonts.ready,
    bakeLight([city.group, command.root, site.root], arid.root).catch((e) => console.warn(e)),
  ])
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
      pitch = flight ? 0 : phase === 'walk' ? 0.19 : 0.26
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
        brake,
        vertical,
        landed,
        deploy,
        burn,
        hold,
        gimbals,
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
      arid,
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
