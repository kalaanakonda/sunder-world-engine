import * as T from 'three'
// Accumulate in linear HDR, before bloom, film grain or lens aberrations.
// The previous frame stores log eye depth in alpha for disocclusion rejection.
export function temporal(renderer, options, quad, cam, vertexShader) {
  const histories = [0, 1].map(() => new T.WebGLRenderTarget(2, 2, options))
  const previous = new T.Matrix4(),
    inverse = new T.Matrix4(),
    vp = new T.Matrix4()
  let frame = 0,
    valid = false,
    write = 0
  const u = {
    current: { value: null },
    old: { value: null },
    zbuf: { value: null },
    texel: { value: new T.Vector2() },
    toPrevious: { value: new T.Matrix4() },
    jitter: { value: new T.Vector2() },
    valid: { value: 0 },
    planes: { value: new T.Vector2() },
  }
  const material = new T.ShaderMaterial({
    uniforms: u,
    vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
    varying vec2 uv0;
    uniform sampler2D current,old,zbuf;
    uniform vec2 texel,jitter,planes;
    uniform mat4 toPrevious;
    uniform float valid;
    vec3 compress(vec3 rgb){return rgb/(1.+dot(rgb,vec3(.25,.5,.25)));}
    void main(){
      vec2 src=uv0+jitter;
      vec3 c=compress(texture2D(current,src).rgb);
      float d=texture2D(zbuf,src).r;
      vec4 back=toPrevious*vec4(uv0*2.-1.,d*2.-1.,1.);
      vec2 coord=back.xy/back.w*.5+.5;
      float depth=planes.x*planes.y/(planes.y-d*(planes.y-planes.x));
      float z=log2(1.+depth);
      vec3 mn=c,mx=c,sum=vec3(0.),sqr=vec3(0.);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec3 q=compress(texture2D(current,src+texel*vec2(i,j)).rgb);
        mn=min(mn,q);mx=max(mx,q);sum+=q;sqr+=q*q;
      }
      vec3 avg=sum/9.,sigma=sqrt(abs(sqr/9.-avg*avg));
      float w=valid;
      if(back.w<=.01||any(greaterThan(abs(coord-.5),vec2(.5))))w=0.;
      vec4 hist=texture2D(old,clamp(coord,0.,1.));
      vec3 last=compress(hist.rgb);
      vec3 clipped=clamp(last,max(mn,avg-sigma*1.24),min(mx,avg+sigma*1.24));
      float delta=length(clipped-last);
      w*=1.-smoothstep(.013,.14,abs(hist.a-log2(1.+max(.0,back.w)*depth)));
      w*=mix(.88,.12,smoothstep(.015,.27,delta));
      w*=1.-.79*smoothstep(.007,.064,length(coord-uv0));
      w*=smoothstep(.18,1.48,depth);
      vec3 color=mix(c,clipped,w);
      color+=.12*(color-avg);
      gl_FragColor=vec4(max(vec3(.0),color)/max(.008,1.-dot(color,vec3(.25,.5,.25))),z);
    }`,
  })
  const sequence = [
    [0.5, 1 / 3],
    [0.25, 2 / 3],
    [0.75, 1 / 9],
    [0.125, 4 / 9],
    [0.625, 7 / 9],
    [0.375, 2 / 9],
    [0.875, 5 / 9],
    [0.0625, 8 / 9],
  ]
  let cx, cy
  return {
    reset() {
      valid = false
      frame = 0
    },
    resize(w, h) {
      for (const a of histories) a.setSize(w, h)
      valid = false
    },
    begin(camera, target) {
      const m = camera.projectionMatrix
      cx = m.elements[8]
      cy = m.elements[9]
      vp.multiplyMatrices(m, camera.matrixWorldInverse)
      inverse.copy(vp).invert()
      let [a, b] = sequence[frame++ % sequence.length]
      u.texel.value.set(1 / target.width, 1 / target.height)
      u.jitter.value.set((a - 0.45) / target.width, (b - 0.5) / target.height)
      m.elements[8] -= u.jitter.value.x * 2
      m.elements[9] -= u.jitter.value.y * 2
      camera.projectionMatrixInverse.copy(m).invert()
    },
    finish(camera, target) {
      camera.projectionMatrix.elements[8] = cx
      camera.projectionMatrix.elements[9] = cy
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      u.planes.value.set(camera.near, camera.far)
      u.toPrevious.value.multiplyMatrices(previous, inverse)
      u.valid.value = +valid
      u.current.value = target.texture
      u.old.value = histories[1 - write].texture
      u.zbuf.value = target.depthTexture
      quad.material = material
      renderer.setRenderTarget(histories[write])
      renderer.render(quad, cam)
      previous.copy(vp)
      valid = true
      write = 1 - write
      return histories[1 - write]
    },
  }
}
