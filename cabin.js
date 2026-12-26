import * as T from 'three'
import {
  V,
  pi,
  tau,
  clamp,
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
  bake,
  canvasTex,
  decal,
} from './kit.js'
const rng = random(4871)
const gold = '#ffc184',
  cream = '#ffe7c7',
  bronze = '#a07451',
  shadow = '#513b2b'

// The flight instruments are emissive vector graphics on physical glass.
// Everything, including the tapes and numeric readouts, uses the same live state.
function line(c, color, w, ...pts) {
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  c.lineWidth = w
  c.strokeStyle = color
  c.stroke()
}
function stencil(c, x, y, w, h, r, color, n = 2) {
  line(
    c,
    color,
    n,
    x + r,
    y,
    x + w - r,
    y,
    x + w,
    y + r,
    x + w,
    y + h - r,
    x + w - r,
    y + h,
    x + r,
    y + h,
    x,
    y + h - r,
    x,
    y + r,
    x + r,
    y,
  )
}
function label(c, text, x, y, n = 19, color = cream, align = 'left') {
  c.font = 'bold ' + n + 'px monospace'
  c.fillStyle = color
  c.textAlign = align
  c.fillText(text, x, y)
}
function grid(c, x, y, w, h) {
  c.fillStyle = '#080605'
  c.fillRect(0, 0, w, h)
  stencil(c, x + 5, y + 5, w - 10, h - 10, 21, gold, 4)
  stencil(c, x + 12, y + 12, w - 24, h - 24, 16, bronze, 1.5)
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 31; i++) {
      const v = ((i - 15) * (j % 2 ? h : w)) / 38
      const l = i % 5 ? 5 : 11
      c.fillStyle = i % 5 ? shadow : gold
      if (j % 2) c.fillRect(j === 1 ? 18 : w - 18 - l, h / 2 + v, l, 2)
      else c.fillRect(w / 2 + v, j === 0 ? 18 : h - 18 - l, 2, l)
    }
  }
}
function dial(c, x, y, r, value, text, color) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < 56; i++) {
    c.save()
    c.rotate(pi * (0.73 + (i / 55) * 1.54))
    c.fillStyle = i < value * 55 ? color : shadow
    c.fillRect(r - 10, -2, 11, 4)
    c.fillStyle = i % 5 ? bronze : cream
    c.fillRect(r + 5, -1.3, i % 5 ? 5 : 13, 2.6)
    c.restore()
  }
  for (let j = 0; j < 2; j++) {
    c.beginPath()
    c.arc(0, 0, r - (j ? 20 : 0), pi * 0.73, pi * 2.27)
    c.strokeStyle = j ? bronze : gold
    c.lineWidth = j ? 2 : 3
    c.stroke()
  }
  label(c, Math.round(value * 100) + '%', 0, 13, 42, cream, 'center')
  label(c, text, 0, 70, 21, color, 'center')
  c.restore()
}
function drawPanel(c, w, h, t = 0, phase = 'brief', alt = 0, speed = 0, heat = 0, power = 0) {
  grid(c, 0, 0, w, h)
  const mode =
    {
      brief: 'STANDBY',
      lift: 'ASCENT',
      space: 'TRANSFER',
      entry: 'REENTRY',
      land: 'BREACH',
      walk: 'CORE',
      control: 'JUMP',
      end: 'ORBIT',
    }[phase] || 'FLIGHT'
  label(c, 'M01   /   ' + mode, 40, 57, 21, gold)
  label(c, 'T + ' + String(Math.floor(t)).padStart(5, '0'), w - 40, 57, 21, gold, 'right')
  line(c, bronze, 2, 37, 72, w - 37, 72)
  dial(c, 146, 209, 89, power, 'THRUST', gold)
  dial(c, 878, 209, 89, heat, 'SHIELD', heat > 0.74 ? '#ff5c26' : gold)
  stencil(c, 278, 81, 467, 229, 13, bronze, 2)
  for (let i = 0; i < 2; i++) {
    const y = 163 + i * 111,
      depth = alt < 0
    label(c, i ? 'VEL' : depth ? 'DEPTH' : 'ALT', 296, y - 9, 24, gold)
    label(
      c,
      Math.abs(Math.round(i ? speed : depth ? alt * 1.19 : alt)).toLocaleString('en-US'),
      650,
      y,
      66,
      cream,
      'right',
    )
    label(c, i ? 'M/S' : depth ? 'KM' : 'M', 721, y - 6, 23, gold, 'right')
  }
  line(c, bronze, 2, 293, 195, 724, 195)
  for (let i = 0; i < 79; i++) {
    c.fillStyle = i / 79 > power ? shadow : i > 69 ? '#fe6525' : gold
    c.fillRect(41 + i * 12, 333, 9, 12)
  }
}
function extra(side = -1) {
  return canvasTex(1024, 640, (c, w, h) => {
    grid(c, 0, 0, w, h)
    label(c, side < 0 ? 'RADAR  /  RELATIVE POSITION' : 'FLIGHT DIRECTOR  /  ATTITUDE', 43, 59, 24, gold)
    label(c, 'AUTO     03', w - 46, 59, 22, cream, 'right')
    line(c, gold, 2, 36, 73, w - 36, 73)
    stencil(c, 37, 91, 532, 447, 9, bronze)
    c.save()
    c.translate(301, 312)
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = i === 6 ? gold : shadow
      c.lineWidth = i === 6 ? 3 : 2
      c.beginPath()
      c.arc(0, 0, 33 + 26 * i, 0, tau)
      c.stroke()
    }
    for (let i = 0; i < 120; i++) {
      c.rotate(tau / 120)
      c.fillStyle = i % 5 ? bronze : cream
      c.fillRect(190, -1.8, i % 5 ? 5 : 12, 3.6)
      if (i % 15 === 0) line(c, shadow, 1.5, 16, 0, 185, 0)
    }
    if (side < 0) {
      c.rotate(-0.37)
      c.strokeStyle = cream
      c.lineWidth = 4
      c.beginPath()
      c.ellipse(-31, 0, 164, 86, 0, 0, tau)
      c.stroke()
      for (let j = 0; j < 9; j++) {
        const x = 159 * Math.cos(j * 1.62) - 31,
          y = 86 * Math.sin(j * 1.62)
        stencil(c, x - 6, y - 6, 12, 12, 2, gold, 3)
      }
      line(c, gold, 4, 0, 0, 60, -137, 140, -151)
    } else {
      c.rotate(0.24)
      for (let j = -4; j <= 4; j++) {
        const k = j ? 71 : 143,
          y = j * 34
        line(c, gold, 3, -k, y, -15, y)
        line(c, gold, 3, 15, y, k, y)
      }
      c.rotate(-0.24)
      line(c, cream, 6, -161, 0, -60, 0, -31, 20, 0, 0, 31, 20, 60, 0, 161, 0)
    }
    c.restore()
    for (let j = 0; j < 3; j++) {
      const y = 91 + j * 154
      stencil(c, 586, y, 402, 139, 9, bronze)
      label(c, ['TRIM  /  VECTOR', 'ENGINE  /  PRESSURE', 'RCS  /  FLOW'][j], 602, y + 28, 18, gold)
      for (let i = 0; i < 4; i++) line(c, shadow, 1.7, 600, y + 47 + i * 24, 970, y + 47 + i * 24)
      for (let i = 0; i < 75; i++) {
        const value = 25 * Math.sin(i * 0.13 + j) + 7 * Math.sin(i * 0.44) + rng() * 10
        line(c, cream, 3, 609 + i * 4.8, y + 78 + value, 614 + i * 4.8, y + 78 + value + 3)
      }
    }
    for (let i = 0; i < 7; i++) {
      stencil(c, 38 + i * 137, 553, 124, 49, 8, i === 2 ? cream : bronze)
      label(
        c,
        ['MAIN', 'BUS', 'NAV', 'LINK', 'DEP', 'CAM', 'TEST'][i],
        99 + i * 137,
        586,
        22,
        i === 2 ? cream : gold,
        'center',
      )
    }
  })
}
function caution(text) {
  return canvasTex(512, 84, (c, w, h) => {
    c.fillStyle = '#212329'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#e3dcbd'
    c.font = 'bold 36px monospace'
    c.textAlign = 'center'
    c.fillText(text, w * 0.5, 55)
    c.fillStyle = '#e88932'
    c.fillRect(0, 2, 12, h)
    c.fillRect(w - 12, 2, 12, h)
  })
}
export function deck(scene, mara) {
  const root = group(scene),
    g = group(root)
  const ivory = metal(0xcfc7b2, 0.63, 0.18),
    body = metal(0x181a20, 0.45, 0.57),
    dark = metal(0x080b10, 0.59, 0.32),
    rubber = mat(0x07080a, 0.86, 0.16),
    rim = metal(0x454953, 0.42, 0.68),
    steel = metal(0xc0bdb2, 0.42, 0.83),
    orange = metal(0xc4511c, 0.62, 0.31),
    warn = lit(0xff6c1a, 3),
    amberLED = lit(0xffac66, 1.7),
    white = lit(0xfff3dc, 1.8)
  function stud(a, x, y, z, s = 0.009) {
    cyl(a, steel, x, y, z, s, s, s * 0.68, 6).rotation.x = pi / 2
  }
  function panel(x, y, z, w, h, map, angle = 0) {
    let a = group(g, x, y, z)
    a.rotation.x = angle
    box(a, dark, 0, 0, 0, w + 0.051, h + 0.056, 0.075, 0.016)
    box(a, rim, 0, 0, 0.026, w + 0.021, h + 0.021, 0.036, 0.008)
    box(a, rubber, 0, 0, 0.041, w + 0.016, h + 0.017, 0.02)
    decal(a, map, 0, 0, 0.052, w, h, true)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) stud(a, i * (w * 0.5 + 0.022), j * (h * 0.5 + 0.023), 0.039, 0.0055)
    return a
  }
  const screen = canvasTex(1024, 384, drawPanel),
    aux = extra()
  // An uninterrupted forward pressure pane. The angled roof and A pillars
  // are laminated with a recessed seal and a stainless retaining flange.
  const lip = metal(0x485060, 0.33, 0.87)
  const ice = lit(0xffecd3, 0.54)
  const shine = lit(0xfff5e0, 2.7)
  const hot = lit(0xff300c, 2.6)
  function extrusion(parent, material, points, z, depth, r = 0.003) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    return mesh(
      parent,
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSize: r,
        bevelThickness: r,
        bevelSegments: 2,
      }),
      material,
      0,
      0,
      z,
    )
  }
  function rail(parent, material, path, z, r = 0.004) {
    for (let i = 1; i < path.length; i++) pipe(parent, material, [...path[i - 1], z], [...path[i], z], r, 8)
  }
  // Soft grazing reflections pick up scratches in the alloy normal map.
  for (const material of [body, lip, rim, steel]) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float grazing=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        float glow=.11+.89*max(.0,normal.y*.62-normal.x*.53);
        outgoingLight+=vec3(.135,.138,.151)*grazing*glow;
        #include <opaque_fragment>
      `,
      )
    }
  }
  const roof = group(root)
  const brow = [
    [0, 0.574],
    [0.149, 0.574],
    [0.194, 0.604],
    [0.488, 0.623],
    [0.59, 0.683],
    [0.964, 0.615],
    [1.045, 0.525],
    [1.36, -0.451],
  ]
  for (const side of [-1, 1]) {
    const P = (points, dy = 0, dx = 0) => points.map(([x, y]) => [side * (x + dx), y + dy])
    const frame = [...brow, [1.68, -0.6], [1.74, 1.15], [0, 1.15]]
    extrusion(roof, rubber, P(frame), -1.159, 0.078, 0.006)
    extrusion(roof, body, P(frame, 0.016, 0.011), -1.092, 0.057, 0.008)
    extrusion(roof, dark, P(frame, 0.044, 0.041), -1.046, 0.082, 0.012)
    rail(roof, lip, P(brow, 0.023, 0.018), -1.027, 0.008)
    rail(roof, rim, P(brow, 0.043, 0.033), -1.003, 0.005)
    rail(roof, steel, P(brow, 0.005, 0.002), -1.128, 0.004)
    rail(roof, ice, P(brow.slice(1, 7), 0.014, 0.004), -1.068, 0.00175)
    rail(
      roof,
      lip,
      P([
        [1.07, 0.526],
        [1.383, -0.42],
      ]),
      -1.032,
      0.019,
    )
    rail(
      roof,
      body,
      P([
        [1.121, 0.55],
        [1.406, -0.367],
      ]),
      -0.996,
      0.027,
    )
    for (let i = 0; i < 15; i++) {
      const y = 0.477 - i * 0.059,
        x = side * (1.115 + i * 0.019)
      stud(roof, x, y, -0.973, 0.0083)
      if (i % 3 === 0) {
        box(roof, rubber, x + 0.042 * side, y, -0.969, 0.059, 0.072, 0.027).rotation.z = side * 0.318
        box(roof, i === 3 ? warn : lip, x + 0.045 * side, y, -0.953, 0.038, 0.007, 0.006).rotation.z = side * 0.318
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = side * (0.286 + j * 0.063),
        y = 0.661 + j * 0.004
      box(roof, body, x, y, -0.957, 0.057, 0.077, 0.032, 0.004)
      box(roof, j === 2 ? warn : lip, x, y - 0.032, -0.934, 0.026, 0.006, 0.005)
      stud(roof, x, y + 0.004, -0.935, 0.0062)
    }
    const arch = group(roof, side * 0.773, 0.7, -1.002)
    arch.rotation.z = -side * 0.175
    box(arch, body, 0, 0, 0, 0.36, 0.094, 0.089, 0.015)
    box(arch, dark, 0, 0, 0.041, 0.307, 0.063, 0.031, 0.007)
    for (let i = 0; i < 18; i++)
      box(arch, i === 3 || i === 13 ? rim : lip, -0.135 + i * 0.016, 0, 0.06, 0.005, 0.048, 0.007)
    for (let j = 0; j < 9; j++) {
      const x = side * (0.612 + j * 0.04)
      stud(roof, x, 0.719 - j * 0.007, -0.956, 0.007)
      if (j % 3)
        box(roof, side < 0 ? shine : ice, x, 0.676 - j * 0.007, -1.033, 0.024, 0.003, 0.004).rotation.z =
          -side * 0.177
    }
    for (let j = 0; j < 5; j++) {
      pipe(
        roof,
        j % 2 ? rubber : body,
        [side * (1.47 + 0.044 * j), -0.7, -1.38],
        [side * (1.22 + 0.055 * j), 1, -0.56],
        0.064,
      )
      pipe(
        roof,
        j === 2 ? rim : body,
        [side * (1.26 + 0.055 * j), 1, -0.58],
        [side * (1.38 + 0.055 * j), 0.91, 0.69],
        0.068,
      )
    }
    box(roof, body, side * 1.55, -0.74, 0, 0.33, 0.91, 2.12, 0.06)
    box(roof, rubber, side * 1.51, -0.37, 0, 0.28, 0.15, 2, 0.034)
    for (let j = 0; j < 12; j++) box(roof, rim, side * 1.378, -0.44, 0.61 - j * 0.116, 0.058, 0.116, 0.038)
    box(roof, body, side * 1.39, 0.05, 0.73, 0.29, 2.11, 0.33)
  }
  const visor = [
    [-0.205, 0.636],
    [-0.166, 0.583],
    [-0.127, 0.551],
    [0.127, 0.551],
    [0.166, 0.583],
    [0.205, 0.636],
    [0.205, 0.85],
    [-0.205, 0.85],
  ]
  extrusion(roof, body, visor, -1.091, 0.109, 0.012)
  rail(roof, lip, visor.slice(0, 6), -0.971, 0.006)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.0186
    box(roof, rubber, x, 0.571, -0.98, 0.012, 0.024, 0.042)
    box(roof, Math.abs(i) === 4 ? hot : lip, x, 0.555, -0.981, 0.009, 0.003, 0.03)
  }
  box(roof, dark, 0, 0.981, -0.12, 2.92, 0.21, 2.3)

  for (let i = -5; i <= 5; i++) {
    box(roof, i === 0 ? warn : rim, i * 0.018, 0.589, -0.961, 0.008, 0.002, 0.004)
  }
  bake(roof, false)
  // The coaming is stepped down around the hands. Glass is recessed into
  // chamfered housings with fasteners, switch guards and machined edges.
  box(g, dark, 0, -0.87, -1, 3.14, 0.78, 0.66, 0.052)
  const dash = [
    [0, -0.392],
    [0.262, -0.392],
    [0.352, -0.428],
    [0.69, -0.469],
    [1.183, -0.431],
    [1.42, -0.35],
    [1.62, -0.35],
    [1.62, -0.97],
    [0, -0.97],
  ]
  for (const side of [-1, 1]) {
    const path = dash.map(([x, y]) => [x * side, y])
    extrusion(g, rubber, path, -1.135, 0.17, 0.011)
    rail(g, lip, path.slice(0, 7), -0.948, 0.013)
    rail(g, steel, path.slice(0, 7), -1.013, 0.006)
    const shelf = group(g, side * 0.828, -0.387, -0.83)
    shelf.rotation.y = -side * 0.36
    shelf.rotation.x = -0.16
    box(shelf, body, 0, 0, 0, 0.548, 0.13, 0.24, 0.024)
    box(shelf, rubber, 0, 0.052, 0.016, 0.498, 0.035, 0.21, 0.012)
    box(shelf, lip, 0, 0.071, 0.019, 0.481, 0.005, 0.141)
    for (let i = 0; i < 38; i++) {
      box(shelf, i % 7 ? dark : rim, -0.219 + i * 0.0118, 0.074, 0.009, 0.007, 0.006, 0.11)
    }
    for (let i = 0; i < 18; i++) {
      const x = -0.209 + i * 0.0244
      box(shelf, rubber, x, 0.018, 0.12, 0.021, 0.031, 0.009)
      box(shelf, i === 4 || i === 15 ? hot : i % 4 ? lip : amberLED, x, 0.018, 0.125, 0.012, 0.004, 0.003)
    }
    let sideScreen = panel(side * 0.679, -0.353, -0.719, 0.233, 0.152, side < 0 ? aux : extra(1), -0.27)
    sideScreen.rotation.order = 'YXZ'
    sideScreen.rotation.y = -side * 0.616
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.036
      box(sideScreen, rubber, x, -0.1, 0.046, 0.03, 0.018, 0.013)
      box(sideScreen, j % 3 ? amberLED : rim, x, -0.1, 0.053, 0.017, 0.0026, 0.003)
    }
    const bank = group(g, side * 0.355, -0.377, -0.745)
    bank.rotation.y = -side * 0.27
    bank.rotation.x = -0.24
    box(bank, body, 0, 0, 0, 0.157, 0.231, 0.078, 0.011)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.036
      cyl(bank, rubber, x, 0.105, 0, 0.015, 0.017, 0.043, 18)
      cyl(bank, i === 1 ? orange : rim, x, 0.127, 0, 0.013, 0.014, 0.011, 18)
      box(bank, white, x, 0.133, 0.006, 0.002, 0.003, 0.013)
      for (let j = 0; j < 5; j++) {
        const y = 0.079 - j * 0.036
        box(bank, dark, x, y, 0.042, 0.031, 0.031, 0.028, 0.004)
        box(
          bank,
          j === 2 && i === 0 ? hot : (i + j) % 3 ? amberLED : rim,
          x,
          y + 0.006,
          0.057,
          0.018,
          0.004,
          0.002,
        )
        box(bank, rim, x, y - 0.006, 0.056, 0.009, 0.002, 0.002)
      }
    }
    for (let j = 0; j < 6; j++) {
      const k = group(g, side * (0.793 + j * 0.047), -0.414, -0.683)
      cyl(k, body, 0, 0, 0, 0.02, 0.025, 0.096, 16)
      cyl(k, steel, 0, 0.05, 0, 0.017, 0.017, 0.027, 16)
      box(k, j % 2 ? amberLED : warn, 0, 0.064, 0, 0.004, 0.005, 0.02)
    }
  }
  box(g, body, 0, -0.436, -0.901, 0.582, 0.187, 0.24, 0.024)
  box(g, rubber, 0, -0.327, -0.86, 0.504, 0.047, 0.221, 0.016)
  box(g, lip, 0, -0.302, -0.876, 0.468, 0.007, 0.133)
  for (let i = -20; i <= 20; i++) box(g, i % 7 ? rubber : rim, i * 0.011, -0.297, -0.871, 0.007, 0.008, 0.11)
  const mainPanel = panel(0, -0.409, -0.811, 0.454, 0.17, screen, -0.29)
  for (let j = -7; j <= 7; j++) {
    box(mainPanel, dark, j * 0.031, 0.106, 0.041, 0.027, 0.014, 0.011)
    box(mainPanel, j === 6 ? hot : Math.abs(j) % 4 ? rim : amberLED, j * 0.031, 0.106, 0.047, 0.014, 0.0032, 0.003)
  }
  for (const side of [-1, 1]) {
    const flange = [
      [0.217, -0.295],
      [0.268, -0.307],
      [0.327, -0.352],
    ].map(([x, y]) => [x * side, y])
    rail(g, lip, flange, -0.771, 0.01)
    rail(g, side < 0 ? ice : rim, flange, -0.769, 0.003)
  }
  // Etched annunciators and console routing under the main display.
  for (const sign of [-1, 1]) {
    const guard = group(g, sign * 0.199, -0.49, -0.69)
    guard.rotation.y = -sign * 0.203
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.032
      box(guard, body, x, 0, 0, 0.028, 0.064, 0.04, 0.003)
      box(guard, rubber, x, 0.027, 0.015, 0.022, 0.014, 0.02)
      box(guard, i === 2 ? warn : amberLED, x, 0.026, 0.026, 0.013, 0.002, 0.002)
    }
    rail(
      g,
      steel,
      [
        [sign * 0.244, -0.312],
        [sign * 0.274, -0.335],
        [sign * 0.274, -0.508],
      ],
      -0.748,
      0.003,
    )
    for (let i = 0; i < 12; i++) {
      const y = -0.333 - i * 0.014
      box(g, i % 4 ? rim : ice, sign * 0.247, y, -0.737, i % 4 ? 0.007 : 0.011, 0.0015, 0.004)
    }
  }
  // Recessed breaker trays under the roof and a second control column.
  // Mounted to the cabin so the controls stay fixed when looking around.
  for (const side of [-1, 1]) {
    const tray = group(g, side * 0.428, 0.821, -0.501)
    tray.rotation.x = 1.24
    box(tray, body, 0, 0, 0, 0.58, 0.49, 0.089, 0.016)
    box(tray, rim, 0, 0, 0.044, 0.56, 0.46, 0.013)
    box(tray, dark, 0, 0, 0.052, 0.552, 0.453, 0.013)
    for (let x = -4; x <= 4; x++) {
      for (let row = 0; row < 4; row++) {
        const xx = x * 0.055,
          yy = row * 0.077 - 0.125
        box(tray, body, xx, yy, 0.059, 0.046, 0.069, 0.017)
        box(tray, lip, xx, yy, 0.078, 0.028, 0.043, 0.021)
        box(tray, rubber, xx, yy, 0.09, 0.024, 0.024, 0.011)
        const lamp = x === side * 3 && row === 1 ? hot : (Math.abs(x) + row) % 5 ? rim : amberLED
        box(tray, lamp, xx, yy + 0.023, 0.088, 0.015, 0.003, 0.004)
      }
    }
    for (const j of [-1, 1]) {
      pipe(tray, rim, [j * 0.259, -0.185, 0.084], [j * 0.259, 0.185, 0.084], 0.007)
      for (let k = -2; k <= 2; k++) stud(tray, j * 0.259, k * 0.084, 0.087, 0.008)
    }
    for (let i = 0; i < 3; i++) {
      const yy = 0.687 + i * 0.048
      pipe(g, i ? rubber : lip, [side * 0.877, yy, -0.929], [side * 0.877, yy, 0.654], 0.019)
      for (let j = 0; j < 6; j++) box(g, rim, 0.877 * side, yy, -0.74 + j * 0.241, 0.048, 0.043, 0.009)
    }
    const hand = group(g, 1.12 + side * 0.203, -0.337, -0.487)
    pipe(hand, body, [0, -0.168, -0.053], [0, 0.049, 0], 0.027)
    box(hand, rubber, 0, 0.048, 0, 0.062, 0.093, 0.063, 0.013)
    box(hand, warn, 0, 0.097, 0, 0.026, 0.005, 0.02)
    box(hand, lip, 0, -0.116, -0.064, 0.073, 0.056, 0.122, 0.009)
  }
  box(g, body, 1.12, -0.557, -0.555, 0.524, 0.172, 0.24, 0.024)
  pipe(g, rim, [0.917, -0.399, -0.546], [1.323, -0.399, -0.546], 0.022)
  // Aft pressure hatch and second station visible when looking around.
  box(g, body, 0, 0, 1.16, 3.3, 2.33, 0.44)
  for (let z of [0.95, 0.88]) ring(g, rim, 0.36, 0, z, 0.55, 0.045).rotation.x = 0
  box(g, body, 0, -1.21, 0, 3.44, 0.36, 2.55)
  for (let x of [0, 1.12]) {
    box(g, rubber, x, -0.32, 0.32, 0.56, 1.16, 0.23, 0.074)
    box(g, ivory, x, 0.037, 0.247, 0.37, 0.36, 0.152, 0.04)
    for (let j of [-1, 1]) box(g, rim, x + j * 0.251, -0.32, 0.213, 0.051, 0.82, 0.12, 0.023)
    box(g, rubber, x, -0.867, -0.095, 0.57, 0.17, 0.76, 0.043)
  }
  panel(1.118, -0.478, -0.765, 0.362, 0.182, aux, -0.35)
  for (let x of [-0.87, 0.94]) {
    decal(g, caution(x > 0 ? '02  /  GUIDANCE' : 'CABIN  •  101 KPA'), x, 0.798, -0.999, 0.305, 0.05)
  }
  for (let i = 0; i < 19; i++)
    box(g, i % 7 === 0 ? warn : i % 6 ? dark : amberLED, -0.54 + i * 0.061, 0.803, -0.998, 0.039, 0.016, 0.026)
  bake(g, false)
  root.traverse((o) => {
    if (o.isMesh) {
      o.receiveShadow = false
      o.castShadow = false
    }
  })
  const panelLight = new T.PointLight(0xd9e6ff, 0.143, 1.82, 2)
  panelLight.position.set(-0.24, 0.18, -0.4)
  root.add(panelLight)
  const fore = new T.PointLight(0xff8244, 0.32, 2.8, 2)
  fore.position.set(0.78, 0.25, -0.72)
  root.add(fore)
  if (mara) {
    root.add(mara)
    mara.position.set(1.12, 0, -0.06)
  }
  root.visible = false
  const particles = canopy(root)
  let last = -1
  return {
    root,
    update(t, phase, y, speed, heat, power, roll, pitch) {
      // Keep the brow clear of the upper sightline on very tall screens.
      const portrait = 1 - sm(0.54, 1.24, innerWidth / innerHeight)
      roof.scale.set(1.126, 1.082 + 0.208 * portrait, 1)
      particles(t, phase, y, heat)
      if (t - last > 0.085 || t < last) {
        last = t
        drawPanel(screen.image.getContext('2d'), 1024, 384, t, phase, y, speed, heat, power)
        screen.needsUpdate = true
      }
      fore.intensity = 0.123 + heat * (1.45 + 0.37 * Math.sin(t * 18))
      root.rotation.set(pitch, 0, roll, 'YXZ')
    },
  }
}

// Debris passing the canopy is projected in cabin coordinates. Its depth
// changes along the travel direction to give a natural radial acceleration.
export function canopy(root) {
  const glass = group(root)
  const pane = canvasTex(1536, 640, (c, w, h) => {
    c.fillStyle = 'rgba(30,65,79,.023)'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5900; i++) {
      const x = rng() * w,
        y = rng() * h,
        q = rng() ** 7
      c.strokeStyle = 'rgba(233,243,255,' + 0.13 * q + ')'
      c.lineWidth = 0.63 + rng() * 0.49
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (rng() - 0.5) * 6, y - rng() * 7)
      c.stroke()
    }
    c.save()
    c.translate(w * 0.35, h * 1.35)
    for (let i = 0; i < 34; i++) {
      c.strokeStyle = 'rgba(218,226,229,' + rng() * 0.053 + ')'
      c.lineWidth = rng() * 1.32
      c.beginPath()
      c.arc(0, 0, 543 + rng() * 346, 3.72 + rng() * 0.4, 4.11 + rng() * 0.53)
      c.stroke()
    }
    c.restore()
    const reflection = c.createLinearGradient(0, 0, 0, h)
    reflection.addColorStop(0, 'rgba(159,209,226,.12)')
    reflection.addColorStop(0.32, 'rgba(91,109,130,0)')
    reflection.addColorStop(0.72, 'rgba(181,234,250,0)')
    reflection.addColorStop(1, 'rgba(242,162,101,.17)')
    c.fillStyle = reflection
    c.fillRect(0, 0, w, h)
  })
  const paneMat = new T.MeshBasicMaterial({
    map: pane,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
  })
  const sheet = mesh(glass, new T.PlaneGeometry(3.1, 1.3), paneMat, 0, 0.164, -1.103)
  sheet.renderOrder = 81
  const reflection = new T.MeshBasicMaterial({
    map: extra(),
    transparent: true,
    depthWrite: false,
    opacity: 0.095,
    blending: T.AdditiveBlending,
    fog: false,
  })
  const guide = mesh(glass, new T.PlaneGeometry(0.53, 0.22), reflection, -0.56, -0.301, -1.095)
  guide.rotation.z = 0.068
  guide.scale.y = -1
  reflection.side = T.DoubleSide
  guide.renderOrder = 83
  const geo = new T.BufferGeometry(),
    p = [],
    uv = []
  for (let i = 0; i < 1150; i++) {
    let a = rng() * tau,
      r = 1.4 + rng() * 15,
      t = rng()
    for (let j = 0; j < 2; j++) {
      p.push(Math.cos(a) * r, Math.sin(a) * r, t)
      uv.push(j, rng() * 0.9)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const m = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { time: { value: 0 }, density: { value: 0 }, temp: { value: 0 } },
    vertexShader: `varying float a;uniform float time,density;
 void main(){
 float p=fract(position.z+time*(.77+abs(sin(position.x))*.65));float z=-36.+p*32.+uv.x*(.34+uv.y*.94);
 vec4 mv=modelViewMatrix*vec4(position.xy,z,1.);
 a=(.1+.9*uv.x)*density*(.24+uv.y*.42)*smoothstep(.05,.75,p);
 gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float a;uniform float temp;void main(){gl_FragColor=vec4(mix(vec3(1.,1.15,1.42),vec3(3.,.83,.21),temp),a);}`,
  })
  const shards = new T.LineSegments(geo, m)
  glass.add(shards)
  shards.frustumCulled = false
  shards.renderOrder = 76
  return (t, phase, y, heat) => {
    m.uniforms.time.value = t
    m.uniforms.density.value =
      phase === 'entry' ? heat * heat : phase === 'lift' ? 0.43 * sm(250, 750, y) * (1 - sm(1350, 3100, y)) : 0
    m.uniforms.temp.value = phase === 'entry' ? sm(0.25, 0.68, heat) : 0
    shards.visible = m.uniforms.density.value > 0.03
    guide.material.opacity = 0.047 + 0.075 * sm(2500, 11000, y)
  }
}
