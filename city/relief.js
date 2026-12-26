import { V, random, tint } from './build.js'
import * as T from 'three'

const iron = 0x393d41,
  steel = 0x63717b,
  brass = 0xa48654,
  obsidian = 0x20272b,
  pearl = 0xbcbcb1
const amber = tint(0xff993c, 3.82),
  cold = tint(0x8ddcff, 4.7),
  alarm = tint(0xff3618, 7)
const uv = (x, y, w, h) => [(x + 3) / 2048, 1 - (y + h - 3) / 2048, (x + w - 3) / 2048, 1 - (y + 3) / 2048]
const sign = (i) => uv(1024 + i * 256, 0, 256, 1024)
const panel = (i) => uv(512 * i, 1280, 512, 256)
const arrow = (i) => uv(512 * i, 1024, 512, 256)
const stencil = (i) => uv(512 * i, 1536, 512, 512)
const hits = [
  [-1, 15, 5],
  [-1, 28.7, -27],
  [-1, 12, -41],
  [1, 23.8, 2],
  [1, 17, -32],
  [1, 14, 18],
]
function broken(s, y, z) {
  return hits.some(([side, h, u]) => side === s && (y - h) ** 2 + (z - u) ** 2 < 31)
}

// Trim is dimensioned against the aperture grid, so mullions and cast iron
// details remain aligned to each bay even across dissimilar building widths.
export function relief(b, m, x, z, w, d, s, style, count, id, lamps) {
  if (z > 60 || z < -80) return
  const R = random(6317 + id * 1541)
  const wall = x - (s * w) / 2,
    angle = (-s * Math.PI) / 2
  const front = (depth) => wall - s * depth
  const lum = (y, u, c, r = 1) => lamps.add(front(0.64), y, u, c, r)
  const strip = (mat, c, t, y, u, depth, h, l) => b.box(mat, c, front(t), y, u, depth, h, l)
  const face = (mat, c, t, y, u, w, h, tex) => b.face(mat, c, front(t), y, u, w, h, angle, tex)
  const n = Math.round(d / 2.18),
    pitch = d / n,
    floors = Math.min(12, count)
  const channel = style === 0 ? 0x30404b : style === 1 ? 0x443831 : 0x605646
  for (let j = 0; j < n; j++) {
    const u = z + (j + 0.5 - n * 0.5) * pitch
    for (let i = 0; i < floors; i++) {
      const y = 6.37 + i * 3.56
      if (broken(s, y + 1, u)) continue
      if (style === 1) {
        // Soldier-course lintel, keystone and stepped bluestone drip ledge.
        strip(m.hard, 0x87766a, 0.119, y + 0.72, u, 0.32, 0.16, 1.67)
        strip(m.simple, 0x443833, 0.047, y + 0.56, u, 0.144, 0.126, 1.51)
        strip(m.simple, tint(0x946046, R(0.77, 1.2)), 0.042, y + 3.16, u, 0.188, 0.23, 1.58)
        strip(m.hard, 0xbc9b73, 0.12, y + 3.194, u, 0.24, 0.364, 0.238)
        if (R() < 0.19) {
          strip(m.metal, iron, 0.33, y + 0.99, u, 0.65, 0.44, 0.86)
          strip(m.hard, 0xb3b3a6, 0.41, y + 1.218, u, 0.57, 0.045, 0.94)
          face(m.architectural, 0xffffff, 0.659, y + 0.99, u, 0.837, 0.429, panel(2))
          for (const side of [-1, 1])
            b.beam(
              m.metal,
              iron,
              V(front(0.1), y + 0.35, u + side * 0.34),
              V(front(0.58), y + 0.77, u + side * 0.34),
              0.049,
            )
        }
      } else if (style === 2) {
        strip(m.metal, channel, 0.096, y + 0.427, u, 0.224, 0.74, 1.35)
        face(m.architectural, tint(0xffdfa7, R(0.84, 1.46)), 0.217, y + 0.452, u, 1.29, 0.668, panel(0))
        strip(m.hard, 0xb9a683, 0.147, y + 0.85, u, 0.37, 0.119, 1.46)
        strip(m.metal, brass, 0.147, y + 0.074, u, 0.34, 0.094, 1.49)
        if (j % 3 === 0 && i % 3 === 0) strip(m.light, amber, 0.231, y + 0.789, u, 0.049, 0.036, 0.9)
      } else {
        strip(m.metal, steel, 0.205, y + 0.55, u, 0.513, 0.093, pitch * 0.954)
        face(m.architectural, 0x8e9da9, 0.041, y + 0.278, u, pitch * 0.9, 0.394, panel(1))
        if ((i + j) % 3 === 0) strip(m.light, cold, 0.471, y + 0.56, u, 0.031, 0.044, 1.05)
        if (i % 4 === 0) {
          strip(m.metal, channel, 0.542, y + 0.473, u, 0.942, 0.1, pitch)
          strip(m.simple, steel, 0.979, y + 0.524, u, 0.1, 0.201, pitch)
        }
      }
    }
    if (style === 2 && j % 3 === 0) {
      const u0 = u - 0.5 * pitch
      for (const sign of [-1, 1])
        strip(m.metal, brass, 0.423, 6.39 + floors * 1.78, u0 + sign * 0.116, 0.095, 3.56 * floors, 0.056)
      for (let i = 0; i < floors; i += 3) {
        const y = 6.49 + i * 3.56
        strip(m.metal, channel, 0.393, y + 0.85, u0, 0.389, 1.5, 0.518)
        for (let k = -2; k <= 2; k++)
          strip(m.metal, brass, 0.612, y + 0.93, u0 + 0.095 * k, 0.071, 1.76 - 0.36 * Math.abs(k), 0.062)
        if (!broken(s, y + 1, u0)) {
          strip(m.light, amber, 0.663, y + 0.91, u0, 0.053, 1.23, 0.062)
          lum(y + 1.47, u0, amber, 0.77)
        }
      }
    }
  }
  // Layered cornice, cable trays and bracket lights over the commercial floors.
  for (const [y, t, h, c] of [
    [5.99, 0.36, 0.18, obsidian],
    [6.23, 0.61, 0.19, channel],
    [6.54, 0.64, 0.11, steel],
    [6.75, 0.31, 0.17, channel],
  ]) {
    strip(m.metal, c, t * 0.5, y, z, t, h, d + 0.37)
  }
  for (let j = 0; j < n; j++) {
    const u = z + (j + 0.5 - n * 0.5) * pitch
    for (let k = -2; k <= 2; k++) strip(m.simple, channel, 0.376, 6.04, u + k * 0.322, 0.311, 0.327, 0.187)
    if (j % 2 === 0) {
      strip(m.hard, obsidian, 0.495, 6.41, u, 0.54, 0.273, 0.68)
      strip(m.light, style === 2 ? amber : cold, 0.785, 6.4, u, 0.068, 0.123, 0.46)
      lamps.add(front(0.81), 6.4, u, style === 2 ? amber : cold, 0.84)
    }
  }
  for (const end of [-1, 1]) {
    const u = z + end * (d * 0.5 - 0.46)
    for (let j = 0; j < 3; j++) {
      const y = 5.97 + j * 0.18
      b.box(m.hard, j === 1 ? iron : channel, x, y, z + end * d * 0.5, w + 0.81, 0.169, 0.53 + j * 0.21)
    }
    // Bundled services and metal collars at the blind party wall.
    for (let k = 0; k < 3; k++) {
      const t = 0.42 + k * 0.153
      b.cylinder(
        m.metal,
        k === 1 ? 0x82604b : steel,
        front(t),
        6.3 + 1.78 * floors,
        u,
        0.096 - k * 0.01,
        floors * 3.56,
        7,
      )
    }
    for (let j = 0; j < floors; j++) {
      const y = 6.56 + j * 3.56
      strip(m.metal, iron, 0.507, y, u, 0.823, 0.16, 0.232)
      if (j % 2 === 0) {
        strip(m.light, cold, 0.932, y, u, 0.095, 0.073, 0.182)
        lamps.add(front(1), y, u, cold, 1.58)
      }
    }
  }
  // Period signs sit at right angles to the storefront, clear of missile sites.
  const spec = { 4: [0, 21.65, 18.35], 5: [2, 9.64, 12.9], 6: [3, -15, 10.64], 7: [1, -15.2, 16.17] }[id]
  if (spec) {
    const [index, u, y] = spec
    const t = style === 1 ? 3.03 : 2.4
    const H = 8.4
    strip(m.metal, iron, t, y, u, 2.23, H + 0.21, 0.41)
    for (const q of [-1, 1]) {
      const h = y + q * (H * 0.5 - 0.264)
      strip(m.metal, iron, t * 0.5, h, u, t, 0.18, 0.21)
      b.beam(m.metal, iron, V(front(0.34), h + q * 1.21, u), V(front(t), h, u), 0.104)
      b.face(
        m.neon,
        tint(0xffffff, 1.61),
        front(t),
        y,
        u + q * 0.221,
        2.05,
        H,
        q === 1 ? 0 : Math.PI,
        sign(index),
      )
      strip(m.metal, brass, t + q * 1.1, y, u, 0.119, H + 0.08, 0.493)
    }
    for (let k = 0; k <= 21; k++) {
      const h = y + (k / 21 - 0.5) * 8.09
      strip(m.light, index === 0 ? amber : cold, t + 1.168, h, u, 0.117, 0.142, 0.121)
      if (k % 4 === 0) lamps.add(front(t + 1.21), h, u, index === 0 ? amber : cold, 0.75)
    }
  }
}

// A single point pass gives the subpixel warning lights an optical halo.
// Beacon positions are static; flash offsets and distance falloff run on GPU.
export function lightField(group) {
  const pos = [],
    col = [],
    flags = [],
    time = { value: 0 }
  return {
    add(x, y, z, c, size = 1, frequency = 0) {
      pos.push(x, y, z)
      col.push(c.r, c.g, c.b)
      flags.push(size, frequency)
    },
    finish() {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('flare', new T.Float32BufferAttribute(col, 3))
      geo.setAttribute('settings', new T.Float32BufferAttribute(flags, 2))
      const mat = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { elapsed: time },
        vertexShader: `
      uniform float elapsed;
      attribute vec3 flare;
      attribute vec2 settings;
      varying vec3 colorGlow;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float d=length(p.xyz);
        float blink=settings.y==0.?1.:.18+1.24*pow(max(0.,sin(elapsed*settings.y+position.z)),6.);
        colorGlow=flare*blink*(1.-smoothstep(215.,570.,d));
        gl_PointSize=clamp(845.*settings.x/max(6.,-p.z),2.,109.);
        gl_Position=projectionMatrix*p;
      }`,
        fragmentShader: `
      varying vec3 colorGlow;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=length(q);
        float light=.077*exp(-4.7*r)+.27*exp(-14.*r)+.92*exp(-49.*r);
        light+=.024*exp(-3.21*abs(q.x)-48.*abs(q.y));
        gl_FragColor=vec4(colorGlow*light,(1.-smoothstep(.4,1.,r)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      })
      const mesh = new T.Points(geo, mat)
      mesh.name = 'Aviation obstruction lights • lens scatter'
      group.add(mesh)
      return (t, y) => {
        time.value = t
        mesh.visible = y < 602
      }
    },
  }
}

// Shore-side condensers, service towers, ladders and pipe racks.
export function foundry(b, m, lights) {
  const R = random(92441)
  function point(x, y, z, c, size = 2, flash = 0) {
    b.box(m.light, c, x, y, z, size * 0.088, size * 0.135, size * 0.088)
    lights.add(x, y, z + 0.096 * size, c, size, flash)
  }
  function tower(x, z, y, h, w, crane) {
    const edge = w * 0.5
    const levels = Math.round(h / 4.8)
    const span = h / levels
    const paint = R() < 0.5 ? 0x4a4b4c : 0x403834
    for (const a of [-1, 1])
      for (const b0 of [-1, 1]) {
        b.box(m.simple, paint, x + a * edge, y + h * 0.5, z + b0 * edge, 0.294, h, 0.294)
      }
    for (let k = 0; k < levels; k++) {
      const lo = y + k * span
      const u = k % 2 ? -edge : edge
      for (const j of [-1, 1]) {
        b.beam(m.simple, steel, V(x + u, lo, z + j * edge), V(x - u, lo + span, z + j * edge), 0.177)
        b.beam(m.simple, paint, V(x + j * edge, lo, z + u), V(x + j * edge, lo + span, z - u), 0.163)
      }
      b.box(m.simple, iron, x, lo, z, w + 0.47, 0.156, w + 0.47)
      if (k % 3 === 1) {
        b.box(m.simple, paint, x, lo, z, w + 1.15, 0.245, w + 1.21)
        point(x + u, lo + 0.37, z + edge + 0.54, k % 2 ? cold : amber, 3.21)
        for (let l = 0; l < 2; l++)
          b.box(m.simple, steel, x, lo + 0.76 + l * 0.37, z + edge + 0.53, w + 1.15, 0.083, 0.084)
      }
    }
    b.cylinder(m.simple, steel, x, y + h * 0.38, z, w * 0.27, h * 0.76, 10, w * 0.224)
    b.box(m.simple, iron, x, y + h, z, w + 0.77, 0.37, w + 0.77)
    b.cylinder(m.simple, paint, x, y + h + 2.4, z, 0.169, 4.8, 7)
    point(x, y + h + 4.91, z, alarm, 6.9, R(3.2, 4.85))
    if (!crane) return
    const start = y + h * 0.74
    const sign = Math.sign(x)
    const bar = (i) => V(x + sign * i * 3, start + i * 0.62, z + 1.3 * i)
    const top = (i) => bar(i).add(V(0, 1.87, 0))
    for (let i = 0; i < 11; i++) {
      b.beam(m.simple, paint, bar(i), bar(i + 1), 0.32)
      b.beam(m.simple, iron, top(i), top(i + 1), 0.22)
      b.beam(m.simple, paint, i % 2 ? top(i) : bar(i), i % 2 ? bar(i + 1) : top(i + 1), 0.16)
    }
    b.beam(m.simple, iron, top(10), V(x, y + h, z), 0.089)
    const tip = top(11)
    point(tip.x, tip.y, tip.z, cold, 5.4)
    const hook = bar(11)
    b.box(m.simple, iron, hook.x, hook.y - 4, hook.z, 0.081, 8, 0.081)
    b.box(m.simple, brass, hook.x, hook.y - 8, hook.z, 0.7, 0.82, 0.5)
  }
  function stack(x, z, r, h) {
    b.cylinder(m.simple, 0x494a4a, x, h * 0.5, z, r, h, 12, r * 0.73)
    for (let i = 1; i < 6; i++) {
      b.cylinder(
        m.simple,
        i > 3 ? 0x91422a : iron,
        x,
        h * (0.14 + i * 0.142),
        z,
        r * (1.07 - i * 0.042),
        0.52,
        12,
      )
    }
    b.cylinder(m.simple, iron, x, h, z, r * 0.89, 0.53, 12)
    point(x, h + 0.58, z, alarm, 4.4, 3.56)
  }
  for (const s of [-1, 1]) {
    // Keep the launch cylinder clear. A narrow silhouette on either side of
    // the rocket carries the industrial district through the establishing shot.
    tower(s * 14.2, -88, 0, s > 0 ? 38 : 32, 3.81, false)
    tower(s * 20.5, -111, 0, s > 0 ? 48 : 54, 4.75, false)
    tower(s * 30, -171, 0, s > 0 ? 62 : 77, 7.2, true)
    tower(s * 72, -109, 0, s > 0 ? 122 : 91, 10.21, true)
    for (let i = 0; i < 8; i++) {
      const x = s * R(14.5, 25.7),
        z = -124 - i * 4.9
      stack(x, z, R(0.51, 1.49), R(18, 48))
    }
    for (let i = 0; i < 10; i++) {
      const x = s * R(54, 88),
        z = R(-165, -67)
      stack(x, z, R(1.1, 2.41), R(31, 118))
    }
    for (let k = 0; k < 2; k++) {
      const x = s * (13.5 + k * 9.5)
      for (let j = 0; j < 4; j++) {
        const ax = x + s * j * 0.65,
          y = 6 + j * 0.83
        b.rod(m.metal, j === 2 ? 0x9b6542 : steel, V(ax, y, -80), V(ax, y, -164), 0.293, 0.293, 8)
        for (let i = 0; i < 13; i++) {
          const z = -81 - i * 6.43
          b.rod(m.simple, iron, V(ax, y, z), V(ax, y, z - 0.21), 0.365, 0.365, 8)
        }
      }
      for (let j = 0; j < 7; j++) {
        const z = -81 - j * 12.86
        b.box(m.simple, iron, x, 4.7, z, 0.37, 9.4, 0.43)
        b.box(m.simple, iron, x + s * 1.14, 5.47, z, 4.82, 0.47, 0.51)
        point(x, 9.66, z, j % 2 ? cold : amber, 2.74)
      }
    }
  }
}

// Accessible crossing pads, removable trench covers, weathered route markings
// and junction boxes. Their geometry is culled with the other paving details.
export function routeDetails(b, m) {
  const R = random(83161)
  const nickel = 0x898a7f,
    graphite = 0x303637
  for (const s of [-1, 1]) {
    for (const z of [29, -9, -46]) {
      for (let j = 0; j < 3; j++) {
        const u = z + j - 1
        b.deck(m.architectural, 0xcfa878, 5.49 * s, 0.024, u, 0.642, 0.968, panel(3), Math.PI * 0.5)
        b.deck(m.stencil, 0xe6b758, 4.77 * s, 0.027, u, 0.68, 0.94, stencil(2))
      }
    }
    for (let i = 0; i < 15; i++) {
      const z = 40.58 - i * 6.2 + s * 1.6
      const x = s * 1.917
      if (i % 3 === 1) continue
      b.deck(m.metal, graphite, x, 0.013, z, 0.415, 0.887)
      b.deck(m.architectural, 0xaca58c, x, 0.019, z, 0.37, 0.824, panel(1), Math.PI * 0.5)
      for (const j of [-1, 1]) {
        b.deck(m.metal, nickel, x + j * 0.191, 0.023, z, 0.022, 0.859)
        for (const k of [-1, 1]) {
          b.cylinder(m.metal, steel, x + j * 0.159, 0.028, z + k * 0.382, 0.023, 0.009, 6)
          b.deck(m.metal, obsidian, x + j * 0.159, 0.034, z + k * 0.382, 0.022, 0.011)
        }
      }
    }
    // Low-profile cabinet, vent, gasket, hinged side door, key latch and lamps.
    for (const z of [36.2, 10.5, -15.1, -40.7]) {
      const x = 5.573 * s
      const u = z + (s > 0 ? -1.14 : 1.58)
      b.deck(m.ao, 0xffffff, x, 0.016, u, 0.99, 1.53)
      b.box(m.metal, iron, x, 0.42, u, 0.391, 0.84, 0.729)
      b.box(m.hard, steel, x, 0.89, u, 0.43, 0.099, 0.758)
      b.box(m.metal, nickel, x, 0.94, u, 0.45, 0.021, 0.789)
      b.box(m.metal, obsidian, x - 0.203 * s, 0.467, u, 0.037, 0.719, 0.646)
      b.box(m.hard, steel, x - 0.221 * s, 0.467, u, 0.018, 0.712, 0.61)
      b.face(m.architectural, 0xe0dfd1, x - 0.237 * s, 0.318, u, 0.52, 0.243, -s * Math.PI * 0.5, panel(1))
      b.face(m.architectural, 0xffffff, x - 0.237 * s, 0.641, u, 0.43, 0.211, -s * Math.PI * 0.5, arrow(2))
      for (let j = 0; j < 3; j++)
        b.box(m.metal, nickel, x - 0.23 * s, 0.201 + j * 0.261, u - 0.288, 0.038, 0.077, 0.039)
      b.box(m.light, cold, x, 0.775, u + 0.368, 0.177, 0.032, 0.016)
    }
    for (const z of [31.5, 13.8, -12.6, -43]) {
      const x = s * 16.761
      const u = z + R(-0.41, 0.28)
      b.box(m.metal, iron, x, 1.838, u, 0.102, 3.67, 0.096)
      b.box(m.hard, graphite, x, 3.472, u, 2.32, 1.21, 0.12)
      b.face(m.neon, tint(0xffffff, 1.24), x, 3.472, u + 0.071, 2.22, 1.116, 0, arrow(s > 0 ? 0 : 3))
      b.box(m.light, cold, x, 4.114, u + 0.052, 2.291, 0.061, 0.083)
    }
    // Sampled aggregate and skids at the curb. Larger scuffs appear only at
    // intersections where the evacuation flow crosses the parked traffic.
    for (let j = 0; j < 19; j++) {
      const u = R(-53, 42),
        x = s * R(1.27, 5.71)
      const r = R(0.26, 1.45)
      b.deck(m.stencil, 0x453930, x, 0.012, u, r, r * 1.35, stencil(3), R(-2, 2))
    }
  }
  for (const [z, i] of [
    [39.3, 0],
    [26.1, 1],
    [7.26, 0],
    [-12.2, 1],
    [-33, 0],
    [-50, 1],
  ]) {
    b.deck(
      m.stencil,
      i === 0 ? 0xead49e : 0xc79945,
      0,
      0.014,
      z,
      i === 0 ? 1.61 : 0.639,
      i === 0 ? 1.67 : 0.875,
      stencil(i),
    )
  }
}
