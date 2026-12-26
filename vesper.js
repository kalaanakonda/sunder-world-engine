import * as T from 'three'
import {
  V,
  pi,
  tau,
  mix,
  clamp,
  sm,
  random,
  tex,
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
import { worldEngine, crane } from './vehicle.js'
const rand = random(5218),
  field = Float32Array.from({ length: 65536 }, () => rand() * 2 - 1)
function n(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z),
    ix = a & 255,
    iz = (b & 255) * 256,
    jx = (a + 1) & 255,
    jz = ((b + 1) & 255) * 256
  x -= a
  z -= b
  return mix(
    mix(field[iz + ix], field[iz + jx], sm(0, 1, x)),
    mix(field[jz + ix], field[jz + jx], sm(0, 1, x)),
    sm(0, 1, z),
  )
}
function river(z) {
  return 118 + Math.sin(z * 0.009) * 54 + Math.sin(z * 0.018) * 13 + 0.16 * z
}
export function height(x, z) {
  let r = Math.sqrt(x * x + (z + 13) * (z + 13)),
    f = sm(8, 46, r),
    e = sm(32, 250, r),
    k = sm(430, 2600, r)
  let d = Math.abs(x - river(z)),
    bank = sm(8 + e * 5, 42 + e * 15, d)
  let v = n(x * 0.0012 + 8, z * 0.0012)
  let m = Math.pow(clamp(0.56 + v * 0.59), 2) * k * 0.57 * sm(5300, 2200, r)
  let g = n(x * 0.013, z * 0.013) * 0.62 + 0.31 * n(x * 0.03, z * 0.03) + 0.13 * n(x * 0.077, z * 0.077)
  let h = (g * 12 + 1) * f + e * (28 * n(x * 0.006, z * 0.006) + 8 * Math.abs(n(x * 0.018, z * 0.018)))
  h += m * (326 + 152 * n(x * 0.0027, z * 0.0027) + 86 * n(x * 0.005, z * 0.005) + 32 * n(x * 0.009, z * 0.009))
  h += 0.067 * n(x * 0.38, z * 0.38) + 0.048 * n(x * 0.97, z * 0.97) + 0.26 * n(x * 0.13, z * 0.13)
  return mix(-5.6, h, bank) * sm(2, 10, Math.hypot(x, z + 27))
}
function ground(root) {
  const N = 368,
    geo = new T.PlaneGeometry(1, 1, N, N)
  geo.rotateX(-pi / 2)
  const p = geo.attributes.position,
    c = [],
    uv = geo.attributes.uv
  let warp = (x) => {
    let f = Math.abs(x) * 2
    return Math.sign(x) * (f * 33 + Math.pow(f, 3) * 206 + Math.pow(f, 8) * 7900)
  }
  for (let i = 0; i < p.count; i++) {
    let x = warp(p.getX(i)),
      z = warp(p.getZ(i)) - 13,
      y = height(x, z)
    p.setXYZ(i, x, y, z)
    uv.setXY(i, x / 4.5, z / 4.5)
    let v = clamp(
      0.87 + 0.23 * n(x * 0.008, z * 0.008) + 0.13 * n(x * 0.061, z * 0.061) + 0.12 * n(x * 0.21, z * 0.21),
      0.44,
      1.18,
    )
    let path = sm(1.25, 3.85, Math.abs(x + 0.4 * Math.sin(z * 0.41)))
    v *= mix(0.87, 1, path) * mix(0.5, 1, sm(-4, 1, y))
    c.push(v, v * (0.86 + 0.08 * n(x * 0.16, z * 0.16)), v * 0.83)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  geo.computeVertexNormals()
  let sand = mat(0xffffff, 0.93, 0.025, {
    vertexColors: true,
    map: tex('sand'),
    normalMap: tex('sand-n', 1, 1, false),
    normalScale: new T.Vector2(0.57, 0.57),
    roughnessMap: tex('sand-r', 1, 1, false),
  })
  sand.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 loc;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nloc=position;')
    s.fragmentShader =
      'varying vec3 loc;uniform sampler2D stone;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
  vec3 base=texture2D(map,vMapUv).rgb;
  float farv=smoothstep(7.,170.,length(vViewPosition));
  vec2 macro=mat2(.76,-.65,.65,.76)*loc.xz;
  vec2 warp=texture2D(stone,macro*.0017+vec2(.72,.31)).rg;
  vec3 grain=texture2D(stone,vMapUv*.062+loc.y*.013+warp*.82).rgb;
  vec3 dist=texture2D(stone,macro*.0033+warp*.41).rgb;
  vec3 broad=texture2D(map,macro*.016+warp*.19).rgb*mix(vec3(1.),dist*2.25+.49,farv);
  diffuseColor.rgb*=1.-.17*smoothstep(.3,.84,warp.x+grain.r);
  float strata=.5+.5*sin(loc.y*1.17+grain.r*7.);
  float cliffs=smoothstep(.23,.61,1.-abs(normalize(cross(dFdx(loc),dFdy(loc))).y));
  diffuseColor.rgb*=mix(mix(base,broad,.14+.78*farv)*(.8+grain*1.3),grain*(.74+.27*strata),cliffs);
  `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,.84*smoothstep(25.,235.,length(vViewPosition))));',
    )
    s.uniforms.stone = { value: tex('basalt') }
  }
  let a = mesh(root, geo, sand)
  a.castShadow = false
  const water = mat(0x2a4551, 0.28, 0.48, {
    normalMap: tex('sand-n', 96, 135, false),
    normalScale: new T.Vector2(0.19, 0.29),
  })
  mesh(root, new T.PlaneGeometry(15000, 15000), water, 0, -3.82, 0).rotation.x = -pi / 2
}
function shard(detail, seed) {
  const random = () => {
    seed = Math.imul(seed, 16807) | 0
    return (seed >>> 0) / 4294967296
  }
  const g = new T.IcosahedronGeometry(1, detail),
    p = g.attributes.position,
    uv = g.attributes.uv
  let v = V()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    let { x, y, z } = v,
      rough = 0.9 + n(x * 2 + y, z * 2 + seed) * 0.24 + n(y * 5, x * 4 + z) * 0.13
    y = Math.min(0.61 + y * 0.12, y)
    p.setXYZ(i, x * rough + 0.17 * y, y * rough, z * rough)
    uv.setXY(i, x * 0.5 + 0.18 * y + 0.5, z * 0.52 + y * 0.42 + 0.5)
  }
  g.computeVertexNormals()
  return g
}
function stonework(root) {
  const stone = mat(0xffffff, 0.97, 0, {
    map: tex('basalt'),
    normalMap: tex('basalt-n', 1, 1, false),
    normalScale: new T.Vector2(0.86, 0.86),
    roughnessMap: tex('basalt-r', 1, 1, false),
  })
  for (let k = 0; k < 5; k++) {
    let count = [2400, 930, 680, 460, 210][k]
    instances(
      root,
      shard([0, 1, 2, 3, 5][k], k * 41),
      stone,
      count,
      (o, i) => {
        let a = rand() * tau,
          r = rand() ** 1.4 * [33, 48, 75, 160, 470][k],
          x = Math.cos(a) * r,
          z = Math.sin(a) * r - 12
        if (k > 1 && r < 19) x += (x < 0 ? -1 : 1) * (4 + rand() * 3)
        let h = height(x, z),
          s = [0.046, 0.14, 0.38, 1.82, 6.5][k] * (0.21 + rand() ** 2)
        if (Math.abs(x) < 4 && z > -36 && z < 11) s = Math.min(0.09, s)
        if (k > 2 && Math.abs(x) < 27 && z > -13 && z < 34) s *= 0.087
        o.position.set(x, h - s * 0.07, z)
        o.rotation.set(rand() * 0.58, a, rand() * 0.49)
        o.scale.set(s, s * (0.33 + rand() * 0.68), s * (0.58 + rand()))
        let v = 0.43 + rand() * 0.9
        return new T.Color(v, v * (0.81 + rand() * 0.25), v * 0.86)
      },
      k > 1,
    )
  }
  const material = mat(0xffffff, 0.89, 0.05, {
    vertexColors: true,
    map: tex('basalt', 4, 6),
    normalMap: tex('basalt-n', 4, 6, false),
  })
  for (let j = 0; j < 5; j++) {
    let geo = new T.CylinderGeometry(0.8, 1.48, 1, 28, 34, false),
      p = geo.attributes.position,
      colors = []
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        z = p.getZ(i),
        y = p.getY(i) + 0.5
      let v = n(2 * x + j, z * 2) + n(x * 5, z * 5) * 0.29,
        layer = n(y * 15, j + 3)
      let r = 0.87 + 0.23 * v + 0.12 * layer + 0.13 * n(x * 4 + j + y * 4, z + y * 7) + 0.05 * n(y * 30, x + z)
      p.setXYZ(i, x * r + y * 0.19, y + 0.053 * v * y + 0.005 * n(x * 8, z * 8), z * r)
      let a = 0.7 + 0.24 * layer + 0.18 * v + 0.15 * n(x + z, y * 28)
      colors.push(a, a * 0.89, a * 0.83)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    instances(
      root,
      geo,
      material,
      32,
      (o, i) => {
        let a = rand() * tau,
          r = 115 + rand() ** 2 * 870,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r
        if (i < 4) {
          x = (i % 2 ? 1 : -1) * (39 + rand() * 24 + 34 * Math.floor(i / 2))
          z = -32 - rand() * 52
        }
        let y = height(x, z),
          s = (7 + rand() * 16) * (0.84 + r / 520)
        if (i < 4) s = 6 + rand() * 8
        else s *= mix(0.87, 0.43, sm(170, 805, r))
        if (Math.abs(x - river(z)) < 24) s *= 0.1
        if (Math.abs(x) < 48 && z > 0) s *= 0.16
        o.position.set(x, Math.min(y, 18) - s * 1.24, z)
        o.rotation.y = a
        o.scale.set(s, s * (1.74 + rand() * 3.94), s * (0.6 + rand() * 0.72))
        return new T.Color().setScalar(0.56 + rand() * 0.49)
      },
      true,
    )
  }
}
function hamlet(root) {
  const ochre = mat(0xab704a, 0.94, 0.01, { map: tex('basalt') }),
    plaster = mat(0xe8ceb4, 0.87, 0, { map: tex('sand') }),
    wood = mat(0x432c20),
    glazed = mat(0x2f4954, 0.58),
    lamp = lit(0xff943a, 4.2),
    linen = mat(0xbe7241, 0.85, 0, { side: T.DoubleSide })
  const g = group(root),
    wind = []
  function house(x, z, r) {
    let y = height(x, z) - 0.5,
      a = group(g, x, y, z),
      h = 1.55 + r * (0.84 + rand())
    a.rotation.y = rand() * tau
    cyl(a, rand() > 0.46 ? plaster : ochre, 0, h * 0.5 - 0.44, 0, r, r * 1.17, h + 0.88, 12)
    cyl(a, wood, 0, h, 0, r * 1.19, r * 1.22, 0.21, 12)
    sphere(a, rand() > 0.75 ? glazed : plaster, 0, h + 0.1, 0, r, r * 0.72, r, 12)
    for (let j = 0; j < 6; j++) {
      let b = group(a)
      b.rotation.y = ((j + 0.25) * pi) / 3
      box(b, wood, 0, h - 0.8, r * 1.04, 0.81, 1.25, 0.18)
      box(b, lamp, 0, h - 0.75, r * 1.04 + 0.11, 0.49, 0.83, 0.12)
      box(b, wood, 0, h - 0.65, r * 1.04 + 0.2, 0.56, 0.055, 0.1)
    }
    cyl(a, wood, 0, h + r * 0.7, 0, 0.054, 0.08, r * 0.84, 6)
    if (rand() < 0.4) box(a, linen, 0.65, h + r * 0.97, 0, 1.38, 0.59, 0.05)
  }
  for (let j = 0; j < 9; j++) {
    let z = -40 - j * 69,
      x = river(z) + (j % 2 ? -1 : 1) * 45
    for (let i = 0; i < 14; i++) house(x + (i % 4) * 7 + rand() * 3, z - (i >> 2) * 8, 1.72 + rand() * 1.62)
  }
  for (let i = 0; i < 12; i++) house(-28 - (i % 3) * 7, -11 - (i >> 2) * 7, 2.2 + rand())
  for (let [x, z] of [
    [-19, -23],
    [24, -39],
    [38, -71],
    [-64, 7],
    [61, -149],
  ]) {
    let y = height(x, z),
      h = 12 + rand() * 6
    cyl(g, ochre, x, y + h * 0.41, z, 1.12, 2.3, h * 0.94, 14)
    for (let j = 0; j < 5; j++)
      cyl(g, j === 3 ? plaster : wood, x, y + h * (0.8 + j * 0.04), z, 1.65, 1.65, 0.37, 14)
    let axle = group(root, x, y + h * 0.92, z + 1.92)
    for (let j = 0; j < 6; j++) {
      let b = group(axle)
      b.rotation.z = (tau * j) / 6
      box(b, wood, 0, 3, 0, 0.14, 6.1, 0.14)
      let sail = new T.PlaneGeometry(1.14, 4.63, 5, 8),
        p = sail.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * pi + 0.89) * 0.28 + p.getY(i) * 0.053)
      sail.computeVertexNormals()
      mesh(b, sail, j % 3 ? linen : plaster, 0.58, 3.64, 0)
      for (let j = 1; j < 5; j++) box(b, wood, 0.54, 1.42 + j, 0.051, 1.16, 0.042, 0.053)
    }
    sphere(axle, wood, 0, 0, 0.02, 0.58)
    bake(axle)
    wind.push(axle)
  }
  bake(g)
  return (dt) => wind.forEach((w, i) => (w.rotation.z += dt * (0.36 + 0.045 * i)))
}
function storm(g) {
  let R = random(306),
    geo = new T.BufferGeometry(),
    ps = [],
    uv = []
  for (let i = 0; i < 4000; i++) {
    let x = R() * 85,
      y = R() ** 2 * 17,
      z = R() * 92
    if (x > 84.6) x -= 1
    let len = 0.035 + R() * 0.24
    ps.push(x, y, z, x, y, z)
    uv.push(0, 0, len, 0.013)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const m = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying float a;uniform float time;
 void main(){
 vec3 p=position;p.x+=time*(11.+p.y*.35);p.y+=sin(.41*p.z+time*1.1)*.55;
 p.xz=mod(p.xz-cameraPosition.xz,vec2(85.,92.))-vec2(42.5,46.)+cameraPosition.xz;
 p.xy+=uv;vec4 v=modelViewMatrix*vec4(p,1.);a=.43*(1.-smoothstep(6.,42.,-v.z))*smoothstep(.2,2.,-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float a;void main(){gl_FragColor=vec4(.85,.59,.37,a);}`,
  })
  const dust = new T.LineSegments(geo, m)
  g.add(dust)
  dust.frustumCulled = false
  const map = new T.TextureLoader().load('maps/haze.webp'),
    fog = []
  for (let i = 0; i < 68; i++) {
    let s = new T.Sprite(
      new T.SpriteMaterial({ map, color: 0xe7b88c, transparent: true, depthWrite: false, opacity: 0.17 }),
    )
    s.scale.set(32 + R() * 65, 3 + R() * 10, 1)
    let z = R() * 188 - 155
    s.position.z = z
    fog.push([s, R() * 280, R()])
    g.add(s)
  }
  return (t, cam) => {
    m.uniforms.time.value = t
    for (let [s, start, r] of fog) {
      let x = ((start + t * (4.6 + 4 * r)) % 280) - 140,
        z = s.position.z
      s.position.set(x, height(x, z) + 1, z)
      s.material.rotation = Math.sin(t * 0.27 + r * 6) * 0.092
      s.material.opacity = (0.13 + r * 0.22) * sm(5, 24, Math.hypot(x - cam.position.x, z - cam.position.z))
    }
  }
}
export function desert(scene) {
  const root = group(scene)
  ground(root)
  stonework(root)
  const wind = hamlet(root),
    stormFx = storm(root),
    engine = worldEngine(root),
    tender = crane(root)
  root.visible = false
  return {
    root,
    engine,
    tender,
    update(t, dt, camera, deploy, burn, phase, age) {
      wind(dt)
      stormFx(t, camera)
      engine.update(t, deploy, burn)
      tender.update(t, phase, camera.position.y, engine.root, age)
    },
  }
}
