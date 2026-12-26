import * as T from 'three'
import { group, mesh, tex, random, tau, mat, glow, sm, mix, V } from './kit.js'
import { reactor } from './vehicle.js'

// Continuous polar mesh: eroded uplands fold over the lip into a 4.8 km shaft.
export function interior(scene) {
  const root = group(scene),
    rng = random(8102),
    clock = { value: 0 },
    pos = [],
    uv = [],
    index = []
  const n = 224
  for (let i = -96; i <= 392; i++) {
    let h = i * 12.5,
      u = Math.max(0, -i) / 96
    for (let j = 0; j <= n; j++) {
      let a = (j * tau) / n,
        q = j === n ? 0 : j,
        k = (i + 96) * (n + 1) + j
      let fold =
        Math.sin(7 * a + h * 0.008) +
        0.53 * Math.sin(21 * a - h * 0.005) +
        0.32 * Math.sin(54 * a + h * 0.032)
      let rough =
        13 * Math.sin(h * 0.047 + fold) +
        18 * Math.sin(a * 4 - h * 0.017) +
        10 * Math.sin(h * 0.138 + 3 * a) +
        5 * Math.sin(q * 732.61 + h * 131.41)
      let r =
        237 +
        18 * fold +
        rough +
        26 * Math.sin(2 * a + h * 0.004) +
        58 * sm(2780, 2900, h) +
        28 * sm(3790, 4040, h)
      let y = -h
      if (i < 0) {
        r += u * 1300 + u ** 3 * 8150
        y =
          (34 + fold * 17 + rough * 0.7) * (1 - Math.exp(-u * 60)) +
          u * 240 * Math.sin(9 * a + u * 22) +
          99 * Math.sin(a * 27 - u * 43) * u
      }
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r)
      uv.push((j / n) * 14, i < 0 ? -(r - 237) / 115 : h / 115)
      if (i < 392 && j < n) index.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const uniforms = {
    t: clock,
    rock: { value: tex('basalt') },
    relief: { value: tex('basalt-n', 1, 1, false) },
    rough: { value: tex('basalt-r', 1, 1, false) },
    impact: { value: 0 },
  }
  const vertexShader = `varying vec3 P,N;varying vec2 U;
 void main(){P=(modelMatrix*vec4(position,1.)).xyz;N=mat3(modelMatrix)*normal;U=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`
  const common = `varying vec3 P,N;varying vec2 U;uniform float t,impact;uniform sampler2D rock,relief,rough;
 float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.76,1.09,-1.09,1.76)*p+13.;a*=.52;}return v;}
 float fault(vec2 p){vec2 i=floor(p),f=fract(p);vec2 d=vec2(8.);
 for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){vec2 a=vec2(j,k);vec2 q=a+.12+.76*vec2(h(i+a),h(i+a+53.))-f;float l=dot(q,q);d=vec2(min(d.x,l),min(d.y,max(d.x,l)));}return d.y-d.x;}
 `
  mesh(
    root,
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader,
      fragmentShader:
        common +
        `
 void main(){
 float dist=distance(cameraPosition,P),d=-P.y;
 vec2 u=U;
 if(d<12.)u=P.xz/110.;
 vec3 stone=texture2D(rock,u).rgb;vec3 b=texture2D(relief,u*1.7).rgb-.5;
 float r=texture2D(rough,u).r;
 vec3 n=normalize(N);if(dot(n,cameraPosition-P)<0.)n=-n;
 n=normalize(n+b*.55);
 float folds=fb(u*.72);
 float mantle=smoothstep(710.,1040.,d+170.*folds),metal=smoothstep(2790.,3100.,d+240.*folds);
 float band=.5+.5*sin(d*.22+folds*7.);
 vec2 v=u+folds*.58+b.xy*.1;
 float seam=fault(v*vec2(1.8,2.3));
 float hot=smoothstep(.45,.75,fb(v*.76+vec2(0.,t*.085))+.13*mantle);
 float crack=exp(-seam*(53.-37.*hot))*(.16+hot*1.8);
 float rim=1.-smoothstep(235.,655.,length(P.xz));
 float lava=(.16+.84*rim)*(crack+hot*hot*.47)*mix(.46,1.36,mantle);
 vec3 L=normalize(vec3(.42,.64,-.67));
 vec3 col=(stone*1.5+.055)*mix(vec3(.53,.64,.79),vec3(.72,.26,.14),mantle)*(.37+.92*max(dot(n,L),0.))*(.6+.62*band);
 col+=vec3(.26,.36,.45)*pow(max(dot(reflect(normalize(P-cameraPosition),n),L),0.),13.)*(1.-.65*r);
 col+=mix(vec3(2.2,.19,.008),vec3(3.,1.08,.12),metal)*lava;
 float liquid=fb(v*vec2(2.,.68)+vec2(sin(t*.2+folds*4.),t*.19));
 col=mix(col,vec3(.09,.027,.015)+vec3(3.2,1.1,.19)*pow(liquid,3.)+vec3(3.1,1.7,.46)*smoothstep(.65,.79,liquid),metal*.68);
 vec3 mist=mix(vec3(.12,.061,.043),vec3(.74,.125,.019),mantle);
 mist=mix(mist,vec3(.82,.21,.032),metal);
 mist=mix(mist,vec3(.36,.4,.53),smoothstep(100.,2100.,cameraPosition.y));
 col=mix(col,mist,1.-exp(-dist*mix(.00132,.00016,smoothstep(400.,2000.,cameraPosition.y))));
 gl_FragColor=vec4(col,1.);}`,
    }),
  )
  const star = mesh(
    root,
    new T.SphereGeometry(188, 112, 80),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader:
        common +
        `
 void main(){
 vec3 n=normalize(N);
 float rim=1.-max(dot(n,normalize(cameraPosition-P)),0.);
 vec2 p=P.xz*.023;
 float a=fb(p*1.13+t*.07),b=fb(p*2.1+a*2.7-t*.16),c=fb(p*6.+b*4.+t*.1);
 float f=.27*a+.42*b+.31*c;
 float line=abs(f-.51);
 vec3 col=vec3(.46,.023,.006)+vec3(2.,.42,.035)*smoothstep(.28,.65,f)+vec3(4.5,2.35,.36)*exp(-line*44.);
 col+=pow(rim,1.8)*vec3(6.,2.6,.52);
 float front=length(p)-impact*7.;
 if(impact>0.)col=mix(col,vec3(.02,.14,.41)+vec3(.32,2.,5.)*exp(-line*25.),1.-smoothstep(-.24,.2,front))+vec3(.57,3.,6.)*exp(-abs(front)*4.);
 gl_FragColor=vec4(col,1.);}`,
    }),
    0,
    -4596,
    0,
  )
  mesh(
    root,
    new T.CircleGeometry(510, 90),
    new T.MeshBasicMaterial({ color: 0xff9c33, fog: false }),
    0,
    -4750,
    0,
  ).rotation.x = -Math.PI / 2
  const rubble = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    mat(0x795646, 0.83, 0.19, { map: tex('basalt'), normalMap: tex('basalt-n', 1, 1, false) }),
    4100,
  )
  const transform = new T.Object3D()
  for (let i = 0; i < rubble.count; i++) {
    let a = rng() * tau,
      ground = i < 1160,
      r = ground ? 275 + 1500 * rng() ** 2 : i % 15 === 0 ? 142 + rng() * 65 : 212 + rng() * 72
    let s = ground ? 22 + 56 * rng() ** 3 : 1 + 27 * rng() ** 4
    transform.position.set(r * Math.cos(a), ground ? s * 0.24 - 26 : -rng() * 4700, r * Math.sin(a))
    transform.rotation.set(rng() * 4, rng() * 6, rng() * 6)
    transform.scale.set(s, s * (0.3 + rng()), s * (0.4 + rng()))
    transform.updateMatrix()
    rubble.setMatrixAt(i, transform.matrix)
  }
  root.add(rubble)
  const sparks = new T.BufferGeometry()
  sparks.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 7200 }, () => rng() - 0.5),
      3,
    ),
  )
  const dust = new T.Points(
    sparks,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `
 uniform float t;varying float light;
 void main(){vec3 v=position*480.;v.y=mod(v.y+t*(25.+position.x*27.)-cameraPosition.y,440.)-220.;v.x+=sin(t*.6+v.z)*7.;
 vec4 mv=viewMatrix*vec4(v+vec3(0.,cameraPosition.y,0.),1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((220.+position.z*350.)/max(2.,-mv.z),1.,17.);light=smoothstep(0.,24.,-mv.z)*(1.-smoothstep(140.,220.,abs(v.y)));}`,
      fragmentShader: `varying float light;void main(){gl_FragColor=vec4(3.,.61,.09,light*(1.-smoothstep(0.,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  dust.frustumCulled = false
  root.add(dust)
  const payload = reactor(root),
    coreGlow = glow(root, 0x70eeff, 0, -4393, 0, 94, 2)
  return {
    root,
    update(t, camera, progress, phase, dt) {
      clock.value = t
      let y = camera.position.y
      star.visible = true
      dust.visible = y < 190
      payload.visible = phase === 'walk' && progress > 0 && progress < 1
      payload.position.set(0, -4216 - 207 * progress ** 2, 14 * (1 - sm(0, 0.26, progress)) - 3)
      payload.rotation.set(0.93 + progress * 3.3, progress * 6, 0.46 + progress * 2)
      uniforms.impact.value =
        phase === 'walk' && progress === 1
          ? Math.min(1, uniforms.impact.value + dt * 1.38)
          : phase === 'control'
            ? 1
            : 0
      coreGlow.visible = phase === 'walk' && progress === 1
      coreGlow.scale.setScalar(70 + Math.sin(t * 13) * 16)
    },
  }
}
