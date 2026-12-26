import * as T from 'three'
import { random, V, tau, sm, mix, clamp, mat, tex } from './kit.js'

// Each discharge samples a curved world-space path at successively older times.
// The motor, exhaust and turbulent wake share a single instanced draw.
export function barrage(scene) {
  const rng = random(1729),
    count = 72,
    samples = 86
  const data = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  data.instanceCount = count * samples
  const attr = (name, size) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(count * size), size, false, samples)
    a.setUsage(T.DynamicDrawUsage)
    data.setAttribute(name, a)
    return a
  }
  const start = attr('origin', 3),
    end = attr('dest', 3),
    control = attr('mid', 3),
    state = attr('state', 4)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tick: { value: 0 } },
    vertexShader: `
 attribute vec3 origin,dest,mid;
 attribute vec4 state;
 uniform float tick;
 varying vec2 q;varying vec4 tint;varying float motor;
 float rand(float n){return fract(sin(n)*23549.771);}
 void main(){
 float id=float(gl_InstanceID);float i=mod(id,86.);
 float age=max(0.,(i-1.)/84.);
 float k=state.x-age*state.y;
 q=position.xy;
 if(k<0.||k>1.||state.z<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
 float size=state.z;
 vec3 c=mix(mix(origin,mid,k),mix(mid,dest,k),k);
 vec3 vel=mix(mid-origin,dest-mid,k);
 vec4 mv=viewMatrix*vec4(c,1.);
 vec2 d=normalize((mat3(viewMatrix)*vel).xy+.0001);
 float alpha=smoothstep(0.,.045,k)*(1.-smoothstep(.992,1.,k));
 vec3 fire=state.w>0.?vec3(5.,1.55,.35):vec3(.58,2.15,4.7);
 float seed=floor(id/86.);
 float flicker=1.+.19*sin(81.*tick+seed);
 motor=0.;
 if(i<.5){
   motor=1.;mv.xy+=q*size*6.*flicker;
   tint=vec4(fire*2.,alpha);
 }else if(i<1.5){
   motor=2.;mv.xy+=(d*(q.y-1.)*3.8+vec2(d.y,-d.x)*q.x*.39)*size;
   tint=vec4(fire*1.7,alpha);
 }else{
   float eddy=sin(32.*k+seed)*.9+cos(71.*k+seed*3.)*.32;
   mv.xy+=(vec2(eddy+1.7,cos(seed+k*16.))*.76+vec2(rand(id),rand(id+2.))-.5)*age*size*3.;
   mv.xy+=q*(.6+age*2.9)*size*(.86+.35*rand(id+5.));
   tint=vec4(mix(fire*.12+vec3(.37),fire,exp(-age*28.)),alpha*pow(1.-age,1.53)*.79);
 }
 gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `
 varying vec2 q;varying vec4 tint;varying float motor;
 void main(){
 float r=length(q);
 float a=motor<.5?1.-smoothstep(.03,1.,r):motor<1.5?exp(-r*6.)*(1.-smoothstep(.6,1.,r)):pow(max(0.,1.-abs(q.x)),1.35)*(.5+.5*q.y);
 gl_FragColor=vec4(tint.rgb,tint.a*a);
 }`,
  })
  const mesh = new T.Mesh(data, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  scene.add(mesh)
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
  return (t, phase, age, camera) => {
    shards.visible = phase === 'end' && age > 12 && age < 21
    if (shards.visible) {
      const a = age - 12
      shards.material.emissiveIntensity = 5 * Math.exp(-a * 0.75)
      bits.forEach((b, i) => {
        const r = a * 145,
          s = b.size * sm(0, 0.6, a) * (1 - sm(7, 9, a))
        tr.position
          .copy(forward)
          .multiplyScalar(805 - r * b.z)
          .addScaledVector(up, r * b.y)
        tr.position.x += r * b.x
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
    mesh.visible = street || lift || space || (entry && age < 12)
    if (!mesh.visible) return
    material.uniforms.tick.value = t
    for (let i = 0; i < count; i++) {
      let { seed, side, offset, h, range, arc, duration, inbound } = traces[i]
      let k = (t / duration + seed) % 1.28,
        a,
        b,
        m,
        w,
        trail = 0.24
      if (street) {
        if (i > 29) {
          state.setXYZW(i, 0, 0, 0, 0)
          continue
        }
        a = V(offset * 97, 112 + h * 99, -300 - range * 108)
        b = V(side * (9 + range * 170), -12, -107 + h * 169)
        if (i < 2) {
          k = phase === 'street' ? 1 + (age - (i === 0 ? 4 : 9)) / 2.85 : 2
          b = i === 0 ? V(-18.4, 15, 5) : V(18.4, 17, -32)
          a = V(-b.x * 4, 192, -320)
          inbound = true
        }
        m = a
          .clone()
          .lerp(b, 0.49)
          .add(V(arc * 47, 19, 0))
        w = i < 2 ? 0.96 : 0.79 + seed * 0.63
      } else if (lift && age < 12.7) {
        a = V(offset * 790, 820 + h * 635, -710)
        b = V(side * (60 + 392 * seed), -10, range * 870 - 86)
        m = a
          .clone()
          .lerp(b, 0.53)
          .add(V(arc * 309, 151, 45))
        w = (1.28 + seed * 1.75) * (1 - sm(10.8, 12.7, age))
        if (i > 39) w = 0
      } else {
        const p = space ? age / 26 : entry ? 1 : 0
        const f = sm(0.21, 1, p),
          angle = 0.345 - 1.75 * f
        const rad = 560 + 1920 * range
        a = V(offset * (0.42 + p), Math.sin(angle) + arc * (0.28 + p * 0.5), -Math.cos(angle)).multiplyScalar(
          rad,
        )
        b = V(side * (0.03 + h * 0.65), -0.45 + seed * 0.7, 0.56 + seed * 0.44).multiplyScalar(rad * 0.51)
        m = a
          .clone()
          .lerp(b, 0.68)
          .add(V(side * (0.035 + 0.2 * seed), 0.14 + arc * 0.43, -0.13).multiplyScalar(rad))
        a.add(camera.position)
        b.add(camera.position)
        m.add(camera.position)
        w = rad * (0.00125 + seed * 0.0015) * (lift ? sm(12.7, 15, age) : entry ? 1 - sm(0, 11, age) : 1)
        trail = 0.128
      }
      if (!inbound) [a, b] = [b, a]
      start.setXYZ(i, a.x, a.y, a.z)
      end.setXYZ(i, b.x, b.y, b.z)
      control.setXYZ(i, m.x, m.y, m.z)
      state.setXYZW(i, k, trail, w, inbound ? 1 : -1)
    }
    for (let a of [state, start, end, control]) a.needsUpdate = true
  }
}
