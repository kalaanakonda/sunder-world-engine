import * as T from 'three'
import {
  V,
  pi,
  tau,
  clamp,
  sm,
  random,
  mat,
  metal,
  lit,
  group,
  mesh,
  box,
  cyl,
  pipe,
  ring,
  sphere,
  bake,
  canvasTex,
  decal,
  glow,
  instances,
} from './kit.js'
function hardware() {
  return {
    ash: metal(0x30353c, 0.63),
    white: metal(0xebe8db, 0.58, 0.23, 3, 2),
    black: metal(0x161a1b, 0.64),
    nickel: metal(0xb1aa9e, 0.48, 0.76),
    rust: metal(0xdc4e1d, 0.62, 0.29, 2),
    amber: lit(0xff6b23, 6),
    ice: lit(0xb9faff, 3),
    blue: metal(0x182b3a, 0.48, 0.33),
  }
}
function nozzle(g, h, x, y, z, r) {
  const a = group(g, x, y, z)
  a.scale.setScalar(r)
  cyl(a, h.ash, 0, 1.05, 0, 0.39, 1, 2.1, 40, true)
  cyl(a, h.black, 0, 1.06, 0, 0.38, 0.96, 2.1, 40, true).material.side = T.DoubleSide
  cyl(a, h.nickel, 0, 2.18, 0, 0.62, 0.4, 0.55)
  for (let i = 0; i < 5; i++) ring(a, h.nickel, 0, i * 0.395 + 0.045, 0, 1 - i * 0.116, 0.029, 40)
  for (let i = 0; i < 12; i++) {
    let s = Math.sin((i * tau) / 12),
      c = Math.cos((i * tau) / 12)
    pipe(a, h.nickel, [s, 0.04, c], [0.36 * s, 2.36, 0.36 * c], 0.025, 6)
  }
  return a
}
function logo(g, y, r) {
  const map = canvasTex(320, 1536, (c, w, h) => {
    c.fillStyle = '#e2dfd3'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#232935'
    c.textAlign = 'center'
    c.beginPath()
    c.arc(160, 162, 122, 0, tau)
    c.fill()
    c.strokeStyle = '#ee5022'
    c.lineWidth = 22
    c.beginPath()
    c.moveTo(22, 240)
    c.lineTo(167, 95)
    c.lineTo(207, 174)
    c.lineTo(301, 65)
    c.stroke()
    c.font = 'bold 138px Arial'
    ;[...'MERIDIAN'].forEach((v, i) => c.fillText(v, 160, 448 + 146 * i))
  })
  let m = mat(0xffffff, 0.6, 0.12, { map })
  mesh(g, new T.CylinderGeometry(r, r, 14, 20, 1, true, -0.319, 0.638), m, 0, y, 0)
}
export function launchSite(scene) {
  const root = group(scene, 0, 0, -95),
    g = group(root),
    h = hardware()
  const { white, black, ash, nickel, rust, amber, ice, blue } = h
  // launch table, service access and manifold
  cyl(g, ash, 0, 1.1, 0, 12.5, 14, 2.2, 32)
  cyl(g, nickel, 0, 2.22, 0, 11.7, 12.5, 0.24, 32)
  for (let i = 0; i < 24; i++) {
    let a = group(g)
    a.rotation.y = (tau * i) / 24
    box(a, i % 3 ? ash : rust, 0, 1.48, 12.1, 2.4, 2.8, 1.6)
    box(a, ice, 0, 2.62, 12.93, 1.6, 0.088, 0.1)
    pipe(a, nickel, [0, 1, 9], [0, 5, 4.5], 0.24)
  }
  // core vehicle and avionics bay
  for (const [base, top, y, b, m] of [
    [4.45, 4.62, 4, 6, ash],
    [4.62, 4.62, 6, 7, rust],
    [4.62, 4.62, 7, 13, white],
    [4.62, 4.62, 13, 14.6, blue],
    [4.62, 4.62, 14.6, 33.5, white],
    [4.62, 4.68, 33.5, 35, ash],
    [4.68, 4.38, 35, 36.8, nickel],
    [4.38, 4.38, 36.8, 40, white],
    [4.38, 4.38, 40, 40.68, rust],
    [4.38, 4.36, 40.68, 44.2, white],
    [4.36, 3.94, 44.2, 46.5, blue],
    [3.94, 3.22, 46.5, 49, white],
    [3.22, 2.18, 49, 51, white],
    [2.18, 0.79, 51, 52.65, ash],
    [0.79, 0.24, 52.65, 53.3, nickel],
  ])
    cyl(g, m, 0, (y + b) / 2, 0, top, base, b - y, 64)
  logo(g, 24.8, 4.646)
  for (let i = 0; i < 16; i++) {
    let a = group(g)
    a.rotation.y = (tau * (i + 0.5)) / 16
    box(a, ash, 0, 9.2, 4.625, 0.47, 3.7, 0.09)
    box(a, i % 2 ? nickel : blue, 0, 38.3, 4.38, 0.74, 1.62, 0.15)
    box(a, black, 0, 45.23, 4.18, 1.36, 1.65, 0.16).rotation.x = -0.18
    box(a, ice, 0, 44.11, 4.37, 0.9, 0.066, 0.06)
    if (i > 0 && i < 15) {
      pipe(a, nickel, [0, 6, 4.66], [0, 34.4, 4.66], 0.079)
      for (let j = 0; j < 8; j++) box(a, ash, 0, 7 + j * 3.65, 4.69, 0.26, 0.13, 0.23)
    }
  }
  for (let y of [6.9, 8, 12.9, 14.6, 16, 19, 22, 25, 28, 31, 33.5, 34, 34.5, 35, 38, 40, 41, 43.9])
    ring(g, y < 33 && y > 16 ? white : nickel, 0, y, 0, y < 35 ? 4.62 : 4.38, y < 33 ? 0.033 : 0.095)
  for (let side of [-1, 1]) {
    const arm = group(g, side * 6.41, 0, 0)
    for (let [a, b, y, k, m] of [
      [1.96, 2.06, 5, 1.4, ash],
      [1.96, 1.96, 6.4, 0.47, rust],
      [1.96, 1.96, 6.87, 19.5, white],
      [1.96, 1.96, 26.37, 1, blue],
      [1.96, 1.68, 27.37, 1.7, white],
      [1.68, 0.72, 29.07, 2.29, white],
      [0.72, 0.09, 31.36, 1, rust],
    ])
      cyl(arm, m, 0, y + k / 2, 0, b, a, k, 40)
    for (let j = 0; j < 11; j++) ring(arm, j % 3 ? nickel : ash, 0, 7.4 + j * 1.81, 0, 1.965, 0.064, 40)
    for (let j = -1; j < 2; j++) box(arm, nickel, j * 0.19, 16, 1.99, 0.11, 20, 0.17)
    for (let j of [7, 23]) box(arm, blue, -side * 1.72, j, 0, 2.15, 0.89, 2.2)
    nozzle(arm, h, 0, 2.48, 0, 1.28)
  }
  // steel service tower
  let a = group(g, -10.8, 0, -4.5)
  for (let x of [-2.1, 2.1]) for (let z of [-2.1, 2.1]) box(a, ash, x, 27, z, 0.42, 54, 0.42)
  for (let i = 0; i < 13; i++) {
    let y = i * 4
    box(a, i % 3 ? ash : rust, 0, y, 0, 4.85, 0.29, 4.85)
    for (let j = 0; j < 4; j++) {
      let b = group(a)
      b.rotation.y = (j * pi) / 2
      pipe(b, nickel, [-2, y, 2.08], [2, y + 4, 2.08], 0.102, 6)
      pipe(b, ash, [2, y, 2.08], [-2, y + 4, 2.08], 0.091, 6)
    }
    if (i % 3 === 2) {
      box(a, white, 3.4, y + 1, 0, 9, 1.93, 3.7)
      box(a, blue, 3.45, y + 1.27, 1.89, 8.5, 0.56, 0.2)
      for (let j = 0; j < 9; j++) box(a, ice, -0.4 + j * 0.91, y + 1.28, 2, 0.57, 0.21, 0.08)
    }
  }
  for (let j = 0; j < 5; j++)
    pipe(a, j % 2 ? rust : nickel, [-1.3 + j * 0.58, 0, 2.63], [-1.3 + j * 0.58, 49, 2.63], 0.21)
  cyl(a, ash, 0, 55, 0, 0.09, 0.25, 10)
  sphere(a, amber, 0, 60, 0, 0.26)
  bake(g)
  let lamp = glow(root, 0xff5822, -10.8, 60, -4.48, 5, 1)
  let steam = mist(root, 28, 0xe9e7e4, 0.24)
  return {
    root,
    update(t) {
      lamp.material.opacity = 0.22 + 0.77 * Math.pow(Math.max(0, Math.cos(t * 4)), 8)
      steam.forEach((s, i) => {
        let k = (t * 0.12 + i * 0.618) % 1
        s.position.set(
          (i % 2 ? 5 : -5) + k * k * 13,
          3 + k * 5 + (i % 7 === 1 ? 25 : 0),
          3 + 2 * Math.cos(i) + k * 2,
        )
        s.scale.setScalar(2 + k * 10)
        s.material.opacity = Math.sin(k * pi) * 0.28
      })
    },
  }
}
function mist(g, count, color, alpha) {
  let map = new T.TextureLoader().load('maps/haze.webp')
  return Array.from({ length: count }, () => {
    let s = new T.Sprite(
      new T.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: alpha }),
    )
    g.add(s)
    return s
  })
}
export function worldEngine(parent) {
  const root = group(parent, 0, 0, -27),
    g = group(root),
    h = hardware(),
    { ash, white, black, nickel, rust, amber, ice, blue } = h
  cyl(g, black, 0, 3.6, 0, 2.38, 2.62, 7.2, 48)
  for (let y of [1, 1.34, 3.3, 4.9, 5.15, 6.4, 7.1]) cyl(g, nickel, 0, y, 0, 2.75, 2.75, 0.14, 48)
  for (let j = 0; j < 12; j++) {
    let a = group(g)
    a.rotation.y = (j * tau) / 12
    box(a, j % 3 ? white : rust, 0, 2.32, 2.52, 1.19, 1.76, 0.27, 0.06)
    box(a, blue, 0, 4.21, 2.52, 1.13, 1.22, 0.4)
    for (let k = 0; k < 6; k++) box(a, nickel, 0, 3.75 + k * 0.182, 2.75, 0.96, 0.066, 0.12)
    for (let k = -1; k <= 1; k++) pipe(a, k ? nickel : rust, [0.29 * k, 5, 2.55], [0.29 * k, 7.34, 2.55], 0.097)
    box(a, ice, 0, 1.32, 2.8, 0.59, 0.071, 0.08)
    if (j % 2) {
      pipe(a, ash, [0, 3, 2.52], [0, 0.32, 5.45], 0.32)
      pipe(a, nickel, [0, 1.27, 2.52], [0, 0.37, 5.35], 0.15)
      cyl(a, ash, 0, 0.19, 5.52, 0.71, 0.88, 0.37, 12)
      cyl(a, rust, 0, 0.44, 5.52, 0.55, 0.71, 0.13, 12)
      pipe(a, nickel, [0, 4.8, 2.49], [0, 1.44, 4.29], 0.14)
    }
  }
  nozzle(g, h, 0, 13.8, 0, 2.88).rotation.z = pi
  cyl(g, ash, 0, 7.25, 0, 2.21, 2.95, 0.8, 48)
  for (let i = 0; i < 6; i++) {
    let a = group(g)
    a.rotation.y = (tau * (i + 0.5)) / 6
    box(a, ash, 0, 5.53, 3.15, 0.6, 10, 0.63)
    box(a, rust, 0, 10.51, 3.15, 0.63, 0.53, 0.68)
    box(a, ice, 0, 9.33, 3.5, 0.23, 1.43, 0.054)
    pipe(a, nickel, [0, 10.4, 3.16], [0, 13.05, 2.65], 0.135)
  }
  const core = group(root)
  cyl(core, nickel, 0, 0.7, 0, 1.47, 0.9, 6.3, 36)
  for (let i = 0; i < 10; i++) ring(core, rust, 0, i * 0.33 - 2.19, 0, 1.15 + i * 0.04, 0.11, 32)
  bake(core)
  bake(g)
  const console = group(root, 0, 0, 7.25)
  box(console, ash, 0, 0.62, 0, 1.45, 1.24, 0.74, 0.07)
  box(console, rust, 0, 1.26, 0, 1.65, 0.23, 0.86, 0.067)
  box(console, black, 0, 1.45, 0, 1.5, 0.43, 0.68, 0.05).rotation.x = -0.5
  const screen = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#0d212b'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ddf2ec'
    c.font = 'bold 38px monospace'
    c.fillText('MERIDIAN    /    WE – 01', 40, 65)
    c.font = 'bold 88px monospace'
    c.fillText('ANCHOR', 40, 182)
    c.fillStyle = '#f99543'
    for (let i = 0; i < 9; i++) c.fillRect(642 + i * 36, 105, 26, 74)
  })
  const scr = decal(console, screen, 0, 1.62, 0.305, 1.35, 0.36, true)
  scr.rotation.x = -0.5
  for (let i = -3; i <= 3; i++) box(console, i === 2 ? amber : ice, i * 0.19, 1.24, 0.444, 0.11, 0.038, 0.012)
  for (let j of [-1, 1]) {
    pipe(console, black, [j * 0.38, 0.18, -0.21], [j * 0.52, 0.12, -3.9], 0.072)
    pipe(console, nickel, [j * 0.58, 0.13, 0.21], [j * 0.58, 1.25, 0.21], 0.08)
  }
  bake(console)
  let cloud = mist(root, 32, 0xd5ab8b, 0.4)
  const jet = plume(root, 0, 13.7, 0, 2.8, 140)
  const halo = glow(root, 0xb8e3ff, 0, 14, 2.7, 23, 0)
  const light = new T.PointLight(0x82dfff, 0, 70)
  light.position.set(0, 16, 0)
  root.add(light)
  return {
    root,
    update(t, deploy, burn) {
      g.position.y = -0.12 - 0.22 * deploy
      core.position.y = 2.55 - 3.1 * deploy
      core.rotation.y = deploy * 28
      let dust = Math.sin(deploy * pi) * 0.84 + burn
      cloud.forEach((s, i) => {
        s.visible = dust > 0.001
        if (!s.visible) return
        let p = (t * 0.41 + i * 0.72) % 1,
          rad = 2 + p * 10
        s.position.set(Math.cos(i * 2.4) * rad, 1 + p, Math.sin(i * 2.4) * rad)
        s.scale.setScalar(3 + p * 4)
        s.material.opacity = Math.sin(pi * p) * dust * 0.52
      })
      jet(t, burn)
      light.intensity = burn * 4900
      halo.material.opacity = burn * 0.84
    },
  }
}
export function plume(parent, x, y, z, w, h) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, power: { value: 0 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float time,power;
 void main(){
 float t=v.y;float n=sin(v.x*97.+t*23.-time*14.)*sin(v.x*21.-t*41.+time*22.);
 float k=pow(1.-t,2.)*(.69+.21*n+.25*sin(47.*t-time*6.));
 gl_FragColor=vec4(mix(vec3(.29,.74,2.),vec3(3.,1.33,.38),exp(-16.*t))*5.,k*power);
 }`,
  })
  const a = mesh(parent, new T.CylinderGeometry(0.11 * w, w, h, 36, 1, true), m, x, y + h * 0.5, z)
  return (t, p) => {
    a.visible = p > 0.005
    m.uniforms.power.value = p
    m.uniforms.time.value = t
  }
}

// Cargo tender. Four gimballed engines lower the world engine on tensioned lines.
export function crane(parent) {
  const ship = group(parent),
    g = group(ship),
    { ash, white, black, nickel, rust, amber, ice, blue } = hardware()
  const cables = group(parent, 0, 10, -27),
    jets = [],
    plumes = [],
    beacons = [],
    points = []
  box(g, ash, 0, 1, 0, 7.4, 2.1, 4.65, 0.48)
  box(g, white, 0, 1.53, 0, 7.61, 1.48, 4.81, 0.22)
  box(g, blue, 0, 0.91, 0, 7.72, 0.56, 4.96, 0.12)
  box(g, black, 0, -0.21, 0, 6.84, 0.51, 4.08, 0.155)
  box(g, rust, 0, -0.55, 0, 2.34, 0.42, 2.34, 0.085)
  box(g, ice, 0, 0.91, 2.51, 1.6, 0.14, 0.08)
  for (let i = 0; i < 14; i++) box(g, i % 4 ? nickel : rust, -3.28 + i * 0.5, 1.87, 2.41, 0.32, 0.68, 0.09)
  for (let side of [-1, 1]) {
    let x = side * 5.68
    box(g, ash, x, 1.2, 0, 5.19, 0.85, 2.92, 0.15)
    box(g, rust, x, 1.64, 0, 5.14, 0.11, 2.44)
    box(g, black, side * 7.67, 1.26, 0, 1.16, 1.25, 9.31, 0.19)
    for (let i = 0; i < 7; i++) {
      box(g, nickel, x + (i - 3) * 0.58, 0.66, 0, 0.21, 0.36, 2.66)
      box(g, amber, x + (i - 3) * 0.58, 0.73, 1.48, 0.22, 0.121, 0.12)
    }
    for (let front of [-1, 1]) {
      let z = front * 4.52,
        s = side * 7.76
      pipe(g, ash, [side * 2.8, 2, front * 1.57], [s, 1.06, z], 0.215)
      pipe(g, nickel, [side * 3, 0.16, front * 1.57], [s, 1.06, z], 0.11)
      cyl(g, rust, s, 1.2, z, 1.04, 1.14, 2.04, 20)
      cyl(g, white, s, 1.75, z, 1.08, 1.13, 1.31, 20)
      cyl(g, black, s, 2.53, z, 0.79, 1.03, 0.29, 20)
      nozzle(g, { ash, white, black, nickel, rust }, s, -1.43, z, 0.83)
      for (let j = 0; j < 3; j++) ring(g, nickel, s, 1.64 + j * 0.29, z, 1.07, 0.07, 20)
      let jet = group(ship, s, -1.41, z)
      jet.rotation.z = pi + side * 0.144
      jets.push(plume(jet, 0, 0, 0, 0.82, 12.4))
      plumes.push(glow(ship, 0xff974c, s, -1.64, z, 6, 0.9))
      beacons.push(glow(ship, 0xff451f, s, 2.88, z, 3, 0.6))
      points.push(jet)
      pipe(cables, nickel, [side * 2.84, 0, front * 1.6], [side * 2.84, 1, front * 1.6], 0.052, 6)
    }
  }
  bake(g, false)
  bake(cables, false)
  const wash = mist(parent, 21, 0xf6be92, 0.32)
  const flash = new T.PointLight(0xffae61, 0, 40)
  ship.add(flash)
  flash.position.y = -3.8
  return {
    points,
    ship,
    update(t, phase, y, engine, age) {
      let active = phase === 'land' || phase === 'entry'
      let height = Math.max(0, y - 17),
        q = sm(16, 6, y)
      ship.visible = active && y < 880 && y > 5.8
      cables.visible = ship.visible && y > 15
      if (!active) {
        engine.position.set(0, 0, -27)
        wash.forEach((s) => (s.visible = false))
        return
      }
      const approach = sm(15, 340, y)
      const ax = approach * (Math.sin(t * 0.37) * 4.8 + 12),
        az = -27 - approach * 42
      engine.position.set(ax, height * 0.91, az)

      let azimuth = sm(14, 6, y)
      ship.position.set(ax + azimuth * 124, height * 0.91 + 24 + q * q * 92, az - azimuth * 74)
      ship.rotation.z = -Math.sin(pi * q) * 0.46
      ship.rotation.x = 0.035 * Math.sin(t * 1.72)
      cables.position.set(ax, engine.position.y + 10, az)
      cables.scale.y = 14 * (1 - sm(17, 15, y))
      jets.forEach((fn, i) => {
        fn(t, 0.36 + 0.25 * Math.sin(t * 22 + i))
        plumes[i].material.opacity = 0.6 + 0.2 * Math.sin(t * 22 + i)
        beacons[i].material.opacity = Math.max(0, Math.sin(t * 8))
      })
      flash.intensity = 450 + 83 * Math.sin(t * 13)
      let d = sm(45, 19, y) * sm(6, 15, y)
      wash.forEach((s, i) => {
        s.visible = d > 0.003
        if (!s.visible) return
        let p = (t * 0.81 + i * 0.618) % 1
        s.position.set(ax + (i % 2 ? -1 : 1) * (6 + p * 13), 0.52 + p * 2, az + Math.sin(i) * 8)
        s.scale.set(10 + 8 * p, 3 + p * 4, 1)
        s.material.opacity = 0.65 * Math.sin(pi * p) * d
      })
    },
  }
}
