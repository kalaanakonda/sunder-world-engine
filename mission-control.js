import * as T from 'three'
import {
  V,
  pi,
  tau,
  sm,
  random,
  mat,
  metal,
  lit,
  group,
  mesh,
  box,
  cyl,
  pipe,
  ring,
  sphere,
  bake,
  canvasTex,
  decal,
  glow,
  instances,
} from './kit.js'
const rand = random(328)
const signs = ['GUIDANCE', 'PROPULSION', 'RECOVERY', 'COMMS', 'AVIONICS', 'NAVIGATION']
function print(s, primary = '#f6e4c8', bg = '#202933') {
  return canvasTex(1024, 128, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#a5aba6'
    c.lineWidth = 2
    c.fillStyle = primary
    c.font = 'bold 63px monospace'
    c.textAlign = 'center'
    c.fillText(s, 512, 84)
    c.fillStyle = '#f8843b'
    c.fillRect(6, 6, 12, 116)
    c.fillRect(1006, 6, 12, 116)
  })
}
function display(kind) {
  return canvasTex(960, 544, (c, w, h) => {
    let orange = '#ff873f',
      cyan = '#78d6e8',
      ink = '#bcd9e1'
    c.fillStyle = '#061921'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1c3742'
    c.fillRect(0, 0, w, 49)
    c.font = 'bold 26px monospace'
    c.fillStyle = ink
    c.fillText('M  /  01      ' + signs[kind], 26, 32)
    c.fillStyle = orange
    c.fillText('LIVE    06:12', 717, 32)
    c.strokeStyle = '#254352'
    c.lineWidth = 1
    for (let i = 0; i <= 20; i++) {
      c.beginPath()
      c.moveTo(19 + i * 30, 65)
      c.lineTo(19 + i * 30, 509)
      c.stroke()
      c.beginPath()
      c.moveTo(19, 65 + i * 22)
      c.lineTo(620, 65 + i * 22)
      c.stroke()
    }
    if (kind % 3 === 0) {
      for (let j = 0; j < 8; j++) {
        c.beginPath()
        for (let i = 0; i < 580; i++) {
          let x = i / 580,
            y = Math.sin(x * 19 + j * 0.27) * 0.17 + Math.cos(x * 7 + j) * 0.26 + 0.13 * rand()
          c.lineTo(27 + i, 92 + j * 52 + y * 61)
        }
        c.strokeStyle = j === 2 ? orange : cyan
        c.lineWidth = 2
        c.stroke()
      }
    } else if (kind % 3 === 1) {
      for (let i = 0; i < 20; i++) {
        c.beginPath()
        c.ellipse(309, 274, 236, 56 + i * 4, 0.15 * i, 0, tau)
        c.strokeStyle = i === 3 ? orange : cyan
        c.lineWidth = i === 3 ? 4 : 1
        c.stroke()
      }
      c.fillStyle = orange
      c.beginPath()
      c.arc(309, 274, 21, 0, tau)
      c.fill()
    } else {
      c.strokeStyle = cyan
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(309, 78)
      c.quadraticCurveTo(361, 95, 361, 181)
      c.lineTo(361, 445)
      c.lineTo(261, 445)
      c.lineTo(261, 181)
      c.quadraticCurveTo(261, 95, 309, 78)
      c.stroke()
      for (let i = 0; i < 15; i++) {
        c.strokeRect(262, 177 + i * 17, 98, 13)
      }
      for (let i = 0; i < 2; i++) {
        let dx = i === 0 ? -125 : 125
        c.strokeRect(284 + dx * 0.66, 240, 54, 206)
        for (let j = 0; j < 6; j++) {
          c.fillStyle = ink
          c.fillRect(294 + dx * 1.5, 138 + j * 55, 61, 6)
          c.fillStyle = orange
          c.fillRect(294 + dx * 1.5, 148 + j * 55, 43, 6)
        }
      }
    }
    c.font = 'bold 21px monospace'
    for (let i = 0; i < 13; i++) {
      c.fillStyle = ink
      c.fillText('CH / ' + (21 + i), 666, 94 + 33 * i)
      c.fillStyle = '#244852'
      c.fillRect(778, 76 + 33 * i, 147, 20)
      c.fillStyle = i === 1 ? orange : cyan
      c.fillRect(778, 76 + 33 * i, rand() * 105 + 36, 20)
    }
  })
}
export function missionControl(scene) {
  const root = group(scene),
    g = group(root)
  const dark = metal(0x232b32, 0.64, 0.42),
    rubber = mat(0x12181b, 0.81, 0.15),
    soft = mat(0x33434d, 0.76, 0.18),
    silver = metal(0xbabead),
    ivory = metal(0xdddaca, 0.69, 0.21),
    bright = lit(0xc7e7f1, 2.55),
    amber = lit(0xff762d, 3.5),
    teal = lit(0x73ebc8, 2.1),
    orange = metal(0xf36524, 0.64, 0.22)
  const glass = new T.MeshStandardMaterial({
    color: 0x819499,
    metalness: 0.3,
    roughness: 0.2,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  })
  const screens = signs.map((_, i) => display(i)),
    led = [],
    status = []
  box(g, soft, 0, 0.019, -68.24, 18.98, 0.033, 12.52)
  for (let i = 0; i < 8; i++) box(g, dark, 0, 0.041, -62.23 - i * 1.68, 18.94, 0.01, 0.016)
  for (let i = -5; i <= 5; i++) box(g, dark, i * 1.72, 0.041, -68.24, 0.02, 0.012, 12.5)
  for (let side of [-1, 1]) {
    let sx = side * 5.66
    box(g, ivory, sx, 4.69, -68.28, 7.72, 0.29, 12.38)
    box(g, dark, sx, 4.89, -68.28, 7.87, 0.18, 12.55)
    for (let i = 0; i < 11; i++) {
      box(g, dark, sx, 4.52, -62.43 - i * 1.1, 7.66, 0.09, 0.044)
      if (i % 2 === 0) box(g, bright, sx, 4.47, -62.76 - i * 1.1, 6.78, 0.048, 0.094)
    }
    for (let x of [side * 1.91, side * 9.35]) {
      for (let z of [-62.24, -68, -74.33]) {
        box(g, dark, x, 2.31, z, 0.21, 4.62, 0.25)
        box(g, orange, x, 0.72, z, 0.26, 0.24, 0.29)
        box(g, silver, x, 2.91, z + 0.145, 0.157, 3.24, 0.039)
        box(g, bright, x, 2.49, z + 0.17, 0.037, 1.78, 0.013)
      }
      box(g, dark, x, 4.44, -68.32, 0.22, 0.26, 12.37)
      box(g, amber, x, 4.51, -62.074, 0.12, 0.09, 0.13)
    }
    box(g, dark, sx, 3.86, -62.19, 7.6, 1.36, 0.23)
    box(g, orange, sx, 4.53, -62.16, 7.75, 0.069, 0.32)
    decal(g, print(side < 0 ? 'MISSION CONTROL' : 'FLIGHT SYSTEMS'), sx, 3.91, -62.057, 6.48, 0.81, true)
    box(g, soft, sx, 0.49, -62.19, 7.46, 0.94, 0.21)
    box(g, glass, sx, 2.04, -62.19, 7.45, 2.14, 0.035)
    for (let i = 0; i < 4; i++) {
      box(g, dark, side * (2.05 + i * 1.82), 2.09, -62.16, 0.071, 2.35, 0.114)
      box(g, ivory, side * (2.87 + i * 1.82), 0.51, -62.059, 1.67, 0.73, 0.124)
    }
    for (let k = 0; k < 2; k++) {
      let z = -65 - k * 5
      for (let j = 0; j < 3; j++) {
        let x = side * (3.1 + j * 1.9),
          type = j + k * 3
        box(g, ivory, x, 0.72, z, 1.89, 0.12, 0.8, 0.018)
        box(g, rubber, x, 0.799, z + 0.163, 1.37, 0.027, 0.306)
        box(g, soft, x, 0.383, z - 0.24, 1.81, 0.673, 0.21)
        for (let sign of [-1, 1]) {
          box(g, dark, x + sign * 0.86, 0.39, z, 0.083, 0.78, 0.72)
          let mx = x + 0.396 * sign
          box(g, dark, mx, 1.189, z - 0.207, 0.773, 0.454, 0.063, 0.016)
          decal(g, screens[(type + (sign > 0 ? 1 : 0)) % 6], mx, 1.189, z - 0.173, 0.731, 0.413, true)
          box(g, rubber, mx, 0.906, z - 0.214, 0.074, 0.23, 0.079)
          box(g, rubber, mx, 0.79, z - 0.22, 0.34, 0.02, 0.213)
          led.push([mx + 0.33, 0.981, z - 0.168])
        }
        for (let i = 0; i < 15; i++) {
          box(g, i % 4 ? soft : ivory, x - 0.511 + i * 0.062, 0.82, z + 0.153, 0.044, 0.019, 0.154)
          if (i % 3 === 0)
            box(g, i === 6 ? amber : teal, x - 0.51 + i * 0.062, 0.837, z + 0.046, 0.044, 0.014, 0.013)
        }
        box(g, dark, x + 0.657, 0.812, z + 0.145, 0.148, 0.028, 0.229)
        for (let i = 0; i < 4; i++)
          box(g, i % 2 ? orange : ivory, x + 0.65, 0.84, z + 0.074 + i * 0.042, 0.114, 0.014, 0.025)
        if ((j + k) % 2) {
          cyl(g, ivory, x - 0.794, 0.854, z + 0.218, 0.041, 0.048, 0.149, 16)
          cyl(g, rubber, x - 0.794, 0.933, z + 0.218, 0.045, 0.048, 0.018, 16)
        }
      }
      box(g, dark, side * 1.87, 0.54, z, 0.22, 1.06, 1.34)
      box(g, orange, side * 1.87, 0.77, z, 0.23, 0.08, 1.36)
      box(g, bright, side * 1.87, 1.09, z, 0.13, 0.064, 1.26)
    }
    box(g, orange, side * 1.44, 0.05, -68, 0.057, 0.011, 11.82)
    for (let j = 0; j < 13; j++)
      box(g, j % 3 === 0 ? bright : silver, side * 1.32, 0.05, -62.59 - j * 0.91, 0.126, 0.016, 0.057)
    // Rear projection wall, structural web and view out over the pad.
    box(g, ivory, sx, 2.1, -74.19, 7.4, 4.12, 0.33)
    for (let j = 0; j < 2; j++) {
      let x = side * (3.86 + 3.35 * j)
      box(g, dark, x, 2.57, -73.98, 3.31, 2.06, 0.17)
      decal(g, screens[j + (side === 1 ? 3 : 1)], x, 2.57, -73.881, 3.18, 1.81, true)
      box(g, dark, x, 0.72, -73.78, 3.28, 1.25, 0.72)
      for (let m = 0; m < 13; m++) {
        box(g, soft, x, 0.2 + m * 0.084, -73.39, 3.19, 0.054, 0.082)
        status.push([x - 1.18 + rand() * 2.45, 0.2 + m * 0.084, -73.335])
      }
    }
  }
  const bar = group(root, 0, 0.58, -73.09)
  box(bar, dark, 0, 0, 0, 3.55, 1.14, 0.91, 0.088)
  box(bar, ivory, 0, 0.59, 0, 3.43, 0.17, 0.91, 0.039)
  box(bar, orange, 0, 0.36, 0.453, 3.39, 0.098, 0.051)
  for (let s of [-1, 1]) {
    box(bar, rubber, s * 1.33, 0.73, 0.12, 0.32, 0.17, 0.42, 0.03)
    box(bar, amber, s * 1.33, 0.84, 0.12, 0.25, 0.048, 0.28)
  }
  const board = canvasTex(1024, 168, (c, w, h) => {
    c.fillStyle = '#11242c'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffc27e'
    c.font = 'bold 51px monospace'
    c.fillText('MERIDIAN ONE     /     PAD 01', 45, 73)
    c.fillStyle = '#7bf4e4'
    c.fillText('LAUNCH AUTHORIZED', 45, 137)
  })
  decal(bar, board, 0, 0.032, 0.464, 2.72, 0.45, true)
  bake(bar)
  bake(g)
  let glow = instances(root, new T.BoxGeometry(0.026, 0.019, 0.012), teal, led.length + status.length, (o, i) => {
    let a = i < led.length ? led[i] : status[i - led.length]
    o.position.set(...a)
  })
  root.visible = false
  return {
    root,
    update(t) {
      glow.material.color.setScalar(1.34 + 0.48 * Math.sin(8.7 * t)).multiply(new T.Color(0x78f3bd))
    },
  }
}
