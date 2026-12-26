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
export function reactor(parent) {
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
    for (let k = -1; k <= 1; k++)
      pipe(a, k ? nickel : rust, [0.29 * k, 5, 2.55], [0.29 * k, 7.34, 2.55], 0.097)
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
  for (let i = 0; i < 5; i++) ring(root, ice, 0, 7.3 + i * 0.39, 0, 2.93 - i * 0.12, 0.1, 48)
  return root
}
