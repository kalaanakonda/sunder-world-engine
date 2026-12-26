import { Batch, V, random, tint, tau } from './build.js'
import { signs } from './signs.js'

const R = random(9770)
const red = 0xb83f1f,
  navy = 0x243340,
  black = 0x252729,
  white = 0xd7d2bf
const grey = 0x8f918d,
  dark = 0x4c5359,
  yellow = 0xf6a339,
  steel = 0x697276
const warm = tint(0xffc481, 2.31),
  cold = tint(0xd0f8ff, 2.9),
  alarm = tint(0xff3a16, 5.1)
function checkpoint(b, m, s) {
  const x = 5.23 * s,
    z = -53.17
  b.deck(m.ao, 0xffffff, x, 0.016, z, 3.6, 3.7)
  b.box(m.hard, 0x72726e, x, 0.21, z, 1.82, 0.42, 1.89)
  b.box(m.hard, 0x817f79, x, 0.52, z, 1.55, 0.29, 1.68)
  b.box(m.hard, navy, x, 3.04, z, 1.35, 5.37, 1.25)
  b.box(m.metal, black, x, 4.41, z + 0.3, 1.43, 6.52, 0.38)
  b.box(m.hard, red, x, 4.45, z + 0.45, 1.45, 0.126, 0.77)
  b.box(m.hard, white, x, 6.25, z + 0.41, 1.44, 3.04, 0.55)
  b.box(m.hard, navy, x, 6.17, z + 0.684, 1.34, 2.69, 0.12)
  b.face(m.ink, 0xffffff, x, 6.5, z + 0.754, 1.245, 1.25, 0, signs.district)
  b.face(m.ink, tint(0xffffff, 1.41), x, 5.26, z + 0.754, 1.19, 0.58, 0, signs.clear)
  for (const j of [-1, 1]) {
    const ax = x + j * 0.581
    b.box(m.metal, dark, ax, 2.58, z + 0.68, 0.125, 3.66, 0.144)
    b.box(m.light, cold, ax, 2.94, z + 0.758, 0.044, 2.65, 0.04)
    b.box(m.metal, steel, x + j * 0.72, 3.94, z - 0.25, 0.16, 7.36, 0.22)
    for (let k = 0; k < 7; k++) b.box(m.metal, black, x + j * 0.73, 0.83 + k * 1.04, z - 0.18, 0.24, 0.16, 0.47)
    for (let k = 0; k < 5; k++) b.box(m.hard, white, x + j * 0.35, 7.4 + k * 0.046, z + 0.741, 0.48, 0.021, 0.049)
  }
  b.box(m.hard, black, x, 3.38, z + 0.689, 0.923, 1.36, 0.132)
  b.face(m.ink, tint(0xffffff, 1.55), x, 3.37, z + 0.761, 0.87, 1.25, 0, signs.panel)
  for (let j = 0; j < 9; j++) b.box(m.metal, steel, x, 0.97 + j * 0.057, z + 0.661, 0.94, 0.027, 0.073)
  b.box(m.metal, steel, x, 7.79, z, 1.58, 0.22, 1.61)
  b.cylinder(m.hard, black, x, 7.96, z, 0.15, 0.23, 10)
  b.cylinder(m.light, alarm, x, 8.18, z, 0.129, 0.23, 10)
  b.face(m.glow, tint(0xff5a21, 0.16), x, 8.19, z + 0.173, 1.41, 1.41)
  b.beam(m.metal, steel, V(x, 7.7, z), V(x + s * 2.67, 7.7, z), 0.19, 0.13)
  b.face(m.ink, tint(0xffffff, 1.05), x + s * 1.766, 4.54, z, 1.49, 6.12, 0, s > 0 ? signs.orange : signs.night)
  b.face(m.ink, 0xffffff, x + s * 1.766, 4.54, z, 1.49, 6.12, Math.PI, s > 0 ? signs.orange : signs.night)
  b.box(m.metal, dark, x + s * 1.766, 1.45, z, 1.58, 0.072, 0.061)
  for (let i = 0; i < 12; i++) {
    const ax = s * (6.46 + i * 0.736),
      az = z + 0.762
    b.cylinder(m.metal, black, ax, 0.507, az, 0.124, 1.017, 8)
    b.cylinder(m.hard, white, ax, 0.74, az, 0.129, 0.26, 8)
    b.cylinder(m.hard, red, ax, 0.742, az, 0.135, 0.096, 8)
    b.cylinder(m.light, warm, ax, 1.043, az, 0.119, 0.044, 8)
  }
  for (let i = 0; i < 2; i++) {
    const ax = s * (3.98 + i * 0.514)
    b.cylinder(m.metal, steel, ax, 0.44, z, 0.128, 0.88, 10)
    b.cylinder(m.hard, black, ax, 0.725, z, 0.134, 0.162, 10)
    b.cylinder(m.light, warm, ax, 0.737, z, 0.138, 0.073, 10)
    b.deck(m.ao, 0xffffff, ax, 0.014, z, 0.78, 0.71)
  }
}

function dish(b, m, x, y, z, a) {
  const normal = V(Math.sin(a) * 0.69, 0.725, Math.cos(a) * 0.69).normalize()
  const u = V(Math.cos(a), 0, -Math.sin(a)),
    v = normal.clone().cross(u)
  const c = V(x, y + 2.8, z),
    r = 2.92
  b.cylinder(m.metal, steel, x, y + 1.33, z, 0.66, 2.72, 12, 0.41)
  b.rod(m.metal, grey, c.clone().addScaledVector(normal, -0.64), c, 0.91, 1.02, 12)
  const pt = (f, i) =>
    c
      .clone()
      .addScaledVector(u, r * f * Math.cos((i * tau) / 20))
      .addScaledVector(v, r * f * Math.sin((i * tau) / 20))
      .addScaledVector(normal, f * f * 0.96)
  for (let j = 0; j < 20; j++) {
    for (let k = 0; k < 4; k++) {
      const p = pt(k / 4, j),
        q = pt((k + 1) / 4, j),
        w = pt((k + 1) / 4, j + 1),
        s = pt(k / 4, j + 1)
      if (k === 0) {
        b.tri(m.hard, white, p, q, w)
        b.tri(m.hard, grey, p, w, q)
      } else {
        b.quad(m.hard, white, p, q, w, s)
        b.quad(m.hard, grey, s, w, q, p)
      }
    }
    if (j % 2 === 0) b.beam(m.metal, grey, c.clone().addScaledVector(normal, -0.55), pt(1, j), 0.083)
    if (j % 5 === 0) b.beam(m.metal, black, pt(1, j), c.clone().addScaledVector(normal, 3.16), 0.068)
  }
  b.rod(
    m.metal,
    0x655e57,
    c.clone().addScaledVector(normal, 2.87),
    c.clone().addScaledVector(normal, 3.4),
    0.23,
    0.17,
    8,
  )
}
function controlWing(b, m, s) {
  const x = s * 18.75,
    z = -67.45
  const h = s === 1 ? 12.4 : 9.8
  b.box(m.hard, 0x847f75, x, 0.41, z, 16.3, 0.82, 19.18)
  b.box(m.hard, navy, x, h / 2, z, 15.91, h, 18.81)
  b.box(m.hard, steel, x, h + 0.06, z, 16.18, 0.26, 19)
  b.box(m.hard, white, x, h + 0.39, z, 16.71, 0.39, 19.37)
  for (let f = 0; f < 3; f++) {
    const y = f * 3.38 + 1.72
    b.box(m.glass, 0x254251, x, y, -57.89, 14.82, 2.58, 0.37)
    b.box(m.glass, 0x324859, x - s * 7.97, y, z, 0.32, 2.63, 18.36)
    for (let i = 0; i < 14; i++) {
      const ax = x + (i - 6.5) * 1.08
      b.box(m.metal, 0x607077, ax, y, -57.666, 0.087, 2.82, 0.22)
      b.box(m.metal, 0x606d72, x - s * 8.12, y, z + (i - 6.5) * 1.35, 0.18, 2.82, 0.092)
    }
    b.box(m.hard, white, x, y + 1.49, z, 16.7, 0.48, 19.74)
    b.box(m.metal, 0x737a78, x, y + 1.19, z, 16.58, 0.11, 19.54)
    b.box(m.light, cold, x, y + 1.16, -57.572, 13.17, 0.062, 0.089)
  }
  for (const k of [-1, 1]) {
    const ax = x + k * 7.47
    b.box(m.hard, white, ax, h / 2, -57.59, 0.83, h, 1.29)
    b.box(m.hard, navy, ax, h / 2, -56.93, 0.61, h - 0.9, 0.092)
    b.box(m.hard, red, ax, h * 0.745, -56.88, 0.595, h * 0.254, 0.117)
    b.box(m.light, warm, ax, h * 0.322, -56.857, 0.086, h * 0.513, 0.113)
    for (let i = 0; i < 4; i++) b.box(m.metal, steel, ax, 1.62 + i * 1.85, -56.91, 0.72, 0.21, 0.21)
  }
  b.box(m.hard, navy, x, h - 1.52, -57.19, 13.66, 3.21, 0.94)
  b.face(m.ink, tint(0xffffff, 1.21), x, h - 1.56, -56.709, 12.6, 3.09, 0, s === 1 ? signs.meridian : signs.flight)
  b.box(m.hard, 0x65737c, x, 3.91, -56.44, 11.42, 0.292, 3.52)
  b.box(m.light, warm, x, 3.722, -54.74, 10.8, 0.067, 0.071)
  for (const k of [-1, 1])
    b.beam(m.hard, grey, V(x + k * 5.17, 0.36, -55.48), V(x + k * 5.17, 3.77, -56.37), 0.17, 0.24)
  b.face(m.ink, tint(0xffffff, 1.33), x, 1.78, -57.31, 6.91, 0.882, 0, signs.clear)
  for (let i = 0; i < 4; i++) {
    const ax = x + s * (2.03 + i * 1.19)
    b.box(m.metal, grey, ax, h + 1.22, z - 4.1, 0.997, 1.65, 6)
    for (let j = 0; j < 4; j++) b.box(m.metal, black, ax, h + 2.081, z - 6.17 + j * 1.4, 0.86, 0.078, 1.066)
  }
  if (s === 1) dish(b, m, x - 2, h + 0.57, z + 2.51, 0.58)
  else {
    b.box(m.hard, white, x, h + 3.12, z - 2.76, 6.22, 5.9, 8.32)
    b.box(m.hard, navy, x, h + 6.14, z - 2.76, 8.77, 0.63, 10.18)
    b.box(m.glass, 0x3e5160, x, h + 7.89, z - 2.76, 8.24, 3.11, 9.77)
    b.box(m.hard, white, x, h + 9.68, z - 2.76, 9.12, 0.51, 10.63)
    b.box(m.hard, red, x, h + 10.08, z - 2.76, 8.89, 0.33, 10.29)
    for (let i = 0; i <= 6; i++) b.box(m.hard, 0x7c827f, x + (i - 3) * 1.36, h + 7.89, z + 2.12, 0.138, 3.06, 0.19)
    b.cylinder(m.metal, grey, x, h + 13.91, z - 2.76, 0.24, 7.97, 12, 0.086)
    b.cylinder(m.light, alarm, x, h + 18.03, z - 2.76, 0.133, 0.25, 10)
    dish(b, m, x + 4.21, h + 0.65, z + 5.9, -0.36)
  }
}
function serviceBay(b, m, s) {
  const x = 21.83 * s
  // Cryogenic transfer lines route outboard of the flame trench.
  for (let j = 0; j < 4; j++) {
    const ax = x - s * 3.86,
      y = 1.42 + j * 0.712
    const c = j === 2 ? red : j === 0 ? steel : white
    b.rod(m.metal, c, V(ax, y, -133), V(ax, y, -78), 0.27, 0.27, 10)
    for (let k = 0; k < 13; k++) {
      const z = -81 - 4 * k
      b.rod(m.metal, 0x555c60, V(ax, y, z - 0.11), V(ax, y, z + 0.11), 0.318, 0.318, 8, false)
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = -82 - i * 8
    b.box(m.metal, steel, x - s * 4.21, 1.98, z, 0.32, 3.98, 0.46)
    b.box(m.hard, grey, x - s * 3.61, 0.52, z, 1.96, 0.94, 0.91)
  }
  for (let i = 0; i < 4; i++) {
    const z = -85 - i * 10.4
    b.cylinder(m.hard, 0x736c61, x, 0.72, z, 3.88, 1.42, 20)
    b.cylinder(m.hard, white, x, 5.29, z, 3.53, 8.91, 24)
    b.cylinder(m.metal, steel, x, 9.93, z, 3.67, 0.49, 24)
    b.cylinder(m.hard, white, x, 10.72, z, 3.57, 1.22, 24, 1.63)
    b.cylinder(m.metal, steel, x, 11.57, z, 0.53, 0.54, 12)
    b.cylinder(m.hard, red, x, 8, z, 3.566, 0.75, 24)
    b.cylinder(m.metal, grey, x, 2.1, z, 3.575, 0.23, 24)
    b.face(m.ink, 0xffffff, x, 5.49, z + 3.53, 2.35, 2.36, 0, signs.district)
  }
  const az = -138.9
  b.box(m.hard, 0x8a8981, x, 7.4, az, 20, 14.8, 21.72)
  b.box(m.hard, navy, x, 14.79, az, 20.32, 0.924, 22)
  b.box(m.hard, 0x65675f, x, 7.8, az + 10.91, 15.39, 14.65, 0.063)
  for (let k = 0; k < 23; k++) b.box(m.metal, 0x404a51, x, 1.08 + 0.55 * k, az + 11, 14.54, 0.091, 0.093)
  b.face(m.ink, 0xffffff, x, 14.65, az + 11.077, 11.34, 1.53, 0, signs.clear)
}

export function launchWorks(group, m) {
  const detail = new Batch('Meridian • access control', group)
  const campus = new Batch('Meridian • service campus', group)
  for (const s of [-1, 1]) {
    checkpoint(detail, m, s)
    controlWing(campus, m, s)
    serviceBay(campus, m, s)
  }
  detail.finish(true, true)
  campus.finish(false, true)
  return {
    update(y) {
      detail.group.visible = y < 123
      campus.group.visible = y < 812
    },
  }
}
