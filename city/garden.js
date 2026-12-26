import { V, random, tau, tint } from './build.js'

const leavesUV = [
  [0, 0.5, 0.5, 1],
  [0.5, 0.5, 1, 1],
  [0, 0, 0.5, 0.5],
  [0.5, 0, 1, 0.5],
]
const leafTones = [0xb9be8d, 0xe7d59b, 0xcfc18b, 0xf4d685, 0xe0a866, 0xa6b278]
const grassTones = [0xa3965d, 0x929348, 0x616532, 0x5b6531, 0x817e40, 0x5f6740]
const wood = [0x846b4d, 0x907154, 0x716958, 0x987956]
const R = random(710239)

function leafCluster(b, m, center, width, height, yaw, lean, color) {
  const u = V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(width * 0.5)
  const v = V(Math.sin(yaw) * Math.sin(lean), Math.cos(lean), Math.cos(yaw) * Math.sin(lean)).multiplyScalar(
    height * 0.5,
  )
  const p = center.clone().sub(u).sub(v),
    q = center.clone().add(u).sub(v),
    r = center.clone().add(u).add(v),
    s = center.clone().sub(u).add(v)
  b.quad(m.leaves, color, p, q, r, s, leavesUV[R(0, 4) | 0], null, [0.5, 0.47, 1, 0.95])
}

function branch(b, m, p, q, radius, endRadius, segments, bend, color) {
  const axis = q.clone().sub(p).normalize()
  const u = V(0, 0, 0)
    .crossVectors(axis, Math.abs(axis.z) > 0.9 ? V(1, 0, 0) : V(0, 0, 1))
    .normalize()
  const v = V(0, 0, 0).crossVectors(axis, u)
  const n = radius > 0.14 ? 12 : 5
  let ring = []
  for (let j = 0; j <= segments; j++) {
    const t = j / segments
    const pt = p.clone().lerp(q, t)
    pt.y += bend * Math.sin(t * Math.PI)
    if (j > 0 && j < segments) {
      pt.x += R(-0.08, 0.08)
      pt.z += R(-0.07, 0.07)
    }
    const r = radius + (endRadius - radius) * t
    const next = []
    for (let i = 0; i <= n; i++) {
      const a = (tau * i) / n
      next.push(
        pt
          .clone()
          .addScaledVector(u, Math.cos(a) * r)
          .addScaledVector(v, Math.sin(a) * r),
      )
      if (j > 0 && i > 0)
        b.quad(m.bark, color, ring[i - 1], ring[i], next[i], next[i - 1], [
          (i - 1) / n,
          (j - 1) / segments,
          i / n,
          j / segments,
        ])
    }
    ring = next
  }
}
function broadleaf(b, m, x, y, z, height) {
  const trunk = wood[R(0, wood.length) | 0]
  const tree = leafTones[R(0, leafTones.length) | 0]
  const base = V(x, y, z),
    joint = V(x + R(-0.22, 0.22), y + height * R(0.28, 0.43), z + R(-0.24, 0.24))
  branch(b, m, base, joint, 0.033 * height, 0.017 * height, 4, 0, trunk)
  for (let j = 0; j < 6; j++) {
    const a = R(0, tau)
    const root = V(x + 0.44 * Math.cos(a), y - 0.05, z + 0.44 * Math.sin(a))
    b.rod(m.bark, trunk, base.clone().lerp(joint, 0.22), root, 0.026 * height, 0.023, 5, false)
  }
  for (let j = 0; j < 9; j++) {
    const a = j * 2.39 + R(-0.3, 0.3)
    const d = height * R(0.18, 0.31) * (1 - 0.075 * j)
    const tip = V(
      joint.x + d * Math.cos(a),
      y + height * (0.53 + j * 0.05 + R(-0.05, 0.04)),
      joint.z + d * Math.sin(a),
    )
    const fork = joint.clone().lerp(tip, R(0.46, 0.71))
    fork.x += R(-0.24, 0.24)
    fork.z += R(-0.24, 0.24)
    fork.y += R(-0.3, 0.22)
    branch(b, m, joint, fork, j < 4 ? 0.09 : 0.13, 0.06, 3, -0.07, trunk)
    for (let i = 0; i < 3; i++) {
      const end = tip.clone()
      if (i) {
        end.x += R(-0.91, 0.91)
        end.z += R(-0.91, 0.91)
        end.y += R(-0.51, 0.21)
      }
      branch(b, m, fork, end, 0.051, 0.012, 2, -0.09, trunk)
      const count = R(4, 7) | 0
      for (let k = 0; k < count; k++) {
        const p = end.clone().add(V(R(-0.51, 0.51), R(-0.25, 0.41), R(-0.51, 0.51)))
        const color = tint(tree, R(0.59, 1.28) * (0.73 + 0.05 * j))
        leafCluster(b, m, p, height * R(0.135, 0.237), height * R(0.124, 0.245), R(0, tau), R(-1.4, 1.4), color)
      }
    }
  }
}
function grass(b, m, x, y, z, h, density) {
  const color = grassTones[R(0, grassTones.length) | 0]
  for (let j = 0; j < density; j++) {
    const a = R(0, tau),
      dx = Math.cos(a),
      dz = Math.sin(a),
      r = R(0.02, 0.17)
    const p = V(x + dx * r, y, z + dz * r)
    const w = R(0.006, 0.019),
      height = h * R(0.41, 1)
    const tip = V(p.x + dx * r * 0.89 + 0.06, p.y + height, p.z + dz * r * 0.92 + 0.026)
    b.tri(
      m.grass,
      tint(color, R(0.68, 1.35)),
      V(p.x - dz * w, p.y, p.z + dx * w),
      V(p.x + dz * w, p.y, p.z - dx * w),
      tip,
      V(0, 1, 0),
    )
  }
}

export function planter(b, m, x, z, h = 7) {
  const box = (c, dy, w, height, d) => b.box(m.hard, c, x, dy, z, w, height, d)
  const L = R(4.4, 6.1)
  b.deck(m.ao, 0xffffff, x, 0.014, z, 2.83, L + 1.88)
  box(0x343332, 0.16, 1.25, 0.32, L - 0.21)
  box(0x77736d, 0.33, 1.47, 0.32, L)
  box(0x373937, 0.49, 1.39, 0.037, L - 0.11)
  box(0x9d9589, 0.532, 1.54, 0.08, L + 0.07)
  box(0x39332a, 0.577, 1.29, 0.045, L - 0.23)
  for (const s of [-1, 1]) {
    b.box(m.metal, 0x414344, x + s * 0.742, 0.287, z, 0.042, 0.031, L + 0.021)
    for (let j = 0; j < 4; j++) {
      const ax = x + s * 0.744,
        az = z + (j / 3 - 0.5) * (L - 0.21)
      b.box(m.metal, 0x504f4d, ax, 0.35, az, 0.026, 0.19, 0.018)
    }
  }
  broadleaf(b, m, x, 0.57, z, h)
  for (let j = 0; j < 45; j++) {
    const ax = x + R(-0.49, 0.49),
      az = z + R(-L / 2 + 0.29, L / 2 - 0.29)
    grass(b, m, ax, 0.594, az, R(0.16, 0.51), 10)
  }
  for (let j = 0; j < 10; j++) {
    const ax = x + R(-0.43, 0.43),
      az = z + R(-L / 2 + 0.48, L / 2 - 0.48)
    const c = tint(leafTones[R(0, leafTones.length) | 0], R(0.41, 0.84))
    for (let i = 0; i < 4; i++)
      leafCluster(b, m, V(ax, 0.84, az), R(0.55, 0.91), R(0.46, 0.77), R(0, tau), R(-1.4, 1.4), c)
  }
}
export function streetside(b, m) {
  for (const s of [-1, 1]) {
    for (let i = -7; i <= 9; i++) {
      const x = s * (i < -2 ? 17.76 : 15.91),
        z = i * 12 + R(-1.5, 1.5)
      const height = R(6.3, 10.9)
      const tone = tint(leafTones[R(0, leafTones.length) | 0], R(0.61, 0.94))
      if (i < -4) continue
      if (i <= 5) {
        const fork = V(x, height * 0.38, z)
        b.rod(m.bark, 0x7d694e, V(x, 0, z), fork, 0.24, 0.127, 8, false)
        for (let k = 0; k < 6; k++) {
          const a = k * 2.396
          const end = V(x + Math.cos(a) * 1.41, height * R(0.63, 0.84), z + Math.sin(a) * 1.42)
          b.rod(m.bark, 0x80684c, fork, end, 0.117, 0.048, 5, false)
          for (let j = 0; j < 5; j++) {
            const center = end.clone().add(V(R(-0.68, 0.68), R(-0.52, 0.62), R(-0.68, 0.68)))
            leafCluster(b, m, center, R(1.84, 3.34), R(1.77, 3.32), R(0, tau), R(-1.37, 1.34), tone)
          }
        }
      } else {
        b.face(m.tree, tone, x, height / 2, z, height * 0.86, height, 0)
        b.face(m.tree, tone, x, height / 2, z, height * 0.86, height, Math.PI * 0.5)
      }
      b.deck(m.ao, 0xffffff, x, 0.021, z, 3.1, 3.3)
    }
    for (let i = 0; i < 155; i++) {
      const ax = s * (R() < 0.6 ? 4.26 : 5.95)
      grass(b, m, ax, 0.013, R(-44, 78), R(0.028, 0.157), 5)
    }
  }
}

export function distantTrees(group, m) {
  // Alternate crossing planes preserve the canopy from the ascending capsule.
  for (const s of [-1, 1]) {
    for (let i = -13; i < 48; i++)
      for (let j = 0; j < 9; j++) {
        if (R() < 0.33) continue
        const x = s * (61 + 95 * j + R(-2, 2)),
          z = R(-2, 2) + i * 13
        const h = R(8, 17)
        const c = tint(0xb9c996, R(0.46, 0.9))
        group.face(m.tree, c, x, h / 2, z, h * 0.86, h, 0)
        group.face(m.tree, c, x, h / 2, z, h * 0.86, h, Math.PI * 0.5)
        group.deck(m.tree, c, x, h * 0.76, z, h * 0.86, h * 0.86)
      }
  }
}
