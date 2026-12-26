import * as T from 'three'
import {
  V,
  pi,
  tau,
  clamp,
  mix,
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
const rng = random(4871)
function dial(ctx, x, y, r, value, label, unit, color) {
  ctx.lineWidth = 3
  ctx.strokeStyle = '#29404a'
  ctx.beginPath()
  ctx.arc(x, y, r, pi * 0.75, pi * 2.25)
  ctx.stroke()
  ctx.lineWidth = 7
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, pi * 0.75, pi * (0.75 + clamp(value) * 1.5))
  ctx.stroke()
  for (let a = 0; a < 37; a++) {
    const angle = pi * (0.75 + (1.5 * a) / 36)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = a % 3 ? '#507281' : '#c5d6cd'
    ctx.fillRect(r + 8, -1, a % 3 ? 6 : 12, 2)
    ctx.restore()
  }
  ctx.textAlign = 'center'
  ctx.fillStyle = '#9db5b7'
  ctx.font = '21px monospace'
  ctx.fillText(label, x, y - 24)
  ctx.fillStyle = '#f5ffed'
  ctx.font = 'bold 46px monospace'
  ctx.fillText(Math.round(value * 100), x, y + 25)
  ctx.fillStyle = color
  ctx.font = 'bold 20px monospace'
  ctx.fillText(unit, x, y + 53)
}
function drawPanel(c, w, h, t = 0, phase = 'brief', alt = 0, speed = 0, heat = 0, power = 0) {
  const amber = '#ff9953',
    cyan = '#5aeee3',
    mute = '#8eafc1'
  c.fillStyle = '#081722'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#20333f'
  c.fillRect(0, 0, w, 40)
  c.textAlign = 'left'
  c.fillStyle = '#ddeaea'
  c.font = 'bold 22px monospace'
  c.fillText(
    'M  /  01    ' +
      ({
        brief: 'STANDBY',
        lift: 'ASCENT',
        space: 'TRANSFER',
        entry: 'REENTRY',
        land: 'BREACH',
        walk: 'CORE',
        control: 'JUMP',
        end: 'ORBIT',
      }[phase] || 'FLIGHT'),
    20,
    28,
  )
  c.fillStyle = amber
  c.textAlign = 'right'
  c.fillText('T + ' + String(Math.floor(t)).padStart(4, '0'), w - 20, 28)
  dial(c, 145, 193, 99, power, 'THRUST', '%', cyan)
  dial(c, 880, 193, 99, heat, 'SHIELD', '° × 18', heat > 0.72 ? amber : cyan)
  c.strokeStyle = '#507484'
  c.lineWidth = 2
  c.strokeRect(282, 65, 462, 262)
  for (let i = 0; i < 2; i++) {
    c.textAlign = 'left'
    c.fillStyle = mute
    c.font = '24px monospace'
    c.fillText(i ? 'VEL' : alt < 0 ? 'DEPTH' : 'ALT', 306, 129 + 112 * i)
    c.fillStyle = '#f7fff9'
    c.textAlign = 'right'
    c.font = 'bold 63px monospace'
    c.fillText(
      Math.abs(Math.round(i ? speed : alt < 0 ? alt * 1.19 : alt)).toLocaleString('en-US'),
      645,
      154 + i * 112,
    )
    c.font = '21px monospace'
    c.fillStyle = cyan
    c.fillText(i ? 'M/S' : alt < 0 ? 'KM' : 'M', 711, 153 + i * 112)
  }
  c.fillStyle = '#38505a'
  c.fillRect(302, 193, 420, 2)
  for (let i = 0; i < 64; i++) {
    c.fillStyle = i / 64 > power ? '#2b4450' : i > 56 ? amber : cyan
    c.fillRect(23 + i * 15.3, 350, 11, 15)
  }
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
function extra() {
  return canvasTex(768, 440, (c, w, h) => {
    c.fillStyle = '#0b1921'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 1
    c.strokeStyle = '#2b4149'
    for (let i = 1; i < 29; i++) {
      c.beginPath()
      c.moveTo(i * 28, 0)
      c.lineTo(i * 28, h)
      c.stroke()
      c.beginPath()
      c.moveTo(0, 28 * i)
      c.lineTo(w, i * 28)
      c.stroke()
    }
    c.save()
    c.translate(230, 223)
    c.rotate(-0.38)
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = i === 5 ? '#fc9558' : '#558093'
      c.lineWidth = i === 5 ? 5 : 1.5
      c.beginPath()
      c.ellipse(0, 0, 53 + i * 26, 48 + i * 18, 0, 0, tau)
      c.stroke()
    }
    c.fillStyle = '#9dd5e0'
    c.beginPath()
    c.arc(0, 0, 33, 0, tau)
    c.fill()
    c.fillStyle = '#fc9558'
    c.fillRect(-191, -5, 13, 13)
    c.restore()
    c.fillStyle = '#e7f0ed'
    c.font = 'bold 28px monospace'
    c.fillText('TRAJECTORY', 470, 65)
    for (let i = 0; i < 11; i++) {
      c.fillStyle = '#9caebb'
      c.font = '18px monospace'
      c.fillText('VEC ' + (21 + i), 470, 109 + 27 * i)
      c.fillStyle = i === 4 ? '#e7914e' : '#7de6df'
      c.fillRect(564, 95 + 27 * i, 40 + rng() * 133, 13)
    }
  })
}
export function deck(scene, mara) {
  const root = group(scene),
    g = group(root)
  const ivory = metal(0xcfc7b2, 0.63, 0.18),
    body = metal(0x2b3235, 0.67, 0.36),
    dark = metal(0x12161a, 0.75, 0.32),
    rubber = mat(0x121416, 0.86, 0.16),
    rim = metal(0x68757b, 0.54, 0.68),
    steel = metal(0xc0bdb2, 0.42, 0.83),
    orange = metal(0xc4511c, 0.62, 0.31),
    warn = lit(0xff6c1a, 3),
    teal = lit(0x7cf6f9, 1.6),
    white = lit(0xfff3dc, 1.8)
  function stud(a, x, y, z, s = 0.009) {
    cyl(a, steel, x, y, z, s, s, s * 0.68, 6).rotation.x = pi / 2
  }
  function panel(x, y, z, w, h, map, angle = 0) {
    let a = group(g, x, y, z)
    a.rotation.x = angle
    box(a, dark, 0, 0, 0, w + 0.066, h + 0.073, 0.075, 0.016)
    box(a, rim, 0, 0, 0.026, w + 0.029, h + 0.03, 0.036, 0.008)
    box(a, rubber, 0, 0, 0.041, w + 0.016, h + 0.017, 0.02)
    decal(a, map, 0, 0, 0.052, w, h, true)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) stud(a, i * (w * 0.5 + 0.022), j * (h * 0.5 + 0.023), 0.039, 0.0055)
    return a
  }
  const screen = canvasTex(1024, 384, drawPanel),
    aux = extra()
  // Honeycomb structural ribs and layered pressure seals.
  for (let side of [-1, 1]) {
    const b = group(g)
    let p = side === 1 ? 0.63 : -1.38
    for (let j = 0; j < 3; j++) {
      const ax = p + side * 0.084 * j,
        bx = p * 0.88 + side * 0.085 * j
      pipe(b, [rubber, body, rim][j], [ax, -0.59, -1.15], [bx, 0.87, -1.05], j === 1 ? 0.079 : 0.033, 12)
      for (let i = 0; i < 13 && j === 1; i++)
        stud(b, mix(ax, bx, i / 12), -0.53 + i * 0.11, -1.076 + i * 0.0078, 0.012)
    }
    for (let j = 0; j < 4; j++) {
      pipe(
        g,
        j % 2 ? body : dark,
        [side * (1.47 + 0.055 * j), -0.7, -1.38],
        [side * (1.22 + 0.055 * j), 1, -0.56],
        0.066,
      )
      pipe(
        g,
        j === 2 ? rim : body,
        [side * (1.26 + 0.055 * j), 1, -0.58],
        [side * (1.38 + 0.055 * j), 0.91, 0.69],
        0.068,
      )
    }
    box(g, body, side * 1.55, -0.74, 0, 0.33, 0.91, 2.12, 0.06)
    box(g, rubber, side * 1.51, -0.37, 0, 0.28, 0.15, 2, 0.034)
    for (let j = 0; j < 12; j++) box(g, rim, side * 1.378, -0.44, 0.61 - j * 0.116, 0.058, 0.116, 0.038)
    box(g, body, side * 1.39, 0.05, 0.73, 0.29, 2.11, 0.33)
  }
  for (let i = 0; i < 4; i++) {
    box(g, [rubber, body, rim, body][i], 0, 0.778 + i * 0.056, -1.065, 2.98, 0.072, 0.116, 0.017)
    box(g, rubber, 0, -0.453 - i * 0.033, -1.2, 3, 0.054, 0.104)
  }
  box(g, dark, 0, 0.981, -0.12, 2.92, 0.21, 2.3)
  box(g, dark, 0, -0.87, -1, 3.14, 0.78, 0.66, 0.052)
  box(g, body, 0.041, -0.495, -0.956, 2.98, 0.16, 0.49, 0.034)
  box(g, rubber, 0, -0.437, -0.891, 2.94, 0.074, 0.38, 0.027)
  box(g, body, 0, -0.407, -0.829, 0.662, 0.114, 0.26, 0.038)
  box(g, rim, 0, -0.351, -0.823, 0.558, 0.013, 0.165)
  box(g, rubber, 0, -0.337, -0.816, 0.394, 0.022, 0.106)

  for (let i = 0; i < 21; i++)
    box(g, i % 2 ? rim : rubber, -0.186 + i * 0.0186, -0.324, -0.816, 0.012, 0.008, 0.093)
  panel(0, -0.433, -0.713, 0.473, 0.177, screen, -0.28)
  for (let side of [-1, 1]) {
    let a = panel(side * 0.476, -0.494, -0.746, 0.322, 0.19, aux, -0.27)
    a.rotation.y = -side * 0.2
    let b = group(g, side * 0.784, -0.46, -0.841)
    b.rotation.x = -0.22
    box(b, body, 0, 0, 0, 0.225, 0.22, 0.12, 0.015)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let x = -0.079 + i * 0.051,
          y = -0.077 + j * 0.05
        box(b, rubber, x, y, 0.062, 0.041, 0.037, 0.026)
        box(b, j === 1 || j === 3 ? (i === 2 ? warn : teal) : rim, x, y, 0.078, 0.026, 0.012, 0.009)
      }
    for (let i = 0; i < 6; i++) {
      let b = group(g, side * (0.33 + i * 0.061), -0.342, -0.795)
      cyl(b, rubber, 0, 0, 0, 0.025, 0.029, 0.093, 16)
      cyl(b, i === 0 ? orange : rim, 0, 0.051, 0, 0.024, 0.024, 0.029, 16)
      box(b, white, 0, 0.064, 0.014, 0.004, 0.006, 0.019)
    }
    for (let i = 0; i < 12; i++)
      box(
        g,
        i % 5 === 0 ? warn : i % 3 ? teal : dark,
        side * (0.34 + i * 0.028),
        -0.405,
        -0.693,
        0.017,
        0.007,
        0.012,
      )
  }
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
    box(g, i % 7 === 0 ? warn : i % 6 ? dark : teal, -0.54 + i * 0.061, 0.803, -0.998, 0.039, 0.016, 0.026)
  bake(g, false)
  root.traverse((o) => {
    if (o.isMesh) {
      o.receiveShadow = false
      o.castShadow = false
    }
  })
  const panelLight = new T.PointLight(0x7ce7ff, 0.39, 1.82, 2)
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
      particles(t, phase, y, heat)
      if (t - last > 0.085 || t < last) {
        last = t
        drawPanel(screen.image.getContext('2d'), 1024, 384, t, phase, y, speed, heat, power)
        screen.needsUpdate = true
      }
      fore.intensity = 0.25 + heat * (1.45 + 0.37 * Math.sin(t * 18))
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
      phase === 'entry'
        ? heat * heat
        : phase === 'lift'
          ? 0.43 * sm(250, 750, y) * (1 - sm(1350, 3100, y))
          : 0
    m.uniforms.temp.value = phase === 'entry' ? sm(0.25, 0.68, heat) : 0
    shards.visible = m.uniforms.density.value > 0.03
    guide.material.opacity = 0.05 + 0.06 * sm(2500, 11000, y)
  }
}
