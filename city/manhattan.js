import { relief, lightField, foundry } from './relief.js'
import { Batch, V, random, tint, tau } from './build.js'
import { signs } from './signs.js'

const stone = [0xb9ac95, 0xf7dbc3, 0xbba897, 0x958370, 0xcebea0]
const dark = [0x3a444a, 0x596268, 0x3f3e3c, 0x454d51, 0x777065]
const white = 0xffffff

function shell(b, m, x, z, w, d, base, h, style, tone, phase = 0) {
  const mat = m.facade[style],
    ny = Math.max(1, Math.round(h / 3.62)),
    nx = Math.max(1, Math.round(w / 2.18)),
    nz = Math.max(1, Math.round(d / 2.18))
  const occl = [0.59, 0.59, 1, 1]
  for (const s of [-1, 1]) {
    b.face(
      mat,
      tone,
      x,
      base + h / 2,
      z + (s * d) / 2,
      w,
      h,
      s === 1 ? 0 : Math.PI,
      [0, phase, nx / 8, ny / 8 + phase],
      occl,
    )
    b.face(
      mat,
      tone,
      x + (s * w) / 2,
      base + h / 2,
      z,
      d,
      h,
      (s * Math.PI) / 2,
      [0, phase, nz / 8, ny / 8 + phase],
      occl,
    )
  }
  b.deck(m.simple, 0x767770, x, base + h, z, w, d)
}

function rooftop(b, m, R, x, z, w, d, y, style, detailed = false) {
  const color = style === 0 ? 0x525e62 : 0x7a7166
  b.box(m.simple, color, x, y + 0.21, z, w + 0.22, 0.46, d + 0.22)
  if (w > 9 && d > 9) b.box(m.simple, 0x454b4b, x, y + 0.62, z, w * 0.72, 0.62, d * 0.69)
  const hw = w * R(0.2, 0.39),
    hd = d * R(0.22, 0.41)
  const mechH = R(2, 5)
  b.box(m.simple, color, x, y + mechH * 0.5 + 0.5, z, hw, mechH, hd)
  b.box(m.simple, 0xaaa798, x, y + mechH + 0.54, z, hw + 0.36, 0.28, hd + 0.36)
  if (!detailed) {
    const gen = random((x * 1111 + z * 537 + y * 38) | 0 || 1331)
    const n = gen(1, 5) | 0
    for (let k = 0; k < n; k++) {
      const tx = x + (k / n - 0.42) * w * 0.69,
        tz = z + gen(0.25, 0.36) * d
      const h = gen(0.78, 2.64)
      b.box(m.simple, gen() < 0.46 ? 0x858682 : 0xb4afa1, tx, y + h * 0.5 + 0.9, tz, w * 0.135, h, d * 0.112)
      b.deck(m.simple, 0x3b4040, tx, y + h + 0.924, tz, w * 0.086, d * 0.072)
    }
    if (gen() < 0.35) {
      const ax = x - w * 0.26,
        az = z - d * 0.27
      b.box(m.simple, 0x777575, ax, y + 2.16, az, 2.3, 3.61, 2.3)
      b.cylinder(m.simple, 0x7b5d4b, ax, y + 5.68, az, 2.19, 3.74, 8)
      b.cylinder(m.simple, 0x464444, ax, y + 8.16, az, 2.34, 1.32, 8, 0.1)
    } else {
      b.box(m.simple, 0x555d63, x, y + 1.47, z - d * 0.31, w * 0.53, 1.29, d * 0.129)
    }
    return
  }
  for (const s of [-1, 1]) {
    b.box(m.simple, color, x + s * (w / 2 - 0.08), y + 0.83, z, 0.19, 0.86, d)
    b.box(m.simple, color, x, y + 0.83, z + s * (d / 2 - 0.08), w, 0.86, 0.19)
    for (let i = 0; i < 8; i++) {
      b.box(
        m.metal,
        0x3e484b,
        x + s * (hw / 2 + 0.04),
        y + mechH * 0.5 + 0.32 + i * 0.18,
        z,
        0.08,
        0.092,
        hd * 0.78,
      )
    }
    for (let i = 0; i < 3; i++) {
      const az = z + (i - 1) * d * 0.18,
        ax = x + s * w * 0.34
      b.box(m.simple, 0x999c92, ax, y + 1.28, az, 2.3, 1.24, 2.1)
      b.cylinder(m.simple, 0x333a3d, ax, y + 1.96, az, 0.83, 0.13, 10)
      b.cylinder(m.simple, 0x888885, ax, y + 2.06, az, 0.18, 0.09, 8)
    }
  }
  if (style === 1) {
    const tx = x - w * 0.24,
      tz = z + d * 0.23
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b.beam(
          m.simple,
          0x46403c,
          V(tx + 2 * i, y + 0.6, tz + j * 2),
          V(tx + 1.4 * i, y + 4.1, tz + j * 1.4),
          0.24,
        )
        b.beam(
          m.simple,
          0x46403c,
          V(tx + 2 * i, y + 0.6, tz + j * 2),
          V(tx - 1.4 * i, y + 4.1, tz + j * 1.4),
          0.12,
        )
      }
    b.cylinder(m.simple, 0x795743, tx, y + 6.1, tz, 2.41, 4.3, 20)
    for (let j = 0; j < 6; j++) b.cylinder(m.simple, 0x2e3539, tx, y + 4.15 + j * 0.76, tz, 2.46, 0.09, 20)
    b.cylinder(m.simple, 0x4b4e4e, tx, y + 8.94, tz, 2.65, 1.49, 20, 0.12)
  } else {
    const top = y + mechH + 0.7
    b.cylinder(m.metal, 0x9f9a88, x, top + 4, z, 0.16, 8, 8, 0.086)
    for (let j = 1; j <= 3; j++) {
      b.cylinder(m.simple, 0xe8e4d1, x + 1.1, top + j * 2, z, 1.24, 0.12, 10)
      b.beam(m.metal, 0x7e7873, V(x, top + j * 2 - 1, z), V(x + 1.1, top + j * 2, z), 0.09)
    }
    b.cylinder(m.light, tint(0xff4930, 4), x, top + 8, z, 0.22, 0.31, 8)
  }
}

function crown(b, m, x, y, z, w, d, h) {
  let y0 = y
  for (let j = 0; j < 6; j++) {
    const width = w * (1 - j * 0.125),
      depth = d * (1 - j * 0.125),
      rise = h * (0.19 - j * 0.009)
    b.box(m.metal, 0x9a8b76, x, y0 + rise / 2, z, width, rise, depth)
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        b.box(
          m.simple,
          0x344554,
          x + i * width * 0.172,
          y0 + rise * 0.52,
          z + side * (depth / 2 + 0.04),
          width * 0.109,
          rise * 0.81,
          0.14,
        )
        b.box(
          m.light,
          0xffcc85,
          x + i * width * 0.172,
          y0 + rise * 0.07,
          z + side * (depth / 2 + 0.129),
          width * 0.079,
          0.22,
          0.06,
        )
        b.box(
          m.simple,
          0x344554,
          x + side * (width / 2 + 0.04),
          y0 + rise * 0.52,
          z + i * depth * 0.172,
          0.14,
          rise * 0.81,
          depth * 0.109,
        )
      }
    }
    y0 += rise
  }
  b.cylinder(m.metal, 0xb4a890, x, y0 + 5, z, 2.91, 10, 16, 0.65)
  b.cylinder(m.simple, 0x807566, x, y0 + 18, z, 0.42, 21, 10, 0.096)
  for (let i = 0; i < 4; i++) b.cylinder(m.light, tint(0xff4532, 6), x, y0 + 11 + i * 5.8, z, 0.39, 0.52, 8)
}

function escape(b, m, x, z, s, floors, floorH) {
  const c = 0x343535
  for (let f = 0; f < floors; f++) {
    const y = 7 + f * floorH
    b.box(m.metal, c, x + s * 0.73, y, z, 1.49, 0.15, 5.8)
    for (const end of [-1, 1]) {
      b.box(m.metal, c, x + s * 0.73, y + 1.07, z + end * 2.86, 1.49, 0.054, 0.05)
      b.beam(m.metal, c, V(x, y - 1.44, z + end * 2.56), V(x + s * 1.44, y, z + end * 2.56), 0.086)
    }
    b.box(m.metal, c, x + s * 1.44, y + 1.11, z, 0.072, 0.06, 5.84)
    b.box(m.metal, c, x + s * 1.44, y + 0.43, z, 0.052, 0.04, 5.84)
    for (let i = 0; i <= 22; i++)
      b.box(m.metal, c, x + s * 1.44, y + 0.55, z - 2.85 + i * 0.26, 0.032, 1.1, 0.032)
    if (f + 1 < floors) {
      for (const i of [0.26, 1.13])
        b.beam(m.metal, c, V(x + s * i, y, z - 1.95), V(x + s * i, y + floorH, z + 1.95), 0.09)
      for (let j = 1; j < 14; j++)
        b.box(m.metal, c, x + s * 0.69, y + (j * floorH) / 14, z - 1.95 + (3.9 * j) / 14, 0.87, 0.08, 0.24)
    }
  }
}

function lobby(b, m, R, x, z, w, d, s, style, k) {
  const wall = x - (s * w) / 2,
    canopy = style === 0 ? 0x6f7c81 : style === 1 ? 0x53493f : 0xb0a38c
  const label = ['stores', 'union', 'bureau', 'diner', 'port', 'meridian'][(k + (s === 1 ? 1 : 0)) % 6]
  b.box(m.hard, 0x24272b, x, 3.16, z, w - 0.66, 6.38, d - 0.66)
  for (const t of [-1, 1]) {
    b.box(m.glass, 0x405460, x, 3.21, z + t * (d / 2 - 0.21), w - 0.56, 6.05, 0.13)
    b.box(m.glass, 0x3e515e, x + t * (w / 2 - 0.21), 3.21, z, 0.13, 6.05, d - 0.56)
  }
  const n = Math.floor(d / 2)
  for (let j = 0; j <= n; j++) {
    const offset = d * (j / n - 0.5)
    const size = j % 3 === 0 ? 0.54 : 0.109
    b.box(m.metal, canopy, wall, 3.24, z + offset, 0.62, 6.48, size)
    b.box(m.metal, canopy, x + w * (j / n - 0.5), 3.24, z + d / 2, size, 6.48, 0.53)
    if (j % 3 === 0) {
      b.box(m.hard, 0x635e55, wall, 0.38, z + offset, 0.89, 0.76, 0.77)
      b.box(m.light, tint(0xffd8a4, 1.5), wall - s * 0.327, 2.57, z + offset, 0.06, 1.73, 0.066)
    }
  }
  for (const h of [0.31, 2.79, 4.8, 5.7]) b.box(m.metal, canopy, wall, h, z, 0.44, h < 1 ? 0.32 : 0.117, d)
  b.box(m.metal, canopy, wall - s * 0.88, 4.07, z, 2.11, 0.22, d * 0.89)
  b.box(m.hard, 0x2c343c, wall - s * 0.88, 3.92, z, 2, 0.11, d * 0.85)
  for (let j = -4; j <= 4; j++) {
    const az = z + j * d * 0.095
    b.box(m.light, tint(0xffdb9e, 2.75), wall - s * 1.8, 3.83, az, 0.17, 0.078, 1.08)
    b.beam(m.metal, 0x393e41, V(wall - s * 0.31, 5.12, az), V(wall - s * 1.91, 4.1, az), 0.064)
  }
  b.box(m.metal, 0x323738, wall - s * 1.95, 5.05, z, 0.32, 1.91, 7.74)
  b.face(m.ink, tint(white, 1.55), wall - s * 2.12, 5.05, z, 7.53, 1.84, (-s * Math.PI) / 2, signs[label])
  if (k < 5) {
    const aw = R(4.6, 7.2),
      sz = z === 9 && s > 0 ? 0.1 : z + d * 0.35
    b.box(m.metal, 0x43494d, wall - s * 0.42, 10.41, sz, 0.82, 6.65, aw)
    b.face(
      m.ink,
      tint(white, 1.65),
      wall - s * 0.84,
      10.41,
      sz,
      aw - 0.24,
      6.42,
      (-s * Math.PI) / 2,
      (k + (s < 0 ? 1 : 0)) % 2 === 0 ? signs.logo : signs.bulletin,
    )
  }
}
function trim(b, m, x, z, w, d, y, h, n, style, s) {
  const main = style === 0 ? 0x778690 : style === 1 ? 0x927561 : 0xb49f82
  const secondary = style === 0 ? 0x353f49 : style === 1 ? 0x534942 : 0x827464
  const nw = Math.round(w / 2.18),
    nd = Math.round(d / 2.18)
  for (const t of [-1, 1]) {
    const ax = x + (t * w) / 2
    for (let j = 0; j <= nd; j++) {
      if (style === 1 && j % 4 !== 0) continue
      const deep = j % 3 === 0 ? 0.42 : 0.18
      b.box(m.simple, main, ax, y + h / 2, z + d * (0.5 - j / nd), deep * 2, h, style === 0 ? 0.095 : 0.32)
    }
    for (let j = 0; j <= nw; j++) {
      if (style === 1 && j % 4 !== 0) continue
      const deep = j % 3 === 0 ? 0.42 : 0.18
      b.box(
        m.simple,
        main,
        x + w * (0.5 - j / nw),
        y + h / 2,
        z + (t * d) / 2,
        style === 0 ? 0.095 : 0.32,
        h,
        deep * 2,
      )
    }
  }
  for (let j = 0; j <= n; j++) {
    if (j > 0 && j < n && style === 2 && j % 5 !== 0) continue
    const band = j === 0 || j === n || j % 6 === 0
    const dy = y + (h * j) / n
    b.box(
      m.simple,
      band ? main : secondary,
      x,
      dy,
      z,
      w + (band ? 0.98 : 0.27),
      band ? 0.35 : 0.126,
      d + (band ? 0.98 : 0.27),
    )
    if (band) {
      b.box(m.simple, secondary, x, dy - 0.29, z, w + 0.62, 0.19, d + 0.62)
      b.box(m.simple, main, x, dy + 0.21, z, w + 1.34, 0.099, d + 1.34)
    }
  }
}
function spireGlass(b, m, x, y, z, w, d, h) {
  const roof = V(x + 0.19 * w, y + h, z - 0.14 * d)
  const base = [
    V(x - w * 0.5, y, z + d * 0.5),
    V(x + w * 0.5, y, z + d * 0.5),
    V(x + w * 0.5, y, z - d * 0.5),
    V(x - w * 0.5, y, z - d * 0.5),
  ]
  const ring = base.map((p) => p.clone().lerp(roof, 0.72))
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    b.quad(m.facade[0], 0x93bcd1, base[i], base[j], ring[j], ring[i], [0, 0, 0.89, h / 34])
    b.tri(m.simple, 0x647681, ring[i], ring[j], roof)
    for (let k = 0; k < 5; k++) {
      const foot = base[i].clone().lerp(base[j], k * 0.2)
      b.beam(m.simple, k === 0 ? 0xb9b6ad : 0x555e64, foot, roof, k === 0 ? 0.58 : 0.18)
    }
    for (let jn = 0; jn < 7; jn++) {
      const u = jn * 0.116
      b.beam(m.metal, 0xa6a698, base[i].clone().lerp(roof, u), base[j].clone().lerp(roof, u), 0.19)
    }
  }
  b.cylinder(m.metal, 0x9b9b95, roof.x, roof.y + 8, roof.z, 0.39, 17, 8, 0.14)
  b.cylinder(m.light, tint(0xff3317, 6), roof.x, roof.y + 16.7, roof.z, 0.39, 0.77, 8)
}

function avenue(b, m, R, detail, lamps) {
  // Side, block center, frontage, depth, facade family, floors, stepped crown.
  const plan = [
    [-1, 81, 28, 29, 0, 62],
    [1, 82, 31, 34, 2, 46, 1],
    [-1, 44, 28, 26, 1, 33],
    [1, 43, 29, 27, 0, 67],
    [-1, 9, 31, 32, 2, 48, 1],
    [1, 9, 28, 27, 1, 37],
    [-1, -30, 33, 26, 0, 72],
    [1, -25, 31, 29, 2, 57, 1],
    [-1, -71, 30, 27, 1, 24],
    [1, -68, 26, 25, 0, 40],
    [-1, -108, 25, 31, 2, 12],
    [1, -106, 30, 28, 1, 23],
    [-1, -142, 22, 25, 0, 27],
    [1, -144, 28, 32, 2, 29],
  ]
  plan.forEach(([s, z, d, w, style, n, spire], i) => {
    const x = s * ((z < -49 ? 29 : 18.5) + w / 2),
      f = 3.56
    const size = n > 15 ? Math.min(style === 1 ? 10 : 16, Math.round(n * 0.41)) : n
    lobby(b, m, R, x, z, w, d, s, style, i >> 1)
    relief(detail, m, x, z, w, d, s, style, size, i, lamps)
    const color = style === 0 ? 0xdee7f2 : style === 1 ? 0xf4e1cb : 0xfff4dd
    shell(b, m, x, z, w, d, 6.37, size * f, style, color)
    trim(b, m, x, z, w, d, 6.37, size * f, size, style, s)
    if (style === 1) escape(b, m, x - (s * w) / 2, z + d * (z === 9 ? 0.034 : -0.2), -s, Math.min(9, size), f)
    let y = 6.37 + size * f
    const upper = style === 1 ? (s > 0 ? 0 : 2) : style
    let remaining = n - size
    const stages = remaining > 35 ? 4 : remaining > 16 ? 3 : remaining > 0 ? 2 : 0
    for (let tier = 0; tier < stages; tier++) {
      const floors = tier === stages - 1 ? remaining : Math.ceil(remaining * (tier === 0 ? 0.46 : 0.55))
      remaining -= floors
      const setback = tier === 0 ? R(3.7, 5.1) : R(1.7, 3.2)
      w -= setback
      d -= setback * 0.91
      b.box(m.simple, 0x444640, x, y + 0.26, z, w + 1.24, 0.65, d + 1.24)
      shell(b, m, x, z, w, d, y, floors * f, upper, upper === 0 ? 0xe0edf1 : 0xf1e7d9, (tier % 4) * 0.25)
      trim(b, m, x, z, w, d, y, floors * f, floors, upper, s)
      for (const side of [-1, 1]) {
        const x1 = x + side * w * 0.5
        const edge = y + 0.79
        b.box(m.metal, 0x6d7475, x1, edge, z, 0.31, 0.68, d + 0.49)
        b.box(m.light, tint(0xffcc88, 1.41), x1 + side * 0.17, edge, z, 0.044, 0.112, d - 0.91)
        b.box(m.light, tint(0xffcc88, 1.41), x, edge, z + side * (d * 0.5 + 0.13), w - 0.91, 0.112, 0.044)
        if (upper === 0) {
          for (let k = 0; k < 2; k++) {
            const h0 = y + floors * f * k * 0.5,
              h1 = h0 + floors * f * 0.5
            const reverse = (k % 2 ? 1 : -1) * 0.47 * d
            b.beam(
              m.simple,
              0x8e918e,
              V(x1 + 0.37 * side, h0, z + reverse),
              V(x1 + 0.37 * side, h1, z - reverse),
              0.29,
            )
          }
        }
      }
      y += floors * f
    }
    const top = spire ? y + 60 : n >= 30 ? y + n * 0.58 + 17 : y + 13
    lamps.add(
      x + (spire ? 0 : 0.19 * w),
      top,
      z - (spire ? 0 : 0.14 * d),
      tint(0xff381b, 6.9),
      9.3,
      3.27 + 0.41 * (i % 4),
    )
    if (spire) crown(b, m, x, y, z, w * 0.94, d * 0.97, 36)
    else if (n >= 30) spireGlass(b, m, x, y, z, w, d, n * 0.58)
    else rooftop(b, m, R, x, z, w, d, y, style, true)
    if (z <= -49) {
      b.deck(m.road, 0xd8d8d8, x, 0.017, z, w + 5, d + 3, [0, 0, w / 5, d / 5])
    }
  })
}

function skyline(b, m, R, x, z, w, d, height, near) {
  const style = R() < 0.49 ? 0 : R() < 0.5 ? 1 : 2
  const color =
    style === 0
      ? [0xb9d3e2, 0xa8b0b5, 0xbec0ba, 0x8eacbc][R(0, 4) | 0]
      : [0xead6b6, 0xc8bbac, 0xddd8ce, 0xad9986][R(0, 4) | 0]
  const n = height > 136 ? 3 : height > 59 && R() < 0.68 ? 2 : 1
  let y = 0
  for (let j = 0; j < n; j++) {
    const h = j === n - 1 ? height - y : height * R(0.25, 0.4)
    shell(b, m, x, z, w, d, y, h, style, color, (R(0, 8) | 0) / 8)
    y += h
    if (near) {
      b.box(m.simple, style === 0 ? 0x778487 : 0x9f9684, x, y, z, w + 0.88, 0.78, d + 0.88)
      for (let k = 0; k < 4; k++)
        b.box(
          m.simple,
          style === 0 ? 0x657580 : 0xa99c86,
          x + ((k % 2) - 0.5) * w,
          y - h / 2,
          z + ((k >> 1) - 0.5) * d,
          0.72,
          h,
          0.72,
        )
    }
    if (j !== n - 1) {
      w *= 0.79
      d *= 0.81
    }
  }
  if (height > 165 && near) spireGlass(b, m, x, y, z, w, d, 22 + height * 0.036)
  else if (near) rooftop(b, m, R, x, z, w, d, y, style)
  else b.box(m.simple, 0x71787a, x, y + 1.4, z, w * 0.52, 3.8, d * 0.42)
  if (height > 128 && (!near || height <= 165) && R() < 0.52) {
    b.box(m.simple, 0xa39e95, x, y + 6, z, 3.3, 10.4, 3.3)
    b.box(m.simple, 0x817c6f, x, y + 16, z, 0.56, 20, 0.56)
    b.box(m.light, tint(0xff5133, 4), x, y + 26, z, 0.85, 1.1, 0.85)
  }
}

function suspension(b, m, cx, cz, a, span) {
  const color = 0x78675b,
    cable = 0x393d41
  function p(x, y, z) {
    return V(cx + x * Math.cos(a) + z * Math.sin(a), y, cz - x * Math.sin(a) + z * Math.cos(a))
  }
  const deck = p(0, 24, 0)
  b.box(m.simple, 0x50535a, deck.x, deck.y, deck.z, span * 2.48, 3.6, 24, a)
  for (const side of [-1, 1]) {
    for (const k of [-1, 1]) {
      const t = p((k * span) / 2, 35, side * 10.8)
      b.box(m.simple, color, t.x, t.y, t.z, 12, 102, 7, a)
      const u = p((k * span) / 2, 90, side * 10.8)
      b.box(m.simple, color, u.x, u.y, u.z, 13.5, 9, 8.9, a)
      for (let h = 0; h < 5; h++) {
        const v = p((k * span) / 2, 35 + 11 * h, 0)
        b.box(m.simple, color, v.x, v.y, v.z, 6.8, 2.7, 22, a)
      }
      const f = p((k * span) / 2, 7, 0)
      b.box(m.simple, 0x897767, f.x, f.y, f.z, 19, 24, 37, a)
    }
    let last
    for (let i = -72; i <= 72; i++) {
      const x = (i / 60) * span
      const h =
        31 +
        61 * Math.pow(Math.min(1, Math.abs(i) > 30 ? Math.abs(60 - Math.abs(i)) / 30 : Math.abs(i) / 30), 2)
      const q = p(x, h, side * 10.8)
      if (last) b.beam(m.simple, cable, last, q, 1.01)
      if (i % 2 === 0) b.beam(m.simple, cable, q, p(x, 25, side * 10.8), 0.31)
      last = q
    }
  }
}

function harbor(b, m) {
  const R = random(42351)
  const ivory = 0xc1b8a4,
    ice = 0xa9bdc8,
    slate = 0x4a4e50,
    red = 0x9c4b32
  // Counterweighted container cranes on the two breakwaters.
  function dock(x, z, side) {
    b.box(m.simple, 0x666760, x, -3, z, 146, 9, 222)
    b.box(m.simple, 0xb2aaa0, x, 1.6, z, 128, 0.81, 204)
    for (let k = 0; k < 4; k++) {
      const ax = x - side * 54,
        az = z + (k - 1.5) * 49
      for (const dir of [-1, 1]) {
        b.beam(m.simple, red, V(ax + 7, 2, az + dir * 7), V(ax, 31, az + dir * 3), 2)
        b.beam(m.simple, red, V(ax - 7, 2, az + dir * 7), V(ax, 31, az + dir * 3), 2)
        b.beam(
          m.simple,
          red,
          V(ax + side * 14, 35, az + dir * 2.4),
          V(ax - side * 48, 38, az + dir * 2.4),
          1.91,
        )
        b.beam(m.simple, slate, V(ax + side * 6, 55, az + dir), V(ax - side * 44, 38, az + dir * 2.4), 0.46)
        b.beam(m.simple, red, V(ax + side * 6, 55, az + dir), V(ax, 29, az + dir * 2.4), 1.01)
      }
      b.box(m.simple, ivory, ax, 32, az, 18, 5.2, 9.9)
      b.box(m.simple, slate, ax + side * 13, 33, az, 8, 8, 8)
      b.box(m.light, tint(0xff3d1a, 3.2), ax + side * 6, 55.4, az, 0.85, 1.2, 1)
      const hook = ax - side * R(19, 39)
      b.box(m.simple, slate, hook, 28, az, 0.44, 17.6, 0.64)
      b.box(m.simple, ivory, hook, 18, az, 3.1, 1.38, 9.8)
    }
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 8; i++) {
        const h = R(1, 5) | 0
        const c = [0x5a6769, 0x865547, 0x58657a, 0xa78066, 0xb0a99e][R(0, 5) | 0]
        b.box(m.simple, c, x + side * (i * 10.9 - 28), 2 + h * 1.64, z + (j - 3) * 26.2, 8.5, h * 3.3, 22)
      }
  }
  function ferry(x, z, angle) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    function block(color, u, v, w, dx, dy, dz, mat = m.simple) {
      b.box(mat, color, x + u * c + w * s, v, z + w * c - u * s, dx, dy, dz, angle)
    }
    block(0x802f23, 0, -3.56, 0, 12.5, 3.52, 41.1)
    block(ivory, 0, -1.45, 0, 12.81, 0.91, 41.52)
    block(slate, 0, 0.62, -0.67, 11.15, 3.23, 32.3)
    block(ivory, 0, 2.38, -0.67, 11.53, 0.49, 33.12)
    block(ice, 0, 3.67, 4.33, 9.46, 2.32, 13.84)
    block(0x253343, 0, 4.2, 4.38, 9.54, 0.86, 13.98)
    block(ivory, 0, 5.26, 4.33, 9.64, 0.55, 14.28)
    block(slate, 0, 7.12, 4.38, 0.31, 4.7, 0.31)
    for (const side of [-1, 1]) {
      block(red, side * 2, 4.23, -7.6, 2.41, 3.81, 2.71)
      for (let j = 0; j < 8; j++) block(ivory, side * 5.62, 0.31, j * 4 - 14, 0.28, 3.6, 0.37)
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 828
    const z = -692 - s * 45
    b.box(m.simple, 0x6a6962, x, -4.6, z, 675, 7, 672)
    b.box(m.simple, 0x555a55, x + s * 497, -4.6, z, 378, 7, 402)
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 8; j++) {
        const ax = x + s * ((i - 4.5) * 61),
          az = z + (j - 3.5) * 78
        const w = R(25, 47),
          d = R(32, 57)
        if (Math.abs(az + 683) < 51) continue
        if (i % 3 === 0 && j % 2 === 0) continue
        const h = R(17, 46) + Math.pow(R(), 3) * 156
        const style = R() < 0.57 ? 0 : R() < 0.51 ? 1 : 2
        shell(b, m, ax, az, w, d, 1.8, h, style, style === 0 ? 0xb8c9d2 : 0xe4c7a3)
        b.box(m.simple, ivory, ax, h + 2, az, w + 1.2, 1.3, d + 1.2)
        b.box(m.simple, slate, ax, h + 4, az, w * 0.7, 4.7, d * 0.45)
        if (h > 80) {
          shell(b, m, ax, az, w * 0.73, d * 0.69, h + 2, R(24, 68), style, 0xcec6b9)
        }
      }
    dock(s * 437, z + 161, s)
    dock(s * 438, z - 184, s)
    for (let i = 0; i < 5; i++) ferry(R(-310, 310), z + (i - 1) * 127 + R(-8, 8), R(0, tau))
  }
  suspension(b, m, 0, -692, 0.071, 514)
  // Stone towers and buttresses below the cable deck.
  for (const s of [-1, 1]) {
    const a = 0.071,
      dx = s * 257 * Math.cos(a),
      dz = -692 - s * 257 * Math.sin(a)
    for (let i = 0; i < 5; i++)
      b.box(m.simple, 0x9a8a77, dx, 12 - i * 3, dz, 18 + i * 2.6, 3.2, 36 + i * 2.3, a)
    b.box(m.simple, 0x8d7b67, dx, 76, dz, 13.3, 4.2, 32.6, a)
    for (const q of [-1, 1]) {
      const px = dx + Math.sin(a) * q * 11,
        pz = dz + Math.cos(a) * q * 11
      b.box(m.light, tint(0xff4233, 3), px, 95.5, pz, 1.08, 1.24, 1.08)
      b.beam(m.simple, 0x7f6d56, V(px, 77, pz), V(dx, 86, dz), 2.3)
    }
  }
  for (let i = 0; i < 89; i++) {
    const x = -579 + i * 13
    const c = [0x505760, 0xa58d6b, 0xa38e78, 0x404245][R(0, 4) | 0]
    b.box(m.simple, c, x, 26.91, -692 - x * 0.071 + R(-7, 7), R(3.8, 7.8), 2.3, 2.53, 0.071)
  }
}

// Art-deco and folded-glass silhouettes break up the grid above the avenue.
function beacon(b, m, x, z, h, d, phase) {
  const n = 8
  function level(k) {
    const h0 = [0, 0.17, 0.64, 0.85, 0.97, 1][k]
    const radius = [0.54, 0.54, 0.485, 0.425, 0.366, 0.31][k] * d
    const sides = []
    for (let i = 0; i <= n; i++) {
      const a = (i * tau) / n + phase
      sides.push(
        V(x + Math.cos(a) * radius, h * h0 + (k === 5 ? Math.cos(a) * 13 : 0), z + Math.sin(a) * radius),
      )
    }
    return sides
  }
  let points = level(0)
  for (let k = 1; k < 6; k++) {
    const next = level(k)
    for (let i = 0; i < n; i++) {
      const a = points[i],
        bb = points[i + 1],
        c = next[i + 1],
        d = next[i]
      b.quad(m.facade[0], i % 2 === 0 ? 0x95b5c8 : 0xbbcdd6, bb, a, d, c, [0, 0, 0.94, (c.y - bb.y) / 29])
      b.beam(m.simple, 0xbcb7ab, a, d, 0.89)
      b.beam(m.simple, 0x646b6e, d, c, 0.72)
      if (k === 5) b.tri(m.simple, 0x898f8c, V(x, h, z), c, d)
    }
    points = next
  }
  b.box(m.simple, 0x8a8b84, x, h + 14, z, 1.31, 29, 1.31)
  b.box(m.light, tint(0xff4522, 4.3), x, h + 28, z, 1.47, 1.92, 1.47)
}
function highway(b, m) {
  const R = random(6570)
  const c = [0x767780, 0xb7aba2, 0xad753b, 0x55595b, 0x583c34]
  b.deck(m.simple, 0x474849, 0, 0.12, 655, 37, 1064)
  for (const s of [-1, 1]) {
    b.deck(m.simple, 0xaca28b, s * 9, 0.162, 655, 0.43, 1064)
    b.deck(m.simple, 0x98937c, s * 16, 0.167, 655, 1.12, 1064)
    for (let i = 0; i < 92; i++) {
      const z = 131 + i * 11.5
      b.deck(m.simple, 0x908d85, s * 9, 0.182, z, 0.35, 6.08)
      if (R() < 0.76) b.box(m.simple, c[R(0, 5) | 0], s * R(5.29, 13), 0.821, z, 2.42, 1.57, 4.9)
      if (i % 2 === 0) {
        const h = R(8, 16),
          ax = s * 16.1
        b.face(m.tree, 0xb0bf82, ax, h / 2, z, 0.83 * h, h, 0)
        b.face(m.tree, 0xb0bf82, ax, h / 2, z, 0.82 * h, h, Math.PI * 0.5)
      }
    }
  }
}

function coastline(b, m) {
  const R = random(946221)
  const cityTile = (x, y, z, w, d, c = 0xccccbd, angle = 0) =>
    b.deck(m.regional, c, x, y, z, w, d, [0, 0, w / 1128, d / 1040], angle)
  // Continue the built-up catchment into haze instead of cutting it off at
  // the boundary of the three-dimensional block generator.
  cityTile(0, -1.65, -6640, 17900, 3398)
  cityTile(0, -1.65, 6620, 17900, 3630)
  for (const s of [-1, 1]) {
    cityTile(6972 * s, -1.43, 0, 3718, 9780, 0xa49c8e)
    cityTile(830 * s, 2.51, -692 - s * 45, 668, 667, 0xb3aca2)
    cityTile(1323 * s, 2.48, -692 - s * 45, 386, 397, 0x96968c)
    for (let i = 0; i < 8; i++) {
      const x = (577 + i * 68) * s,
        z = -1047 - s * 45
      const len = R(71, 248)
      b.box(m.simple, 0x696658, x, -2.52, z - len * 0.36, 74, 7.27, len)
      cityTile(x, 1.34, z - len * 0.36, 74, len, 0xb5ad9f)
      if (i % 2 === 1) b.box(m.simple, 0x657071, x, 3.74, z - len * 0.59, 22, 6.14, len * 0.4)
    }
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const ax = s * (1179 + i * 56),
          az = -692 - s * 45 + (j - 1.5) * 92
        const rise = R(13, 45)
        b.box(m.farSide[i % 3], 0xa7a39a, ax, rise / 2, az, R(30, 49), rise, R(39, 69))
        b.box(m.simple, 0x6a6a68, ax, rise + 1, az, 18, 3, 22)
      }
    // Bridge approach to the logistics district.
    b.beam(m.simple, 0x575756, V(634 * s, 24, -692 - 45 * s), V(874 * s, 3.05, -692 - 60 * s), 3.12, 24)
    for (let i = 0; i < 4; i++) {
      const x = (641 + i * 61) * s,
        h = 23.5 - 5.35 * i
      b.box(m.simple, 0x8b8170, x, h / 2, -692 - 0.071 * x, 6.8, h, 22)
    }
  }
  // A broken waterfront of dry docks, ferries and dockside warehouses.
  for (let i = -45; i <= 45; i++) {
    const x = i * 103,
      z = -1750,
      d = R(39, 243)
    b.box(m.simple, 0x636361, x, -2.46, z + d * 0.5, R(84, 119), 6.52, d)
    cityTile(x, 0.98, z + d * 0.5, 83, d, 0xb0aea2)
    if (R() < 0.76) b.box(m.simple, 0x8d8176, x, 5.2, z + d * 0.67, 38, 9, d * 0.49)
    if (i % 2 === 0) {
      b.box(m.simple, 0x67645b, x + 19, -2.81, z + d + 21, 25, 6.1, 70)
      b.box(m.simple, 0x98958a, x + 19, 2.4, z + d + 18, 17, 5, 49)
    }
  }
}

export function boroughs(group, m) {
  const R = random(93171)
  const street = new Batch('Seventh Avenue • facades', group)
  const lamps = lightField(group)
  const detail = new Batch('Commercial district • street elevations', group)
  avenue(street, m, R, detail, lamps)
  foundry(street, m, lamps)
  detail.finish(false, true)
  // Low, warm sunlight enters through the avenue and the cross streets.
  street.finish(false, true)
  const inner = new Batch('Lower Manhattan', group),
    outer = new Batch('Midtown & East River', group)
  const far = new Batch('Manhattan • regional LOD', group)
  const water = new Batch('New York Harbor', group)
  water.deck(m.water, white, 0, -4.7, 390, 3260, 4334)
  for (const s of [-1, 1]) water.deck(m.water, white, s * 3372, -4.7, -1435, 3484, 668)
  water.deck(m.water, white, 0, -4.7, 3681, 3260, 2248)
  water.deck(m.simple, 0x4a4943, 0, -21, 0, 19800, 19800)
  water.finish(false, false)
  const lands = [
    // x min, max, z min, max, zoning multiplier
    [-914, 916, -174, 4796, 1],
    [-5080, -1520, -1440, 4620, 0.64],
    [1540, 5100, -1150, 4800, 0.47],
    [-5080, 5100, -4940, -1750, 0.53],
  ]
  const roads = 0x454543
  for (const [x0, x1, z0, z1, density] of lands) {
    const region = density === 1 ? inner : far
    region.box(
      m.simple,
      roads,
      (x0 + x1) / 2,
      density === 1 ? -3.8 : -7.8,
      (z0 + z1) / 2,
      x1 - x0,
      7.34,
      z1 - z0,
    )
    const blockW = 94,
      blockD = 65
    if (density !== 1)
      region.deck(m.regional, 0xcdc5bd, (x0 + x1) / 2, 0.31, (z0 + z1) / 2, x1 - x0, z1 - z0, [
        0,
        0,
        (x1 - x0) / 1128,
        (z1 - z0) / 1040,
      ])
    else far.deck(m.regional, 0xc0b9a7, 0, 0.42, 2898, 1830, 3794, [0, 0, 1830 / 1128, 3794 / 1040])
    for (let j = 0; j < Math.floor((z1 - z0) / blockD); j++) {
      const z = z0 + blockD * (j + 0.5)
      for (let i = 0; i < Math.floor((x1 - x0) / blockW); i++) {
        const x = x0 + blockW * (i + 0.5)
        const radius = Math.hypot(x, z)
        if (radius > 4800) continue
        const batch = radius < 475 ? inner : radius < 986 ? outer : far
        const backdrop = radius >= 986
        const park = (density === 1 && x > -360 && x < 285 && z > 1350 && z < 2700) || R() < 0.045
        const bw = blockW - 13,
          bd = blockD - 12
        if ((Math.abs(x) > 110 || z > 125) && (!backdrop || park)) {
          batch.deck(m.ground, park ? 0x73945b : 0xd6cbb3, x, 0, z, bw, bd, [0, 0, 2, 2])
          if (park) {
            for (let k = 0; k < 10; k++) {
              const ax = x + R(-36, 36),
                az = z + R(-23, 23),
                h = R(9, 18)
              batch.face(m.tree, tint(0x99b08b, 0.77), ax, h * 0.5, az, h * 0.96, h, R(0, tau))
              batch.face(m.tree, tint(0x99b08b, 0.77), ax, h * 0.5, az, h * 0.96, h, R(0, tau))
            }
            continue
          }
        }

        const cluster = 0.36 + 1.42 * Math.pow(Math.cos(x * 0.004 + z * 0.0025), 4)
        const cols = backdrop ? 2 : 3
        const rows = backdrop ? 1 : 2
        for (let iz = 0; iz < rows; iz++)
          for (let ix = 0; ix < cols; ix++) {
            const ax = x + bw * ((ix + 0.5) / cols - 0.5)
            const az = z + bd * ((iz + 0.5) / rows - 0.5)
            if (Math.abs(ax) < 69 && az < 121 && density === 1) continue
            if (Math.abs(ax) < 29 && density === 1 && az < 1230) continue
            if (
              Math.hypot(ax - 134, az - 184) < 39 ||
              Math.hypot(ax + 126, az - 281) < 42 ||
              Math.hypot(ax - 233, az + 3) < 41
            )
              continue
            if (Math.abs(ax) < 92 && az < -61 && density === 1) continue
            const w = (bw / cols) * R(0.69, 0.96),
              d = (bd / rows) * R(0.66, 0.95)
            let h = (R(17, 36) + Math.pow(R(), 3) * R(79, 161)) * density * cluster
            h *= density === 1 ? 1.42 : 1.21
            if (az < 0 && Math.abs(ax) < 235) h = Math.min(h, 149)
            if (az < -55 && az > -175 && Math.abs(ax) < 245) h = Math.min(h, 111)
            if (backdrop) {
              if (R() < 0.19) continue
              const main = R() < 0.48 ? stone : dark
              const c = tint(main[R(0, main.length) | 0], R(0.41, 0.77))
              const finish = m.farSide[Math.floor(Math.abs(ax * 0.41 + az * 0.007)) % 3]
              batch.box(finish, c, ax, h / 2, az, w, h, d)
              if (h > 72) batch.box(finish, c, ax, h + 8, az, w * 0.65, 16, d * 0.78)
            } else {
              skyline(batch, m, R, ax, az, w, d, h, radius < 277)
              if (h > 52 && radius < 488) {
                const k = 1 + Math.abs(Math.sin(ax * 34.8 + az * 11.7))
                const t = h + (h > 165 && radius < 277 ? 39 + h * 0.036 : 8.2)
                lamps.add(ax, t, az, tint(0xff3723, 6.42), 10.8 * k, k * 2.67)
                lamps.add(ax + 0.26 * w, h + 2.7, az - 0.29 * d, tint(0x83d8ff, 3.15), 4.26 * k)
                batch.box(m.simple, 0x505358, ax, (h + t) * 0.5, az, 0.365, t - h, 0.365)
                batch.box(m.light, tint(0xff321c, 5.28), ax, t, az, 0.574, 0.8, 0.574)
              }
            }
          }
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 23; j++) {
      const z = R(-119, 2350)
      outer.box(m.simple, 0x695d51, side * 972, -3, z, 121, 5.2, R(11, 34))
      outer.box(m.simple, 0x969587, side * 963, 2, z, 83, 6, 13)
    }
    for (let j = 0; j < 6; j++) {
      const x = side * (178 + j * 125)
      inner.box(m.simple, 0x686763, x, -3.1, -232, 44, 5.6, 122)
      inner.box(m.simple, 0x747574, x, 3.23, -224, 25, 7.24, 92)
    }
  }
  inner.box(m.simple, 0x69665c, 0, -3.3, -189, 178, 6.48, 31)
  beacon(inner, m, 134, 184, 367, 61, 0.32)
  beacon(inner, m, -126, 281, 452, 64, 0.05)
  beacon(inner, m, 233, -3, 324, 61, 0.47)
  harbor(outer, m)
  highway(outer, m)
  coastline(far, m)
  suspension(outer, m, 1219, 179, 0.19, 423)
  suspension(outer, m, -1240, 890, -0.23, 471)

  const glow = lamps.finish()
  const innerG = inner.finish(false, false),
    outerG = outer.finish(false, false),
    farG = far.finish(false, false)
  return {
    update(y, t) {
      glow(t, y)
      detail.group.visible = y < 128
      street.group.visible = y < 1360
      innerG.visible = true
      outerG.visible = y > 27
      farG.visible = y > 185
    },
  }
}
