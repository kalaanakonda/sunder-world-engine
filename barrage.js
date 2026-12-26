import * as T from 'three'
import { random, V, tau, sm, mix, clamp, mat, tex } from './kit.js'

import { airframes, vapor } from './ordnance.js'

// The four near passes share their path with collision detection. The far fleet
// is confined to the high skyline, launch corridor and orbital transfer.
const salvos = [
  [1.95, 1, 14, 18, 1.02, 2.18],
  [4, -1, 15, 5, 1.06, 2.95],
  [7.12, 1, 17, -32, 1.13, 3.07],
  [9.64, -1, 12, -41, 0.94, 2.68],
]
const flightPath = (a, m, b, k, out) =>
  out
    .copy(a)
    .multiplyScalar((1 - k) ** 2)
    .addScaledVector(m, 2 * k * (1 - k))
    .addScaledVector(b, k * k)
const frontages = [
  [
    [-46.5, -13.5],
    [-6.5, 24.5],
  ],
  [
    [-40.5, -9.5],
    [-5, 23],
  ],
]
function nearPasses() {
  return salvos.map(([arrival, side, height, z, power, duration], i) => {
    const start = V(-side * (4 + i), 154 + i * 13, -284)
    const guide = V(-side * 21, height + 14, z - 17)
    const wall = V(side * 18.4, height, z)
    // Extend through the wall to leave a true swept segment on a long frame.
    const k = 1.16
    const end = flightPath(start, guide, wall, k, V())
    const mid = start.clone().lerp(guide, k)
    return {
      start,
      mid,
      end,
      duration: duration * k,
      launch: arrival - duration,
      side,
      power,
      previous: 0,
      hit: Infinity,
    }
  })
}
function intersect(path, now) {
  const { start, mid, end, previous, side } = path
  const p = flightPath(start, mid, end, now, V())
  if (side * p.x < 18.4) return
  // Monotone terminal arc. Bisect the leading point over the swept interval,
  // then reject a crossing through the cross street or above the podium.
  let a = previous,
    b = now
  for (let j = 0; j < 17; j++) {
    const k = (a + b) * 0.5
    if (side * flightPath(start, mid, end, k, p).x >= 18.4) b = k
    else a = k
  }
  flightPath(start, mid, end, b, p)
  if (p.y < 6.37 || p.y > 42 || !frontages[+(side > 0)].some(([min, max]) => p.z >= min && p.z <= max)) return
  path.hit = b
  return p
}
export function barrage(scene) {
  const rng = random(1729),
    count = 66
  const models = airframes(scene, count + 8),
    wake = vapor(scene, count + 8)
  let passes = nearPasses()
  const point = V(),
    dir = V(),
    tmp = V(),
    origin = V(),
    end = V(),
    mid = V()
  function draw(a, m, b, k, w, span, duration, inbound, seed, stop = Infinity) {
    if (k < 0 || k > 1 + span || w < 0.002) return
    if (k <= 1 && k < stop) {
      flightPath(a, m, b, k, point)
      dir.subVectors(m, a).lerp(tmp.subVectors(b, m), k).normalize()
      const size = w * sm(0, 0.055, k)
      models.place(point, dir, size, seed * 6.28 + k * 0.7, inbound, cameraRef)
    }
    wake.put(a, b, m, k, span, w, duration, stop)
  }
  let cameraRef
  const traces = Array.from({ length: count }, (_, i) => ({
    seed: rng(),
    side: i % 2 ? 1 : -1,
    offset: rng() - 0.5,
    h: rng(),
    range: rng(),
    arc: rng() - 0.5,
    duration: 3.6 + rng() * 4.3,
    inbound: i % 5 < 3,
  }))
  const shards = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    mat(0x6c4738, 0.79, 0.23, { map: tex('basalt'), emissive: 0x661c08, fog: false }),
    660,
  )
  shards.frustumCulled = false
  scene.add(shards)
  const bits = Array.from({ length: 660 }, () => {
    let a = rng() * tau,
      f = 0.12 + 1.13 * rng(),
      size = 0.07 + 1.75 * rng() ** 5
    return { x: Math.sin(a) * f, y: Math.cos(a) * f, z: rng() * 1.67 - 0.64, size, spin: rng() * 9 }
  })
  const tr = new T.Object3D(),
    forward = V(0, -0.703279, -0.710914),
    up = V(0, 0.710914, -0.703279)
  const update = (t, phase, age, camera) => {
    shards.visible = phase === 'end' && age > 4.14 && age < 17.94
    if (shards.visible) {
      const a = age - 4.14,
        fall = sm(11.8, 17.94, age),
        shrink = 1 - fall
      shards.material.emissiveIntensity = 1.8 * Math.exp(-a * 0.66) + fall * 0.63
      bits.forEach((b, i) => {
        const r = (238 + 865 * (1 - Math.exp(-a * 0.35))) * shrink,
          s = b.size * 4 * sm(0.13, 1.3, a) * shrink
        tr.position
          .copy(forward)
          .multiplyScalar(805 - r * b.z * 0.66)
          .addScaledVector(up, r * b.y)
        tr.position.x += r * b.x
        tr.position.applyAxisAngle(forward, fall * 1.8 * (0.5 + 0.07 * b.spin)).add(camera.position)
        tr.rotation.set(a * b.spin, b.spin * 2, a + 0.3)
        tr.scale.set(s * 1.7, s, s * 0.47)
        tr.updateMatrix()
        shards.setMatrixAt(i, tr.matrix)
      })
      shards.instanceMatrix.needsUpdate = true
    }
    const street = phase === 'street' || phase === 'brief',
      lift = phase === 'lift',
      space = phase === 'space',
      entry = phase === 'entry'
    cameraRef = camera
    models.begin()
    wake.begin(t, street ? 0 : space ? 1 : lift ? sm(10, 23, age) : 1 - sm(0, 12, age))
    if (phase === 'street' && age >= 0) {
      for (const [i, p] of passes.entries()) {
        const k = (age - p.launch) / p.duration
        draw(p.start, p.mid, p.end, k, 1.14, 0.58, p.duration, true, i * 0.23, p.hit)
      }
    }
    if (street || lift || space || (entry && age < 12))
      for (let i = 0; i < count; i++) {
        const { seed, side, offset, h, range, arc, duration, inbound } = traces[i]
        let k = (t / duration + seed) % 1.46,
          w,
          span
        if (street) {
          if (i >= 19) break
          origin.set(offset * 94, 126 + h * 92, -305 - range * 115)
          end.set(side * (31 + range * 81), 51 + range * 128, 125 + h * 309)
          mid
            .copy(origin)
            .lerp(end, 0.49)
            .add(tmp.set(arc * 67, -53 + range * 13, 0))
          w = 0.74 + seed * 0.64
          span = 0.22
        } else if (lift && age < 12.7) {
          if (i >= 38) break
          origin.set(offset * 690, 740 + h * 670, -814)
          end.set(side * (68 + 362 * seed), -10, range * 834 - 49)
          mid
            .copy(origin)
            .lerp(end, 0.53)
            .add(tmp.set(arc * 309, 151, 45))
          w = (1.68 + seed * 1.34) * (1 - sm(10.8, 12.7, age))
          span = 0.18
        } else {
          const p = space ? age / 26 : entry ? 1 : 0,
            angle = 0.345 - 1.75 * sm(0.21, 1, p)
          const rad = 560 + 1920 * range
          origin
            .set(offset * (0.42 + p), Math.sin(angle) + arc * (0.28 + p * 0.5), -Math.cos(angle))
            .multiplyScalar(rad)
          end.set(side * (0.04 + h * 0.65), -0.45 + seed * 0.7, 0.56 + seed * 0.44).multiplyScalar(rad * 0.51)
          mid
            .copy(origin)
            .lerp(end, 0.68)
            .addScaledVector(tmp.set(side * (0.035 + 0.2 * seed), 0.14 + arc * 0.43, -0.13), rad)
          origin.add(camera.position)
          end.add(camera.position)
          mid.add(camera.position)
          w = rad * (0.00116 + seed * 0.0011) * (lift ? sm(12.7, 15, age) : entry ? 1 - sm(0, 11, age) : 1)
          span = 0.136
        }
        draw(inbound ? origin : end, mid, inbound ? end : origin, k, w, span, duration, inbound, seed)
      }
    // Close silhouettes cross the forward glazing during launch and transfer.
    if (space || lift) {
      const beats = space ? [1, 9.4, 14.35, 19.73] : [7.55, 16.4]
      for (let i = 0; i < beats.length; i++) {
        const k = 0.5 + (age - beats[i]) / 2.7
        if (k < 0 || k > 1.3) continue
        const side = i % 2 ? 1 : -1
        const z = lift && i === 0 ? 1 : -1,
          y = lift && i === 0 ? -0.21 : lift ? 0.31 : 0.32 * (1 - sm(0, 0.94, age / 26))
        origin.set(-side * 194, y * 90 + 66, z * 132)
        end.set(side * 164, y * 40 - 37, -z * 27)
        mid.set(side * 21, y * 24 - 6, z * 28)
        for (let a of [origin, mid, end]) a.add(camera.position)
        draw(origin, mid, end, k, 1.22, 0.16, 2.7, true, i * 0.18)
      }
    }
    models.end()
    wake.end()
  }
  update.reset = () => {
    passes = nearPasses()
  }
  update.advance = (age, impact, swoop) => {
    for (const p of passes) {
      if (Number.isFinite(p.hit)) continue
      const k = clamp((age - p.launch) / p.duration)
      if (k <= p.previous) continue
      if (p.previous < 0.59 && k >= 0.59) swoop(p.side, p.power)
      const contact = intersect(p, k)
      if (contact) impact(contact, p.power)
      p.previous = k
    }
  }
  return update
}
