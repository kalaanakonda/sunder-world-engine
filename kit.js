import * as T from 'three'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
export const pi = Math.PI,
  tau = pi * 2,
  V = (...p) => new T.Vector3(...p),
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  sm = (a, b, x) => {
    x = clamp((x - a) / (b - a))
    return x * x * (3 - 2 * x)
  }
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
const textures = new Map(),
  geos = new Map(),
  loader = new T.TextureLoader()
export function tex(name, u = 1, v = u, srgb = true) {
  const key = name + '_' + u + '_' + v
  if (!textures.has(key)) {
    let m = loader.load('maps/' + name + '.jpg')
    m.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
    m.wrapS = m.wrapT = T.RepeatWrapping
    m.repeat.set(u, v)
    m.anisotropy = 4
    textures.set(key, m)
  }
  return textures.get(key)
}
export const mat = (color, roughness = 0.65, metalness = 0.05, opts = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...opts })
export const metal = (color, rough = 0.59, m = 0.55, u = 1, v = u) =>
  mat(color, rough, m, {
    map: tex('alloy', u, v),
    roughnessMap: tex('alloy-r', u, v, false),
    normalMap: tex('alloy-n', u, v, false),
    normalScale: new T.Vector2(0.32, 0.32),
  })
export const lit = (color, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) })
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  if (parent) parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(g, geo, m, x = 0, y = 0, z = 0) {
  let obj = new T.Mesh(geo, m)
  g.add(obj)
  obj.position.set(x, y, z)
  obj.castShadow = !m.transparent && !m.isMeshBasicMaterial
  obj.receiveShadow = obj.castShadow
  return obj
}
function cache(key, fn) {
  if (!geos.has(key)) geos.set(key, fn())
  return geos.get(key)
}
export function box(g, m, x, y, z, w, h, d, r = 0) {
  let a = mesh(
    g,
    r
      ? cache(['rb', w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r))
      : cache('b', () => new T.BoxGeometry()),
    m,
    x,
    y,
    z,
  )
  if (!r) a.scale.set(w, h, d)
  return a
}
export function cyl(g, m, x, y, z, top, base, h, s = 32, open = false) {
  let k = Math.max(top, base)
  let a = mesh(
    g,
    cache(
      ['c', top / k, base / k, s, open].join(),
      () => new T.CylinderGeometry(top / k, base / k, 1, s, 1, open),
    ),
    m,
    x,
    y,
    z,
  )
  a.scale.set(k, h, k)
  return a
}
export function pipe(g, m, A, B, r, s = 10) {
  let a = V(...A),
    b = V(...B),
    d = b.clone().sub(a),
    o = cyl(g, m, ...a.lerp(b, 0.5).toArray(), r, r, d.length(), s)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
  return o
}
export function ring(g, m, x, y, z, r, b, s = 64) {
  let o = mesh(
    g,
    cache(['r', r, b, s].join(), () => new T.TorusGeometry(r, b, 8, s)),
    m,
    x,
    y,
    z,
  )
  o.rotation.x = pi / 2
  return o
}
export function sphere(g, m, x, y, z, w, h = w, d = w, s = 24) {
  let a = mesh(
    g,
    cache('s' + s, () => new T.SphereGeometry(1, s, s / 2)),
    m,
    x,
    y,
    z,
  )
  a.scale.set(w, h, d)
  return a
}
export function bake(g, cast = true) {
  // Merge rigid subassemblies by material in parent coordinates.
  g.updateWorldMatrix(true, true)
  let inv = g.matrixWorld.clone().invert(),
    by = new Map(),
    keep = []
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent) return
    let m = o.material
    if (!by.has(m)) by.set(m, [])
    by.get(m).push(o)
  })
  for (let [m, list] of by) {
    if (list.length < 2) continue
    let parts = list.map((o) => {
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
      o.removeFromParent()
      return geo
    })
    let a = mesh(g, mergeGeometries(parts), m)
    a.castShadow = cast && !m.isMeshBasicMaterial
    keep.push(a)
  }
  return keep
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const texture = new T.CanvasTexture(c)
  texture.anisotropy = 4
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
export function decal(g, canvas, x, y, z, w, h, bright = false) {
  let m = bright ? new T.MeshBasicMaterial({ map: canvas }) : mat(0xffffff, 0.65, 0.1, { map: canvas })
  return mesh(g, new T.PlaneGeometry(w, h), m, x, y, z)
}
export function glow(g, color, x, y, z, size, intensity = 0.6) {
  let map = cache('radial', () =>
    canvasTex(128, 128, (c) => {
      let grd = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (let [r, a] of [
        [0, 1],
        [0.1, 0.69],
        [0.27, 0.24],
        [0.65, 0.048],
        [1, 0],
      ])
        grd.addColorStop(r, 'rgba(255,255,255,' + a + ')')
      c.fillStyle = grd
      c.fillRect(0, 0, 128, 128)
    }),
  )
  const s = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map,
      opacity: intensity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  g.add(s)
  return s
}
export function instances(g, geo, m, count, fn, cast = false) {
  const a = new T.InstancedMesh(geo, m, count),
    o = new T.Object3D()
  for (let i = 0; i < count; i++) {
    o.position.set(0, 0, 0)
    o.rotation.set(0, 0, 0)
    o.scale.setScalar(1)
    const color = fn(o, i)
    o.updateMatrix()
    a.setMatrixAt(i, o.matrix)
    if (color !== undefined) a.setColorAt(i, new T.Color(color))
  }
  g.add(a)
  a.castShadow = cast
  a.receiveShadow = true
  return a
}
