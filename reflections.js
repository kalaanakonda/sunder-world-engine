import * as T from 'three'

// Only the capture camera sees these layers. Rendering the existing batches
// directly keeps animated signage, traffic and emergency lights in sync.
const CITY = 27,
  DETAIL = 28,
  CLOSE = 29
const coat = /* glsl */ `
  if(avenueCapture>0. && wn.y>.45){
    // Reproject a world point through the most recent mirror camera. UVs
    // remain anchored to the stone between captures, even during head bob.
    // Approximate parallax between updates. The near pools mostly
    // reflect high objects. Distant pools pick up lower street fixtures.
    vec4 projected=avenueProject*vec4(cityP+avenueSlide*(.58+.34*abs(eye.y)),1.);
    vec2 uv=.5+.5*projected.xy/max(.001,projected.w);
    vec2 inside=min(uv,1.-uv);
    float coverage=smoothstep(.002,.058,min(inside.x,inside.y));
    // Runoff collects in the polished patches and the lower traffic lanes.
    float basin=citySample.b+.31*grit+.13*grains-.145*step(cityP.y,-.08);
    float pool=max(puddle,1.-smoothstep(.385,.536,basin));
    float film=clamp(.062+.308*wet+.72*pool,0.,1.);
    float grazing=pow(clamp(1.-abs(eye.y),0.,1.),3.);
    float weight=coverage*avenueCapture*film*(.375+.504*grazing);
    if(weight>.001){
      // The rough stone breaks the image into stretched highlights.
      // Still pools retain the sharpest parts of the reflected skyline.
      vec3 slope=mat3(viewMatrix)*vec3(wn.x,0.,wn.z);
      vec2 ripple=slope.xz*vec2(.027,.093)*(1.-.65*pool);
      uv+=clamp(ripple,vec2(-.032),vec2(.032));
      float roughFilm=clamp(1.-.46*wet-.83*pool,0.,1.);
      float level=max(0.,.16+2.85*roughFilm+avenueMip);
      vec2 spread=vec2(0.,.003+.027*roughFilm);
      vec3 mirror=textureLod(avenueImage,uv,level).rgb*.54;
      mirror+=textureLod(avenueImage,uv+spread,level+.38).rgb*.23;
      mirror+=textureLod(avenueImage,uv-spread,level+.38).rgb*.23;
      mirror=mirror/(1.+.162*max(mirror.r,max(mirror.b,mirror.g)));
      outgoingLight=outgoingLight*(1.-weight*.858)+mirror*weight;
    }
  }
  #include <opaque_fragment>
`

// A separate set of view uniforms lets the mirror see the planet and
// lightning. The volumetric cloud target remains exclusive to the player.
function reflectedSky(scene) {
  const sky = scene.getObjectByName('Orbital atmosphere')
  if (!sky) return
  const uniforms = {
    ...sky.material.uniforms,
    invProjection: { value: new T.Matrix4() },
    orientation: { value: new T.Matrix3() },
    aspectPx: { value: 0 },
  }
  const dome = new T.Mesh(
    sky.geometry,
    new T.ShaderMaterial({
      vertexShader: sky.material.vertexShader,
      fragmentShader: sky.material.fragmentShader,
      depthWrite: false,
      uniforms,
    }),
  )
  dome.name = 'Reflected sky • celestial layer'
  dome.layers.set(CITY)
  dome.frustumCulled = false
  dome.renderOrder = sky.renderOrder
  scene.add(dome)
  return uniforms
}

export function reflections(renderer, scene, city, launchStack) {
  const skyView = reflectedSky(scene)
  launchStack?.traverse((o) => {
    if (o.isMesh && !o.material.transparent) o.layers.enable(DETAIL)
  })
  const mirror = new T.PerspectiveCamera()
  mirror.name = 'Seventh Avenue • reflected view'
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(2, 2, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  })
  target.texture.name = 'Seventh Avenue • wet paving'
  const projection = new T.Matrix4()
  const uniforms = {
    avenueImage: { value: target.texture },
    avenueProject: { value: projection },
    avenueSlide: { value: new T.Vector3() },
    avenueCapture: { value: 0 },
    avenueMip: { value: 0 },
  }
  const seen = new Set()
  function connect(material) {
    if (seen.has(material)) return
    seen.add(material)
    const prior = material.onBeforeCompile,
      key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + ' / avenue mirror'
    material.onBeforeCompile = function (shader, renderer) {
      prior.call(this, shader, renderer)
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader =
        'uniform sampler2D avenueImage; uniform mat4 avenueProject; uniform vec3 avenueSlide; uniform float avenueCapture,avenueMip;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', coat)
    }
    material.needsUpdate = true
  }
  city.group.traverse((o) => {
    if (!o.isMesh) return
    const n = o.material.name,
      group = o.parent.name
    if (n === 'granite' || n === 'road') {
      connect(o.material)
      return
    }
    if (/Granite debris|regional LOD|New York Harbor|City canopy|flight distance/.test(group)) return
    if (
      /^Facade|Lobby glazing|Luminaires|Signage|Porcelain|Automotive glass|Pearlescent|Rescue • (port|starboard)|Light spots/.test(
        n,
      )
    ) {
      o.layers.enable(CITY)
    } else if (/Stone \/ paint|Distant architecture|Metal|Bark|leaves|tree|Embossed iron/.test(n)) {
      const count = (o.geometry.index?.count || 0) * (o.count ?? 1)
      o.layers.enable(count > 60000 ? CLOSE : DETAIL)
    } else if (o.name.startsWith('Thermal column')) o.layers.enable(DETAIL)
  })
  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(CITY)
  })
  const direction = new T.Vector3(),
    lastDirection = new T.Vector3(),
    lastPosition = new T.Vector3()
  const aim = new T.Vector3(),
    buffer = new T.Vector2()
  const clip = new T.Plane(),
    normal = new T.Vector3(0, 1, 0)
  const plane = new T.Vector4(),
    corner = new T.Vector4()
  const haze = new T.Color()
  let lastTime = -Infinity,
    previous = -1,
    lastFov = 0,
    peopleReady = false
  function update(camera, phase, quality, time) {
    const enabled = phase === 'street' || phase === 'brief'
    if (!enabled || !city.group.visible || camera.position.y < 0.24) {
      uniforms.avenueCapture.value = 0
      lastTime = -Infinity
      return
    }
    camera.getWorldDirection(direction)
    const half = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom
    const slope = direction.y / Math.sqrt(Math.max(0.001, 1 - direction.y * direction.y))
    if (slope > half + 0.08) {
      uniforms.avenueCapture.value = 0
      lastTime = -Infinity
      return
    }
    renderer.getDrawingBufferSize(buffer)
    const mode = quality === 1 ? 1 : quality === 2 || Math.max(buffer.x, buffer.y) < 1070 ? 2 : 0
    const ultra = mode === 1,
      low = mode === 2
    const width = Math.round((ultra ? 720 : low ? 260 : 456) * Math.min(1, camera.aspect))
    // Fixed allocation while pitching the camera. Only the part of
    // the reflected frustum above the horizon needs to be sampled.
    const height = Math.round((ultra ? 344 : low ? 124 : 220) * Math.min(1.82, 1.72 / camera.aspect))
    const dt = time - lastTime
    const still =
      lastPosition.distanceToSquared(camera.position) < 0.0004 && direction.dot(lastDirection) > 0.99995
    if (
      mode === previous &&
      dt >= 0 &&
      dt < (ultra ? 1 / 32 : low ? 1 / 11 : still ? 1 / 14 : 1 / 19) &&
      direction.dot(lastDirection) > 0.992 &&
      lastPosition.distanceToSquared(camera.position) < 0.28 &&
      Math.abs(camera.fov - lastFov) < 4 &&
      width === target.width &&
      height === target.height
    ) {
      const shift = uniforms.avenueSlide.value.subVectors(lastPosition, camera.position)
      shift.y *= -1
      return
    }
    uniforms.avenueSlide.value.set(0, 0, 0)
    if (ultra && !peopleReady) {
      scene.traverse((o) => {
        if (o.name.startsWith('Residents ')) {
          o.layers.enable(CLOSE)
          peopleReady = true
        }
      })
    }
    mirror.layers.set(CITY)
    if (!low) mirror.layers.enable(DETAIL)
    if (ultra) mirror.layers.enable(CLOSE)
    target.setSize(width, height)
    mirror.position.copy(camera.position)
    mirror.position.y *= -1
    aim.copy(direction)
    aim.y *= -1
    mirror.lookAt(aim.add(mirror.position))
    mirror.updateMatrixWorld(true)
    const near = 0.085,
      far = 430
    const left = -half * camera.aspect * 1.12
    const top = half * 1.12,
      bottom = Math.max(-top, slope - 0.122)
    mirror.near = near
    mirror.far = far
    const matrix = mirror.projectionMatrix
    matrix.makePerspective(near * left, -near * left, near * top, near * bottom, near, far)
    if (skyView) {
      skyView.invProjection.value.copy(matrix).invert()
      skyView.orientation.value.setFromMatrix4(mirror.matrixWorld)
      skyView.aspectPx.value = (top - bottom) / height
    }
    // Oblique near plane keeps the underground side of the road out
    // of the capture without changing global clipping or recompiling materials.
    clip.set(normal, -0.015).applyMatrix4(mirror.matrixWorldInverse)
    plane.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
    corner
      .set(Math.sign(plane.x), Math.sign(plane.y), 1, 1)
      .applyMatrix4(mirror.projectionMatrixInverse.copy(matrix).invert())
    plane.multiplyScalar(2 / plane.dot(corner))
    const e = matrix.elements
    e[2] = plane.x
    e[6] = plane.y
    e[10] = plane.z + 1
    e[14] = plane.w
    mirror.projectionMatrixInverse.copy(matrix).invert()
    projection.multiplyMatrices(matrix, mirror.matrixWorldInverse)
    const oldTarget = renderer.getRenderTarget()
    const oldAuto = renderer.autoClear,
      shadows = renderer.shadowMap
    const autoShadow = shadows.autoUpdate,
      needsShadow = shadows.needsUpdate
    const sky = scene.background
    try {
      // Reuse the main view's shadows and leave its volumetric sky alone.
      shadows.autoUpdate = false
      shadows.needsUpdate = false
      scene.background = haze.copy(scene.fog.color).multiplyScalar(1.85)
      renderer.autoClear = true
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
    } finally {
      scene.background = sky
      shadows.autoUpdate = autoShadow
      shadows.needsUpdate = needsShadow
      renderer.autoClear = oldAuto
      renderer.setRenderTarget(oldTarget)
    }
    lastPosition.copy(camera.position)
    lastDirection.copy(direction)
    lastTime = time
    lastFov = camera.fov
    previous = mode
    uniforms.avenueMip.value = ultra ? 0.57 : low ? -0.53 : 0
    uniforms.avenueCapture.value = 1
  }
  return { update }
}
