import * as T from 'three'
import { V, tau, sm, clamp, random, group, mat, lit, metal, mesh, cyl, box, ring, bake, glow } from './kit.js'

// Unresolved distant salvoes. Trail vertices follow the curved path at
// different emission times, so the smoke hangs behind each falling motor.
function rain(scene) {
  const count = 352,
    segments = 54,
    rng = random(9)
  const g = new T.InstancedBufferGeometry()
  const vertices = [],
    ind = []
  for (let i = 0; i <= segments; i++) {
    vertices.push(-1, i / segments, 0, 1, i / segments, 0)
    let a = i * 2
    if (i < segments) ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  g.setIndex(ind)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const start = [],
    slope = [],
    params = []
  for (let i = 0; i < count; i++) {
    const near = i < 92,
      cluster = near ? i % 3 : i % 11
    const direction = near ? 0 : cluster * 2.39996
    const r = near ? 156 + cluster * 39 : 188 + cluster * 48
    start.push(
      Math.sin(direction) * r + (rng() - 0.5) * (near ? 41 : 170),
      near ? 103 + cluster * 36 + rng() * 14 : 355 + cluster * 21 + 50 * rng(),
      -Math.cos(direction) * r + rng() * 41,
    )
    slope.push((rng() - 0.5) * (near ? 85 : 380), rng() * 36 + 5, (rng() - 0.5) * (near ? 95 : 340))
    params.push(
      rng(),
      (near ? 1.34 : 2.52) + rng() * 1.16,
      (near ? 0.315 : 0.53) * (0.66 + rng() ** 2 * 1.74),
      cluster,
    )
  }
  g.setAttribute('source', new T.InstancedBufferAttribute(new Float32Array(start), 3))
  g.setAttribute('arc', new T.InstancedBufferAttribute(new Float32Array(slope), 3))
  g.setAttribute('params', new T.InstancedBufferAttribute(new Float32Array(params), 4))
  g.instanceCount = count
  const material = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    uniforms: { clock: { value: 0 }, density: { value: 1 } },
    vertexShader: `
 attribute vec3 source,arc;
 attribute vec4 params;
 uniform float clock,density;
 varying vec4 trail;
 varying vec2 identity;
 vec3 path(float u){
  vec3 p=source+vec3(arc.x,0.,arc.z)*(u*(1.47-.47*u));
  p.y=mix(source.y,arc.y,u*(.38+.62*u));
  p.x+=1.34*sin(u*11.+params.x*78.)*u;
  return p;
 }
 void main(){
   float age=mod(clock+params.w*1.48+params.x*2.66,5.24)/params.y;
   float d=position.y;
   float u=age-d*.76;
   vec3 p=path(u);
   vec4 mv=viewMatrix*vec4(p,1.);
   vec3 v=mat3(viewMatrix)*(path(u+.001)-p);
   vec2 right=normalize(vec2(-v.y,v.x)+.0001);
   float billow=sin(u*117.+params.x*187.)*.26+sin(u*246.+params.w*9.)*.16;
   float s=max(params.z,-mv.z*.0009);
   float width=s*(2.+(3.+billow)*d);
   mv.xy+=right*(width*position.x+billow*d*s*2.6);
   float vis=smoothstep(.01,.125,u)*(1.-smoothstep(.92,1.,u))*smoothstep(6.,39.,-mv.z);
   trail=vec4(position.x,d,vis*density,params.x);
   identity=vec2(u,params.w);
   gl_Position=projectionMatrix*mv;
   if(u<-.08||u>1.08)gl_Position.z=gl_Position.w*2.;
 }`,
    fragmentShader: `
 varying vec4 trail;
 varying vec2 identity;
 void main(){
   float x=abs(trail.x), d=trail.y;
   float q=identity.x*218.+trail.w*156.;
   float turbulent=.5+.25*sin(q+4.*trail.x)+.25*cos(q*2.47-7.*trail.x);
   float envelope=(1.-smoothstep(.06,.62+.4*turbulent,x))*(1.-smoothstep(.08,1.,d));
   float heat=exp(-d*7.7);
   float center=exp(-x*x*36.);
   float flame=exp(-d*63.)*(1.-smoothstep(.1,.72,x));
   vec3 col=mix(vec3(.11,.075,.064),vec3(.68,.365,.134),heat)*(.72+.54*turbulent);
   col+=vec3(4.8,1.28,.16)*heat*center*(.54+.72*turbulent)+vec3(12.,5.,1.46)*flame;
   float a=trail.z*envelope*(.42+heat*.42+flame)*(.39+.61*trail.w);
   if(a<.003)discard;
   gl_FragColor=vec4(col,min(1.,a));
 }`,
  })
  material.forceSinglePass = true
  const m = new T.Mesh(g, material)
  m.frustumCulled = false
  m.renderOrder = 5
  m.name = 'Burning fallout • distant salvos'
  scene.add(m)
  return (t, y) => {
    material.uniforms.clock.value = t + 1.88
    material.uniforms.density.value = 1 - sm(350, 1020, y)
  }
}

function skiff(parent) {
  const root = group(parent),
    body = group(root)
  const hull = metal(0x4f5554, 0.61),
    dark = metal(0x22272b),
    glass = mat(0x6d9baf, 0.14, 0.79),
    ash = metal(0x937968),
    white = lit(0xffd5a0, 3.1),
    ice = lit(0x94e5ff, 6),
    red = lit(0xff2605, 4)
  box(body, hull, 0, 0.22, 0, 2.55, 1.92, 7.91, 0.55)
  box(body, dark, 0, -0.24, 0.08, 2.84, 1.14, 7.59, 0.45)
  box(body, glass, 0, 0.42, 3.61, 2.31, 1.15, 1.32, 0.35)
  for (let i = -1; i <= 1; i++) box(body, dark, 0.74 * i, 0.4, 4.23, 0.072, 1.04, 0.07)
  box(body, hull, 0, -0.57, 3.74, 2.34, 0.65, 1.19, 0.22)
  for (let s of [-1, 1]) {
    box(body, hull, s * 2.04, 0.21, -0.34, 3.6, 0.42, 2.11, 0.083).rotation.y = s * 0.23
    box(body, dark, s * 1.32, 0.36, -0.53, 0.16, 1.32, 4.21)
    for (let i = 0; i < 7; i++) {
      box(body, i === 1 ? ash : hull, s * 1.45, 0.26, -2.36 + 0.56 * i, 0.13, 1.24, 0.51, 0.04)
      box(body, white, s * 1.53, 0.56, -2.32 + 0.56 * i, 0.055, 0.077, 0.14)
    }
    for (let a of [-1, 1]) {
      const pod = group(body, s * (a === 1 ? 2.81 : 3.46), 0, a * 1.97 - 0.4)
      box(pod, hull, -s * 0.7, 0.11, 0, 1.47, 0.46, 0.84, 0.072)
      cyl(pod, hull, 0, 0, 0, 0.85, 0.74, 1.29, 24)
      cyl(pod, dark, 0, 0.75, 0, 0.75, 0.9, 0.32, 24)
      for (let i = 0; i < 12; i++) {
        let j = group(pod)
        j.rotation.y = (i * tau) / 12
        box(j, ash, 0, 0.04, 0.813, 0.066, 1.18, 0.071)
      }
      ring(pod, dark, 0, -0.71, 0, 0.594, 0.104, 28)
      cyl(pod, ice, 0, -0.75, 0, 0.49, 0.33, 0.17, 24)
      box(pod, s === -1 ? red : ice, s * 0.81, 0.1, 0, 0.18, 0.12, 0.115)
      glow(root, 0x6abfff, pod.position.x, -0.94, pod.position.z, 2.42, 0.7)
    }
    box(body, dark, s * 1.05, 1, -3.16, 0.116, 1.8, 1.2).rotation.z = -s * 0.34
    cyl(body, dark, s * 0.84, 1.58, -2.07, 0.02, 0.041, 1.75, 6)
  }
  for (let i = 0; i < 7; i++) box(body, hull, 0, -0.841, -2.57 + 0.62 * i, 2.27, 0.12, 0.42)
  bake(body, false)
  const beam = group(root, 0, -1, 2.47)
  const cone = mesh(
    beam,
    new T.ConeGeometry(6, 42, 24, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.FrontSide,
      vertexShader: `varying float h;varying vec3 norm,eye;void main(){vec4 p=modelViewMatrix*vec4(position,1.);norm=normalMatrix*normal;eye=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying float h;varying vec3 norm,eye;void main(){float a=abs(dot(normalize(norm),normalize(eye)));gl_FragColor=vec4(.35,.67,1.,pow(h,2.)*.41*a);}`,
    }),
    0,
    -21,
    0,
  )
  glow(root, 0x91dfff, 0, -1, 2.49, 4.5, 0.86)
  return { root, beam }
}

export function incursion(scene) {
  const root = group(scene),
    fallout = rain(root)
  const craft = skiff(root)
  const flight = [craft.root, craft.root.clone(), craft.root.clone()]
  root.add(...flight.slice(1))
  // Ember sheets drift between the shadowed facades at different depths.
  const rng = random(493)
  const points = new T.BufferGeometry()
  points.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 1840 }, () => rng()),
      3,
    ),
  )
  const dust = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
 uniform float clock;varying float hot;
 void main(){
 float v=position.z*156.-95.,w=clock*(.38+position.y*.6)+v;
 vec3 p=vec3(mod(position.x*34.+clock*(1.+.35*sin(v)),34.)-17.,
 mod(32.*position.y-clock*(.9+position.x)+.76*sin(w*3.),32.),v+sin(w*2.)*1.8);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 hot=(.56+.4*sin(w*8.))*smoothstep(0.,7.,-mv.z)*(1.-smoothstep(28.,79.,-mv.z));
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(56./max(.2,-mv.z),.65,5.);
 }`,
      fragmentShader: `varying float hot;void main(){gl_FragColor=vec4(3.4,.76,.117,hot*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  dust.frustumCulled = false
  root.add(dust)
  return (t, y, earth) => {
    root.visible = earth && y < 1020
    if (!root.visible) return
    dust.material.uniforms.clock.value = t
    dust.visible = y < 46
    fallout(t, y)
    for (let i = 0; i < flight.length; i++) {
      const a = t * 0.21 + i * 2.34
      const ship = flight[i]
      ship.position.set(
        10.8 * Math.cos(a),
        26 + i * 7 + Math.sin(t * 0.83 + i) * 1.35,
        80 - ((t * 9.4 + 108 + i * 61) % 198),
      )
      ship.rotation.set(
        0.046 + 0.03 * Math.sin(t * 0.8),
        Math.PI + 0.245 * Math.sin(a),
        -0.094 * Math.cos(a),
        'YXZ',
      )
      ship.visible = ship.position.z > -91
    }
    craft.beam.rotation.z = 0.19 + 0.33 * Math.sin(t * 0.81)
    craft.beam.rotation.x = 0.37 + 0.18 * Math.sin(t * 0.61)
  }
}
