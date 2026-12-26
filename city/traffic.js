import { Batch, V, random, tau, tint } from './build.js'
import { signs } from './signs.js'

const rubber = 0x191b1d,
  chrome = 0xb7b6ad,
  black = 0x272b30,
  windowTint = 0x1c2935
const brake = tint(0xff2e0a, 4.2),
  lamp = tint(0xffe3b9, 4.5),
  cab = 0xf3a024
const R = random(52198)
const bodyColors = [0x2a3036, 0x9b9a91, 0x222630, 0x2d4156, 0x63352f, 0x535454, 0xcfc9b5, 0x1f3132]

// Bodywork is lofted over chamfered horizontal cross sections. The windshield
// tapers independently from the hood, preserving a long wheelbase silhouette.
function car(b, m, x, z, s, kind, color, roof, beacons) {
  const taxi = kind === 'taxi',
    patrol = kind === 'patrol',
    suv = kind === 'suv' || patrol
  const a = s === 1 ? 0 : Math.PI
  const h = suv ? 1.72 : 1.43,
    y = -0.124
  const at = (u, v, w) => V(x + s * u, y + v, z + s * w)
  function box(mat, c, u, v, w, dx, dy, dz) {
    b.box(mat, c, x + s * u, y + v, z + s * w, dx, dy, dz)
  }
  function section(height, width, front, rear, clip = 0.17) {
    const points = []
    for (let k = 0; k < 4; k++) {
      const side = k === 0 || k === 3 ? -1 : 1,
        end = k < 2 ? 1 : -1
      for (let j = 0; j < 4; j++) {
        const angle = ((k - 1) * Math.PI) / 2 + (j * Math.PI) / 6
        const u = side * (width - clip) + clip * Math.sin(angle)
        const w = (end > 0 ? front : -rear) - end * clip * 1.36 + Math.cos(angle) * clip * 1.36
        points.push(at(u, height, w))
      }
    }
    return points
  }
  function loft(mat, c, base, top) {
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length
      b.quad(mat, c, base[i], base[j], top[j], top[i])
    }
  }
  const base = section(0.21, 0.84, 2.22, 2.12)
  const bumper = section(0.366, 0.947, 2.394, 2.252)
  const shoulder = section(0.778, 0.986, 2.34, 2.21, 0.231)
  const sill = section(0.943, 0.921, 1.218, suv ? 2.12 : 1.66, 0.12)
  const crown = section(h - 0.077, 0.767, 0.377, suv ? 1.82 : 1.071, 0.094)
  const roofEdge = section(h, 0.712, 0.29, suv ? 1.79 : 1.03, 0.111)
  loft(m.gloss, black, base, bumper)
  const ridge = section(0.53, 0.964, 2.401, 2.241, 0.207)
  const eyebrow = section(0.823, 0.965, 2.215, 2.16, 0.246)
  loft(m.gloss, color, bumper, ridge)
  loft(m.gloss, color, ridge, shoulder)
  loft(m.gloss, color, shoulder, eyebrow)
  loft(m.gloss, color, eyebrow, sill)
  loft(m.autoGlass, windowTint, sill, crown)
  loft(m.gloss, color, crown, roofEdge)
  for (let i = 1; i < 15; i++) b.tri(m.gloss, color, roofEdge[0], roofEdge[i], roofEdge[i + 1])
  for (const j of [0, 3, 4, 7, 8, 11, 12, 15]) b.beam(m.gloss, color, sill[j], crown[j], 0.055)
  for (const dir of [-1, 1]) {
    const u = suv ? 0.443 : 0.312
    b.beam(m.metal, black, at(dir * 0.922, 0.927, -u), at(dir * 0.78, h - 0.061, -u - 0.073), 0.104, 0.105)
    b.beam(m.metal, chrome, at(dir * 0.927, 0.927, 1.06), at(dir * 0.927, 0.927, suv ? -1.934 : -1.51), 0.027)
    box(m.metal, chrome, dir * 0.983, 0.711, 0.027, 0.049, 0.04, 0.201)
    box(m.metal, chrome, dir * 0.983, 0.711, -1.031, 0.049, 0.04, 0.201)
    box(m.metal, black, dir * 0.984, 0.48, -0.09, 0.026, 0.122, 2.31)
    if (taxi) {
      b.face(
        m.ink,
        0xffffff,
        x + s * dir * 1,
        y + 0.63,
        z + s * 0.37,
        0.742,
        0.196,
        a + (dir * Math.PI) / 2,
        signs.cab,
      )
    }
    if (patrol) {
      box(m.gloss, 0x203f60, dir * 0.982, 0.61, 0, 0.041, 0.18, 2.324)
      b.face(
        m.ink,
        0xffffff,
        x + s * dir * 1.006,
        y + 0.631,
        z + s * 0.24,
        1,
        0.186,
        a + (dir * Math.PI) / 2,
        signs.port,
      )
    }
    box(m.gloss, color, dir * 1.007, 1.016, 0.744, 0.243, 0.117, 0.173)
    box(m.metal, chrome, dir * 1.016, 1.016, 0.655, 0.193, 0.073, 0.016)
    box(m.light, lamp, dir * 0.521, 0.69, 2.371, 0.393, 0.082, 0.025)
    box(m.light, lamp, dir * 0.697, 0.618, 2.371, 0.038, 0.144, 0.025)
    box(m.light, brake, dir * 0.529, 0.66, -2.24, 0.419, 0.082, 0.025)
    box(m.light, brake, dir * 0.711, 0.599, -2.24, 0.031, 0.157, 0.025)
    if (s === 1) b.face(m.glow, tint(0xffbc72, 0.113), x + dir * 0.59, y + 0.7, z + 2.391, 0.89, 0.52)
    else b.face(m.glow, tint(0xff3427, 0.18), x + dir * 0.541, y + 0.643, z + 2.25, 0.817, 0.477)
    for (const wheelZ of [-1.405, 1.47]) {
      const r = suv ? 0.371 : 0.331
      b.rod(m.hard, rubber, at(dir * 0.812, r, wheelZ), at(dir * 1.016, r, wheelZ), r, r, 16, false)
      b.face(
        m.rim,
        0xffffff,
        x + s * dir * 1.021,
        y + r,
        z + s * wheelZ,
        r * 2.044,
        r * 2.044,
        a + (dir * Math.PI) / 2,
      )
      if (Math.abs(x) < 10) {
        for (let i = 0; i < 11; i++) {
          const point = (k, f, u) =>
            at(dir * u, r + Math.sin((k * Math.PI) / 11) * r * f, wheelZ + Math.cos((k * Math.PI) / 11) * r * f)
          const j = dir === 1 ? i : 11 - i
          b.quad(
            m.hard,
            black,
            point(j, 1.01, 1.019),
            point(j, 1.183, 0.998),
            point(j + dir, 1.183, 0.998),
            point(j + dir, 1.01, 1.019),
          )
        }
      }
    }
    if (suv) b.beam(m.gloss, color, at(dir * 0.916, 0.936, -1.321), at(dir * 0.783, h - 0.086, -1.349), 0.077)
    b.beam(m.hard, black, at(dir * 0.982, 0.798, -0.331), at(dir * 0.953, 0.334, -0.268), 0.014)
    b.beam(m.metal, chrome, at(dir * 0.899, 0.978, 0.937), at(dir * 0.782, h - 0.073, 0.18), 0.031)
    box(m.metal, black, dir * 0.516, 0.675, 2.35, 0.487, 0.153, 0.037)
    box(m.metal, black, dir * 0.529, 0.619, -2.224, 0.461, 0.141, 0.034)
    box(m.light, brake, dir * 0.514, 0.449, -2.259, 0.18, 0.057, 0.035)
    box(m.metal, chrome, dir * 0.528, 0.321, -2.198, 0.237, 0.092, 0.126)
    box(m.metal, black, dir * 0.519, 0.321, -2.264, 0.181, 0.058, 0.01)
    if (suv) box(m.metal, 0x666860, dir * 0.66, h + 0.045, -0.766, 0.042, 0.086, 1.94)
  }
  box(m.hard, 0x181a1d, 0, 0.559, 2.377, 0.621, 0.347, 0.063)
  for (let i = 0; i < 5; i++) box(m.metal, 0x535554, 0, 0.438 + i * 0.061, 2.411, 0.6, 0.017, 0.018)
  b.face(m.ink, 0xffffff, x, y + 0.449, z + s * 2.426, 0.476, 0.124, a, signs.plate)
  b.face(m.ink, 0xffffff, x, y + 0.511, z - s * 2.268, 0.476, 0.124, a + Math.PI, signs.plate)
  if (taxi) {
    box(m.hard, black, 0, h + 0.041, -0.24, 0.86, 0.082, 0.334)
    box(m.hard, 0xf8c147, 0, h + 0.166, -0.24, 0.728, 0.187, 0.267)
    b.face(m.ink, tint(0xffffff, 1.71), x, y + h + 0.166, z + s * -0.101, 0.702, 0.166, a, signs.cab)
    b.face(m.ink, tint(0xffffff, 1.58), x, y + h + 0.166, z - s * 0.379, 0.702, 0.166, a + Math.PI, signs.cab)
  } else if (patrol) {
    box(m.metal, black, 0, h + 0.062, -0.391, 1.321, 0.102, 0.351)
    for (const dir of [-1, 1]) {
      const p = at(dir * 0.422, h + 0.161, -0.391)
      b.box(dir > 0 ? beacons.red : beacons.blue, 0xffffff, p.x, p.y, p.z, 0.523, 0.117, 0.313)
    }
  } else if (roof) {
    box(m.autoGlass, windowTint, 0, h + 0.007, -0.39, 1.16, 0.036, 0.976)
  }
  b.deck(m.ao, 0xffffff, x + 0.43, y + 0.011, z + 0.95, 3.51, 6.69, undefined, 0.191)
  b.deck(m.ao, 0xffffff, x, y + 0.014, z, 3.57, 6.51)
  b.deck(m.glow, tint(0xffc47d, 0.169), x, y + 0.018, z + s * 3.129, 2.34, 3.8)
  b.deck(m.glow, tint(0xff2411, 0.107), x, y + 0.018, z - s * 2.68, 2.24, 1.5)
  b.deck(m.ao, 0xffffff, x, y + 0.015, z, 2.68, 5.764)
}
function cone(b, m, x, z) {
  b.box(m.hard, 0x343534, x, -0.084, z, 0.45, 0.08, 0.45, 0.21)
  b.cylinder(m.hard, 0xd55b1f, x, 0.235, z, 0.158, 0.56, 8, 0.039)
  b.cylinder(m.hard, 0xeadfc3, x, 0.299, z, 0.106, 0.097, 8, 0.08)
}
function incline(b, m, x, z) {
  b.box(m.hard, 0x99978b, x, 0.032, z, 3.27, 0.32, 0.58)
  b.box(m.hard, 0x8e8c82, x, 0.48, z, 3.25, 0.72, 0.294)
  b.box(m.hard, 0xafa793, x, 0.91, z, 3.25, 0.161, 0.351)
  b.face(m.ink, 0xffffff, x, 0.55, z + 0.153, 2.892, 0.488, 0, signs.clear)
  for (const k of [-1, 1]) {
    b.cylinder(m.hard, 0x4a4a41, x + 1.32 * k, 1, z, 0.116, 0.213, 8)
    b.cylinder(m.light, tint(0xffb130, 4.2), x + 1.32 * k, 1.195, z, 0.098, 0.181, 8)
  }
}

export function traffic(group, m) {
  const red = m.light.clone(),
    blue = m.light.clone()
  red.name = 'Rescue • port'
  blue.name = 'Rescue • starboard'
  const beacons = { red, blue }
  const curb = new Batch('Manhattan • traffic', group)
  const convoy = new Batch('Response convoy', group)
  function make(b, x, z, s, kind) {
    const c = kind === 'taxi' ? cab : kind === 'patrol' ? 0xe7e1ce : bodyColors[R(0, bodyColors.length) | 0]
    car(b, m, x + R(-0.24, 0.24), z, s, kind, c, R() < 0.4, beacons)
  }
  for (const s of [-1, 1]) {
    for (const x of [8.49, 12.32]) incline(curb, m, x * s, -48.93)
    for (let j = 0; j < 8; j++) cone(curb, m, s * (6.73 + 0.99 * j), -48.21 + R(-0.28, 0.28))
    for (const [z, k] of [
      [-42, 'patrol'],
      [-34, 'suv'],
      [-23, 'taxi'],
      [-16, 'car'],
      [-1, 'suv'],
      [8, 'taxi'],
      [16, 'car'],
      [23, 'suv'],
      [34, 'taxi'],
      [46, 'car'],
      [55, 'taxi'],
      [71, 'suv'],
      [83, 'car'],
    ]) {
      make(curb, 12.5 * s, z + R(-0.96, 0.96), s, k)
    }
    if (s === -1) {
      make(curb, -8.5, -39, 1, 'patrol')
      make(curb, -8.5, -28, 1, 'suv')
      make(curb, -8.5, -21, 1, 'taxi')
      make(curb, -8.5, 19, 1, 'taxi')
      make(curb, -8.5, 36.6, 1, 'patrol')
      make(curb, -8.5, 45, 1, 'suv')
      make(curb, -8.5, 55, 1, 'car')
    }
  }
  for (let j = 0; j < 7; j++)
    make(convoy, 8.43, 7.37 * j - 34, -1, ['patrol', 'suv', 'patrol', 'suv', 'car', 'taxi', 'car'][j])
  curb.finish(false, true)
  convoy.finish(false, true)
  return {
    update(y, t) {
      curb.group.visible = convoy.group.visible = y < 211
      // Creep to the road closure and brake smoothly, without wrapping cars.
      convoy.group.position.z = 67 * Math.exp(-0.071 * t)
      const phase = (t * 1.79) % 1
      red.color.setHex(0xff2312).multiplyScalar(phase < 0.12 || (phase > 0.2 && phase < 0.33) ? 6.2 : 0.132)
      blue.color
        .setHex(0x2388ff)
        .multiplyScalar((phase > 0.5 && phase < 0.62) || (phase > 0.7 && phase < 0.82) ? 7.1 : 0.147)
    },
  }
}
