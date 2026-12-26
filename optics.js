import * as T from 'three'
import { V, clamp, sm } from './kit.js'
const vertex = `varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const down = `varying vec2 uv0;uniform sampler2D inputTex;uniform vec2 px;uniform float threshold;
void main(){
 vec3 c=texture2D(inputTex,uv0).rgb*4.;
 c+=texture2D(inputTex,uv0+px*vec2(-1,-1)).rgb;
 c+=texture2D(inputTex,uv0+px*vec2( 1,-1)).rgb;
 c+=texture2D(inputTex,uv0+px*vec2(-1, 1)).rgb;
 c+=texture2D(inputTex,uv0+px*vec2( 1, 1)).rgb;
 c*=.125;float lum=dot(c,vec3(.299,.587,.114));
 gl_FragColor=vec4(min(vec3(16.),c*mix(1.,smoothstep(.64,2.,lum),threshold)),1.);
}`
const final = `
varying vec2 uv0;
uniform sampler2D source, depthMap, b0,b1,b2,b3,b4;
uniform float time,fire,shake,chrom,boost,fade,night,flame,low;
uniform vec2 px,planes;
uniform vec3 lightPos,engine;uniform vec3 jets[4];
float grain(vec2 p) {return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float viewD(vec2 uv){float d=texture2D(depthMap,uv).r;return planes.x*planes.y/(planes.y-d*(planes.y-planes.x));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float occlusion(vec2 p,float z,float jitter){
 float a=0.;
 if(z<.84||z>100.||low>.5)return 1.;
 float r=clamp(.16/z,.003,.04);
 vec2 d=vec2(cos(jitter*6.28),sin(jitter*6.28));
 for(int i=0;i<6;i++){
  float s=r*(float(i)+1.)/6.;
  float da=z-viewD(p+s*d);
  float db=z-viewD(p-s*d);
  float k=(da+db)/max(.001,s*z);
  a+=smoothstep(.15,1.8,k)*(1.-smoothstep(.35,1.3,max(abs(da),abs(db))));
  d=mat2(.362,.932,-.932,.362)*d;
 }
 return 1.-.055*a;
}
vec3 aa(vec2 p,vec3 c){
 vec3 a=texture2D(source,p+vec2(px.x,0.)).rgb,b=texture2D(source,p-vec2(px.x,0.)).rgb;
 vec3 d=texture2D(source,p+vec2(0.,px.y)).rgb,e=texture2D(source,p-vec2(0.,px.y)).rgb;
 vec3 avg=(a+b+d+e)*.25;
 vec2 g=vec2(lum(a-b),lum(d-e));float k=length(g);
 float edge=smoothstep(.04,.28,k/(lum(c)+.18));
 vec2 dir=vec2(-g.y,g.x)/(k+.0001)*px;
 vec3 smoothC=.5*(texture2D(source,p+dir*.63).rgb+texture2D(source,p-dir*.63).rgb);
 return max(vec3(0.),mix(c+(c-avg)*.135,smoothC,.68*edge));
}
void main(){
 vec2 p=uv0, v=p-.5;
 float r=length(v),j=grain(gl_FragCoord.xy),tick=time*13.;
 float edge=smoothstep(.18,.69,r);
 float flow=0.;
 if(fire+.55*boost>.002){
  vec2 D=vec2(atan(v.y,v.x)*7.,r*12.-time*15.);
  flow=n2(D)*.66+n2(D*2.3+time)*.34;
  v+=normalize(v+.00001)*edge*(flow-.45)*(.029*fire+.009*boost);
 }
 if(jets[0].z>0.){
   float q=0.;
   for(int i=0;i<4;i++){
    vec2 dif=(p-jets[i].xy)/jets[i].z;
    q+=smoothstep(-1.,-.42,dif.y)*(1.-smoothstep(0.,.14,dif.y))*(1.-smoothstep(.02,.26,abs(dif.x)));
   }
   v+=(vec2(n2(p*100.+vec2(0.,tick)),n2(p*72.+tick))-.5)*.0054*clamp(q,0.,1.);
 }
 if(flame>0.){
  vec2 D=p-engine.xy;
  float intensity=flame*(1.-smoothstep(.011,.11,abs(D.x)))*smoothstep(-.19,0.,D.y);
  v+=vec2(n2(p*130.-vec2(0,tick)),n2(p*72.+tick))*.009*intensity;
 }
 p=clamp(.5+v,.001,.999);
 vec3 c=texture2D(source,p).rgb;
 if(low<.5)c=aa(p,c);
 float z=viewD(p);
 vec2 delta=v*(.0016+.018*chrom)*edge;
 vec3 col=vec3(texture2D(source,p+delta).r,c.g,texture2D(source,p-delta).b);
 c=mix(c,col,clamp(.38+chrom,0.,1.))*occlusion(p,z,j);
 vec3 bloom=texture2D(b0,p).rgb*.24+texture2D(b1,p).rgb*.21+texture2D(b2,p).rgb*.22+texture2D(b3,p).rgb*.23+texture2D(b4,p).rgb*.30;
 c+=bloom*(.19+.14*boost);
 if(lightPos.z>0.){
  vec2 off=lightPos.xy-p;vec2 a=off*vec2(px.y/px.x,1.);
  float visibility=0.;
  for(int i=0;i<10;i++){
   vec2 q=p+off*(float(i)+j)*.092;
   visibility+=smoothstep(.99997,1.,texture2D(depthMap,q).r);
  }
  c+=vec3(1.,.57,.24)*(.017*visibility+.13*exp(-length(a)*8.))*lightPos.z*(1.-smoothstep(.0,1.1,length(a)));
  vec2 streak=abs(a)*vec2(2.6,172.);
  c+=vec3(.91,.52,.25)*exp(-length(streak))*lightPos.z*.05;
 }
 if(fire>.001){
   float d=length(v*vec2(.87,1.));
   float rim=smoothstep(.25,.68,d+flow*.13)*fire*mix(.39,1.,smoothstep(1.,2.,z));
   c+=vec3(1.,.16,.022)*rim*rim*(.54+4.*flow);
   c+=vec3(1.,.57,.18)*pow(rim,5.)*flow*7.;
 }
 c*=1.-.29*smoothstep(.24,.75,r);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 outC=gl_FragColor.rgb;
 outC=mix(vec3(lum(outC)),outC,.96);
 outC+=vec3(-.006,.009,.02)*(1.-smoothstep(.05,.58,lum(outC)));
 outC+=vec3(.016,.003,-.009)*smoothstep(.45,.93,lum(outC));
 outC+=.019*(grain(gl_FragCoord.xy+fract(time)*97.)-.5);
 gl_FragColor=vec4(outC*fade,1.);
}`
export function optics(renderer) {
  let options = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }
  const main = new T.WebGLRenderTarget(2, 2, {
    ...options,
    depthBuffer: true,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
  })
  const chain = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(2, 2, options))
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    cam = new T.Camera()
  quad.frustumCulled = false
  const wrap = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]))
  const u = wrap({
    source: main.texture,
    depthMap: main.depthTexture,
    ...Object.fromEntries(chain.map((rt, i) => ['b' + i, rt.texture])),
    time: 0,
    fire: 0,
    shake: 0,
    boost: 0,
    chrom: 0,
    fade: 1,
    flame: 0,
    night: 0,
    low: 0,
    px: new T.Vector2(),
    planes: new T.Vector2(),
    lightPos: V(),
    engine: V(),
    jets: [V(), V(), V(), V()],
  })
  const du = wrap({ inputTex: null, px: new T.Vector2(), threshold: 0 })
  const make = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false })
  let blur = make(down, du),
    finish = make(final, u)
  function resize(w, h, low) {
    main.setSize(w, h)
    u.low.value = +low
    u.px.value.set(1 / w, 1 / h)
    for (let a of chain) {
      w = Math.max(1, w >> 1)
      h = Math.max(1, h >> 1)
      a.setSize(w, h)
    }
  }
  function render(scene, camera, t, fx) {
    renderer.setRenderTarget(main)
    renderer.render(scene, camera)
    let rt = main
    quad.material = blur
    for (let a of chain) {
      du.inputTex.value = rt.texture
      du.px.value.set(1 / rt.width, 1 / rt.height)
      du.threshold.value = +(rt === main)
      renderer.setRenderTarget(a)
      renderer.render(quad, cam)
      rt = a
    }
    u.planes.value.set(camera.near, camera.far)
    u.time.value = t
    for (let k in fx) u[k].value = fx[k]
    let l = V(-0.48, 0.23, -0.85).normalize(),
      on = l.dot(camera.getWorldDirection(V()))
    l.multiplyScalar(500).add(camera.position).project(camera)
    u.lightPos.value.set(0.5 + l.x * 0.5, 0.5 + l.y * 0.5, sm(0.42, 0.9, on) * (1 - u.night.value))
    let e = V(0, 13.8, -27).project(camera)
    u.engine.value.set(0.5 + e.x * 0.5, 0.5 + e.y * 0.5, 1)
    quad.material = finish
    renderer.setRenderTarget(null)
    renderer.render(quad, cam)
  }
  function setJets(tender, active, cam) {
    const jets = u.jets.value
    if (!active || !tender.ship.visible) {
      jets[0].z = 0
      return
    }
    for (let i = 0; i < 4; i++) {
      const q = tender.points[i].getWorldPosition(jets[i]),
        d = q.distanceTo(cam.position)
      q.project(cam)
      q.set(0.5 + q.x * 0.5, 0.5 + 0.5 * q.y, 7.5 / Math.max(d, 1))
    }
  }
  return { resize, render, setJets }
}
