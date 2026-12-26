import * as T from 'three'
import { Batch, V, random, tint } from './build.js'
import { signs } from './signs.js'
const charcoal = 0x34393a,
  alloy = 0x8a8d88,
  safety = 0xd84c16

function service(b, m, s, z) {
  const x = s * 23.3
  b.deck(m.road, 0xb5ada7, x + s * 13, 0.011, z, 34, 4.89, [0, 0, 6.8, 0.978])
  for (const k of [-1, 1]) {
    b.box(m.metal, charcoal, x, 0.313, z + 1.91 * k, 0.63, 0.62, 0.74)
    b.box(m.metal, alloy, x, 2.8, z + 1.91 * k, 0.21, 5.27, 0.21)
    b.box(m.hard, 0xa6a298, x, 5.61, z + 1.91 * k, 0.49, 0.61, 0.43)
    b.box(m.light, tint(0xff4411, 3), x, 5.96, z + 1.91 * k, 0.18, 0.13, 0.22)
    b.box(m.hard, 0x353736, x + 0.39 * s, 1.09, z + 1.91 * k, 0.93, 1.91, 0.61)
    b.box(m.hard, 0x858a87, x + 0.39 * s, 1.03, z + 1.91 * k, 0.99, 1.63, 0.67)
    for (let j = 0; j < 5; j++)
      b.box(m.metal, charcoal, x - 0.124 * s, 0.68 + 0.124 * j, z + 1.91 * k, 0.067, 0.051, 0.53)
  }
  b.box(m.metal, alloy, x, 4.94, z, 0.26, 0.29, 4.21)
  b.box(m.metal, charcoal, x, 4.36, z, 0.19, 0.87, 3.64)
  b.face(m.ink, 0xffffff, x - s * 0.114, 4.37, z, 3.49, 0.707, (-s * Math.PI) / 2, signs.clear)
  b.box(m.hard, 0x746d63, x - s * 0.94, 0.59, z, 0.718, 1.19, 3.33)
  b.box(m.hard, 0xd6ccb7, x - s * 0.94, 1.14, z, 0.74, 0.24, 3.36)
  for (let j = -3; j <= 3; j++) {
    b.beam(
      m.hard,
      safety,
      V(x - s * 1.311, 0.21, z + j * 0.434 - 0.124),
      V(x - s * 1.311, 1.007, z + j * 0.434 + 0.132),
      0.105,
      0.118,
    )
  }
  // Blast-screen bracing in the utility passage behind the checkpoint.
  b.box(m.hard, 0x30373d, x + s * 7.6, 1.85, z, 1.1, 4.27, 4.19)
  for (let i = 0; i < 9; i++) b.box(m.metal, 0x555a59, x + s * 7.02, i * 0.412 + 0.27, z, 0.074, 0.313, 4.22)
  for (const k of [-1, 1])
    b.beam(m.metal, 0x8d8d7d, V(x + s * 6.88, 0, z - 2 * k), V(x + s * 6.88, 4.12, z + 2 * k), 0.126)
}
function tower(b, m, x, z) {
  b.box(m.metal, 0x393a39, x, 0.017, z, 0.834, 0.291, 0.836)
  b.cylinder(m.hard, 0xdb4c15, x, 0.181, z, 0.39, 0.19, 12)
  for (let j = 0; j < 8; j++)
    b.cylinder(m.hard, j % 2 === 0 ? 0xe7dfc9 : safety, x, 0.42 + j * 0.34, z, 0.265, 0.343, 16)
  for (let j = 0; j < 4; j++) b.cylinder(m.metal, 0x898576, x, 0.284 + j * 0.68, z, 0.282, 0.059, 16)
  b.cylinder(m.metal, 0x54534e, x, 3.015, z, 0.296, 0.118, 16)
  b.cylinder(m.hard, 0x10171a, x, 3.082, z, 0.19, 0.044, 16)
  b.deck(m.ao, 0xffffff, x, 0.013, z, 1.72, 1.76)
  for (let k = 0; k < 2; k++) {
    const az = z + (k === 0 ? -1.16 : 1.23)
    b.box(m.metal, charcoal, x, -0.081, az, 0.461, 0.074, 0.446, 0.19 * k)
    b.cylinder(m.hard, safety, x, 0.301, az, 0.176, 0.69, 8, 0.037)
    b.cylinder(m.hard, 0xe0d7c3, x, 0.387, az, 0.107, 0.107, 8, 0.084)
  }
}
function noiseTexture() {
  const data = new Uint8Array(128 * 128)
  const R = random(18431)
  for (let i = 0; i < data.length; i++) data[i] = R(0, 256) | 0
  const tex = new T.DataTexture(data, 128, 128, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export function utilities(group, m) {
  const t = { value: 0 }
  const b = new Batch('District heat • service access', group)
  for (const s of [-1, 1]) for (const z of [27.4, -8.7, -50]) service(b, m, s, z)
  const stacks = [
    [-6.58, 11.1],
    [6.58, -19.12],
    [-6.58, -36.19],
  ]
  const vapour = new T.ShaderMaterial({
    uniforms: { clock: t, noiseMap: { value: noiseTexture() } },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 v;
      varying float phase;
      varying float range;
      void main(){
        v=uv;phase=color.r;
        vec4 q=modelViewMatrix*vec4(position,1.);
        range=-q.z;
        gl_Position=projectionMatrix*q;
      }
    `,
    fragmentShader: `
      uniform float clock;
      uniform sampler2D noiseMap;
      varying vec2 v;
      varying float phase;
      varying float range;
      float field(vec2 p){
        return texture2D(noiseMap,p*.0078125).r;
      }
      void main(){
        float t=clock*.54+phase;
        float rise=v.y;
        float bend=.036*sin(t*2.1+rise*8.)*rise+.232*rise*rise;
        vec2 p=vec2((v.x-.43-bend)*7.,(v.y-t*.53)*5.);
        float w=field(p*1.25)*.49+field(p*2.7-t*.17)*.27+field(p*4.91+t*.31)*.162+field(p*10.)*.078;
        float width=.043+.213*rise+.068*sin(rise*3.14159);
        float fog=1.-smoothstep(.05,width*2.03,abs(v.x-.43-bend+(w-.51)*(.07+rise*.33)));
        float fade=smoothstep(.0,.045,rise)*(1.-smoothstep(.11,.96,rise))*(1.-smoothstep(45.,84.,range));
        float a=fade*fog*smoothstep(.18,.82,w)*.51;
        gl_FragColor=vec4(1.21,1.04,.86,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  vapour.name = 'Steam • wind shear'
  vapour.userData.noCast = true
  stacks.forEach(([x, z], i) => {
    tower(b, m, x, z)
    for (const a of [0, 0.93]) {
      b.face(
        vapour,
        tint(0xffffff, i * 3.27 + a),
        x + 0.345 * Math.cos(a),
        5.47,
        z - 0.345 * Math.sin(a),
        4.92,
        4.91,
        a,
      )
    }
  })
  b.finish(false, true)
  return {
    update(y, time) {
      t.value = time
      b.group.visible = y < 157
    },
  }
}
