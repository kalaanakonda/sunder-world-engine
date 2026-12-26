import * as T from 'three'
import { V, tau, tex, mat } from './kit.js'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'

// Local +Y points along the flight path. The reference point is the nose,
// so surface contact and the start of the motor wake are separated by one hull.
export const hullLength = 8
function hull(detail) {
  const parts = []
  const add = (geo, color, x = 0, y = 0, z = 0, angle = 0) => {
    geo.translate(x, y, z).rotateY(angle)
    if (geo.index) geo = geo.toNonIndexed()
    const vert = geo.attributes.position
    const colors = new T.BufferAttribute(new Float32Array(vert.count * 3), 3)
    const base = new T.Color(color)
    for (let j = 0; j < vert.count; j++) {
      const a = Math.max(0, -vert.getY(j) - 6.8)
      const f = 1 - 0.17 * a
      colors.setXYZ(j, base.r * f, base.g * f, base.b * f)
    }
    geo.setAttribute('color', colors)
    parts.push(geo)
  }
  const white = 0xe3e1d6,
    graphite = 0x212936,
    red = 0xc64112,
    alloy = 0x788187
  const section = (top, bottom, r1, r2, color) => {
    const g = new T.CylinderGeometry(r1, r2, bottom - top, detail ? 32 : 10, 1, true)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * (bottom - top) * 0.63)
    add(g, color, 0, -0.5 * (top + bottom))
  }
  section(0, 0.41, 0.003, 0.226, graphite)
  section(0.41, 1.12, 0.226, 0.393, graphite)
  section(1.12, 1.54, 0.393, 0.422, alloy)
  section(1.54, 1.98, 0.422, 0.43, red)
  section(1.98, 5.68, 0.43, 0.43, white)
  section(5.68, 5.91, 0.43, 0.43, graphite)
  section(5.91, 6.26, 0.43, 0.43, red)
  section(6.26, 7.53, 0.43, 0.43, white)
  section(7.53, 7.86, 0.43, 0.364, graphite)
  section(7.86, 8, 0.364, 0.382, alloy)
  add(new T.CylinderGeometry(0.364, 0.364, 0.02, 16), 0xff8131, 0, -7.97)
  const fin = (angle, y, s, color) => {
    const profile = new T.Shape()
    profile.moveTo(0.38, 0)
    profile.lineTo(0.42 + s * 0.77, -s * 0.95)
    profile.lineTo(0.42 + s * 0.82, -s * 1.41)
    profile.lineTo(0.38, -s * 1.23)
    profile.closePath()
    const blade = new T.ExtrudeGeometry(profile, {
      depth: 0.058,
      bevelEnabled: detail,
      bevelSize: 0.018,
      bevelThickness: 0.012,
      bevelSegments: 1,
    })
    add(blade, color, 0, -y, -0.029, angle)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4
    fin(a, 6.45, 1, graphite)
    fin(a, 3.79, 0.65, alloy)
    if (detail) {
      add(new T.BoxGeometry(0.079, 4.88, 0.106), alloy, 0.426, -4.93, 0, a + 0.55)
      add(new T.BoxGeometry(0.095, 0.52, 0.125), graphite, 0.436, -6.68, 0, a + 0.55)
      add(new T.BoxGeometry(0.099, 0.075, 0.128), red, 0.436, -6.53, 0, a + 0.55)
      add(new T.BoxGeometry(0.021, 0.44, 0.189), graphite, 0.43, -2.58, 0, a)
      for (let j = 0; j < 6; j++)
        add(new T.BoxGeometry(0.025, 0.017, 0.145), white, 0.433, -2.41 - j * 0.046, 0, a)
      add(new T.BoxGeometry(0.89, 0.035, 0.069), red, 0.779, -7.53, 0, a)
    }
  }
  if (detail) {
    for (let d of [2.08, 2.19, 3.35, 4.81, 5.6, 6.34, 7.42])
      add(new T.TorusGeometry(0.433, 0.015, 5, 30).rotateX(Math.PI * 0.5), graphite, 0, -d)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      add(new T.BoxGeometry(0.041, 0.25, 0.058), alloy, 0.403, -7.63, 0, a)
    }
  }
  const merged = mergeGeometries(parts)
  for (let p of parts) p.dispose()
  return merged
}
export function airframes(scene, count) {
  const material = mat(0xffffff, 0.48, 0.38, {
    vertexColors: true,
    map: tex('alloy'),
    normalMap: tex('alloy-n', 1, 1, false),
    normalScale: new T.Vector2(0.23, 0.23),
    roughnessMap: tex('alloy-r', 1, 1, false),
    fog: false,
  })
  const lod = [false, true].map((detail, i) => {
    const m = new T.InstancedMesh(hull(detail), material, count)
    m.name = detail ? 'Interceptor • close detail' : 'Interceptor • distant'
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
    return m
  })
  const obj = new T.Object3D(),
    nose = V(0, 1, 0),
    color = new T.Color()
  return {
    begin() {
      for (const m of lod) m.count = 0
    },
    place(pos, dir, size, roll, inbound, camera) {
      const distance = pos.distanceTo(camera.position)
      if (size < 0.001 || distance < size * 1.6) return
      const model = lod[+(size * 68 > distance)]
      obj.position.copy(pos)
      obj.quaternion.setFromUnitVectors(nose, dir)
      obj.rotateY(roll)
      obj.scale.setScalar(size)
      obj.updateMatrix()
      model.setMatrixAt(model.count, obj.matrix)
      color.setHex(inbound ? 0xfffaf0 : 0x8db4c9)
      model.setColorAt(model.count++, color)
    },
    end() {
      for (const m of lod) {
        m.visible = !!m.count
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
    },
  }
}

// One shaded, expanding plume per flight path. Advect samples at fixed release
// positions to avoid dragging a string of sprites along with the missile.
export function vapor(scene, count) {
  const points = 192
  const data = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  data.instanceCount = points * count
  function attr(name) {
    const a = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4, false, points)
    a.setUsage(T.DynamicDrawUsage)
    data.setAttribute(name, a)
    return a
  }
  const origin = attr('origin'),
    end = attr('dest'),
    control = attr('mid'),
    state = attr('state')
  const atlas = new T.TextureLoader().load('maps/vapor.png')
  atlas.flipY = false
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { vaporMap: { value: atlas }, vacuum: { value: 0 }, clock: { value: 0 } },
    vertexShader: `
  attribute vec4 origin,mid,dest,state;
  varying vec2 coord;
  varying vec3 shade;
  varying float opacity;
  uniform float vacuum,clock;
  float hash(float x){return fract(sin(x)*31672.395);}
  void main(){
    float j=mod(float(gl_InstanceID),192.);
    float id=floor(float(gl_InstanceID)/192.);
    float spacing=state.y/190.;
    float offset=j+fract(state.x/spacing);
    float age=offset/190.;
    float k=state.x-offset*spacing;
    float size=state.z;
    if(k<0.||k>origin.w||size<=0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 vel=mix(mid.xyz-origin.xyz,dest.xyz-mid.xyz,k);
    vec3 c=mix(mix(origin.xyz,mid.xyz,k),mix(mid.xyz,dest.xyz,k),k);
    float ageSec=age*state.y*state.w;
    float seed=100.*id+floor(state.x/spacing)-j;
    float r=hash(seed+47.);
    float v=hash(seed+684.);
    float radius=size*(.46+2.85*sqrt(age)+age*3.1)*(1.-vacuum*.56);
    float cellSize=spacing*length(vel)*2.;
    vec3 dir=normalize(vel);
    c-=dir*size*8.;
    float flow=k*length(dest.xyz-origin.xyz)/size;
    float w=flow*.37+id*70.+clock*.91;
    vec3 eddy=vec3(sin(w*.49)+sin(w*.17),sin(w*.25),cos(w*.66+flow*.1));
    c+=radius*(eddy*.22+vec3(r-.5,v-.5,hash(seed+107.)-.5)*.51)*smoothstep(0.,.32,age);
    c+=vec3(3.1,1.25,.72)*ageSec*ageSec*(1.-vacuum);
    vec4 mv=viewMatrix*vec4(c,1.);
    float distance=-mv.z;
    radius=max(radius*(.79+.46*r),cellSize*.79);
    vec2 p=position.xy;
    float rot=(r-.5)*1.28+ageSec*(v-.5)*2.2;
    p=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*p;
    mv.xy+=p*radius;
    float cell=floor(v*15.999);
    coord=(vec2(mod(cell,4.),floor(cell*.25))+vec2(.5)+position.xy*vec2(.489,-.489))*.25;
    float density=clamp(cellSize/radius,.017,1.2);
    opacity=(1.-smoothstep(.08,1.,age))*mix(.84,.26,vacuum)*density;
    opacity*=smoothstep(.003,.04,k)*smoothstep(2.,12.,distance/size);
    opacity*=mix(.45,1.,smoothstep(.05,.36,length(cross(normalize(cameraPosition-c),dir))));
    shade=mix(vec3(.60,.54,.47),vec3(.46,.54,.68),vacuum);
    shade*=mix(.6,1.06,smoothstep(0.,.21,age))*(.91+.19*r);
    shade+=vec3(4.74,1.15,.038)*exp(-age*55.);
    gl_Position=projectionMatrix*mv;
  }`,
    fragmentShader: `
  uniform sampler2D vaporMap;
  varying vec2 coord;
  varying vec3 shade;
  varying float opacity;
  void main(){
    vec3 v=texture2D(vaporMap,coord).rgb;
    float a=v.r*opacity;
    if(a<.002)discard;
    float light=v.g/max(.015,v.r);
    gl_FragColor=vec4(shade*(.23+light*light*1.36),min(.94,a));
  }`,
  })
  const obj = new T.Mesh(data, material)
  obj.name = 'Exhaust • advected condensate'
  obj.frustumCulled = false
  obj.renderOrder = 6
  scene.add(obj)
  let n = 0
  return {
    begin(t, vacuum) {
      n = 0
      material.uniforms.clock.value = t
      material.uniforms.vacuum.value = vacuum
    },
    put(a, b, m, k, span, size, duration, stop) {
      origin.setXYZW(n, a.x, a.y, a.z, Math.min(1, stop))
      end.setXYZW(n, b.x, b.y, b.z, 0)
      control.setXYZW(n, m.x, m.y, m.z, 0)
      state.setXYZW(n, k, span, size, duration)
      n++
    },
    end() {
      obj.visible = n > 0
      data.instanceCount = n * points
      for (const a of [origin, end, control, state]) a.needsUpdate = true
    },
  }
}
