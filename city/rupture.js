import * as T from 'three'
import { Batch, V, random, tint, tau } from './build.js'

import { rubble } from './rubble.js'

// Two existing fires and six fresh wounds share a fixed shader budget.
// Positions are set by missile contacts, never by the time on the radio.
const budget = 8

function turbulence() {
  function volume(bytes, n) {
    const tex = new T.Data3DTexture(bytes, n, n, n)
    tex.format = T.RedFormat
    tex.minFilter = tex.magFilter = T.LinearFilter
    tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
    tex.unpackAlignment = 1
    tex.needsUpdate = true
    return tex
  }
  const field = { value: volume(new Uint8Array([121]), 1) }
  new T.FileLoader().setResponseType('arraybuffer').load('city/thermal.bin', (data) => {
    if (data.byteLength !== 64 ** 3) return
    const old = field.value
    field.value = volume(new Uint8Array(data), 64)
    old.dispose()
  })
  return field
}

// Local smoke volume. Advection is faster in the flame core. The density
// domain folds as the hot column expands and rolls over in the crosswind.
const march = `
  uniform highp sampler3D field;
  uniform vec3 origin;
  uniform vec3 lower;
  uniform vec3 upper;
  uniform float scale;
  uniform float life;
  uniform float clock;
  varying vec3 entry;
  float n(vec3 p){return texture(field,p).r;}
  float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
  void main(){
    vec3 ray=normalize(entry-cameraPosition);
    vec3 boundary=mix(lower,upper,step(vec3(0.),ray));
    vec3 available=(boundary-entry)/(ray+vec3(.000001));
    float lengthWS=min(available.x,min(available.y,available.z));
    if(lengthWS<.001)discard;
    float age=max(0.,life);
    float explosion=exp(-2.55*age);
    float ignite=smoothstep(0.,.085,age);
    float dt=lengthWS/35.;
    float jitter=.32+.36*hash(gl_FragCoord.xy);
    vec3 p=(entry-origin+ray*(jitter*dt))/scale;
    vec3 stepP=ray*(dt/scale);
    p.x*=-sign(origin.x);
    stepP.x*=-sign(origin.x);
    vec3 radiance=vec3(0.);
    float through=1.;
    float swirl=clock*.24+origin.z*.45;
    for(int i=0;i<35;i++){
      vec3 v=p;
      p+=stepP;
      float h=max(0.,v.y);
      float spread=min(1.,h*.055);
      float shift=1.51+spread*2.74+.68*sin(h*.35-swirl);
      vec2 spine=vec2(v.x-shift,v.z-h*.125+1.87*sin(h*.145+swirl*.58));
      float size=4.24+spread*3.29;
      float r2=dot(spine,spine);
      float cap=min(31.7,age*4.55+7.9);
      if(v.y>cap || v.y< -6.3 || r2>size*size*3.5)continue;
      vec3 q=vec3(spine.x,v.y,spine.y);
      vec3 lift=vec3(.24*clock,-3.23*clock,.46*clock);
      vec3 u=(q+lift)*.035;
      float warp=n(u*.59+vec3(.3,.24,.1))-.5;
      u+=vec3(warp*.088,-.053*warp,.08*warp);
      float broad=n(u);
      float fold=n(u*2.25+vec3(-.115*swirl,.06*swirl,.2));
      float fine=n(u*5.2-vec3(.03*swirl,0.,0.));
      float textureField=broad*.62+fold*.28+fine*.1;
      float radial=1.-sqrt(r2)/size;
      float vertical=(1.-smoothstep(8.92,10.21,abs(v.z)))*smoothstep(-5.6,-1.8,v.y)*(1.-smoothstep(min(18.,cap-5.),min(31.7,cap),v.y));
      float column=smoothstep(.04,.66,radial+(textureField-.52)*1.63)*vertical;
      float wall=smoothstep(-1.,.46,v.x);
      float edge=1.-smoothstep(8.1,10.2,v.x);
      float flameShape=1.-length(vec3((v.x-1.52)*.262,(v.y-.37)*.21,v.z*.196));
      float flameNoise=n((v+lift*1.92)*vec3(.108,.054,.088)+.085*warp);
      float f=flameNoise*.54+fold*.31+fine*.15;
      float tongue=max(0.,flameShape+(f-.49)*1.92-(broad-.5)*.36);
      float flare=smoothstep(.13,.76,tongue)*smoothstep(-5.3,-2.86,v.y);
      float blastR=1.8+6.95*(1.-exp(-age*8.));
      float front=length(v-vec3(1.1,age*2.7,0.))/blastR;
      float flash=smoothstep(-.19,.23,1.-front+(f-.5)*1.34+(fold-.51)*.59)*explosion;
      flash*=.44+.91*smoothstep(.31,.69,f);
      flash*=smoothstep(-6.29,-4.21,v.y)*(1.-smoothstep(cap-2.5,cap,v.y))*(1.-smoothstep(8.2,10.15,abs(v.z)));
      float density=column*1.18+.92*flare+flash*1.52;
      density*=wall*edge*ignite;
      if(density<.006)continue;
      float sunlight=clamp(.19+.38*(.55-broad)+.21*spine.x/size-.20*spine.y/size,.018,.69);
      float scatter=n(u+vec3(-.037,.067,-.083));
      sunlight*=.38+1.32*(1.-scatter);
      vec3 soot=mix(vec3(.006,.005,.005),vec3(.171,.128,.094),sunlight);
      soot*=.69+.73*(1.-column);
      float bounce=exp(-.22*abs(v.y-1.3))*(.42+.63*fold);
      soot+=vec3(.39,.048,.004)*bounce;
      float temp=flare*(.17+1.18*f)*(.59+.64*fine)+flash*1.77;
      float redHeat=exp(-.047*dot(q,q))*exp(-.81*abs(h-2.3))*(.84+.66*f);
      soot+=redHeat*vec3(.87,.132,.016);
      vec3 ember=vec3(2.93,.095,.004)*temp+vec3(3.66,1.12,.058)*pow(temp,3.)+vec3(2.9,2.2,1.31)*pow(max(0.,temp-.86),2.);
      float alpha=1.-exp(-density*dt);
      radiance+=through*alpha*(soot+ember);
      through*=1.-alpha;
      if(through<.021)break;
    }
    float alpha=1.-through;
    if(alpha<.006)discard;
    vec3 outColor=radiance/max(.001,alpha);
    float haze=smoothstep(109.,360.,distance(entry,cameraPosition));
    outColor=mix(outColor,vec3(.78,.53,.36),haze*.45);
    gl_FragColor=vec4(outColor,alpha*(1.-smoothstep(190.,420.,distance(entry,cameraPosition))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

function plume(parent, origin, scale, life, clock, field) {
  const side = Math.sign(origin.x)
  const size = V(11.46, 38.3, 23.4).multiplyScalar(scale)
  const center = origin.clone().addScaledVector(V(-4.7 * side, 12.67, -1.16), scale)
  const lower = center.clone().addScaledVector(size, -0.5),
    upper = center.clone().addScaledVector(size, 0.5)
  const material = new T.ShaderMaterial({
    uniforms: {
      field,
      life,
      clock,
      origin: { value: origin },
      lower: { value: lower },
      upper: { value: upper },
      scale: { value: scale },
    },
    vertexShader: `
      varying vec3 entry;
      void main(){
        entry=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(entry,1.);
      }
    `,
    fragmentShader: march,
    transparent: true,
    depthWrite: false,
  })
  const vol = new T.Mesh(new T.BoxGeometry(size.x, size.y, size.z), material)
  vol.name = 'Thermal column • participating medium'
  vol.position.copy(center)
  vol.renderOrder = 4
  parent.add(vol)
  return (x, y, z, k) => {
    origin.set(x, y, z)
    vol.position.set(x - Math.sign(x) * 4.7 * k, y + 12.67 * k, z - 1.16 * k)
    vol.scale.setScalar(k / scale)
    material.uniforms.scale.value = k
    lower.copy(vol.position).addScaledVector(size, (-0.5 * k) / scale)
    upper.copy(vol.position).addScaledVector(size, (0.5 * k) / scale)
  }
}

// All wall materials share the same damage field. Screen-space masks would
// slide under head movement, so wounds and soot are measured in world space.
function scorch(m, ages, field, clock, centers) {
  for (const mat of [...m.facade, m.simple, m.metal, m.hard, m.granite, m.road]) {
    const prior = mat.onBeforeCompile,
      key = mat.customProgramCacheKey()
    const isWall = m.facade.includes(mat)
    const paving = mat === m.granite || mat === m.road
    mat.customProgramCacheKey = () => key + ' / thermal ' + isWall + ' ' + paving
    mat.onBeforeCompile = function (shader, renderer) {
      prior.call(this, shader, renderer)
      Object.assign(shader.uniforms, {
        cityWounds: { value: centers },
        cityAges: ages,
        thermalField: field,
        cityClock: clock,
      })
      shader.fragmentShader =
        `
        uniform vec4 cityWounds[${budget}];
        uniform float cityAges[${budget}];
        uniform float cityClock;
        uniform highp sampler3D thermalField;
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 damageWS=cameraPosition-vViewPosition*mat3(viewMatrix);
        if(abs(damageWS.x)<32.&&damageWS.y<54.&&abs(damageWS.z)<90.){
          int spot=0;
          float nearest=1.e6;
          for(int i=0;i<${budget};i++){
            if(cityAges[i]<0.)break;
            vec3 d=damageWS-cityWounds[i].xyz;
            ${paving ? 'd.y=0.;' : ''}
            float ds=dot(d,d);
            if(ds<nearest){ nearest=ds; spot=i; }
          }
          float since=cityAges[spot];
          if(since>0.){
            vec4 mark=cityWounds[spot];
            vec3 off=(damageWS-mark.xyz)/mark.w;
            float nearFire=length(off);
            float pulse=.79+.16*sin(cityClock*9.8+off.y)+.14*cos(cityClock*14.73+off.z);
            float explosion=exp(-since*3.46);
            ${
              paving
                ? `float distanceXZ=length(off.xz);
              float trail=max(0.,1.-abs(off.z+abs(off.x)*.24)*.15);
              outgoingLight+=vec3(1.,.126,.017)*trail*exp(-distanceXZ*.106)*(.23*pulse+2.86*explosion);`
                : `if(abs(off.x)<4.2&&abs(off.y)<24.){
               float scar=texture(thermalField,vec3(off.yz*.102,.024)).r-.5;
               float rough=texture(thermalField,vec3(off.yz*.453,.14)).r-.5;
               float edge=length(off.yz*vec2(1.08,.92))+1.7*scar+.78*rough;
               if(edge<4.55 * smoothstep(.0,.16,since)&&abs(off.x)<${isWall ? '1.2' : '.63'}&&damageWS.y>6.35)discard;
               float damage=length(vec2((off.y-2.)*.76,off.z))+.92*scar+rough;
               float soot=1.-smoothstep(4.5,8.2,damage);
               outgoingLight*=1.-soot*.91;
               outgoingLight+=vec3(2.32,.32,.016)*pulse*exp(-1.3*abs(edge-4.56))*(.54+scar);
             }
             outgoingLight+=vec3(1.,.147,.012)*(.27*pulse+5.*explosion)*exp(-nearFire*.136);`
            }
          }
        }
        #include <opaque_fragment>
      `,
        )
    }
  }
}

function ruins(root, m, origin, scale, id) {
  const b = new Batch('Collapsed facade • ' + (id + 1), root)
  const R = random(917472 + id * 1771)
  const s = Math.sign(origin.x) || 1,
    x = origin.x,
    y = origin.y,
    z = origin.z
  const at = (depth, h, offset) => V(x - depth * s * scale, y + h * scale, z + offset * scale)
  const surface = [0x302820, 0x211c19, 0x49382a, 0x594338, 0x483732]
  const steel = 0x332d28
  const panel = (mat, color, d, h, o, w, height, span) => {
    const p = at(d, h, o)
    b.box(mat, color, p.x, p.y, p.z, w * scale, height * scale, span * scale)
  }
  // Shadowed, open rooms behind the blown-out curtain wall.
  panel(m.simple, 0x151315, -4.2, 0, 0, 0.4, 13.4, 12.8)
  for (const j of [-1, 1]) {
    panel(m.simple, 0x292626, -2.1, 0, j * 6.1, 4.42, 13.2, 0.38)
    panel(m.simple, 0x36302b, -2.1, 6.3 * j, 0, 4.42, 0.37, 12.8)
  }
  for (let f = -1; f <= 1; f++) {
    const h = f * 3.56 - 0.53
    panel(m.simple, 0x302621, -1.76, h, 0, 3.99, 0.32, 10.78)
    panel(m.light, tint(0xff5418, 0.46), -1.23, h + 0.24, R(-1.1, 1.1), 2.5, 0.04, R(2.8, 5.9))
    for (let k = 0; k < 11; k++) {
      const o = (k - 5) * 0.86
      const q = at(R(0.45, 1.6), h - R(0, 0.69), o)
      b.beam(m.simple, surface[R(0, 5) | 0], at(-0.27, h, o), q, R(0.14, 0.41), R(0.52, 0.89))
      if (R() < 0.64)
        b.beam(m.simple, steel, q, at(R(0.92, 2.46), h - R(0.53, 2.4), o + R(-0.87, 0.61)), R(0.046, 0.132))
    }
  }
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48,
      r = R(3.81, 5.16),
      dr = R(0.57, 1.32)
    const off = Math.cos(a) * r * 1.07,
      h = Math.sin(a) * r * 0.92
    const p = at(R(0.21, 1.14), h, off)
    b.beam(
      m.simple,
      surface[R(0, 5) | 0],
      p,
      at(R(-0.21, 0.32), h + Math.sin(a) * dr, off + Math.cos(a) * dr),
      R(0.23, 0.63),
      R(0.24, 0.89),
    )
    if (j % 3 === 0) {
      const q = at(R(0.42, 1.67), h - R(0.39, 1.77), off + R(-0.68, 0.72))
      b.beam(m.simple, 0x6d5040, p, q, 0.075)
      b.beam(m.simple, 0x403631, q, at(R(0.24, 2.02), q.y - y - R(0.67, 2.14), off + R(-0.58, 0.42)), 0.049)
    }
  }
  for (let j = 0; j < 6; j++) {
    const o = R(-4.4, 4.4)
    let p = at(0.47, 4.51, o)
    for (let k = 1; k < 8; k++) {
      const q = at(0.42 + Math.sin(k * 0.7) * 0.36, 4.51 - k * 0.92, o + Math.sin(k * 0.56) * 0.58 + 0.23 * k)
      b.beam(m.simple, steel, p, q, 0.056)
      p = q
    }
  }
  return b.finish(false, true)
}

// Fractured concrete, rotating window glass and incandescent debris share one
// instanced ballistic field. Gravity is integrated analytically per vertex.
function ejecta(group, centers, ages, clock) {
  const R = random(13699),
    count = 1848
  const geo = new T.InstancedBufferGeometry()
  const base = new T.OctahedronGeometry(1, 0)
  geo.setAttribute('position', base.attributes.position)
  geo.setAttribute('normal', base.attributes.normal)
  geo.instanceCount = count
  const randoms = new Float32Array(count * 4),
    vel = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const j = i % budget
    const type = i < 800 ? 0 : i < 1448 ? 1 : 2
    randoms.set([j, type, R(), R()], i * 4)
    vel.set([R(1.4, 8.2), R(-1.3, 9.4), R(-7, 7), R()], i * 4)
  }
  geo.setAttribute('seed', new T.InstancedBufferAttribute(randoms, 4))
  geo.setAttribute('velocity', new T.InstancedBufferAttribute(vel, 4))
  const mat = new T.ShaderMaterial({
    uniforms: { sites: { value: centers }, ages, clock },
    vertexShader: `
      uniform vec4 sites[${budget}];
      uniform float ages[${budget}];
      uniform float clock;
      attribute vec4 seed;
      attribute vec4 velocity;
      varying vec3 radiance;
      mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
      void main(){
        int id=int(seed.x);
        vec4 site=sites[id];
        float t=ages[id];
        float kind=seed.y;
        float r=seed.z;
        float delay=velocity.w;
        float side=sign(site.x);
        vec3 p=site.xyz;
        vec3 local=position;
        vec3 N=normal;
        if(kind<.5){
          float stepT=t-delay*.48;
          float b=stepT<7.6?stepT:mod(stepT-7.6+r*7.,8.6);
          bool surge=stepT<7.6;
          if(t<0.||stepT<0.||(!surge && delay>.27)){gl_Position=vec4(2.,2.,2.,1.);return;}
          vec3 v=velocity.xyz;
          v.x*=-side;
          if(!surge)v*=.4;
          p+=vec3(-.66*side,seed.w*6.-3.,r*7.-3.5);
          // First contact, restitution and sliding friction on the pavement.
          float speed=sqrt(v.y*v.y+19.64*p.y);
          float contact=(speed+v.y)/9.82;
          float air=min(b,contact);
          float after=max(0.,b-contact);
          float jump=speed*(.14+.14*r);
          float rebound=min(after,jump/4.91);
          float slide=1.-exp(-after*2.51);
          p+=v*air;
          p.xz+=v.xz*(.31*rebound+.27*slide);
          p.y+=rebound*(jump-4.91*rebound)-4.91*air*air;
          float size=(.038+.196*delay*delay)*(surge?1.52:.69)*(1.-smoothstep(6.4,7.59,b));
          float thick=seed.w>.55?.053:.44;
          local.z+=(.45-seed.w)*abs(local.x)+.38*local.y;
          local.x+=local.z*(seed.w-.5)*.7;
          local*=size*vec3(1.,thick,1.8);
          float road=smoothstep(5.91,6.1,abs(p.x))*(1.-smoothstep(14.7,14.96,abs(p.x)));
          #ifdef CONTACT
            float opacity=1.-smoothstep(.08,1.62,p.y);
            float radius=size*2.8+.44*(1.-opacity);
            radiance=vec3(position.xy,opacity);
            vec3 base=vec3(p.x,.019-road*.13,p.z)+vec3(position.x,0.,-position.y)*radius;
            gl_Position=projectionMatrix*viewMatrix*vec4(base,1.);
            return;
          #endif
          p.y+=size*thick+.009-road*.13;
          float settle=smoothstep(0.,.54,after);
          mat2 tilt=spin((8.2*air+r*7.)*(1.-settle));
          mat2 yaw=spin(4.5*air+slide*3.6+delay*64.);
          local.xy=tilt*local.xy;local.xz=yaw*local.xz;
          N.xy=tilt*N.xy;N.xz=yaw*N.xz;
          float lit=.31+.78*max(0.,dot(N,normalize(vec3(-.46,.24,-.85))));
          radiance=mix(vec3(.22,.16,.123),vec3(.42,.65,.73),step(.55,seed.w))*lit;
          radiance+=vec3(3.2,.47,.028)*exp(-b*1.54);
          radiance+=vec3(3.,1.86,.91)*pow(max(0.,dot(N,normalize(cameraPosition-p))),36.);
          radiance*=1.-settle*.72;
        }else if(kind<1.5){
          float b=mod(t+delay*3.4,3.4);
          if(t<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
          float pulse=exp(-max(0.,t)*1.3);
          if(t<1.6)b=max(0.,t-delay*.12);
          vec3 v=vec3(-side*velocity.x,velocity.y,velocity.z)*(.58+1.45*pulse);
          p+=vec3(-side*(2.+1.9*r),r*5.-2.5,seed.w*7.-3.5)+v*b;
          p.y-=3.8*b*b;
          v.y-=7.6*b;
          float width=.016+.033*seed.w;
          local=position*width+v*.024*position.y;
          radiance=vec3(7.37,1.78,.134)*(.65+r)*smoothstep(.0,.52,p.y)*(1.-smoothstep(1.3,3.4,b));
          if(p.y<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        }else{
          float b=mod(clock*1.4+delay*16.,16.);
          p.x=mod(seed.w*20.+clock*.96+sin(r*6.+clock),20.)-10.;
          p.y=16.-b+sin(clock*.84+r*76.);
          p.z=mod(r*128.+clock*2.4,128.)-64.;
          local*=vec3(.026,.015,.049)*(.38+delay);
          local.yz=spin(clock*3.2+seed.w)*local.yz;
          radiance=mix(vec3(.079,.057,.045),vec3(2.91,.61,.052),step(.81,seed.w));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(local+p,1.);
      }`,
    fragmentShader: `
      varying vec3 radiance;
      void main(){
        gl_FragColor=vec4(radiance,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Firebrands • facade fragments'
  mesh.frustumCulled = false
  // Reuse the ballistic solver for soft contact shadows beneath each shard.
  const footprint = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  footprint.setIndex(quad.index)
  footprint.setAttribute('position', quad.attributes.position)
  footprint.setAttribute('seed', geo.attributes.seed)
  footprint.setAttribute('velocity', geo.attributes.velocity)
  footprint.instanceCount = 800
  const shadow = new T.Mesh(
    footprint,
    new T.ShaderMaterial({
      defines: { CONTACT: 1 },
      uniforms: mat.uniforms,
      vertexShader: mat.vertexShader,
      fragmentShader: `
       varying vec3 radiance;
       void main(){
          float edge=1.-smoothstep(.12,.98,length(radiance.xy));
          gl_FragColor=vec4(.012,.009,.008,radiance.z*edge*.61);
       }`,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.name = 'Ballistic contact shadows'
  shadow.frustumCulled = false
  const cluster = new T.Group()
  cluster.add(mesh, shadow)
  group.add(cluster)
  return cluster
}

export function ruptures(group, m, clock) {
  const ages = { value: new Float32Array(budget).fill(-1) }
  const centers = Array.from({ length: budget }, () => new T.Vector4(0, 0, 0, 1))
  const field = turbulence()
  scorch(m, ages, field, clock, centers)
  const fragments = ejecta(group, centers, ages, clock)
  const solids = rubble(group, m, field)
  // Rooms are authored in local coordinates and mirrored at the west wall.
  // Their own masonry should remain visible inside the cut in the outer skin.
  const interior = { simple: m.simple.clone(), light: m.light }
  const slots = centers.map((center, id) => {
    const root = new T.Group()
    root.name = 'Structural failure • ' + (id + 1)
    group.add(root)
    const life = { value: -1 }
    const move = plume(root, V(18.4, 0, 0), 1, life, clock, field)
    const shell = ruins(root, interior, V(0, 0, 0), 1, id)
    root.visible = false
    return { root, life, move, shell, center }
  })
  let used = 0,
    last = 0
  function strike(x, y, z, power = 1, existing = 0) {
    if (
      ![x, y, z, power].every(Number.isFinite) ||
      Math.abs(Math.abs(x) - 18.4) > 1 ||
      y < 6.37 ||
      y > 52 ||
      power <= 0
    )
      return false
    let index = used
    for (let i = 0; i < used; i++) {
      const c = centers[i]
      if (Math.hypot(c.x - x, c.y - y, c.z - z) < 5.6 * c.w) {
        index = i
        break
      }
    }
    const e = slots[index]
    if (!e) return false
    const c = e.center
    const again = index < used
    if (!again) used++
    const k = T.MathUtils.clamp(again ? Math.hypot(c.w, 0.77 * power) : power, 0.53, 1.48)
    if (again) {
      x = c.x
      y = c.y
      z = c.z
    }
    c.set(x, y, z, k)
    e.move(x, y, z, k)
    e.shell.position.set(x, y, z)
    e.shell.scale.set(Math.sign(x) * k, k, k)
    ages.value[index] = e.life.value = existing || 0.001
    e.root.visible = true
    solids.fracture(x, y, z, power, !!existing)
    return true
  }
  function reset() {
    used = 0
    last = clock.value
    ages.value.fill(-1)
    for (const e of slots) e.root.visible = false
    solids.clear()
    strike(18.4, 23.8, 2, 1.05, 17)
    strike(-18.4, 28.7, -27, 0.84, 34)
  }
  reset()
  return {
    strike,
    reset,
    resolve: solids.resolve,
    update(t, y) {
      const dt = Math.max(0, Math.min(0.16, t - last))
      last = t
      solids.update(dt, y)
      fragments.visible = y < 97
      for (let i = 0; i < used; i++) {
        const e = slots[i]
        e.root.visible = y < 365
        e.shell.visible = y < 168
        e.life.value += dt
        ages.value[i] = e.life.value
      }
    },
  }
}
