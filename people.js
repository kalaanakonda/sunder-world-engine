import * as THREE from 'three'

// Street actors, flight crew and first-person pressure gloves.
// Each record is one indexed mesh. Centimetre-scale fittings, face shapes,
// cloth, eyes and hair are drawn together with one colour and cutout atlas.
// Per shape: uint32 vertex count, uint32 index count, 22-byte packed
// vertex records, then uint16 indices. The untouched atlas samples white
// for untextured equipment. Positions use a scale of 15,000 units/metre.
const asset = (file) => new URL('people/' + file, document.baseURI).href
async function readModels(file) {
  const response = await fetch(asset(file))
  if (!response.ok) throw new Error('Character asset ' + file + ' / ' + response.status)
  const data = await response.arrayBuffer(),
    view = new DataView(data),
    shapes = []
  const linear = Float32Array.from(
    { length: 256 },
    (_, i) => new THREE.Color(i / 255, 0, 0).convertSRGBToLinear().r,
  )
  let offset = 0
  while (offset < data.byteLength) {
    const n = view.getUint32(offset, true),
      count = view.getUint32(offset + 4, true)
    const pos = new Float32Array(n * 3),
      normal = new Int8Array(n * 3),
      color = new Float32Array(n * 3)
    const uv = new Uint16Array(n * 2),
      rig = new Float32Array(n * 4)
    offset += 8
    for (let i = 0; i < n; i++, offset += 22) {
      for (let j = 0; j < 3; j++) {
        pos[i * 3 + j] = view.getInt16(offset + 2 * j, true) / 15000
        normal[i * 3 + j] = view.getInt8(offset + 6 + j)
        color[i * 3 + j] = linear[view.getUint8(offset + 9 + j)]
      }
      uv[i * 2] = view.getUint16(offset + 12, true)
      uv[i * 2 + 1] = view.getUint16(offset + 14, true)
      rig[i * 4] = view.getUint8(offset + 16)
      rig[i * 4 + 1] = view.getUint8(offset + 17)
      rig[i * 4 + 2] = view.getInt8(offset + 18) / 127
      rig[i * 4 + 3] = view.getInt8(offset + 19) / 127
    }
    const g = new THREE.BufferGeometry()
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(data, offset, count), 1))
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true))
    g.setAttribute('color', new THREE.BufferAttribute(color, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true))
    g.setAttribute('rig', new THREE.BufferAttribute(rig, 4))
    offset += count * 2
    shapes.push(g)
  }
  return shapes
}

// Limb IDs: 0 torso, 1 head, 2 arms, 3 legs, 6 commuter accessories, 7 cartridge, 9 chair.
// Surface IDs switch one shared material between cloth, hair, skin,
// polished hardware, indicator lenses, eyes, brows, stubble and screens.
const actorVertex = /* glsl */ `
attribute vec4 rig;    // limb, surface type, lid travel, jaw travel
attribute vec4 motion; // seed, stride amplitude, gesture, speech or port sole yaw
attribute vec4 glance; // head yaw, elevation, gait phase, seated or starboard sole yaw
attribute vec3 jacket;
attribute vec3 denim;
attribute vec4 strideLegs;  // hip and knee angles for each side
attribute vec4 plant; // ankle x offsets, cornering lean, pelvis swing
attribute vec4 strideBody;  // ankle rotations, pelvis rise, forward lean
uniform float suitTime;
varying float fleeing; varying float finish;
varying vec3 localPoint;

mat2 orbit(float angle) {
  float s=sin(angle), c=cos(angle);
  return mat2(c,s,-s,c);
}

void animateActor(inout vec3 p, inout vec3 n) {
  if (rig.x==9.) return;
  float seed = motion.x;
  float gait = motion.y, action = motion.z, seated = action>=6. ? 0. : min(glance.w,1.);
  float t = suitTime;
  float rhythm = glance.z;
  float breath = sin(t*(1.42+.2*cos(seed))+seed);
  float side = sign(p.x);
  bool escaping = action>=6.;
  bool crouched = action==8.;
  // The heel, elbow, scapula and ribs pass their extrema in sequence.
  float drive = side*cos(rhythm+.96);
  float walk = side*sin(rhythm)*gait;
  float bob = gait*.019*cos(2.*rhythm) + .004*breath;
  float weight = sin(t*.71 + seed)*.009 + gait*.016*cos(rhythm);
  float tilt = .016*sin(seed*2.1+t*.68);
  if (escaping) {
    bob=strideBody.z;
    weight=crouched ? .007*breath : .024*cos(rhythm-.48);
    tilt=crouched ? .012*breath : .012*cos(rhythm-.12);
  }
  bool gear=fract(seed*.519)<.49;
  if (rig.x==6. && !gear) {
    p=vec3(0.,1.25,0.);
    return;
  }
  if (rig.x == 1. || rig.x==6.) {
    if (escaping && rig.y==9.) {
      // Knit the brows toward the nose as the commuter glances back.
      p.y+=.0033*(1.-smoothstep(.006,.041,abs(p.x)));
    }
    float sprint = smoothstep(.7,1.,gait);
    float talk = escaping ? 0. : motion.w;
    float blink = pow(max(0.,cos(t*(1.239+.29*cos(seed))+seed+.4*sin(t*.85+seed))),298.);
    float nod = talk*(.039*sin(t*7.)+.017*sin(t*12.));
    float voice = talk*(.15+.64*abs(sin(t*14.+seed))+.18*sin(t*27.));
    float eyelid = rig.z * (1.-smoothstep(1.670,1.676,p.y));
    p.y += .007*(blink+.065)*eyelid - .0095*voice*rig.w;
    p.z += .0016*blink*abs(eyelid) - .002*voice*rig.w;
    if (rig.y==9.) {
      p.z += .0018;
      p.y += (.0013+.0009*side)*talk*(.6+.4*breath);
    }
    if (rig.y==8.) p.z -= blink*.005;
    if (rig.y==6. && p.y>1.661 && p.y<1.669) p.z -= blink*.006;
    vec3 restHead=p;
    vec3 pivot = vec3(0.,1.565,.015);
    p -= pivot;
    float headDamping = escaping ? (-.79*strideBody.w - .013*cos(2.*rhythm-.7)) : sprint*.08;
    mat2 pitch=orbit(-glance.y+nod+.022*breath+headDamping);
    mat2 yaw=orbit(-glance.x+.07*sin(t*.97+seed)+.018*sin(t*3.+seed));
    mat2 roll=orbit(tilt*2.+.022*sin(seed));
    p.yz=pitch*p.yz; n.yz=pitch*n.yz;
    p.xz=yaw*p.xz; n.xz=yaw*n.xz;
    p.xy=roll*p.xy; n.xy=roll*n.xy;
    p += pivot;
    p=mix(restHead,p,smoothstep(1.508,1.599,restHead.y));
  }
  else if (rig.x == 2. || rig.x==7.) {
    // Articulate the elbow before the shoulder so a forearm retains its length.
    float lift = .055 + .055*sin(seed + t*.71) + .52*walk;
    float bend = -.11 + .06*sin(t*1.21+seed) - .36*gait;
    float spread = .034*side;
    float inward = 0.;
    if(escaping) {
      // Counter-swing at the shoulders. Elbows stay bent so the hands
      // accelerate through the middle of the stroke and clear the chest.
      float asymmetry=.054*sin(seed*3.)*side;
      float pump=(.702+.094*cos(seed)+asymmetry)*gait;
      float lag = side*sin(rhythm+.96);
      lift=.032+asymmetry+pump*drive+.032*sin(2.*rhythm+.4);
      bend=-1.29+.118*drive+.157*lag-.072*cos(seed*.63);
      spread=(.069+.039*sin(seed)+.039*drive)*side;
      inward=(.107-.15*drive-.083*lag)*side;
      bool shelter = crouched || (action==7. && side*sign(cos(seed))>0.);
      if (shelter) {
        float flinch=.06*sin(seed+3.4*t)+.027*sin(rhythm*2.);
        lift=-1.62+flinch+(crouched?.05*side:0.);
        bend=-1.98+.034*breath+.065*side;
        spread=.193*side;
        inward=.302*side;
      } else if (rig.y==5.) {
        float grip=.87+.12*cos(seed)+.05*drive;
        float curl=(1.-smoothstep(.746,.826,p.y))*grip;
        float tips=1.-smoothstep(.729,.817,p.y);
        p.y+=.093*curl;
        p.x-=(.019-.014*tips)*side*curl;
        p.z=mix(p.z,.077+.48*(p.z-.077),curl);
      }
    } else if(action==5. && side>0.) {
        // Briefing: show the ignition cartridge, offer it, then lower the wrist.
        float present=smoothstep(.16,1.24,rhythm)*(1.-smoothstep(4.74,5.52,rhythm));
        float offer=smoothstep(2.86,3.76,rhythm);
        lift=mix(-.18,-.735-.37*offer+.026*breath,present);
        bend=mix(-.25,-1.10+.51*offer+.032*sin(2.3*t),present);
        spread=.11*(1.-present);
        inward=(.24-.085*offer)*present;
        if(rig.y==5.){
          float tips=1.-smoothstep(.750,.803,p.y);
          p.y+=.014*tips;
          p.x-=.011*tips;
        }
    }
    if (seated>.5) {
      lift = -.86+breath*.023;
      bend = -.56+.045*sin(t+seed);
      inward=.23*side;
      if (glance.w>1.5) {
        float typeStroke = sin(t*7.1 + seed*side);
        lift = -.643 + .008*breath + .011*typeStroke;
        float cuffTurn=1.-smoothstep(.868,.945,p.y);
        mat2 pronate=orbit(1.34*side*cuffTurn);
        vec2 wrist = vec2(.244*side,.057);
        p.xz=wrist+pronate*(p.xz-wrist);
        n.xz=pronate*n.xz;
        bend = -.561 + .016*sin(t*2.1+seed*side);
        inward = (.112+.13*sin(t*.75+seed*side))*side;
      }
    }
    if(escaping && !crouched && !(action==7. && side*sign(cos(seed))>0.)) {
      // The hand continues after the elbow reverses direction.
      float flex=(1.-smoothstep(.842,.98,p.y))*(.105*side*sin(rhythm+.22)-.075);
      mat2 wrist=orbit(flex);
      p.yz-=vec2(.905,.051);
      p.yz=wrist*p.yz; n.yz=wrist*n.yz;
      p.yz+=vec2(.905,.051);
    }
    float w = 1.-smoothstep(1.09,1.206,p.y);
    vec3 elbow=vec3(.249*side,1.158,-.034);
    mat2 b=orbit(bend*w);
    p-=elbow;
    p.yz=b*p.yz; n.yz=b*n.yz;
    p+=elbow;
    vec3 shoulder=vec3(.204*side,1.437,.0);
    mat2 r=orbit(lift), s=orbit(spread), h=orbit(inward);
    p-=shoulder;
    p.yz=r*p.yz; n.yz=r*n.yz;
    p.xy=s*p.xy; n.xy=s*n.xy;
    p.xz=h*p.xz; n.xz=h*n.xz;
    p+=shoulder;
  }
  else if (rig.x == 3.) {
    float knee = side>0. ? strideLegs.y : strideLegs.w;
    float stride = side>0. ? strideLegs.x : strideLegs.z;
    if (escaping) {
      // Articulate the foot in ankle space before applying the parent joints.
      float ankle = side>0. ? strideBody.x : strideBody.y;
      float boot=1.-smoothstep(.098,.192,p.y);
      // Counter-rotate boot as the body pivots above the planted toe.
      mat2 yaw=orbit(-(side>0. ? motion.w : glance.w)*boot);
      p.x-=side*.139;
      p.xz=yaw*p.xz; n.xz=yaw*n.xz;
      p.x+=side*.139;
      mat2 sole=orbit(ankle*boot);
      p.y-=.085;
      p.yz=sole*p.yz; n.yz=sole*n.yz;
      p.y+=.085;
    }
    float k = 1.-smoothstep(.411,.56,position.y);
    float h = 1.-smoothstep(.752,.986,position.y);
    mat2 bend=orbit(mix(knee,1.39,seated)*k);
    mat2 torso=orbit(mix(stride,-1.57,seated)*h);
    p.yz-=vec2(.48,.013);
    p.yz=bend*p.yz; n.yz=bend*n.yz;
    p.yz+=vec2(.48,.013);
    p.y-=.914;
    p.yz=torso*p.yz; n.yz=torso*n.yz;
    p.y+=.914;
    if(glance.w>1.5)p.y -= (.138+.18*position.z)*(1.-smoothstep(.13,.57,position.y));
  }
  float upper=smoothstep(.78,1.27,p.y);
  if(escaping) {
    // Rotate the rib cage relative to the hips. The arms travel with
    // the shoulders even when an elbow has dropped below the ribs.
    float torso = rig.x==2. ? 1. : smoothstep(.925,1.38,position.y);
    float yaw = mix(plant.w,-gait*.165*cos(rhythm+.68),torso);
    if(rig.x==3.) {
      float foot=1.-smoothstep(.105,.888,position.y);
      float correction=side>0. ? plant.x : plant.y;
      p.x+=correction*foot+weight*(1.-foot);
      p.z+=side*.096*yaw*(1.-foot);
    } else {
      float head=smoothstep(1.525,1.61,position.y);
      mat2 swing=orbit(yaw*(1.-.81*head));
      p.xz=swing*p.xz; n.xz=swing*n.xz;
      mat2 lean=orbit(strideBody.w*(rig.x==2. ? 1. : smoothstep(.86,1.09,position.y)));
      mat2 bank=orbit(plant.z-.036*gait*cos(rhythm-.83)*(1.-.64*head));
      p.y-=.914;
      p.yz=lean*p.yz; n.yz=lean*n.yz;
      p.xy=bank*p.xy; n.xy=bank*n.xy;
      p.y+=.914;
      p.x+=weight;
      p.z+=.006*breath*torso;
      // Spine absorbs the impact before the head follows.
      p.y-=.16*(bob+.071)*torso;
      if(rig.x==0. && position.z<-.126) {
        float pack=smoothstep(.126,.192,-position.z);
        p.y+=.012*pack*sin(rhythm*2.-1.1);
        p.z+=.006*pack*cos(rhythm*2.+.25);
      }
    }
    p.y+=bob;
    return;
  }
  p.y += bob*smoothstep(.08,.90,p.y);
  p.x += weight*upper;
  p.z += .003*breath*upper;
  mat2 turn=orbit((.036*sin(t*.56+seed)-gait*.134*cos(rhythm+.81))*upper);
  p.xz=turn*p.xz;
  n.xz=turn*n.xz;
}`

function actorMaterial(atlas, clock) {
  const material = new THREE.MeshStandardMaterial({
    map: atlas,
    roughness: 0.84,
    metalness: 0,
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.3,
  })
  material.name = 'Meridian • clothing, skin & equipment'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.suitTime = clock
    shader.vertexShader =
      actorVertex +
      '\n' +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vec3 actorPoint = position;
        localPoint = position;
        finish = rig.y;
        fleeing=step(6.,motion.z);
        if (rig.y==1.) vColor.rgb *= jacket;
        if (rig.y==2.) vColor.rgb *= denim;
        if (rig.y==3.) vColor.rgb *= mix(denim,jacket,.28);
        if (motion.z>=6.) {
          // Vary dye, trim and hair within an outfit. Singles and pairs
          // share geometry without using the same complete palette.
          float dye=fract(motion.x*.237);
          if (rig.y==4.) vColor.rgb*=mix(vec3(.51,.42,.41),vec3(1.8,1.36,1.08),dye);
          if (rig.y==3.) vColor.rgb*=mix(vec3(.74,.74,1.04),vec3(1.61,1.16,.81),dye);
          if (rig.y==1. && rig.x==2.) {
            float sleeve=1.-smoothstep(1.27,1.43,position.y);
            if (dye<.33) vColor.rgb*=mix(vec3(1.),vec3(.48,.52,.59),sleeve);
            if (dye>.83) vColor.rgb=mix(vColor.rgb,denim,.76*sleeve);
          }
        }
        animateActor(actorPoint,objectNormal);
      `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = actorPoint;')
    shader.fragmentShader =
      'varying float fleeing; varying float finish; varying vec3 localPoint;\n' +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        if (finish==4.) diffuseColor.rgb=min(diffuseColor.rgb,vec3(.117,.078,.055));
        if (finish==9.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.043,.031),.47);
        if (finish==7.) {
          metalnessFactor=.55;
          roughnessFactor=.34;
        } else if (finish==5. || finish==11.) {
          roughnessFactor=.59;
          if(finish==11.){
            vec3 m=localPoint;
            float q=abs(m.x);
            vec3 v=fract(floor(m*1760.)*.1031);
            v+=dot(v,v.yzx+33.33);
            float pore=mix(.5,fract((v.x+v.y)*v.z),1.-smoothstep(.75,2.2,length(vViewPosition)));
            float beardLine=1.607+.037*smoothstep(.028,.074,q);
            float beard=(1.-smoothstep(beardLine-.005,beardLine+.008,m.y))*smoothstep(.038,.10,m.z);
            beard*=smoothstep(.007,.012,abs(m.y-1.591)+.23*q);
            float creaseX=q-.014-(1.62-m.y)*.44;
            float crease=exp(-abs(creaseX)*550.)*smoothstep(1.578,1.59,m.y)*(1.-smoothstep(1.609,1.621,m.y));
            float brow=m.y-.002*sin(m.x*120.)+.009*m.x;
            float lines=exp(-500.*abs(brow-1.699))+exp(-410.*abs(brow-1.708));
            float wrinkle=lines*(1.-smoothstep(.013,.049,q))*smoothstep(.082,.128,m.z);
            diffuseColor.rgb*=1.-.085*pore-.23*beard*pore-.18*crease-.15*wrinkle;
            roughnessFactor+=.10*pore+.085*beard;
          }
        }
        else if (finish==8.) roughnessFactor=.19;
        else if (finish==4.) roughnessFactor=.61;
        else if (finish==6.) totalEmissiveRadiance+=diffuseColor.rgb*2.8;
        else if (finish==12.) totalEmissiveRadiance+=diffuseColor.rgb*1.52;
        else {
          vec3 thread = localPoint * 2100.;
          float grain = .5+.5*sin(thread.y)*sin(thread.x+thread.z)*(1.-smoothstep(.58,1.8,length(vViewPosition)));
          diffuseColor.rgb*=1.-.095*grain;
          roughnessFactor-=.16*grain;
        }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float edge = 1.-max(0.,dot(normal,normalize(vViewPosition)));
        if (finish==5. || finish==11.) {
          outgoingLight += diffuseColor.rgb*vec3(.165,.075,.044)*edge;
        } else if(finish==8.) {
          outgoingLight += vec3(.17,.18,.19)*edge*edge;
        }
        if (fleeing>.5) {
          // Warm rim from the smoky sun, cooler bounce from the pavement.
          // A restrained edge keeps overlapping dark coats legible.
          float up=smoothstep(.081,1.52,localPoint.y);
          float lightWrap=edge*edge*(.31+.69*up)*(1.-.65*smoothstep(.13,.74,fwidth(edge)));
          outgoingLight+=vec3(.113,.056,.032)*lightWrap;
          outgoingLight+=(diffuseColor.rgb*.093+vec3(.005,.007,.011))*(.28+.72*up);
          if(finish==5.) outgoingLight+=diffuseColor.rgb*vec3(.125,.089,.075);
        }
        #include <opaque_fragment>
      `,
        )
  }
  return material
}

class CastBatch {
  constructor(group, geometry, material, count, name) {
    this.mesh = new THREE.InstancedMesh(geometry, material, count)
    this.mesh.name = name
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.count = 0
    for (const [key, size] of [
      ['motion', 4],
      ['glance', 4],
      ['jacket', 3],
      ['denim', 3],
      ['strideLegs', 4],
      ['strideBody', 4],
      ['plant', 4],
    ]) {
      const attr = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size)
      attr.setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute(key, attr)
      this[key] = attr
    }
    group.add(this.mesh)
  }
  add(matrix, actor, yaw, pitch, stride, speech = 0, seated = 0) {
    const i = this.mesh.count++
    this.mesh.setMatrixAt(i, matrix)
    this.motion.setXYZW(i, actor.seed, actor.gait, actor.pose, speech)
    this.glance.setXYZW(i, yaw, pitch, stride, seated)
    this.jacket.setXYZ(i, actor.coat.r, actor.coat.g, actor.coat.b)
    this.denim.setXYZ(i, actor.pants.r, actor.pants.g, actor.pants.b)
    if (actor.pose >= 6) poseStride(this, i, actor, stride)
  }
  flush() {
    this.mesh.visible = this.mesh.count > 0
    if (!this.mesh.visible) return
    for (const attr of [
      this.mesh.instanceMatrix,
      this.motion,
      this.glance,
      this.jacket,
      this.denim,
      this.strideLegs,
      this.strideBody,
      this.plant,
    ])
      attr.needsUpdate = true
  }
}

function makePopulation() {
  let state = 347811
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const coats = [
    0x384457, 0x506985, 0x857561, 0x293944, 0x555857, 0xc0a584, 0x996032, 0x556248, 0x7b3827, 0x276c7a,
    0x181e2c, 0xda7537, 0x697780, 0x6b583f, 0x993f3a, 0xa7acad, 0x625957, 0xa49171, 0x47585e, 0xeeeecc,
    0x30283b,
  ]
  const trousers = [
    0x394253, 0x18364b, 0x6b584b, 0x29343a, 0x43403c, 0x505566, 0x565d61, 0x1e2028, 0x454037, 0x46546a,
    0x342923,
  ]
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const population = []
  for (const side of [-1, 1]) {
    for (let lane = 0; lane < 3; lane++) {
      let z = -56 + rand()
      let previous = -1,
        before = -1
      while (z < 58.34) {
        let type
        do {
          type = Math.floor(rand() * 7)
        } while (type === previous || type === before)
        before = previous
        previous = type
        const height = (type % 2 === 0 ? 0.936 : 1.017) + (rand() - 0.5) * 0.141
        const width = height * (0.89 + rand() * 0.23)
        const speed = [4.16, 3.72, 3.34][lane] + side * 0.11
        const seed = rand() * 90
        const shield = rand() < 0.235
        const coat = new THREE.Color(pick(coats))
        if (rand() < 0.23) coat.setHSL(0.02 + rand() * 0.073, 0.52 + rand() * 0.19, 0.39 + rand() * 0.18)
        const pants = new THREE.Color(pick(trousers)).multiplyScalar(0.74 + rand() * 0.47)
        population.push({
          type,
          side,
          lane,
          z,
          speed,
          height,
          width,
          seed,
          coat,
          pants,
          x: side * ([1.997, 2.813, 3.65][lane] + (rand() - 0.5) * 0.037),
          swivel: 0.072 + rand() * 0.04,
          dodge: [0.12, 0.282, 0.473][lane],
          // A shorter runner takes more steps, with less extension on each.
          stride: ([2.554, 2.389, 2.263][lane] + (rand() - 0.5) * 0.259) / Math.sqrt(height),
          recovery: 0.86 + 0.158 * (speed - 3.23) + 0.062 * Math.sin(seed),
          frameX: 0,
          frameZ: 0,
          frameTime: 0,
          frameSin: 0,
          frameCos: 1,
          bank: 0,
          lod: -1,
          gait: 0.846 + 0.168 * rand() + 0.044 * (speed - 3.23),
          pose: shield ? 7 : 6,
          pitch: -0.144 + rand() * 0.185,
          lean: 0.135 + 0.115 * rand() + (shield ? 0.073 : 0),
        })
        z += 1.69 + 1.47 * rand() + (rand() < 0.111 ? 1.75 : 0)
      }
    }
    // Leave stationary refuges at the outer edge, separated from running paths.
    for (let i = 0; i < 8; i++) {
      const z = -50 + i * 13.9 + (side > 0 ? 5.3 : 0)
      const type = Math.floor(rand() * 7)
      population.push({
        type,
        side,
        z,
        x: side * 3.934,
        height: 0.905 + 0.097 * rand(),
        width: 0.9 + 0.083 * rand(),
        speed: 0,
        stride: 2,
        gait: 0,
        pose: 8,
        seed: rand() * 90,
        coat: new THREE.Color(pick(coats)),
        pants: new THREE.Color(pick(trousers)),
        baseAngle: -side * (0.39 + 0.6 * rand()),
        lean: 0.64 + 0.2 * rand(),
      })
    }
  }
  return population
}

function displacement(a, z, t) {
  const avoid = evade(z, a.side)
  const drift = 0.069 * Math.sin(z * 0.63 + t * 0.74 + a.side * 0.77)
  const weave = a.swivel * Math.sin(z * 0.47 + a.seed + 0.89 * t)
  return a.side * ((drift + weave) * (1 - 0.76 * avoid) - avoid * a.dodge)
}
function evade(z, side) {
  const d = z + 50 - (side > 0 ? 5.3 : 0)
  const nearest = Math.round(d / 13.9)
  if (nearest < 0 || nearest > 7) return 0
  const distance = d - nearest * 13.9
  return Math.exp(-0.185 * distance * distance)
}

// One cycle per pair of steps. The first and last keys are analytic
// toe-off and heel-strike targets, so even a short stride has continuous
// velocity. Interior keys are phase, fore/aft, height, pitch and their
// first derivatives, measured in metres and radians per full cycle.
const swingPath = [
  [0.265, 0, 0, 0, 0, 0, 0],
  [0.389, -0.515, 0.37, 1.102, -0.46, 1.95, 3.28],
  [0.483, -0.483, 0.518, 1.29, 1.19, 1.076, 0.31],
  [0.555, -0.33, 0.546, 1.178, 2.907, -0.435, -3.18],
  [0.651, -0.038, 0.438, 0.714, 2.914, -1.445, -5.92],
  [0.738, 0.177, 0.338, 0.306, 2.192, -1.134, -3.96],
  [0.813, 0.327, 0.267, 0.01, 1.49, -0.885, -3.04],
  [0.891, 0.395, 0.187, -0.119, 0.042, -1.304, -0.091],
  [1, 0, 0.085, 0, 0, 0, 0],
]
function curve(v0, v1, slope0, slope1, w, span) {
  return v0 + (v1 - v0) * w * w * (3 - 2 * w) + span * w * (1 - w) * ((1 - w) * slope0 - w * slope1)
}
function ease(x) {
  x = Math.max(0, Math.min(1, x))
  return x * x * (3 - 2 * x)
}
function placeFoot(batch, index, actor, phase, hip, left) {
  const sign = left ? 1 : -1
  let z,
    y,
    pitch,
    across = 0,
    footTurn = 0
  if (actor.pose === 8) {
    z = left ? 0.158 : -0.155
    y = 0.085
    pitch = 0
  } else {
    const stride = actor.stride
    const plantPhase = phase > 0.75 ? phase - 1 : phase
    const dz = (0.098 - plantPhase) * stride
    // Plant slightly across the direction of travel. Calculate the world
    // contact on the runner's curved path at mid-stance, then transform it
    // back to ankle space every frame. The shoe stays put as the hips turn.
    const lock = phase < 0.75 ? 1 - ease((phase - 0.265) / 0.124) : ease((phase - 0.891) / 0.109)
    const toe = Math.max(0, Math.min(1, (phase - 0.156) / 0.109))
    const roll = 0.418 * toe * toe
    const sin = Math.sin(roll),
      cos = Math.cos(roll)
    let forwardCorrection = 0
    across = sign * (-0.086 + 0.031 * Math.max(0, -Math.cos(phase * 2 * Math.PI)) ** 2)
    if (lock > 0) {
      const time = actor.frameTime
      const deltaZ = dz * actor.height
      let deltaT = deltaZ / (actor.speed + 0.336 * Math.cos(1.6 * time + actor.seed))
      const predicted =
        actor.speed * deltaT +
        0.21 * (Math.sin(1.6 * (time + deltaT) + actor.seed) - Math.sin(1.6 * time + actor.seed))
      deltaT += (deltaZ - predicted) / actor.speed
      const deltaX = actor.x + displacement(actor, actor.frameZ + deltaZ, time + deltaT) - actor.frameX
      across += (lock * (deltaX * actor.frameCos - deltaZ * actor.frameSin)) / actor.width
      forwardCorrection = (lock * (deltaX * actor.frameSin + deltaZ * (actor.frameCos - 1))) / actor.height
      // Evaluate the tangent at the fixed ground anchor rather than
      // twisting the shoe with the pelvis through a change of direction.
      const at = actor.frameZ + deltaZ,
        when = time + deltaT
      const span = 0.113 * (actor.speed + 0.336 * Math.cos(when * 1.6 + actor.seed))
      const tangent =
        (displacement(actor, at + span, when + 0.113) - displacement(actor, at - span, when - 0.113)) /
        (2 * span)
      const deltaYaw = lock * (Math.atan(tangent) - actor.frameYaw)
      const aspect = actor.height / actor.width
      footTurn = deltaYaw * aspect
      across += sign * 0.053 * (Math.cos(deltaYaw) - 1)
      forwardCorrection -= (sign * 0.053 * Math.sin(deltaYaw)) / aspect
    }
    const releaseHeight = 0.085 * cos + 0.178 * sin
    const releaseOffset = 0.085 * sin + 0.178 * (1 - cos)
    if (phase <= 0.265) {
      z = dz + releaseOffset
      pitch = roll
      y = releaseHeight
    } else {
      let i = 0
      while (phase > swingPath[i + 1][0]) i++
      const a = swingPath[i],
        b = swingPath[i + 1],
        span = b[0] - a[0]
      const w = (phase - a[0]) / span
      const start = i === 0,
        end = b[0] === 1
      const scale = 1 + 0.206 * (stride - 2.5)
      const velocity = 0.836 / 0.109
      z = curve(
        start ? -0.167 * stride + releaseOffset : a[1] * scale,
        end ? 0.098 * stride : b[1] * scale,
        start ? -stride + velocity * releaseHeight : a[4] * scale,
        end ? -stride : b[4] * scale,
        w,
        span,
      )
      y = curve(
        start ? releaseHeight : a[2],
        b[2],
        start ? velocity * (0.178 * cos - 0.085 * sin) : a[5],
        b[5],
        w,
        span,
      )
      y += (actor.recovery - 1) * 0.166 * ease((phase - 0.304) / 0.154) * (1 - ease((phase - 0.56) / 0.211))
      pitch = curve(start ? roll : a[3], b[3], start ? velocity : a[6], b[6], w, span)
    }
    z += forwardCorrection
  }
  // Soft extension prevents a straight knee from popping backward at
  // the end of swing. Joint pivots follow the bind pose including the
  // 13 mm forward displacement of the patella.
  const dy = hip - y,
    thigh = 0.434195,
    shin = 0.395214
  let reach2 = dy * dy + z * z
  if (reach2 > 0.648) reach2 = 0.648 + 0.031 * (1 - Math.exp((0.648 - reach2) / 0.031))
  const angle = Math.acos((reach2 - thigh * thigh - shin * shin) / (2 * thigh * shin))
  const swing = Math.atan2(-z, dy) - Math.atan2(shin * Math.sin(angle), thigh + shin * Math.cos(angle))
  const k = 4 * index + (left ? 0 : 2),
    j = 4 * index + (left ? 0 : 1)
  batch.strideLegs.array[k] = swing + 0.029945
  batch.strideLegs.array[k + 1] = angle - 0.062844
  batch.strideBody.array[j] = pitch - angle - swing + 0.032899
  batch.plant.array[j] = across
  // Evacuees have no dialogue or seat flags, so those two channels
  // carry the foot pivots without adding another vertex attribute.
  const pivots = left ? batch.motion : batch.glance
  pivots.array[4 * index + 3] = footTurn
  if (actor.contact) {
    // Use the same IK solution for the soft contact at each shoe.
    const contact = actor.contact,
      off = left ? 0 : 4
    const centre = 0.055 + 0.11 * ease(pitch / 0.77)
    const along = centre * Math.cos(pitch) - 0.083 * Math.sin(pitch)
    contact[off] = sign * 0.139 + across + centre * Math.sin(footTurn)
    contact[off + 1] = z + along
    contact[off + 2] = 1 - ease((y - 0.085 * Math.cos(pitch) - centre * Math.sin(pitch)) / 0.137)
    contact[off + 3] = footTurn
  }
}
function poseStride(batch, index, actor, rhythm) {
  const cycle = (rhythm / (2 * Math.PI)) % 1
  const still = actor.pose === 8
  const hip = still
    ? 0.582 + 0.017 * Math.sin(actor.seed)
    : 0.843 - (0.034 + 0.005 * Math.cos(actor.seed)) * Math.cos(2 * rhythm - 1.495)
  placeFoot(batch, index, actor, cycle, hip, true)
  placeFoot(batch, index, actor, (cycle + 0.5) % 1, hip, false)
  batch.strideBody.array[index * 4 + 2] = hip - 0.914
  batch.strideBody.array[index * 4 + 3] = actor.lean + 0.017 * Math.cos(rhythm * 2 - 0.63)
  batch.plant.array[index * 4 + 2] = still ? 0 : actor.bank
  batch.plant.array[index * 4 + 3] = still ? 0 : 0.112 * Math.cos(rhythm + 0.87)
}

function contactShadows(group, count) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const c = canvas.getContext('2d')
  c.scale(128, 256)
  c.translate(0.5, 0.12)
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 0.5)
  gradient.addColorStop(0, 'rgba(0,0,0,.9)')
  gradient.addColorStop(0.42, 'rgba(0,0,0,.68)')
  gradient.addColorStop(0.78, 'rgba(0,0,0,.23)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = gradient
  c.scale(0.95, 0.25)
  c.fillRect(-0.5, -0.5, 1, 1)
  c.resetTransform()
  c.filter = 'blur(5px)'
  c.fillStyle = 'rgba(0,0,0,.63)'
  c.beginPath()
  c.moveTo(46, 30)
  c.lineTo(43, 152)
  c.lineTo(35, 195)
  c.lineTo(49, 207)
  c.lineTo(55, 208)
  c.lineTo(55, 224)
  c.lineTo(73, 224)
  c.lineTo(73, 208)
  c.lineTo(90, 197)
  c.lineTo(86, 136)
  c.lineTo(78, 30)
  c.lineTo(70, 30)
  c.lineTo(65, 110)
  c.lineTo(56, 30)
  c.fill()
  const m = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    opacity: 0.63,
  })
  const base = new THREE.PlaneGeometry(1.25, 5.9).rotateX(-Math.PI / 2).translate(0, 0, 2.242)
  const mesh = new THREE.InstancedMesh(base, m, count)
  mesh.frustumCulled = false
  mesh.name = 'Contact and projected penumbra'
  mesh.count = 0
  group.add(mesh)
  return mesh
}

function groundContact(group, count) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(0,0,0,.85)')
  shade.addColorStop(0.52, 'rgba(0,0,0,.48)')
  shade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  const m = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  })
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.23, 0.463).rotateX(-Math.PI / 2), m, count)
  mesh.name = 'Ground contact • shoe pressure'
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  group.add(mesh)
  return mesh
}

function pressureGloves(hands, shapes, atlas, clock) {
  const m = new THREE.MeshStandardMaterial({
    map: atlas,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.025,
    alphaTest: 0.35,
    fog: false,
  })
  m.name = 'M-07 • aramid pressure shell'
  const flight = { value: 0 },
    reach = { value: 0 },
    squeeze = { value: 0 }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.suitTime = clock
    shader.uniforms.flightGrip = flight
    shader.uniforms.reach = reach
    shader.uniforms.squeeze = squeeze
    shader.vertexShader =
      `
      attribute vec4 rig;
      varying vec3 contour;
      varying float layerID;
      uniform float suitTime;
      uniform float flightGrip;
      uniform float reach;
      uniform float squeeze;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      float hinge = reach*(1.-smoothstep(.006,.037,position.x))*1.68;
      mat2 extendFinger = mat2(cos(hinge),sin(hinge),-sin(hinge),cos(hinge));
      if(rig.x==5.) objectNormal.xz=extendFinger*objectNormal.xz;
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      layerID=rig.y;
      contour=position;
      if(rig.x==4.){
        float pressure = (sin(suitTime*2.)+.42*sin(suitTime*9.))*.001;
        transformed.z += pressure*smoothstep(.032,.075,position.y);
        transformed.y += flightGrip*pressure;
        transformed.z -= squeeze*.0045*smoothstep(.035,.066,position.y);
        transformed.y += squeeze*.0042*smoothstep(.036,.067,position.y);
      } else if(rig.x==5.) {
        vec2 center=vec2(.022,-.047);
        transformed.xz=extendFinger*(position.xz-center)+center;
        transformed.y+=reach*.012*(1.-smoothstep(.006,.038,position.x));
      }
    `,
        )
    shader.fragmentShader =
      `
      varying vec3 contour;
      varying float layerID;
      float weave(vec3 p){
        vec3 q = fract(p*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yxz+33.33);
        return fract((q.x+q.y)*q.z);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        float stain=weave(floor(contour*1200.));
        float fabric=sin(contour.y*2800.)*cos((contour.z+contour.x)*1900.);
        if(layerID==6.) totalEmissiveRadiance+=diffuseColor.rgb*3.6;
        else if(layerID==7.){
          roughnessFactor=.21+.16*stain;
          metalnessFactor=.69;
        }else{
          diffuseColor.rgb*=.934+.09*stain+.057*fabric;
          roughnessFactor=.79-.15*stain-.04*fabric;
        }
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec2 groove=vec2(stain-.5,fabric)*.046;
        normal=normalize(normal+vec3(groove,0.));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        outgoingLight+=diffuseColor.rgb*vec3(.106,.135,.152);
        #include <opaque_fragment>
      `,
        )
  }
  const sides = [-1, 1].map((side) => {
    const root = new THREE.Group()
    root.name = side < 0 ? 'Port throttle' : 'Starboard flight stick'
    const glove = new THREE.Mesh(shapes[0], m),
      stick = new THREE.Mesh(shapes[1], m)
    glove.name = 'M-07 • pressure glove'
    stick.name = 'Meridian • control grip'
    root.scale.x = side
    root.add(glove, stick)
    hands.add(root)
    return { side, root, glove, stick }
  })
  let cadence = 0,
    run = 0,
    steerX = 0,
    steerY = 0
  return function (t, dt, camera, phase, speed, input) {
    const flying = flightPhases.has(phase)
    const onFoot = phase === 'street'
    const sprint = clamp((Math.abs(speed) - 1) / 4, 0, 1)
    steerX = THREE.MathUtils.damp(steerX, input?.x || 0, 10, dt)
    steerY = THREE.MathUtils.damp(steerY, input?.y || 0, 10, dt)
    squeeze.value = THREE.MathUtils.damp(squeeze.value, input?.held ? 1 : 0, 14, dt)
    reach.value = THREE.MathUtils.damp(reach.value, onFoot ? 0.18 * sprint : 0, 8, dt)
    run = THREE.MathUtils.damp(run, onFoot ? sprint : 0, 8, dt)
    cadence += dt * (5.8 + 3.6 * sprint)
    hands.visible = flying || (onFoot && run > 0.02)
    if (!hands.visible) return
    flight.value = flying ? 1 : 0
    const aspect = clamp(camera.aspect / 1.41, 0.36, 1.18)
    const scale = clamp(Math.tan((camera.fov * Math.PI) / 360) / 0.7002, 0.7, 1.33)
    for (const { side, root, glove, stick } of sides) {
      const beat = side * Math.sin(cadence)
      const sway = side * Math.cos(cadence)
      stick.visible = flying
      if (flying) {
        const shake =
          phase === 'entry' || phase === 'land'
            ? 0.006
            : phase === 'lift' || phase === 'control'
              ? 0.003
              : phase === 'walk'
                ? 0.004
                : 0.0009
        root.position.set(
          side * 0.282 * aspect * scale + 0.027 * steerX,
          -0.197 * scale + shake * Math.sin(42 * t + side) + 0.003 * Math.sin(t * 1.9),
          -0.485 + 0.006 * Math.sin(t + side) - 0.025 * steerY,
        )
        root.rotation.set(
          0.025 * Math.cos(t * 1.8) + shake * 2 * Math.sin(t * 44) - 0.19 * steerY,
          -0.12 * side,
          0.054 * Math.sin(t * 1.5 + side) - 0.2 * steerX,
        )
      } else {
        root.position.set(
          side * (0.23 + 0.038 * sway * run) * aspect * scale,
          scale * (-0.397 + run * (0.127 + 0.091 * beat)) + 0.006 * Math.sin(t * 2),
          -0.431 - 0.073 * run * beat,
        )
        root.rotation.set(-0.37 + 0.22 * beat, -side * (0.3 + 0.15 * sway), side * (-0.31 + 0.1 * beat))
      }
      const size = scale * Math.min(1, aspect + 0.32)
      root.scale.set(size * side, size, size)
    }
  }
}

const clamp = THREE.MathUtils.clamp
const flightPhases = new Set(['lift', 'space', 'entry', 'land', 'walk', 'control', 'end'])
export function createPeople(scene, camera) {
  const crowd = new THREE.Group(),
    hands = new THREE.Group(),
    mara = new THREE.Group()
  crowd.name = 'Meridian • departure concourse'
  hands.name = 'EVA • forearms and controls'
  mara.name = 'Mara • guidance'
  scene.add(crowd)
  camera.add(hands)
  const residents = makePopulation()
  const shadow = contactShadows(crowd, residents.length + 13)
  const soleShadow = groundContact(crowd, residents.length * 2)
  const contact = new Float32Array(8)
  const transform = new THREE.Object3D()
  const clock = { value: 0 }
  let batches = [],
    vale,
    pilot,
    renderHands,
    valeLevel = 0,
    maraLevel = 0,
    gesture = 0
  let low = false,
    operators = [],
    stations = [],
    chairs,
    lastWave = Infinity,
    briefTime = 0
  function setLow(value) {
    low = !!value
  }
  const chief = {
    seed: 5.1,
    pose: 0,
    gait: 0,
    coat: new THREE.Color(0xffffff),
    pants: new THREE.Color(0xffffff),
  }
  const crew = { ...chief, seed: 15.26 }
  const ready = Promise.all([
    readModels('crew.bin'),
    new THREE.TextureLoader().loadAsync(asset('crew.webp')),
    readModels('gloves.bin'),
    readModels('operations.bin'),
  ]).then(([shapes, map, gloveShapes, deskShapes]) => {
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    const material = actorMaterial(map, clock)
    renderHands = pressureGloves(hands, gloveShapes, map, clock)
    vale = new CastBatch(crowd, shapes[0], material, 1, 'R. Vale • ground operations')
    pilot = new CastBatch(mara, shapes[1], material, 1, 'Mara • guidance')
    for (let j = 0; j < 4; j++) {
      operators.push(new CastBatch(crowd, deskShapes[j], material, 12, 'Operations • shift ' + (j + 1)))
    }
    chairs = new CastBatch(crowd, deskShapes[4], material, 12, 'Meridian • command chairs')
    for (const z of [-64.3, -69.3])
      for (const x of [-6.9, -5, -3.1, 3.1, 5, 6.9]) {
        const j = stations.length
        const color = [0xd9dad2, 0x34465b, 0xd9dad2, 0xdba161, 0xefeee0, 0x3b4b57][(j * 5) % 6]
        stations.push({
          ...chief,
          x,
          z,
          seed: 48.56 + j * 5.23,
          coat: new THREE.Color(color),
          pants: new THREE.Color(0x26303d),
          batch: operators[[0, 3, 1, 2, 1, 0, 3, 1, 2, 3, 0, 2][j]],
        })
      }
    for (let type = 0; type < 7; type++) {
      const n = residents.filter((a) => a.type === type).length
      for (let k = 0; k < 3; k++) {
        batches.push(
          new CastBatch(
            crowd,
            shapes[2 + type * 3 + k],
            material,
            n,
            'Residents ' + (type + 1) + ' LOD ' + k,
          ),
        )
      }
    }
  })

  const heading = new THREE.Vector3()
  const clear = (o) => {
    o.mesh.count = 0
  }
  const finish = (o) => o.flush()
  function placeShadow(x, z, w, h, y = 0.018) {
    transform.position.set(x, y, z)
    transform.rotation.set(0, 0.514, 0)
    transform.scale.set(w, 1, h)
    transform.updateMatrix()
    shadow.setMatrixAt(shadow.count++, transform.matrix)
  }
  function update(t, dt, camera, phase, speed = 0, voice = 0, maraVoice = 0, input = null) {
    clock.value = t
    briefTime = phase === 'brief' ? briefTime + dt : 0
    valeLevel = THREE.MathUtils.damp(valeLevel, voice, voice > valeLevel ? 28 : 14, dt)
    maraLevel = THREE.MathUtils.damp(maraLevel, maraVoice, maraVoice > maraLevel ? 28 : 14, dt)
    gesture = THREE.MathUtils.damp(gesture, maraVoice > 0.08 ? 0.74 : 0.08, maraVoice > 0.08 ? 3.1 : 1.3, dt)
    crowd.visible = phase === 'street' || phase === 'brief'
    mara.visible = flightPhases.has(phase)
    hands.visible = false
    if (!vale) return
    renderHands(t, dt, camera, phase, speed, input)
    if (mara.visible) {
      clear(pilot)
      transform.position.set(0, -1.665, 0.117)
      transform.rotation.set(0, Math.PI, 0)
      transform.scale.setScalar(1)
      transform.updateMatrix()
      const yaw = gesture + 0.11 * Math.sin(t * 0.8)
      pilot.add(transform.matrix, crew, yaw, -0.08, 0, maraLevel, 1)
      pilot.flush()
    }
    if (!crowd.visible) {
      lastWave = Infinity
      return
    }
    const eye = camera.position
    // Once the player can see the gate up close, let the queue empty.
    // Never introduce new evacuees in front of Vale during the approach.
    if (eye.z < -34) lastWave = Math.min(t, lastWave)
    camera.getWorldDirection(heading)
    const yaw = Math.atan2(eye.x + 1.2, eye.z + 61)
    const chiefDistance = Math.hypot(eye.x + 1.2, eye.z + 61)
    clear(vale)
    shadow.count = 0
    soleShadow.count = 0
    if (chiefDistance < 29 && (eye.x + 1.2) * heading.x + (eye.z + 61) * heading.z < 1.32) {
      transform.position.set(-1.2, 0, -61)
      transform.rotation.set(0, clamp(yaw, 0.08, 0.69), 0)
      transform.scale.setScalar(1)
      transform.updateMatrix()
      const speaking = phase === 'brief' ? valeLevel : 0
      const headYaw = clamp(yaw - transform.rotation.y, -0.8, 0.8)
      const headPitch = clamp(Math.atan2(eye.y - 1.665, chiefDistance), -0.45, 0.45)
      chief.pose = 5
      vale.add(transform.matrix, chief, headYaw, headPitch, briefTime, speaking)
      placeShadow(-1.2, -61, 1, 1)
    }
    vale.flush()
    operators.forEach(clear)
    clear(chairs)
    if (eye.z < (low ? -51 : -42)) {
      for (const op of stations) {
        if ((op.x - eye.x) * heading.x + (op.z - eye.z) * heading.z < -1.2) continue
        placeShadow(op.x, op.z, 1.3, 0.25, 0.047)
        transform.position.set(op.x, 0.036, op.z)
        transform.rotation.set(0, Math.PI, 0)
        transform.scale.setScalar(1)
        transform.updateMatrix()
        chairs.add(transform.matrix, op, 0, 0, 0)
        transform.position.y = -0.291
        transform.rotation.y += 0.034 * Math.sin(t * 0.91 + op.seed)
        transform.updateMatrix()
        const attention = 0.19 * Math.sin(t * 0.57 + op.seed)
        op.batch.add(transform.matrix, op, attention, -0.352 + 0.053 * Math.sin(0.8 * t + op.seed), 0, 0, 2)
      }
    }
    operators.forEach(finish)
    chairs.flush()
    batches.forEach(clear)
    const frustumEdge =
      Math.cos(Math.min(1.26, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect))) - 0.21
    const dirAngle = Math.atan2(heading.x, heading.z)
    const dx = Math.sin(dirAngle),
      dz = Math.cos(dirAngle)
    for (const a of residents) {
      const running = a.pose !== 8
      // Speed is continuous along each flow. Wrap only beyond the playable
      // street, steering around groups taking shelter beside the planters.
      const progress = running ? a.speed * t + 0.21 * Math.sin(1.6 * t + a.seed) : 0
      const z = running ? ((a.z + 56 + progress) % 116) - 56 : a.z
      if (running && lastWave < t) {
        const initial = a.speed * lastWave + 0.21 * Math.sin(1.6 * lastWave + a.seed)
        if (z + 56 < progress - initial) continue
      }
      const x = running ? a.x + displacement(a, z, t) : a.x
      const ox = x - eye.x,
        oz = z - eye.z
      const distance2 = ox * ox + oz * oz
      if (distance2 > 88 * 88) continue
      const distance = Math.sqrt(distance2)
      if (dx * ox + dz * oz < -1.7 + distance * frustumEdge) continue
      let lateral = 0,
        yaw = a.baseAngle
      if (running) {
        // Preview the bend. Centre the torso over the inside leg as
        // the path arcs round each group sheltering at the kerb.
        const horizon = 0.163
        const dz = horizon * (a.speed + 0.336 * Math.cos(t * 1.6 + a.seed))
        const forward = a.x + displacement(a, z + dz, t + horizon) - x
        const back = a.x + displacement(a, z - dz, t - horizon) - x
        lateral = (forward - back) / (2 * dz)
        yaw = Math.atan(lateral) + 0.019 * Math.sin(t + a.seed)
        a.frameX = x
        a.frameZ = z
        a.frameTime = t
        a.frameYaw = yaw
        a.frameSin = Math.sin(yaw)
        a.frameCos = Math.cos(yaw)
        a.bank = -0.117 * Math.tanh((forward + back) * 7.2)
      }
      // Change topology only after a runner has crossed the whole
      // hysteresis band. All three meshes consume the identical pose.
      const d = low ? distance * 1.73 : distance
      const close = a.lod === 0 ? 6.22 : 5.65
      const mid = a.lod === 1 ? 16.6 : 15.24
      a.lod = d < close ? 0 : d < mid ? 1 : 2
      const batch = batches[a.type * 3 + a.lod]
      const lookBack = running ? Math.max(0, Math.sin(t * 1.52 + a.seed)) ** 7 : 0
      const pitch = running ? a.pitch + 0.16 * lookBack : -0.365 + 0.057 * Math.sin(t * 3.35 + a.seed)
      const glance = running
        ? -0.22 * lateral + 0.09 * Math.cos(t * 2 + a.seed) + a.side * lookBack * 1.1
        : 0.145 * Math.sin(t + a.seed)
      const rhythm = a.seed + (2 * Math.PI * progress) / (a.stride * a.height)
      transform.position.set(x, 0, z)
      transform.rotation.set(0, yaw, 0)
      transform.scale.set(a.width, a.height, a.height)
      transform.updateMatrix()
      const contactRange = low ? 9 : 16
      a.contact = running && distance < contactRange ? contact : null
      batch.add(transform.matrix, a, glance, pitch, rhythm)
      if (a.contact) {
        for (let j = 0; j <= 4; j += 4) {
          const strength = contact[j + 2] * ease((contactRange - distance) * 0.3)
          if (strength < 0.045) continue
          const across = contact[j] * a.width,
            forward = contact[j + 1] * a.height
          transform.position.set(
            x + across * a.frameCos + forward * a.frameSin,
            0.019,
            z - across * a.frameSin + forward * a.frameCos,
          )
          transform.rotation.set(0, yaw + contact[j + 3], 0)
          const scale = Math.sqrt(strength)
          transform.scale.set(scale * a.width, 1, scale * a.height)
          transform.updateMatrix()
          soleShadow.setMatrixAt(soleShadow.count++, transform.matrix)
        }
      }
      if (distance < 47) placeShadow(x, z, a.width, a.height * (running ? 0.86 : 0.51))
    }
    batches.forEach(finish)
    shadow.instanceMatrix.needsUpdate = true
    soleShadow.visible = soleShadow.count > 0
    soleShadow.instanceMatrix.needsUpdate = true
  }
  return { crowd, hands, mara, ready, update, setLow }
}
