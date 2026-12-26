import * as T from 'three'
import { V, sm, group, mesh, box, cyl, ring, tau, metal, lit, bake, glow, random } from './kit.js'

// Kite, a twin-boom escort with folding outer planes and recessed thrusters.
export function escort(scene) {
  const root = group(scene)
  const fleck = metal(0x747c7d, 0.32, 0.81),
    hull = metal(0x313741, 0.29, 0.78),
    edge = metal(0xb9bdbe, 0.22, 0.76),
    carbon = metal(0x161d25, 0.59, 0.32),
    white = lit(0xffe1b3, 2.7),
    plasma = lit(0x91cdff, 7),
    red = lit(0xff4521, 3)
  const rand = random(995)
  function plane(parent, material, points, thickness, offset) {
    const b = new T.Shape()
    points.forEach(([x, z], j) => b[j ? 'lineTo' : 'moveTo'](x, z))
    b.closePath()
    const geo = new T.ExtrudeGeometry(b, {
      depth: thickness,
      bevelSegments: 1,
      bevelSize: thickness * 0.19,
      bevelThickness: thickness * 0.21,
    })
    geo.rotateX(Math.PI * 0.5)
    return mesh(parent, geo, material, 0, offset, 0)
  }
  plane(
    root,
    hull,
    [
      [0, -8.4],
      [2.4, -2.2],
      [1.72, 3.7],
      [0, 5.28],
      [-1.72, 3.7],
      [-2.4, -2.2],
    ],
    1.41,
    0.7,
  )
  plane(
    root,
    carbon,
    [
      [0, -6.6],
      [1.14, -2.86],
      [0.82, 0.91],
      [0, 2.16],
      [-0.82, 0.91],
      [-1.14, -2.86],
    ],
    0.87,
    1.32,
  )
  for (let side of [-1, 1]) {
    const a = group(root)
    a.scale.x = side
    plane(
      a,
      fleck,
      [
        [0.21, -5.85],
        [4.53, -1.28],
        [12.86, 5.06],
        [3.84, 2.29],
        [1.09, 2.86],
      ],
      0.37,
      0.14,
    )
    plane(
      a,
      hull,
      [
        [1.81, -2.12],
        [5.41, -0.29],
        [16.27, 7.13],
        [5.61, 3.24],
        [1.8, 1.27],
      ],
      0.23,
      0.39,
    )
    plane(
      a,
      edge,
      [
        [2.12, -3.68],
        [4.08, -1.91],
        [12.52, 4.85],
        [11.06, 4.01],
      ],
      0.065,
      0.47,
    )
    plane(
      a,
      carbon,
      [
        [4.24, 1.05],
        [8.48, 2.69],
        [11.07, 5.19],
        [7.19, 3.91],
      ],
      0.18,
      0.416,
    )
    box(a, red, 15.85, 0.29, 6.86, 0.22, 0.095, 0.128)
    box(a, hull, 3.24, 0, 1.25, 1.38, 1.49, 7.79, 0.27)
    box(a, carbon, 3.24, 0.35, 1.12, 1.58, 0.53, 6.16, 0.066)
    box(a, fleck, 3.24, 0.5, 0.9, 1.03, 0.72, 5.97, 0.13)
    for (let i = 0; i < 13; i++)
      box(a, i % 4 === 1 ? edge : carbon, 3.24, 0.84, -1.72 + i * 0.41, 1.1, 0.132, 0.153)
    for (let i = 0; i < 32; i++) {
      box(
        a,
        rand() > 0.7 ? fleck : carbon,
        1.4 + rand() * 1.34,
        0.47 + rand() * 0.27,
        rand() * 4.52 - 2.16,
        0.3 * rand() + 0.07,
        0.3 + rand() * 0.26,
        0.5 * rand() + 0.18,
      )
    }
    const fin = group(a, 3.35, 0.74, 2.03)
    fin.rotation.z = 1.28
    plane(
      fin,
      hull,
      [
        [0, -1.68],
        [3.85, 3.67],
        [3.68, 4.51],
        [0, 1.9],
      ],
      0.17,
      0.12,
    )
    plane(
      fin,
      edge,
      [
        [0, -1.76],
        [3.81, 3.6],
        [3.39, 3.17],
        [0, -1.49],
      ],
      0.21,
      0.14,
    )
    box(fin, white, 3.72, 0.06, 4.02, 0.068, 0.097, 0.36)
    for (let x of [1.04, 3.25]) {
      const y = x === 1.04 ? -0.26 : 0,
        z = x === 1.04 ? 4.37 : 5.71,
        k = x === 1.04 ? 0.57 : 0.8
      const turbine = group(a, x, y, z)
      turbine.rotation.x = Math.PI * 0.5
      cyl(turbine, carbon, 0, -0.67, 0, 0.91 * k, 1.03 * k, 1.55, 24)
      for (let j = 0; j < 4; j++)
        ring(turbine, j === 3 ? edge : fleck, 0, -0.64 + j * 0.26, 0, k * (1 - 0.037 * j), 0.056, 26)
      cyl(turbine, plasma, 0, 0.13, 0, 0.64 * k, 0.57 * k, 0.075, 30)
      for (let j = 0; j < 12; j++) {
        const nozzle = group(turbine)
        nozzle.rotation.y = (j * tau) / 12
        box(nozzle, fleck, 0, -0.091, k * 0.825, 0.27, 0.74, 0.12)
      }
      glow(root, 0x619dff, side * x, y, z + 0.39, 3.62, 0.54)
    }
    for (let j = 0; j < 4; j++) box(a, white, 0.69, 0.14, 4.21 + j * 0.083, 0.42, 0.047, 0.022)
  }
  // Bake the two mirrored halves separately to retain their outward normals.
  for (const obj of root.children) if (obj.isGroup) bake(obj, false)
  return (phase, age, camera) => {
    root.visible = phase === 'space' || (phase === 'lift' && age > 17)
    if (!root.visible) return
    const t = phase === 'lift' ? age - 24 : age
    const away = sm(12, 23, t),
      arrival = 1 - sm(-6, 1, t)
    const dist = 55 + 19 * Math.cos(t * 0.454) + 151 * away
    const yaw = 0.32 * (1 - sm(0, 0.94, t / 26))
    const lateral = 0.44 + 0.082 * Math.cos(t * 0.91) + arrival * 0.98 - away * 2.62
    const rise = yaw - 0.055 + 0.069 * Math.cos(t * 0.63) + away * 0.46
    root.position.copy(camera.position).add(V(lateral * dist, rise * dist, -dist))
    root.rotation.set(
      yaw + 0.07 * Math.cos(t * 0.48),
      -0.13 + 0.25 * Math.sin(t * 0.52) + away * 0.8,
      0.43 * Math.sin(t * 0.49) + away * 0.96,
      'YXZ',
    )
    root.scale.setScalar(0.85)
  }
}
