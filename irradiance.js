import * as T from 'three'

// Three-bounce static diffuse fields, one metre spacing in scene coordinates.
// A hardware-filtered 3D lookup reconstructs light between neighboring probes.
async function volume(name) {
  const response = await fetch('light/' + name + '.vol')
  if (!response.ok) throw Error('Light field ' + name + ' unavailable')
  const raw = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const rgb = new Uint8Array(raw),
    count = 96 * 36 * 168
  if (rgb.length !== count * 3) throw Error('Unexpected light volume dimensions')
  let rgba = new Uint8Array(count * 4)
  for (let i = 0; i < count; i++) {
    rgba[4 * i] = rgb[3 * i]
    rgba[4 * i + 1] = rgb[3 * i + 1]
    rgba[4 * i + 2] = rgb[3 * i + 2]
    rgba[4 * i + 3] = 255
  }
  let tex = new T.Data3DTexture(rgba, 96, 36, 168)
  tex.format = T.RGBAFormat
  tex.type = T.UnsignedByteType
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}
export async function bakeLight(earth, desert) {
  if (!window.DecompressionStream) return
  const [cityMap, desertMap] = await Promise.all(['meridian', 'vesper'].map(volume))
  let seen = new Set()
  function connect(obj, map) {
    const m = obj.material
    if (!obj.isMesh || !m?.isMeshStandardMaterial || m.transparent || seen.has(m)) return
    seen.add(m)
    const prior = m.onBeforeCompile,
      originalKey = m.customProgramCacheKey()
    m.customProgramCacheKey = () => originalKey + ' / diffuse probes / ' + map.uuid
    m.onBeforeCompile = function (s, renderer) {
      prior.call(this, s, renderer)
      s.uniforms.sceneGI = { value: map }
      s.fragmentShader =
        'uniform highp sampler3D sceneGI;\n' +
        s.fragmentShader.replace(
          '#include <aomap_fragment>',
          `
    #include <aomap_fragment>
    vec3 surfaceWS = cameraPosition - vViewPosition*mat3(viewMatrix);
    vec3 unitWS = normal*mat3(viewMatrix);
    vec3 coord = (surfaceWS + .55*unitWS + vec3(48.,4.,112.)) / vec3(96.,36.,168.);
    vec3 edgeFade = smoothstep(vec3(0.),vec3(.08),min(coord,1.-coord));
    float weight = edgeFade.x*edgeFade.y*edgeFade.z;
    vec3 bounce = texture(sceneGI,clamp(coord,.001,.999)).rgb*(255./145.);
    vec3 gain = clamp(.39+1.47*bounce,vec3(.42),vec3(1.38));
    reflectedLight.indirectDiffuse *= mix(vec3(1.),gain,weight);
    reflectedLight.indirectSpecular *= mix(vec3(1.),gain,weight*.46);
   `,
        )
    }
    m.needsUpdate = true
  }
  earth.forEach((o) => o.traverse((mesh) => connect(mesh, cityMap)))
  desert.traverse((mesh) => connect(mesh, desertMap))
}
