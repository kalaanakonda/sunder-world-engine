import * as T from 'three'

const texLoader = new T.TextureLoader()
function load(file, color = true, aniso = 4) {
  const tx = texLoader.load('city/' + file + '.webp')
  if (color) tx.colorSpace = T.SRGBColorSpace
  tx.wrapS = tx.wrapT = T.RepeatWrapping
  tx.anisotropy = aniso
  tx.name = file
  return tx
}
function std(name, options = {}) {
  return new T.MeshStandardMaterial({ name, vertexColors: true, roughness: 0.69, ...options })
}
function basic(name, options = {}) {
  const mat = new T.MeshBasicMaterial({ name, vertexColors: true, ...options })
  mat.userData.noCast = true
  return mat
}
function lambert(name, options = {}) {
  return new T.MeshLambertMaterial({ name, vertexColors: true, ...options })
}
function ground(name) {
  const mat = std(name, {
    map: load(name, true, 8),
    normalMap: load(name + '-n', false, 8),
    roughness: 0.92,
    envMapIntensity: 1.35,
  })
  // Tangent normals occupy RG, B stores the correlated microfacet roughness.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
      vec3 citySample = texture2D(normalMap, vNormalMapUv).rgb;
      float roughnessFactor = max(0.135, roughness * citySample.b);
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
      vec2 nm = (citySample.rg-.502)*1.72;
      normal = normalize(tbn*vec3(nm,sqrt(max(.01,1.0-dot(nm,nm)))));
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      vec3 eye = inverseTransformDirection(-vViewPosition,viewMatrix);
      vec3 cityP = cameraPosition+eye*length(vViewPosition);
      vec3 wn = inverseTransformDirection(normal,viewMatrix);
      vec3 r = reflect(eye,wn);
      vec3 sun = normalize(vec3(-.48,.23,-.85));
      float wet = 1.-smoothstep(.19,.59,roughnessFactor);
      float spec = pow(max(0.,dot(sun,r)),85.);
      float dusk = pow(1.-abs(dot(wn,eye)),4.);
      float clear = smoothstep(-.07,.06,r.y);
      float strip = smoothstep(.5,.95,abs(r.z));
      vec3 glow = mix(vec3(.39,.43,.5),vec3(1.,.54,.22),max(0.,dot(r,sun)));
      outgoingLight += clear*strip*wet*(.11+.61*dusk)*glow + vec3(2.6,1.5,.6)*wet*spec;
      float curb = smoothstep(.0,1.2,abs(abs(cityP.x)-6.));
      outgoingLight *= mix(.78,1.,curb);
      #include <opaque_fragment>
    `,
      )
  }
  return mat
}
function facade(name) {
  const mat = lambert('Facade / ' + name, { map: load(name, true, 8) })
  // A second projection samples reflected offices across the street. Imperfect
  // glazing gives each pane its own slight tilt and curved edge highlight.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float glass = 1.0-smoothstep(.61,.89,sampledDiffuseColor.a);
      float lit = 1.0-smoothstep(.24,.43,sampledDiffuseColor.a);
      vec3 viewDir = inverseTransformDirection(-vViewPosition,viewMatrix);
      vec3 P = cameraPosition+viewDir*length(vViewPosition);
      vec3 N = inverseTransformDirection(normal,viewMatrix);
      vec2 cell = floor(vMapUv*8.);
      float wave = fract(sin(dot(cell,vec2(12.9823,82.239)))*43801.);
      vec2 pane = fract(vMapUv*8.)-.5;
      N = normalize(N + vec3(N.z*(wave-.5),.4*(wave-.5)+pane.y,-N.x*pane.x)*.023);
      vec3 r = reflect(viewDir,N);
      vec3 sun = normalize(vec3(-.48,.23,-.85));
      float fresnel = .22+.64*pow(1.-max(0.,dot(-viewDir,N)),3.);
      float sunDot = max(0.,dot(sun,r));
      vec3 sky = mix(vec3(1.18,.70,.42),vec3(.14,.34,.53),smoothstep(-.07,.6,r.y));
      float horizon = 1.-smoothstep(-.16,.21,r.y);
      sky += vec3(1.,.45,.19)*(pow(sunDot,15.)*.98+pow(sunDot,280.)*3.);
      float dist = 34./max(.24,abs(dot(r,N)));
      vec3 hit = P+r*dist;
      float s = hit.x*N.z-hit.z*N.x;
      float block = floor(s/31.);
      float occupancy = fract(sin(block*86.47+floor(N.z+.5)*9.)*24702.);
      float gap = step(.09,fract(s/31.));
      float tower = gap * (1.-smoothstep(29.+95.*occupancy,31.+95.*occupancy,hit.y));
      vec2 windowsUV=vec2(-s/16.,hit.y/29.);
      vec4 remote=textureLod(map,windowsUV,3.6);
      vec3 reflection = mix(sky,vec3(.058,.068,.083)+remote.rgb*vec3(.68,.57,.43),tower);
      reflection=mix(reflection,vec3(.119,.105,.086),1.-smoothstep(-3.,4.,hit.y));
      reflection=mix(reflection,sky*.66,smoothstep(60.,240.,dist));
      vec3 glassTint = mix(vec3(.68,.83,1.),vec3(1.,.89,.73),.66*horizon+.2*wave);
      outgoingLight += glass*(reflection*fresnel*glassTint*(.69+.32*wave));
      outgoingLight += lit*sampledDiffuseColor.rgb*vec3(1.64,1.45,1.19);
      outgoingLight *= mix(.74,1.,smoothstep(2.,24.,P.y));
      #include <opaque_fragment>
    `,
    )
  }
  return mat
}
function vegetation(tx, time) {
  const m = lambert(tx, { map: load(tx), side: T.DoubleSide, alphaTest: 0.39 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.cityTime = time
    shader.vertexShader =
      'uniform float cityTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float gust = sin(position.x*.31+position.z*.53+cityTime*1.97)+sin(position.y*3.2+cityTime*3.43);
      transformed.x += gust*clamp(position.y*.006,.004,.04);
      transformed.z += .006*sin(cityTime*4.1+position.x*1.27);
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 e = inverseTransformDirection(-vViewPosition,viewMatrix);
      float lit = max(0.,dot(e,normalize(vec3(-.48,.23,-.85))));
      outgoingLight += diffuseColor.rgb * vec3(.30,.25,.16)*(.44+pow(lit,7.)*3.6);
      #include <opaque_fragment>
    `,
    )
  }
  return m
}
function storefront(wear) {
  const mat = std('Lobby glazing', { roughness: 0.27, metalness: 0.56, envMapIntensity: 0.71 })
  const atlas = load('shops', true, 4)
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.cityRooms = { value: atlas }
    shader.uniforms.cityDust = { value: wear }
    shader.fragmentShader =
      'uniform sampler2D cityRooms; uniform sampler2D cityDust;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 I = inverseTransformDirection(-vViewPosition,viewMatrix);
      vec3 P = cameraPosition+I*length(vViewPosition);
      vec3 N = inverseTransformDirection(normal,viewMatrix);
      vec3 U = vec3(N.z,0.,-N.x);
      float t = dot(P,U);
      vec2 uv = vec2(t/7.5,P.y/3.26);
      vec2 pane = fract(uv);
      vec3 roomDir = vec3(dot(I,U)/7.5,I.y/3.26,-dot(I,N)/4.);
      vec3 hitPlane = vec3(mix(-pane,1.-pane,step(vec2(0.),roomDir.xy)),1.)/(roomDir+.000001);
      float rayT = min(hitPlane.x,min(hitPlane.y,hitPlane.z));
      vec3 inside = vec3(pane,0.)+rayT*roomDir;
      float sideWall = step(hitPlane.x,min(hitPlane.y,hitPlane.z));
      float ceiling = step(hitPlane.y,min(hitPlane.x,hitPlane.z));
      vec2 uvInner = vec2(mix(inside.x,roomDir.x>0.?1.-inside.z:inside.z,sideWall),inside.y);
      float id = mod(abs(floor(uv.x)),4.);
      if(P.z < -53. && abs(P.x)<27.)id = mod(floor(uv.y),2.)+2.;
      vec2 offset = vec2(mod(id,2.),1.-floor(id/2.))*.5;
      vec3 shop=texture2D(cityRooms,offset+clamp(uvInner,.004,.996)*.5).rgb;
      vec2 panel = abs(fract(inside.xz*vec2(4.,3.))-.5);
      vec3 panelGlow = vec3(1.6,1.31,.93)*step(panel.x,.365)*step(panel.y,.092);
      vec3 floorLight = mix(vec3(.033,.032,.028),vec3(.089,.081,.073)+panelGlow,step(.5,inside.y));
      shop = mix(shop*(1.-.58*sideWall),floorLight,ceiling);
      float dirt = texture2D(cityDust,vec2(t*.21,P.y*.173)).r;
      float fresnel=pow(1.-abs(dot(I,N)),3.);
      vec3 r=reflect(I,N);
      float skyline = smoothstep(.12,.25,r.y+.13*sin(17.*r.z)+.18*sin(9.68*r.x));
      vec3 reflection=mix(vec3(.05,.067,.08),vec3(.61,.39,.264),skyline);
      float strip=smoothstep(.02,.041,abs(fract(t/1.61)-.5));
      outgoingLight = outgoingLight*.35 + shop*(.95-.54*fresnel)
        + reflection*(.22+.79*fresnel)*(.83+.4*dirt)*(.76+.24*strip);
      #include <opaque_fragment>
    `,
      )
  }
  return mat
}
function autoFinish(isGlass) {
  const mat = std(isGlass ? 'Automotive glass' : 'Pearlescent clearcoat', {
    roughness: isGlass ? 0.16 : 0.27,
    metalness: isGlass ? 0.41 : 0.27,
    envMapIntensity: isGlass ? 0.57 : 0.86,
  })
  mat.customProgramCacheKey = () => (isGlass ? 'autoGlass' : 'autoPaint')
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 I = inverseTransformDirection(-vViewPosition,viewMatrix);
      vec3 P = cameraPosition+I*length(vViewPosition);
      vec3 N = inverseTransformDirection(normal,viewMatrix);
      vec3 r=reflect(I,N);
      r.y+=.39*(P.y-1.31);
      float horizon = smoothstep(.03,.24,r.y+.159*cos(14.*r.x)+.097*cos(19.*r.z));
      vec3 sky=mix(vec3(.51,.36,.27),vec3(.25,.36,.49),smoothstep(.11,.85,r.y));
      vec3 opposite=vec3(.037,.043,.047)+vec3(.078,.06,.041)*smoothstep(.37,.4,abs(fract(r.z*14.+r.x*6.)-.5));
      vec3 refl=mix(opposite,sky,horizon);
      float fresnel=pow(1.-abs(dot(I,N)),3.);
      float sunGloss=max(0.,dot(r,normalize(vec3(-.48,.23,-.85))));
      vec3 highlight=pow(sunGloss,64.)*vec3(1.7,.92,.46);
      float low=mix(.47,1.,smoothstep(.05,.69,P.y));
      ${
        isGlass
          ? `outgoingLight=outgoingLight*.26+refl*(.13+.51*fresnel)+highlight*.7;
      outgoingLight+=.037*vec3(.45,.68,1.)*smoothstep(.8,1.64,P.y);`
          : `outgoingLight=outgoingLight*low+refl*(.084+.29*fresnel)+highlight*.42;`
      }
      #include <opaque_fragment>
    `,
    )
  }
  return mat
}

function peripheral(map, name) {
  const mat = lambert('Regional • ' + name, { map })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        float width=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
        float rows=length(instanceMatrix[1].xyz);
        vMapUv*=vec2(width/18.,rows/29.);
      #endif
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 skyN=inverseTransformDirection(normal,viewMatrix);
      float top=smoothstep(.48,.95,skyN.y);
      float cityLit=1.-smoothstep(.23,.43,sampledDiffuseColor.a);
      vec3 gray=vColor*.18;
      outgoingLight=mix(outgoingLight+gray+cityLit*sampledDiffuseColor.rgb*.61,
        vColor*.58+vec3(.038,.038,.037),top);
      #include <opaque_fragment>
    `,
    )
  }
  return mat
}

function painted(name, wear, isMetal) {
  const mat = std(name, { roughness: isMetal ? 0.42 : 0.72, metalness: isMetal ? 0.59 : 0.045 })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.cityGrit = { value: wear }
    shader.fragmentShader =
      'uniform sampler2D cityGrit;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      vec3 cityPos = cameraPosition+inverseTransformDirection(-vViewPosition,viewMatrix)*length(vViewPosition);
      vec3 plane = abs(inverseTransformDirection(vNormal,viewMatrix));
      vec2 grainUV = plane.y>.72?cityPos.xz:vec2(plane.x>.65?cityPos.z:cityPos.x,cityPos.y);
      float grit=texture2D(cityGrit,grainUV*.44).r-.27;
      float streak=texture2D(cityGrit,grainUV*vec2(.168,.059)).r-.27;
      float mud=1.-smoothstep(.015,.53,cityPos.y+grit*.29);
      float roughnessFactor=clamp(roughness+grit*.6+streak*.23+mud*.175,.14,.96);
      diffuseColor.rgb *= clamp((1.+grit*.68+streak*.61)*(1.-mud*.36),.33,1.3);
    `,
      )
  }
  return mat
}

function stamp() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,.86)')
  grad.addColorStop(0.46, 'rgba(255,255,255,.56)')
  grad.addColorStop(0.84, 'rgba(255,255,255,.1)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
export function materials(time) {
  const blot = stamp()
  const paint = std('Thermoplastic', { roughness: 0.67, metalness: 0.08 })
  paint.userData.noCast = true
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.cityWear = { value: wear }
    shader.fragmentShader =
      'uniform sampler2D cityWear;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 p = cameraPosition+inverseTransformDirection(-vViewPosition,viewMatrix)*length(vViewPosition);
      vec3 wear = texture2D(cityWear,p.xz*.31).rgb;
      if(wear.r<.116)discard;
      diffuseColor.rgb*=clamp(.12+wear.r*2.8,.18,1.);
    `,
      )
  }
  const wear = load('stone')
  const water = std('Hudson River', { color: 0x526670, metalness: 0.44, roughness: 0.35, envMapIntensity: 1.08 })
  water.onBeforeCompile = (shader) => {
    shader.uniforms.cityTime = time
    shader.uniforms.cityNoise = { value: wear }
    shader.fragmentShader =
      'uniform float cityTime;uniform sampler2D cityNoise;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      vec2 p = (cameraPosition+inverseTransformDirection(-vViewPosition,viewMatrix)*length(vViewPosition)).xz;
      float n1=texture2D(cityNoise,p*vec2(.008,.002)+.0006*cityTime).r;
      float n2=texture2D(cityNoise,p*vec2(.001,.006)-.0003*cityTime).r;
      normal = normalize(normal+mat3(viewMatrix)*vec3(n1-.27,0.,n2-.27)*1.42);
    `,
      )
  }
  const names = ['curtain', 'brick', 'deco'],
    buildings = names.map(facade)
  return {
    granite: ground('granite'),
    road: ground('road'),
    water,
    facade: buildings,
    farSide: buildings.map((m, i) => peripheral(m.map, names[i])),
    regional: lambert('Regional context', {
      map: load('brooklyn', true, 3),
      polygonOffset: true,
      polygonOffsetFactor: -0.22,
      polygonOffsetUnits: -0.48,
    }),
    rim: std('Cast alloy', { map: load('rim'), alphaTest: 0.51, roughness: 0.44, metalness: 0.34 }),
    hard: painted('Stone / paint', wear, false),
    metal: painted('Metal', wear, true),
    gloss: autoFinish(false),
    autoGlass: autoFinish(true),
    glass: storefront(wear),
    simple: lambert('Distant architecture'),
    ground: lambert('Distant streets', { map: wear }),
    light: basic('Luminaires'),
    paint,
    ink: basic('Signage', { map: load('signs', true, 8) }),
    street: basic('Cross streets', { map: load('crossings', true, 8) }),
    ao: basic('Contact shade', {
      map: blot,
      color: 0x100d13,
      transparent: true,
      depthWrite: false,
      opacity: 0.86,
    }),
    glow: basic('Light spots', { map: blot, blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    leaves: vegetation('leaves', time),
    tree: vegetation('tree', time),
    bark: lambert('Bark', { map: wear }),
    grass: lambert('Understory', { side: T.DoubleSide }),
  }
}
