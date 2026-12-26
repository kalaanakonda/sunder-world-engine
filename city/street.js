import { routeDetails } from './relief.js'
import { Batch, V, random, tint, tau } from './build.js'
import { signs } from './signs.js'
import { planter, streetside, distantTrees } from './garden.js'

const R = random(16617)
const iron = 0x393f42,
  bronze = 0x5e5c54,
  post = 0x343f44,
  amber = 0xffad36,
  cream = 0xd7cbb6
const hot = tint(0xffd39a, 3.3),
  red = tint(0xff3c15, 6.8)
function ground(b, m) {
  b.deck(m.granite, 0xffffff, 0, 0, 36, 12, 174, [0, 0, 1.5, 174 / 8])
  b.deck(m.granite, 0xdacfc0, 0, 0, -112.5, 54, 123, [0, 0, 54 / 8, 123 / 8])
  for (const s of [-1, 1]) {
    b.deck(m.road, 0xd5cfc6, 10.4 * s, -0.128, 36, 8.8, 174, [0, 0, 1.76, 174 / 5])
    b.deck(m.granite, 0xd2c8be, 17.1 * s, 0, 36, 4.6, 174, [0, 0, 4.6 / 8, 174 / 8])
    for (let j = 0; j < 116; j++) {
      const z = 122.25 - j * 1.5
      b.box(m.hard, tint(0xa99c89, R(0.69, 1.18)), 5.939 * s, -0.073, z, 0.19, 0.169, 1.485)
      b.box(m.hard, tint(0xa99c89, R(0.58, 1.03)), 14.89 * s, -0.077, z, 0.19, 0.168, 1.485)
    }
    for (let j = 0; j < 29; j++) {
      const z = 119 - j * 6
      b.deck(m.paint, cream, 10.4 * s, -0.119, z, 0.116, 3.21)
      b.deck(m.paint, amber, 6.48 * s, -0.119, z, 0.14, 5.91)
      b.deck(m.paint, cream, 14.43 * s, -0.119, z, 0.115, 5.84)
    }
    for (const z of [29, -9, -46, 64]) {
      for (let j = 0; j < 9; j++) b.deck(m.paint, 0xb7b1a4, s * (6.71 + j * 0.91), -0.113, z, 0.43, 4.0)
      b.deck(m.paint, 0xc5bcae, s * 10.46, -0.112, z + s * 3, 7.48, 0.39)
    }
    // Ground inlays and a worn safety lane.
    b.deck(m.paint, 0xdbc884, s * 1.415, 0.005, 7.2, 0.072, 123.7)
    b.deck(m.paint, 0xada98d, s * 1.51, 0.005, 7.2, 0.027, 123.7)
    for (let j = 0; j < 41; j++) {
      const z = 65.2 - j * 3
      b.deck(m.paint, 0xf1c268, s * 1.62, 0.007, z, 0.059, 0.36)
      b.deck(m.metal, iron, s * 4.05, 0.005, z, 0.18, 2.976)
      for (let k = 0; k < 21; k++)
        b.deck(m.metal, 0x171b1b, s * 4.05, 0.008, z - 1.41 + k * 0.14, 0.096, 0.049)
    }
    for (let j = 0; j < 20; j++) {
      const z = 65.2 - j * 6
      b.deck(m.metal, 0x5a544b, s * 1.33, 0.009, z, 0.14, 0.62)
      b.deck(m.light, hot, s * 1.33, 0.012, z, 0.044, 0.42)
    }
    b.deck(m.metal, 0x65615b, s * 3.92, 0.005, 8, 0.026, 123.5)
    for (let j = 0; j < 28; j++) {
      const z = 68.2 - j * 4
      b.deck(m.metal, 0x4a453f, s * 2.81, 0.004, z, 2.18, 0.019)
    }
  }
  for (const z of [37.4, 17.4, -2.6, -22.6, -42.6, -54.5]) {
    for (const s of [-1, 1]) b.deck(m.paint, 0xc7b77a, s * 0.18, 0.006, z, 0.5, 0.132, undefined, -s * 0.63)
  }
  for (const z of [35, -5, -45]) {
    b.deck(m.paint, 0xa79e87, 0, 0.004, z, 2.44, 0.066)
    b.deck(m.paint, 0xc6b390, 0, 0.004, z + 0.193, 1.06, 0.044)
  }
  for (let j = 0; j < 4; j++) b.deck(m.paint, 0xffbd45, 0, 0.007, -56.67 + j * 0.29, 6.1, 0.12)
}
function lamp(b, m, x, z, s, banner = true) {
  const h = 6.35
  b.deck(m.ao, 0xffffff, x, 0.017, z, 1.3, 1.3)
  b.cylinder(m.hard, iron, x, 0.071, z, 0.31, 0.142, 10, 0.26)
  b.cylinder(m.metal, post, x, 0.58, z, 0.21, 1.04, 12, 0.158)
  b.cylinder(m.metal, post, x, h * 0.54, z, 0.105, h * 0.97, 12, 0.072)
  for (const y of [0.142, 0.21, 1.04, 1.16, 1.4, 4.91, 6.09])
    b.cylinder(m.metal, bronze, x, y, z, y < 1 ? 0.24 : y < 1.18 ? 0.19 : 0.13, 0.057, 12)
  for (const dx of [-0.148, 0.148])
    for (const dz of [-0.148, 0.148]) b.cylinder(m.metal, 0x8c8d80, x + dx, 0.15, z + dz, 0.027, 0.068, 6)
  b.box(m.metal, post, x, 0.64, z + 0.198, 0.197, 0.42, 0.04)
  b.box(m.metal, 0x626359, x, 0.96, z + 0.199, 0.124, 0.026, 0.047)
  const ex = x - s * 1.33
  b.rod(m.metal, post, V(x, h - 0.46, z), V(ex, h + 0.03, z), 0.091, 0.053, 9)
  b.rod(m.metal, post, V(x, h - 0.91, z), V(ex + s * 0.32, h - 0.09, z), 0.052, 0.034, 8)
  b.box(m.metal, iron, ex, h, z, 0.92, 0.12, 0.36)
  b.box(m.metal, bronze, ex, h + 0.08, z, 0.76, 0.084, 0.33)
  b.box(m.light, hot, ex, h - 0.077, z, 0.74, 0.048, 0.274)
  b.face(m.glow, tint(0xffbc77, 0.22), ex, h - 0.127, z + 0.085, 1.71, 0.82)
  if (!banner) return
  for (const dy of [2.08, 5.79]) {
    b.rod(m.metal, bronze, V(x + s * 0.03, dy, z), V(x + s * 1.15, dy, z), 0.042, 0.034, 8)
    b.cylinder(m.metal, bronze, x, dy, z, 0.143, 0.128, 10)
  }
  const uv = s > 0 ? signs.orange : signs.night
  // Canvas with slack, edge folds and a duplicate reverse for the return view.
  const span = 0.953
  const a = uv[0],
    w = uv[2] - uv[0]
  for (let i = 0; i < 10; i++) {
    const u = i / 10,
      v = (i + 1) / 10
    const cp = (f, up) =>
      V(
        x + s * 0.61 + (f - 0.5) * span,
        up ? 5.75 : 2.13 + 0.031 * Math.sin(f * 3.14),
        z + 0.029 * Math.sin(f * 11) + (up ? 0 : 0.14 * Math.sin(f * 3.14)),
      )
    b.quad(m.ink, tint(0xffffff, 0.94 + 0.08 * Math.sin(u * 14)), cp(u, 0), cp(v, 0), cp(v, 1), cp(u, 1), [
      a + u * w,
      uv[1],
      a + v * w,
      uv[3],
    ])
    b.quad(m.ink, 0xffffff, cp(v, 0), cp(u, 0), cp(u, 1), cp(v, 1), [
      a + (1 - v) * w,
      uv[1],
      a + (1 - u) * w,
      uv[3],
    ])
  }
}

function signal(b, m, x, z, s, number) {
  const u = (number % 2) * 0.5,
    v = number >= 2 ? 0 : 0.5
  const streetUV = [u + 0.002, v + 0.003, u + 0.498, v + 0.497]
  b.deck(m.ao, 0xffffff, x, 0.012, z, 1.33, 1.31)
  b.cylinder(m.hard, 0x6f6e60, x, 0.136, z, 0.28, 0.272, 10)
  b.cylinder(m.metal, 0x7b807c, x, 2.58, z, 0.127, 5.17, 12, 0.083)
  for (const y of [0.34, 1.25, 2.93, 3.72, 4.97]) b.cylinder(m.metal, 0x535854, x, y, z, 0.156, 0.124, 10)
  b.rod(m.metal, 0x717773, V(x, 5, z), V(x + s * 4.71, 5.37, z), 0.126, 0.084, 12)
  b.rod(m.metal, 0x626b6c, V(x, 4.37, z), V(x + s * 2.64, 5.151, z), 0.057, 0.041, 8)
  for (const [a, y, key] of [
    [0, 3.68, 'street'],
    [Math.PI * 0.5, 4.23, 'ave'],
  ]) {
    const sx = x + Math.sin(a) * 0.223,
      sz = z + Math.cos(a) * 0.223
    b.box(m.metal, 0xbfc1b3, sx, y, sz, 1.63, 0.56, 0.092, a)
    for (const k of [-1, 1])
      b.face(
        key === 'street' ? m.street : m.ink,
        0xffffff,
        sx + k * Math.sin(a) * 0.051,
        y,
        sz + k * Math.cos(a) * 0.051,
        1.61,
        0.553,
        a + (k < 0 ? Math.PI : 0),
        key === 'street' ? streetUV : signs[key],
      )
  }
  for (const off of [1.61, 4.42]) {
    const ax = x + s * off
    b.box(m.metal, 0xbc7921, ax, 4.59, z, 0.51, 1.32, 0.4)
    b.box(m.hard, 0x252824, ax, 4.59, z + 0.195, 0.456, 1.22, 0.061)
    for (let j = 0; j < 3; j++) {
      const y = 4.99 - 0.397 * j
      b.rod(m.hard, 0x212324, V(ax, y, z + 0.217), V(ax, y, z + 0.36), 0.19, 0.184, 14)
      b.rod(m.light, j === 0 ? red : 0x1b201a, V(ax, y, z + 0.358), V(ax, y, z + 0.367), 0.138, 0.14, 14)
      b.box(m.metal, 0x282a29, ax, y + 0.166, z + 0.44, 0.36, 0.049, 0.26)
    }
    b.face(m.glow, tint(0xff3d0f, 0.37), ax, 4.99, z + 0.41, 0.86, 0.86)
  }
  b.box(m.metal, 0xb97929, x - s * 0.39, 2.49, z, 0.54, 0.55, 0.31)
  b.box(m.hard, 0x161d20, x - s * 0.39, 2.49, z + 0.16, 0.49, 0.48, 0.054)
  for (let i = 0; i < 4; i++)
    b.box(
      m.light,
      red,
      x - s * 0.39 + (i - 1.5) * 0.05,
      2.54,
      z + 0.195,
      0.039,
      0.208 - 0.036 * Math.abs(i - 1),
      0.012,
    )
  b.box(m.light, red, x - s * 0.39, 2.46, z + 0.197, 0.2, 0.13, 0.012)
}
function bench(b, m, x, z, s) {
  b.deck(m.ao, 0xffffff, x, 0.018, z, 1.66, 3.12)
  for (const dz of [-0.96, 0.96]) {
    b.box(m.metal, post, x, 0.085, z + dz, 0.59, 0.09, 0.112)
    b.box(m.metal, post, x, 0.294, z + dz, 0.12, 0.436, 0.103)
    b.box(m.metal, post, x, 0.43, z + dz, 0.65, 0.08, 0.093)
    b.beam(m.metal, post, V(x + s * 0.26, 0.41, z + dz), V(x + s * 0.42, 0.95, z + dz), 0.069, 0.076)
    b.beam(m.metal, post, V(x + s * 0.33, 0.71, z + dz), V(x - s * 0.238, 0.71, z + dz), 0.061, 0.073)
    b.beam(m.metal, post, V(x - s * 0.238, 0.71, z + dz), V(x - s * 0.21, 0.46, z + dz), 0.056, 0.063)
  }
  for (let i = 0; i < 6; i++) {
    const ax = x + (i - 2.5) * 0.103
    b.box(m.hard, tint(0x9b6847, R(0.71, 1.06)), ax, 0.495, z, 0.091, 0.061, 2.34)
    for (const dz of [-0.96, 0.96]) b.cylinder(m.metal, 0x4e4640, ax, 0.526, z + dz, 0.013, 0.007, 6)
  }
  for (let i = 0; i < 4; i++)
    b.box(
      m.hard,
      tint(0x986342, R(0.71, 1.06)),
      x + s * (0.25 + i * 0.031),
      0.612 + i * 0.108,
      z,
      0.069,
      0.093,
      2.34,
    )
}
function kiosk(b, m, x, z, s) {
  b.deck(m.ao, 0xffffff, x, 0.018, z, 2.02, 1.52)
  b.box(m.metal, post, x, 0.16, z, 1.12, 0.31, 0.51)
  b.box(m.metal, 0x586060, x, 1.37, z, 0.97, 2.37, 0.34)
  b.box(m.hard, 0x191f23, x, 1.62, z, 0.93, 1.73, 0.39)
  b.face(m.ink, tint(0xffffff, 1.46), x, 1.65, z + 0.201, 0.869, 1.49, 0, signs.panel)
  for (let i = 0; i < 8; i++) b.box(m.metal, 0x2a3033, x, 0.42 + i * 0.035, z + 0.173, 0.72, 0.014, 0.03)
  b.box(m.light, hot, x, 2.56, z, 0.88, 0.018, 0.253)
  b.box(m.metal, 0x313031, x, 2.61, z, 1.1, 0.094, 0.51)
  b.face(m.ink, 0xffffff, x, 1.65, z - 0.201, 0.869, 1.49, Math.PI, signs.panel)
  const bx = x - s * 0.08,
    bz = z + 1.22
  b.cylinder(m.hard, 0x333735, bx, 0.46, bz, 0.287, 0.88, 14, 0.329)
  b.cylinder(m.metal, 0x69695e, bx, 0.93, bz, 0.361, 0.076, 16)
  b.cylinder(m.hard, 0x191f1e, bx, 0.977, bz, 0.27, 0.022, 16)
  for (let i = 0; i < 19; i++) {
    const a = (i * tau) / 19
    b.box(
      m.metal,
      0x485452,
      bx + Math.cos(a) * 0.308,
      0.467,
      bz + Math.sin(a) * 0.308,
      0.043,
      0.81,
      0.079,
      -a,
    )
  }
}
function hydrant(b, m, x, z) {
  const c = 0x86412c
  b.deck(m.ao, 0xffffff, x, 0.018, z, 1.04, 1.04)
  b.cylinder(m.metal, c, x, 0.417, z, 0.163, 0.835, 15)
  for (const y of [0.076, 0.19, 0.733, 0.86]) b.cylinder(m.metal, c, x, y, z, 0.216, 0.073, 16)
  b.cylinder(m.metal, c, x, 0.93, z, 0.216, 0.143, 16, 0.115)
  b.cylinder(m.metal, 0x6d5944, x, 1.04, z, 0.066, 0.116, 6)
  for (const s of [-1, 1]) {
    b.rod(m.metal, c, V(x, 0.514, z + s * 0.12), V(x, 0.514, z + s * 0.296), 0.132, 0.101, 12)
    b.rod(m.metal, 0x473e35, V(x, 0.514, z + s * 0.295), V(x, 0.514, z + s * 0.338), 0.048, 0.049, 6)
  }
}
function manhole(b, m, x, z) {
  b.cylinder(m.metal, 0x443f37, x, 0.003, z, 0.432, 0.011, 32)
  b.cylinder(m.metal, 0x57534d, x, 0.009, z, 0.391, 0.01, 32)
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26
    b.box(m.metal, 0x312e28, x + Math.cos(a) * 0.334, 0.014, z + Math.sin(a) * 0.334, 0.03, 0.007, 0.045, -a)
  }
  for (let i = -4; i <= 4; i++) {
    const w = Math.sqrt(0.068 - i * i * 0.0025)
    b.deck(m.metal, 0x292827, x, 0.016, z + i * 0.05, w * 2, 0.019)
  }
}

function rubble(b, m) {
  const masonry = [0x746d67, 0x9e9588, 0x665c52, 0x473f35, 0x655b51, 0x9d8568]
  for (let i = 0; i < 1300; i++) {
    const s = R() < 0.5 ? -1 : 1
    const x = s * (i < 810 ? R(3.87, 5.79) : R(0.12, 4.11)),
      z = R(-59, 63)
    const r = R(0.009, 0.084) * R(0.33, 1)
    const h = r * R(0.13, 0.85)
    const color = masonry[R(0, masonry.length) | 0]
    const n = R(4, 8) | 0,
      peak = V(x + R(-r * 0.6, r * 0.6), h + 0.005, z + R(-r * 0.5, r * 0.5))
    let last = V(x + r, 0.003, z)
    for (let j = 1; j <= n; j++) {
      const a = (tau * j) / n
      const u = V(x + Math.cos(a) * r * (j === n ? 1 : R(0.6, 1.31)), 0.003, z - Math.sin(a) * r * 0.75)
      b.tri(m.simple, color, last, u, peak)
      last = u
    }
    if (r > 0.031) b.deck(m.ao, 0xffffff, x + 0.009, 0.008, z + 0.015, r * 3.4, r * 2.68)
  }
  for (let i = 0; i < 480; i++) {
    const x = R(-5.86, 5.86),
      z = R(-58, 61),
      a = R(0, tau)
    const c = [0xa67238, 0x9c6230, 0x8f6534, 0xcb8a3e, 0xd99b47][R(0, 5) | 0]
    const p = V(x, 0.011, z),
      q = V(x + Math.cos(a) * 0.144, 0.017, z + Math.sin(a) * 0.144)
    for (const s of [-1, 1])
      b.tri(
        m.grass,
        tint(c, s === 1 ? 0.91 : 1.1),
        p,
        q,
        V(x + Math.cos(a + s * 0.69) * 0.081, 0.033, z + Math.sin(a + s * 0.69) * 0.081),
        V(0, 1, 0),
      )
  }
  for (let i = 0; i < 26; i++) {
    const x = R(-5, 5),
      z = R(-53, 42),
      a = R(-3, 3)
    const w = R(0.147, 0.313)
    b.deck(m.ao, 0xffffff, x, 0.014, z, w * 1.66, w * 1.83, undefined, a)
    b.deck(m.ink, tint(0xffffff, R(0.36, 0.68)), x, 0.019, z, w, w * 1.34, signs.press, a)
  }
}

// Fallen safety glass, spilled equipment, and little pools of ash sit outside
// the centre lane. Keep this seed independent of the street layout.
function aftermath(b, m) {
  const rnd = random(7624)
  for (const [sx, sz] of [
    [1.2, 37],
    [-3.5, 33],
    [-1.45, 27],
    [1.6, 19],
    [2.1, 5],
    [-1.34, 1],
    [-3.1, -12],
    [1.56, -21],
    [-1.21, -28],
    [3.2, -35],
    [1.11, -46],
  ]) {
    for (let j = 0; j < 53; j++) {
      const a = rnd(0, tau),
        dist = rnd() ** 2
      const x = sx + Math.sin(a) * 0.98 * dist,
        z = sz + Math.cos(a) * 2.22 * dist
      const w = rnd(0.027, 0.135) * (1.3 - 0.63 * dist)
      if (j % 7 === 0) {
        b.deck(m.ao, 0xffffff, x, 0.012, z, w * 5.3, w * 2.5, undefined, a)
        b.box(m.simple, tint(0x413834, rnd(0.38, 2.1)), x, 0.022, z, w, 0.034, w * 0.7, a)
      } else {
        const q = rnd(0, tau)
        const point = (r, d, h) => V(x + r * Math.cos(d), h, z - r * Math.sin(d))
        b.tri(
          m.metal,
          tint(j % 4 ? 0xbad7d8 : 0x393939, rnd(0.27, 1.06)),
          point(w, q, 0.016),
          point(w * 0.46, q + 2.3, rnd(0.017, 0.036)),
          point(w * 0.89, q + 3.9, 0.017),
        )
      }
    }
  }
  for (const [x, z, c] of [
    [4.49, 34.75, 0xb55321],
    [-4.52, 24.6, 0x45585a],
    [4.62, 13.45, 0x918266],
    [-4.64, -0.27, 0xac471d],
    [4.58, -24.1, 0x474437],
    [-4.61, -39, 0x99542b],
  ]) {
    const a = rnd(-0.44, 0.44),
      u = Math.cos(a),
      v = Math.sin(a)
    function panel(color, dx, y, dz, w, h, d) {
      b.box(m.hard, color, x + dx * u + dz * v, y, z + dz * u - dx * v, w, h, d, a)
    }
    const black = 0x282827
    b.deck(m.ao, 0xffffff, x, 0.013, z, 1.19, 1.65, undefined, a)
    panel(c, 0, 0.16, 0, 0.48, 0.26, 0.73)
    panel(black, 0, 0.184, 0, 0.491, 0.029, 0.745)
    panel(0xb6ac99, 0, 0.292, 0.03, 0.136, 0.005, 0.098)
    for (const side of [-1, 1]) {
      panel(black, 0, 0.162, 0.224 * side, 0.498, 0.28, 0.051)
      panel(black, 0.107 * side, 0.153, 0.385, 0.035, 0.059, 0.067)
      panel(black, 0.15 * side, 0.073, -0.366, 0.053, 0.09, 0.06)
      panel(0xb7ac97, 0.25 * side, 0.191, 0.224, 0.021, 0.091, 0.051)
      for (let j = -1; j <= 1; j++) panel(c, j * 0.124, 0.292, side * 0.138, 0.051, 0.021, 0.078)
    }
    panel(black, 0, 0.153, 0.421, 0.24, 0.038, 0.039)
    for (let j = 0; j < 6; j++) {
      let px = x - Math.sign(x) * rnd(0.22, 1.04),
        pz = z + rnd(0.27, 1.41)
      b.deck(
        m.ink,
        tint(0xffffff, rnd(0.37, 0.81)),
        px,
        0.021 + 0.001 * j,
        pz,
        0.19,
        0.261,
        signs.press,
        rnd(-3, 3),
      )
    }
  }
}

export function promenade(group, m) {
  const roads = new Batch('Transit plaza • paving', group)
  ground(roads, m)
  roads.finish(false, true)
  // Thin strips and inset fasteners become subpixel from the capsule. A
  // separate concourse mesh keeps distant paving stable in the depth buffer.
  const aerial = new Batch('Transit plaza • flight distance', group)
  aerial.deck(m.simple, 0x91867b, 0, 0.57, 36, 12, 174)
  aerial.deck(m.simple, 0x898680, 0, 0.45, -112.5, 54, 123)
  for (const side of [-1, 1]) {
    aerial.deck(m.simple, 0x4a4a48, 10.4 * side, 0.35, 36, 8.8, 174)
    aerial.deck(m.simple, 0x887f74, 17.1 * side, 0.49, 36, 4.6, 174)
    aerial.deck(m.simple, 0xb2a475, side * 1.45, 1.08, 7.2, 0.21, 123.7)
  }
  aerial.finish(false, false)
  const fixtures = new Batch('Street furniture', group)
  const trees = new Batch('Plane trees & pocket gardens', group)
  const detail = new Batch('Granite debris & fallen foliage', group)
  const far = new Batch('City canopy', group)
  for (const s of [-1, 1]) {
    const x = s * 5.121
    for (let i = -4; i < 6; i++) {
      const z = 4.3 + i * 12.8 + (s < 0 ? -0.74 : 0.52) + R(-0.27, 0.27)
      planter(trees, m, x, z, R(6.4, 9.3))
      lamp(fixtures, m, x + s * 0.18, z + 3.74, s, i % 2 === 0)
      const key = (i + 12 + (s > 0 ? 1 : 0)) % 3
      if (key === 0) kiosk(fixtures, m, x, z + 5.83, s)
      else if (key === 1) bench(fixtures, m, x, z + 6.61, s)
      else hydrant(fixtures, m, x + s * 0.31, z + 6.27)
      if (i % 2 === (s > 0 ? 1 : 0)) manhole(detail, m, s * 2.99, z + 3.28)
      if ((i + 4) % 3 === 0) signal(fixtures, m, 5.75 * s, z - 3.86, s, (i + 4) / 3)
    }
  }
  streetside(trees, m)
  distantTrees(far, m)
  rubble(detail, m)
  aftermath(detail, m)
  routeDetails(detail, m)
  fixtures.finish(true, true)
  detail.finish(false, true)
  trees.finish(true, true)
  far.finish(false, false)
  return {
    update(y) {
      roads.group.visible = y < 99
      aerial.group.visible = y >= 99
      fixtures.group.visible = y < 171
      trees.group.visible = y < 224
      detail.group.visible = y < 27
      far.group.visible = y > 32
    },
  }
}
