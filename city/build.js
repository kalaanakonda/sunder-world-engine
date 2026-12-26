// A small static-mesh compiler. A district has one mesh per surface, including
// signs, curbs and decorations. Repeated hard-surface parts share unit boxes.
import * as T from 'three'

export const V = (x, y, z) => new T.Vector3(x, y, z)
export const tau = Math.PI * 2
export function random(seed) {
  return (a = 0, b = 1) => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return a + ((b - a) * (seed >>> 0)) / 4294967296
  }
}

const tmpColor = new T.Color(),
  tmpMatrix = new T.Matrix4()
const unitBox = new T.BoxGeometry()
unitBox.setAttribute(
  'color',
  new T.BufferAttribute(new Float32Array(unitBox.attributes.position.count * 3).fill(1), 3),
)
const up = V(0, 1, 0),
  xAxis = V(1, 0, 0),
  zAxis = V(0, 0, 1)
export const normalColor = (c) => (typeof c === 'number' ? tmpColor.setHex(c) : c)
export const tint = (c, m) => new T.Color(c).multiplyScalar(m)
const defaultUV = [0, 0, 1, 1]

export class Batch {
  constructor(name, parent) {
    const g = (this.group = new T.Group())
    g.name = name
    parent.add(g)
    this.surfaces = new Map()
    this.boxes = new Map()
  }
  surface(mat) {
    if (!this.surfaces.has(mat)) this.surfaces.set(mat, { pos: [], norm: [], uv: [], col: [], index: [] })
    return this.surfaces.get(mat)
  }
  // Points run counter-clockwise, starting at lower left.
  quad(mat, c, p, q, r, s, uv = defaultUV, normal = null, light = null) {
    const b = this.surface(mat),
      i = b.pos.length / 3
    b.pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z, s.x, s.y, s.z)
    const n =
      normal ||
      V(q.x - p.x, q.y - p.y, q.z - p.z)
        .cross(V(s.x - p.x, s.y - p.y, s.z - p.z))
        .normalize()
    const col = normalColor(c)
    for (let j = 0; j < 4; j++) {
      b.norm.push(n.x, n.y, n.z)
      const k = light ? light[j] : 1
      b.col.push(col.r * k, col.g * k, col.b * k)
    }
    b.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3])
    b.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  tri(mat, c, p, q, r, normal = null) {
    const b = this.surface(mat),
      i = b.pos.length / 3
    b.pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z)
    const n =
      normal ||
      V(q.x - p.x, q.y - p.y, q.z - p.z)
        .cross(V(r.x - p.x, r.y - p.y, r.z - p.z))
        .normalize()
    const col = normalColor(c)
    for (let j = 0; j < 3; j++) {
      b.norm.push(n.x, n.y, n.z)
      b.col.push(col.r, col.g, col.b)
    }
    b.uv.push(0, 0, 1, 0, 0.5, 1)
    b.index.push(i, i + 1, i + 2)
  }
  deck(mat, c, x, y, z, w, d, uv = defaultUV, a = 0) {
    const dx = Math.cos(a) * w * 0.5,
      dz = -Math.sin(a) * w * 0.5
    const rx = Math.sin(a) * d * 0.5,
      rz = Math.cos(a) * d * 0.5
    this.quad(
      mat,
      c,
      V(x - dx + rx, y, z - dz + rz),
      V(x + dx + rx, y, z + dz + rz),
      V(x + dx - rx, y, z + dz - rz),
      V(x - dx - rx, y, z - dz - rz),
      uv,
      up,
    )
  }
  face(mat, c, x, y, z, w, h, a = 0, uv = defaultUV, light = null) {
    const dx = Math.cos(a) * w * 0.5,
      dz = -Math.sin(a) * w * 0.5
    this.quad(
      mat,
      c,
      V(x - dx, y - h / 2, z - dz),
      V(x + dx, y - h / 2, z + dz),
      V(x + dx, y + h / 2, z + dz),
      V(x - dx, y + h / 2, z - dz),
      uv,
      V(Math.sin(a), 0, Math.cos(a)),
      light,
    )
  }
  box(mat, c, x, y, z, w, h, d, a = 0) {
    this.block(
      mat,
      c,
      tmpMatrix
        .makeRotationY(a)
        .scale(V(w, h, d))
        .setPosition(x, y, z),
    )
  }
  block(mat, c, matrix) {
    if (!this.boxes.has(mat)) this.boxes.set(mat, { matrices: [], colors: [] })
    const b = this.boxes.get(mat),
      col = normalColor(c)
    b.matrices.push(...matrix.elements)
    b.colors.push(col.r, col.g, col.b)
  }
  beam(mat, c, p, q, w, d = w) {
    const mid = p.clone().lerp(q, 0.5),
      dir = q.clone().sub(p),
      h = dir.length()
    const rot = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
    this.block(mat, c, tmpMatrix.compose(mid, rot, V(w, h, d)))
  }
  // Tapered branch, pipe or duct. Optional smooth shading and end caps.
  rod(mat, c, p, q, r, s = r, N = 8, cap = true, smooth = true) {
    const b = this.surface(mat),
      base = b.pos.length / 3
    const axis = q.clone().sub(p).normalize(),
      u = V(0, 0, 0)
        .crossVectors(axis, Math.abs(axis.z) > 0.9 ? xAxis : zAxis)
        .normalize()
    const v = V(0, 0, 0).crossVectors(axis, u)
    const color = normalColor(c),
      R = color.r,
      G = color.g,
      B = color.b
    let last0, last1
    for (let j = 0; j <= N; j++) {
      const a = (tau * j) / N
      const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      const v0 = p.clone().addScaledVector(n, r),
        v1 = q.clone().addScaledVector(n, s)
      if (smooth) {
        b.pos.push(v0.x, v0.y, v0.z, v1.x, v1.y, v1.z)
        b.norm.push(n.x, n.y, n.z, n.x, n.y, n.z)
        b.uv.push(j / N, 0, j / N, 1)
        b.col.push(R, G, B, R, G, B)
        const k = base + 2 * j
        if (j) b.index.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
      } else if (j) this.quad(mat, c, last0, v0, v1, last1)
      last0 = v0
      last1 = v1
    }
    if (cap) {
      for (const end of [0, 1]) {
        const center = end ? q : p,
          sz = end ? s : r,
          dir = end ? 1 : -1
        if (sz < 0.0001) continue
        const start = b.pos.length / 3
        for (let j = 0; j < N; j++) {
          const a = ((tau * j) / N) * dir
          const uvx = Math.cos(a),
            uvy = Math.sin(a)
          const pt = center
            .clone()
            .addScaledVector(u, uvx * sz)
            .addScaledVector(v, uvy * sz)
          b.pos.push(pt.x, pt.y, pt.z)
          b.norm.push(dir * axis.x, dir * axis.y, dir * axis.z)
          b.uv.push(0.5 + 0.5 * uvx, 0.5 + 0.5 * uvy)
          b.col.push(R, G, B)
          if (j > 1) b.index.push(start, start + j - 1, start + j)
        }
      }
    }
  }
  cylinder(mat, c, x, y, z, r, h, N = 12, r2 = r) {
    this.rod(mat, c, V(x, y - h * 0.5, z), V(x, y + h * 0.5, z), r, r2, N)
  }
  finish(cast = false, receive = true) {
    const add = (mesh, mat) => {
      mesh.castShadow = cast && !mat.userData.noCast
      mesh.receiveShadow = receive
      mesh.name = mat.name
      this.group.add(mesh)
    }
    for (const [mat, b] of this.surfaces) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(b.norm, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      geo.setAttribute('color', new T.Float32BufferAttribute(b.col, 3))
      geo.setIndex(b.index)
      geo.computeBoundingSphere()
      add(new T.Mesh(geo, mat), mat)
    }
    for (const [mat, b] of this.boxes) {
      const mesh = new T.InstancedMesh(unitBox, mat, b.colors.length / 3)
      mesh.instanceMatrix.array.set(b.matrices)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(b.colors), 3)
      mesh.computeBoundingSphere()
      add(mesh, mat)
    }
    this.surfaces.clear()
    this.boxes.clear()
    return this.group
  }
}
