import * as T from 'three'
import { Batch, V, tint, tau, random } from './build.js'
import { signs } from './signs.js'

const coal = 0x232629,
  blue = 0x263543,
  cream = 0xd5d4c8,
  red = 0xb6401e,
  metal = 0x777e82
const nav = tint(0xff2e17, 6),
  green = tint(0x54ff8e, 4.1),
  lamp = tint(0xffeace, 8.2)

// Search and rescue rotorcraft. Sections run aft to forward and carry
// independent upper/lower radii for a flattened keel and bubble canopy.
function fuselage(b, m, strobe) {
  const rings = [
    [-3.31, 0.28, 0.29, 0.34, 0.29],
    [-2.54, 0.64, 0.51, 0.72, 0.23],
    [-1.89, 0.99, 0.82, 1.01, 0.03],
    [-1.18, 1.08, 0.98, 1.11, 0],
    [0.14, 1.11, 0.994, 1.13, 0],
    [1.14, 1.09, 0.99, 1.09, 0],
    [1.77, 1.03, 0.96, 1, -0.01],
    [2.29, 0.94, 0.88, 0.797, -0.041],
    [2.79, 0.695, 0.71, 0.54, -0.134],
    [3.04, 0.359, 0.341, 0.285, -0.249],
    [3.13, 0.056, 0.062, 0.058, -0.26],
  ]
  function pt(i, j) {
    const [z, w, lo, hi, y] = rings[i],
      phi = (j * tau) / 16
    return V(Math.sin(phi) * w, y + Math.cos(phi) * (Math.cos(phi) < 0 ? lo : hi), z)
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < 16; j++) {
      const J = Math.min(j, 15 - j)
      const glass = (i >= 6 && i <= 8 && J < 5) || (i >= 2 && i <= 5 && J >= 1 && J < 5)
      const color = glass ? 0x112330 : J >= 5 ? (J === 5 ? red : blue) : i === 1 ? red : cream
      b.quad(glass ? m.autoGlass : m.hard, color, pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1))
      if (glass && (i === 2 || i === 4 || i === 6 || i === 8))
        b.beam(m.metal, coal, pt(i, j), pt(i, j + 1), 0.058)
      if (glass && (j === 0 || j === 1 || j === 5 || j === 11 || j === 15))
        b.beam(m.hard, blue, pt(i, j), pt(i + 1, j), 0.056)
    }
  b.rod(m.hard, cream, V(0, 0.34, -2.6), V(0, 1.26, -7.91), 0.353, 0.106, 10)
  for (const [z, y] of [
    [-5.71, 0.88],
    [-6.19, 0.967],
  ])
    b.rod(m.hard, red, V(0, y, -Math.abs(z)), V(0, y + 0.049, z - 0.262), 0.206, 0.191, 10)
  b.beam(m.hard, red, V(0, 0.73, -7.54), V(0, 2.74, -8.27), 0.175, 0.67)
  b.beam(m.hard, cream, V(0, 2.56, -8.22), V(0, 2.84, -8.32), 0.19, 0.69)
  b.box(m.hard, blue, 0, 1.26, -6.21, 3.08, 0.128, 0.722)
  b.box(strobe, 0xffffff, 0, 2.907, -8.31, 0.176, 0.135, 0.196)
  for (const s of [-1, 1]) {
    b.box(m.hard, red, 1.51 * s, 1.33, -6.21, 0.072, 0.47, 0.731)
    b.box(m.light, s === 1 ? nav : green, 1.57 * s, 1.49, -6.08, 0.077, 0.093, 0.093)
    b.rod(m.hard, blue, V(s * 0.39, 0.82, -1.87), V(s * 0.39, 0.82, 0.28), 0.392, 0.45, 12)
    b.rod(m.metal, metal, V(s * 0.39, 0.96, -1.66), V(s * 0.39, 1.1, -2.29), 0.251, 0.2, 10)
    b.rod(m.hard, coal, V(s * 0.39, 1.1, -2.282), V(s * 0.39, 1.107, -2.296), 0.166, 0.166, 10)
    b.face(m.ink, 0xffffff, s * 0.993, -0.416, -0.37, 0.855, 0.21, (s * Math.PI) / 2, signs.port)
    b.rod(m.metal, metal, V(s * 1.12, -1.42, -2.03), V(s * 1.12, -1.42, 1.95), 0.067, 0.071, 8)
    b.rod(m.metal, metal, V(s * 1.12, -1.42, 1.95), V(s * 1.12, -1.21, 2.38), 0.071, 0.06, 8)
    for (const z of [-1.31, 1.06])
      b.rod(m.metal, metal, V(s * 0.56, -0.719, z), V(s * 1.12, -1.42, z), 0.069, 0.051, 7)
  }
  b.cylinder(m.metal, metal, 0, 1.44, -0.27, 0.212, 0.78, 10, 0.101)
  b.cylinder(m.hard, blue, 0, 1.89, -0.27, 0.315, 0.177, 10)
  b.cylinder(m.hard, blue, 0, -0.974, 1.74, 0.28, 0.44, 12)
  b.cylinder(m.light, lamp, 0, -1.205, 1.74, 0.209, 0.054, 12)
  b.face(m.glow, tint(0xffdda8, 0.47), 0, -1.26, 1.79, 1.29, 1.29)
}
function rotor(parent, m, tail = false) {
  const b = new Batch(tail ? 'Tail rotor' : 'Main rotor', parent),
    size = tail ? 0.885 : 5.37
  const width = tail ? 0.096 : 0.193
  for (let i = 0; i < (tail ? 3 : 4); i++) {
    const a = (i * tau) / (tail ? 3 : 4)
    const blade = (low, high, color) =>
      b.box(
        m.hard,
        color,
        Math.sin(a) * (low + high) * 0.5,
        0,
        Math.cos(a) * (low + high) * 0.5,
        width,
        0.047,
        high - low,
        a,
      )
    blade(0, size * 0.9, coal)
    blade(size * 0.9, size * 0.966, cream)
    blade(size * 0.966, size, red)
  }
  const g = b.finish(false, false)
  if (tail) {
    g.position.set(0.217, 1.45, -7.934)
    g.rotation.z = Math.PI / 2
  } else g.position.set(0, 1.94, -0.27)
  return g
}
function lightShaft(group) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.FrontSide,
    vertexShader: `
      varying vec3 wN;
      varying vec3 eye;
      varying float depth;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        wN=normalize(normalMatrix*normal);
        eye=-p.xyz;
        depth=uv.y;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec3 wN;
      varying vec3 eye;
      varying float depth;
      void main(){
        float crossSection=abs(dot(normalize(wN),normalize(eye)));
        float falloff=mix(.034,.28,pow(depth,3.))*smoothstep(.0,.18,depth);
        float light=falloff*smoothstep(.01,.68,crossSection);
        gl_FragColor=vec4(1.,.85,.64,light);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const cone = new T.Mesh(new T.CylinderGeometry(0.139, 4.72, 1, 24, 1, true), mat)
  cone.name = 'Rescue • shaft'
  group.add(cone)
  return cone
}

export function rescue(group, m) {
  const root = new T.Group()
  group.add(root)
  root.name = 'Air rescue'
  const strobe = m.light.clone()
  strobe.name = 'Navigation • pulse'
  const air = new Batch('SAR 04', root)
  fuselage(air, m, strobe)
  const body = air.finish(false, true)
  const main = rotor(body, m),
    tail = rotor(body, m, true)
  const beam = lightShaft(root)
  const spot = new Batch('Searchlight projection', root)
  spot.deck(m.glow, tint(0xffe0ab, 0.48), 0, 0.028, 0, 9.32, 9.32)
  spot.deck(m.glow, tint(0xffecda, 0.116), 0, 0.03, 0, 5.62, 5.62)
  const foot = spot.finish(false, false)
  const source = V(0, 0, 0),
    dir = V(0, 0, 0),
    up = V(0, 1, 0)
  return {
    update(y, t) {
      root.visible = y < 181
      if (!root.visible) return
      // Counterclockwise patrol orbit clear of all adjacent rooftops and masts.
      const a = t * 0.216 + 0.42,
        co = Math.cos(a),
        si = Math.sin(a)
      body.position.set(8.41 * co, 25.28 + Math.sin(0.63 * t) * 1.26, 12.5 - 42.1 * si)
      body.rotation.set(
        -0.069 + 0.022 * Math.sin(1.38 * t),
        Math.atan2(-8.41 * si, -42.1 * co),
        0.147 * Math.abs(si),
        'YXZ',
      )
      main.rotation.y = t * 33.4
      tail.rotation.y = -t * 51.1
      strobe.color.setHex(0xff260c).multiplyScalar(0.12 + 8.6 * Math.pow(Math.max(0, Math.sin(t * 7.2)), 12))
      source.set(0, -1.247, 1.74).applyQuaternion(body.quaternion).add(body.position)
      foot.position.set(7.4 * Math.sin(t * 0.57), 0, body.position.z - 9.22 * co + 1.33 * Math.sin(t * 1.37))
      dir.copy(source).sub(foot.position)
      beam.position.copy(source).lerp(foot.position, 0.5)
      beam.scale.y = dir.length()
      beam.quaternion.setFromUnitVectors(up, dir.normalize())
    },
  }
}

export function drift(group, m) {
  const R = random(101331)
  const geo = new T.BufferGeometry(),
    count = 575,
    world = new Float32Array(count * 3),
    tone = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    world[3 * i] = R(-11, 11)
    world[3 * i + 1] = R(0.15, 11)
    world[3 * i + 2] = R(-61, 65)
    const c = tint(R() < 0.54 ? 0xf2b568 : 0xe4d4c3, R(0.56, 1.22))
    tone[3 * i] = c.r
    tone[3 * i + 1] = c.g
    tone[3 * i + 2] = c.b
  }
  geo.setAttribute('position', new T.BufferAttribute(world, 3))
  geo.setAttribute('color', new T.BufferAttribute(tone, 3))
  const time = { value: 0 }
  const shader = new T.ShaderMaterial({
    uniforms: { clock: time },
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float clock;
      varying vec3 tint;
      varying float intensity;
      void main() {
        vec3 p=position;
        p.x+=1.8*sin(clock*.38+p.z*.46)+.6*cos(clock*.87+p.y);
        p.z=mod(p.z+64.+clock*.64,128.)-64.;
        p.y+=.3*cos(clock*.49+p.x)+.16*sin(clock*1.4+p.z);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(18./max(1.,-q.z),.84,4.);
        intensity=smoothstep(.85,3.,-q.z)*(1.-smoothstep(16.,42.,-q.z))*(.44+.26*sin(p.x+clock*1.27));
        tint=color;
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying float intensity;
      void main(){
        gl_FragColor=vec4(tint,intensity*(1.-smoothstep(.12,.5,distance(gl_PointCoord,vec2(.5)))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const dust = new T.Points(geo, shader)
  dust.name = 'Airborne dust'
  group.add(dust)
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, -0.54, 0, -0.31, -0.33, 0.045, -0.44, -0.016, 0.16, -0.26, 0.22, 0.079, 0, 0.5, 0.071, 0.32, 0.18,
        0.15, 0.42, -0.09, 0.127, 0.19, -0.36, 0.038, 0, -0.06, -0.038,
      ],
      3,
    ),
  )
  leaf.setIndex([8, 1, 0, 8, 2, 1, 8, 3, 2, 8, 4, 3, 8, 5, 4, 8, 6, 5, 8, 7, 6, 8, 0, 7])
  leaf.computeVertexNormals()
  const flying = new T.InstancedMesh(leaf, new T.MeshLambertMaterial({ side: T.DoubleSide }), 418)
  const src = Array.from({ length: flying.count }, (_, i) => {
    const sz = R(0.075, 0.227)
    flying.setColorAt(i, tint(R() < 0.81 ? 0xcd8b3d : 0xd1c3a6, R(0.85, 1.33)))
    return [R(-5.3, 5.3), R(0, 128), R(0, tau), sz]
  })
  flying.name = 'Leaves • gusts'
  flying.frustumCulled = false
  group.add(flying)
  const o = new T.Object3D()
  return {
    update(y, t) {
      dust.visible = flying.visible = y < 48
      if (!dust.visible) return
      time.value = t
      for (let i = 0; i < src.length; i++) {
        const [x, z, phase, size] = src[i]
        const a = phase + t * 1.42,
          lift = 0.5 + 0.5 * Math.sin(a)
        const gust = 0.5 + 0.5 * Math.sin(t * 0.71 + z * 0.13)
        const height = 0.13 + lift * lift * (0.52 + gust * 3.38) + 0.28 * gust
        o.position.set(
          x + (1.04 + 1.23 * gust) * Math.sin(a * 0.69) + gust * 0.94,
          height,
          ((z + 3.28 * t + 1.1 * Math.cos(a)) % 128) - 64,
        )
        o.rotation.set(a * 2.31, phase + 2.13 * t, a * 1.34)
        o.scale.set(size * 0.55, size, size)
        o.updateMatrix()
        flying.setMatrixAt(i, o.matrix)
      }
      flying.instanceMatrix.needsUpdate = true
    },
  }
}
