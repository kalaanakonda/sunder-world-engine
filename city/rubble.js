import * as T from 'three'
import { V, random, tau } from './build.js'

const limit = 360
const { clamp } = T.MathUtils
function pavement(x) {
  return Math.abs(x) > 6 && Math.abs(x) < 14.8 ? -0.128 : 0
}

// Shattered lintels, stone cladding, glazing and bent mullions. Bevels catch
// the light on exposed edges, not just the original finished face.
function slab(points, bevel) {
  const R = random(9712 + Math.round(bevel * 1000))
  const edge = []
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length]
    edge.push(new T.Vector2(x, y))
    if (bevel > 0.06 && Math.hypot(u - x, v - y) > 0.46) {
      const cut = R(0.24, 0.58)
      edge.push(new T.Vector2(x + (u - x) * cut, y + (v - y) * cut))
      edge.push(
        new T.Vector2(
          x + (u - x) * (cut + 0.09) - (v - y) * 0.103,
          y + (v - y) * (cut + 0.09) + (u - x) * 0.103,
        ),
      )
      edge.push(new T.Vector2(x + (u - x) * (cut + 0.19), y + (v - y) * (cut + 0.19)))
    }
  })
  const outline = new T.Shape(edge)
  const geo = new T.ExtrudeGeometry(outline, {
    depth: 1,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  })
  geo.rotateX(Math.PI / 2)
  geo.center()
  const extent = geo.boundingBox.getSize(V())
  geo.scale(1 / extent.x, 1 / extent.y, 1 / extent.z)
  return geo
}
function fragments(root, m, field) {
  const stone = new T.MeshStandardMaterial({
    roughness: 0.95,
    map: m.ground.map,
    normalMap: m.granite.normalMap,
    normalScale: new T.Vector2(0.15, 0.15),
  })
  const pane = new T.MeshStandardMaterial({ roughness: 0.14, metalness: 0.53, envMapIntensity: 1.5 })
  const steel = new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.48 })
  const profiles = [
    [
      slab(
        [
          [-1, -0.8],
          [-0.42, -1],
          [0.94, -0.73],
          [1, 0.46],
          [0.82, 0.55],
          [0.78, 0.9],
          [-0.66, 1],
          [-1, 0.22],
        ],
        0.076,
      ),
      stone,
    ],
    [
      slab(
        [
          [-0.93, -0.48],
          [-0.22, -0.84],
          [0.65, -1],
          [0.59, -0.57],
          [1, -0.1],
          [0.95, 0.84],
          [0.56, 1],
          [-0.48, 0.73],
        ],
        0.093,
      ),
      stone,
    ],
    [
      slab(
        [
          [-1, -1],
          [0.69, -1],
          [1, 0.8],
          [0.49, 0.54],
          [0.24, 1],
          [-0.84, 0.13],
        ],
        0.013,
      ),
      pane,
    ],
  ]
  // Open steel I-section with a dent along the web.
  const section = slab(
    [
      [-1, -1],
      [1, -1],
      [1, -0.8],
      [0.13, -0.8],
      [0.07, 0.81],
      [1, 0.81],
      [1, 1],
      [-1, 1],
      [-1, 0.81],
      [-0.16, 0.81],
      [-0.12, -0.8],
      [-1, -0.8],
    ],
    0.014,
  )
  section.rotateZ(Math.PI / 2)
  profiles.push([section, steel])
  for (const mat of [stone, pane, steel]) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.mottling = field
      shader.vertexShader =
        'attribute float warmth; varying float ember; varying vec3 restPoint;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       ember=warmth;
       restPoint=position*.76+vec3(instanceColor.r,instanceColor.g,0.);
      `,
        )
      shader.fragmentShader =
        'uniform highp sampler3D mottling; varying float ember; varying vec3 restPoint;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float flecks=texture(mottling,restPoint*6.2).r;
        float stain=texture(mottling,restPoint*.86).r;
        float heat=ember*smoothstep(.17,.73,stain*.6+flecks*.4);
        #ifdef USE_MAP
           outgoingLight*=.95+.97*flecks+.65*stain;
        #else
           outgoingLight*=.47+.64*stain+.31*flecks;
        #endif
        outgoingLight+=heat*vec3(3.14,.478,.032)+heat*heat*vec3(2.3,1.26,.071);
        #include <opaque_fragment>
      `,
        )
    }
  }
  const batches = profiles.map(([geo, mat], i) => {
    const warmth = new T.InstancedBufferAttribute(new Float32Array(limit), 1)
    geo.setAttribute('warmth', warmth)
    const mesh = new T.InstancedMesh(geo, mat, limit)
    mesh.name = ['Spalled stone', 'Masonry', 'Glass shards', 'Twisted framing'][i]
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.receiveShadow = mesh.castShadow = true
    mesh.count = 0
    root.add(mesh)
    return mesh
  })
  const shade = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m.ao, limit)
  shade.frustumCulled = false
  shade.name = 'Rubble occlusion'
  root.add(shade)
  const mat = new T.Matrix4()
  function draw(bodies) {
    for (const mesh of batches) mesh.count = 0
    shade.count = 0
    for (const b of bodies) {
      if (b.age < 0) continue
      const { p, rot, size, kind } = b
      const mesh = batches[kind],
        id = mesh.count++
      mesh.setMatrixAt(id, mat.compose(p, rot, size))
      mesh.setColorAt(id, b.tint)
      mesh.geometry.attributes.warmth.setX(
        id,
        Math.exp(-1.64 * b.age) * b.heat + Math.pow(b.heat, 7) * Math.exp(-0.76 * b.age),
      )
      const ground = pavement(p.x)
      if (p.y > ground + 1.38) continue
      const radius = (b.r * 3.45 + 0.26) * (1 - clamp((p.y - 0.22) * 0.77, 0, 1))
      shade.setMatrixAt(shade.count++, mat.makeScale(radius, 1, radius).setPosition(p.x, ground + 0.018, p.z))
    }
    for (const mesh of batches) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.geometry.attributes.warmth.needsUpdate = true
    }
    shade.instanceMatrix.needsUpdate = true
  }
  return draw
}

// Billboard puffs use the same density field as the facade fire. Each puff
// is triggered by an actual contact and carries its tangential momentum.
function clouds(root, field) {
  const count = 112
  const geo = new T.PlaneGeometry(2, 2)
  const data = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  geo.setAttribute('plume', data)
  const mat = new T.ShaderMaterial({
    vertexShader: `
    attribute vec4 plume;
    varying vec4 q;
    void main(){
      q=vec4(position.xy,plume.xy);
      vec4 p=viewMatrix*instanceMatrix[3];
      p.xy+=position.xy*plume.zw;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    uniform highp sampler3D field;
    varying vec4 q;
    void main(){
      vec2 uv=q.xy;
      float radial=max(0.,1.-dot(uv,uv));
      if(radial<=0.)discard;
      vec3 p=vec3(uv*.28,q.w+q.z*.12);
      float noise=texture(field,p).r*.76+texture(field,p*3.).r*.24;
      float a=smoothstep(.28,.71,noise+radial*.28)*radial*(1.-q.z)*.61;
      gl_FragColor=vec4(mix(vec3(.073,.044,.033),vec3(.57,.401,.28),noise),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    uniforms: { field },
    transparent: true,
    depthWrite: false,
  })
  const mesh = new T.InstancedMesh(geo, mat, count)
  mesh.renderOrder = 5
  mesh.name = 'Impact dust'
  mesh.count = 0
  mesh.frustumCulled = false
  root.add(mesh)
  const puffs = [],
    matrix = new T.Matrix4()
  function puff(b, energy) {
    if (puffs.length >= count) return
    puffs.push({
      p: b.p.clone(),
      v: b.v.clone().multiplyScalar(0.19),
      size: clamp(energy * b.r * 0.18, 0.4, 2.3),
      age: 0,
      seed: b.heat,
    })
  }
  function update(dt) {
    mesh.count = 0
    for (let i = puffs.length - 1; i >= 0; i--) {
      const d = puffs[i]
      d.age += dt
      const a = d.age / (1.07 + d.size * 0.56)
      if (a >= 1) {
        puffs.splice(i, 1)
        continue
      }
      d.p.addScaledVector(d.v, dt)
      d.v.multiplyScalar(Math.exp(-3 * dt))
      d.p.y += dt * 0.26
      d.p.x += dt * 0.52
      const k = d.size * (0.17 + Math.sqrt(a) * 1.67)
      data.setXYZW(mesh.count, a, d.seed, k, k * 0.73)
      mesh.setMatrixAt(mesh.count++, matrix.makeTranslation(d.p.x, d.p.y, d.p.z))
    }
    mesh.instanceMatrix.needsUpdate = data.needsUpdate = true
  }
  return {
    puff,
    update,
    clear() {
      puffs.length = mesh.count = 0
    },
  }
}

// The first hard contact scatters short-lived incandescent metal and grit.
// Resting granules remain until the next mission starts.
function chips(root) {
  const max = 2380
  const mesh = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), max)
  root.add(mesh)
  mesh.name = 'Ricochets and spall'
  mesh.frustumCulled = false
  mesh.count = 0
  const flying = [],
    M = new T.Matrix4(),
    color = new T.Color(),
    scale = V(),
    up = V(0, 1, 0),
    axis = V(),
    q = new T.Quaternion()
  function burst(b, speed) {
    const R = random(Math.floor(179000 * b.heat))
    const n = Math.round(clamp(b.r * speed * 2.24, 4, 18))
    for (let i = 0; i < n && mesh.count < max; i++) {
      const a = R(0, tau),
        s = R(0.72, 1.8) * Math.sqrt(speed)
      const v = V(s * Math.cos(a) + b.v.x * 0.46, R(0.43, 4.2), s * Math.sin(a) + b.v.z * 0.46)
      const size = R(0.011, 0.066)
      flying.push({ id: mesh.count++, v, p: b.p.clone(), age: 0, size, hot: i % 3 !== 1 ? R(0.7, 2.1) : 0 })
    }
  }
  function update(dt) {
    if (!flying.length) return
    for (let i = flying.length - 1; i >= 0; i--) {
      const c = flying[i]
      c.v.y -= 9.81 * dt
      c.p.addScaledVector(c.v, dt)
      c.age += dt
      const h = pavement(c.p.x) + c.size * 0.38
      if (c.p.y < h) {
        c.p.y = h
        c.hot = 0
        c.v.y = 0
        flying.splice(i, 1)
      }
      const bright = c.hot * Math.exp(-4.81 * c.age)
      const w = c.size / (1 + bright * 2.4)
      scale.set(w * 0.73, c.size * 1.4 + bright * 0.09, w * 0.41)
      axis.copy(c.v).normalize()
      q.setFromUnitVectors(up, axis)
      mesh.setMatrixAt(c.id, M.compose(c.p, q, scale))
      mesh.setColorAt(c.id, color.setRGB(0.057 + bright * 7.4, 0.039 + bright * 1.79, 0.029 + bright * 0.13))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  return {
    burst,
    update,
    clear() {
      mesh.count = flying.length = 0
    },
  }
}

export function rubble(group, m, field) {
  const root = new T.Group()
  root.name = 'Detached facade'
  group.add(root)
  const draw = fragments(root, m, field)
  const dust = clouds(root, field)
  const grit = chips(root)
  const bodies = [],
    moving = []
  const spin = new T.Quaternion(),
    flat = new T.Quaternion(),
    axis = V(0, 1, 0),
    n = V()
  let seed = 0,
    cooldown = 0,
    dirty = true
  const stone = [0x897364, 0x9d9288, 0xb6a899, 0x60574f, 0x49413c]
  function fracture(x, y, z, force, old) {
    const R = random(817706 + seed++ * 739)
    const side = Math.sign(x)
    const power = clamp(force, 0.58, 1.5)
    // Pressure kick can mobilize earlier fragments without erasing them.
    for (const b of bodies) {
      n.set(b.p.x - x, b.p.y - y, b.p.z - z)
      const d = n.length()
      if (d < 14 * power) {
        if (b.sleep) {
          moving.push(b)
          b.sleep = false
        }
        b.v.addScaledVector(n, (19 * power) / (1 + d * d))
        b.v.y += 3.5 * power * (1 - d / (14 * power))
      }
    }
    for (let i = 0; i < 38 && bodies.length < limit; i++) {
      const kind = i < 8 ? 0 : i < 24 ? 1 : i < 32 ? 2 : 3
      const chunk = i < 8,
        steel = kind === 3,
        glass = kind === 2
      const w = chunk ? R(0.78, 1.68) : steel ? R(0.87, 2.69) : R(0.21, 0.88)
      const h = steel ? R(0.054, 0.17) : glass ? 0.039 : R(0.18, 0.44) * Math.min(w, 1.14)
      const d = steel ? h : w * R(0.51, 1.14)
      const size = V(w, h, d)
      const a = R(0, tau),
        rad = R(0.72, 4) * power
      const p = V(x - side * 0.82, y + Math.sin(a) * rad, z + Math.cos(a) * rad)
      const v = V(
        -side * (chunk ? R(2.4, 6.9) : R(3.3, 10.1)) * power,
        R(-3.3, 5.4) * power,
        R(-3.4, 3.4) + Math.cos(a) * 2,
      )
      // A few faster plates reach the median rather than the parked cars.
      if (i === 2 || i === 9 || i === 25) {
        v.x = (-p.x / ((v.y + Math.sqrt(v.y * v.y + 19.62 * Math.max(0.8, p.y - 0.8))) / 9.81)) * 1.06
        v.z = R(-1, 2.7)
      }
      const rot = new T.Quaternion().setFromEuler(
        new T.Euler(R(-0.29, 0.29), R(-0.79, 0.79), Math.PI / 2 + R(-0.21, 0.21)),
      )
      const b = {
        p,
        v,
        prev: p.clone(),
        size,
        rot,
        kind,
        r: Math.hypot(w, d) * 0.36,
        mass: Math.max(0.026, w * h * d * (steel ? 3 : 1)),
        axis: V(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(),
        spin: R(1.6, 9.4),
        heat: R(0.23, 1.04),
        tint: new T.Color(glass ? 0x718c9d : steel ? 0x4b423b : stone[Math.floor(R(0, stone.length))]),
        age: -R(0.0, chunk ? 0.39 : 0.14),
        sleep: old,
        hits: 0,
      }
      if (old) {
        p.set(side * R(7.2, 16.3), 0, z + R(-6, 6))
        p.y = pavement(p.x) + h / 2
        rot.setFromAxisAngle(axis, R(0, tau))
        b.age = 12
        v.set(0, 0, 0)
      } else moving.push(b)
      bodies.push(b)
    }
    dirty = true
  }
  // Project the oriented bounding box onto a vertical normal.
  function support(b) {
    const { x, y, z, w } = b.rot,
      s = b.size
    return (
      0.5 *
      (Math.abs(2 * (x * y + z * w)) * s.x +
        Math.abs(1 - 2 * (x * x + z * z)) * s.y +
        Math.abs(2 * (y * z - x * w)) * s.z)
    )
  }
  function step(b, dt) {
    b.age += dt
    if (b.age < 0) return
    const { p, v, r } = b
    v.y -= 9.81 * dt
    p.addScaledVector(v, dt)
    spin.setFromAxisAngle(b.axis, b.spin * dt)
    b.rot.premultiply(spin).normalize()
    const dx = Math.abs(p.x),
      sign = Math.sign(p.x)
    if (dx > 18.35 - r) {
      p.x = sign * (18.35 - r)
      v.x = -sign * Math.abs(v.x) * 0.37
    }
    const rowZ = p.z - (4.3 + (sign < 0 ? -0.74 : 0.52))
    const dz = rowZ - 12.8 * Math.round(rowZ / 12.8)
    const sideClearance = 0.84 + r * 0.66 - Math.abs(dx - 5.12)
    const endClearance = 2.69 + r * 0.57 - Math.abs(dz)
    const bound = support(b)
    const barrier = sideClearance > 0 && endClearance > 0
    if (barrier && p.y - bound < 0.65 && p.y - v.y * dt - bound < 0.612) {
      // The planter's concrete lip redirects low skidding fragments.
      if (sideClearance < endClearance) {
        const outward = sign * Math.sign(dx - 5.12)
        p.x += outward * sideClearance
        v.x = outward * Math.abs(v.x) * 0.29
      } else {
        p.z += Math.sign(dz) * endClearance
        v.z = Math.sign(dz) * Math.abs(v.z) * 0.29
      }
      b.spin *= -0.52
      return
    }
    const canopy = dx > 16.5 && p.y > 3.88
    const floor = canopy ? 4.18 : barrier ? 0.65 : pavement(p.x)
    if (p.y - bound > floor) return
    p.y = floor + bound
    const speed = -v.y
    if (speed > 3.3 && r > 0.14) {
      dust.puff(b, speed)
      if (b.hits === 0) grit.burst(b, speed)
    }
    if (speed > 1.25) {
      v.y = speed * (b.kind === 2 ? 0.12 : 0.235)
      v.x *= 0.56
      v.z *= 0.56
      b.spin *= -0.51
      b.hits++
    } else {
      v.y = Math.max(0, v.y)
      v.x *= Math.exp(-dt * 6.7)
      v.z *= Math.exp(-dt * 6.7)
      b.spin *= Math.exp(-dt * 8.4)
      const q = b.rot
      flat.setFromAxisAngle(axis, Math.atan2(2 * (q.x * q.z + q.y * q.w), 1 - 2 * (q.x * q.x + q.y * q.y)))
      q.slerp(flat, 1 - Math.exp(-dt * 14))
      p.y = floor + support(b)
      if (v.lengthSq() < 0.025 && Math.abs(b.spin) < 0.31) {
        b.rot.copy(flat)
        p.y = floor + b.size.y * 0.5
        v.set(0, 0, 0)
        b.sleep = true
      }
    }
  }
  // Broad phase skips sleeping pairs. A conservative sphere impulse handles
  // inter-fragment collisions while the denser pieces carry most momentum.
  function contacts() {
    for (let i = 0; i < moving.length; i++) {
      const a = moving[i]
      if (a.age < 0.19 || a.sleep) continue
      for (let j = i + 1; j < moving.length; j++) {
        const b = moving[j]
        if (b.age < 0.19 || b.sleep || Math.abs(b.p.z - a.p.z) > 1.7) continue
        const sum = (a.r + b.r) * 0.74
        n.subVectors(a.p, b.p)
        const d2 = n.lengthSq()
        if (d2 >= sum * sum || d2 < 1e-7) continue
        n.multiplyScalar(1 / Math.sqrt(d2))
        const vrel = n.dot(a.v) - n.dot(b.v)
        if (vrel >= -0.06) continue
        const impulse = (-1.26 * vrel) / (a.mass + b.mass)
        a.v.addScaledVector(n, impulse * b.mass)
        b.v.addScaledVector(n, -impulse * a.mass)
      }
    }
  }
  function resolve(x, z, radius = 0.34) {
    let hit = 0
    for (const b of bodies) {
      if (b.age < 0 || b.p.y > 1.78 + b.r + 1.5 || Math.abs(z - b.p.z) > radius + b.r + 2.4) continue
      // Swept capsule contact remains reliable when rendering falls below
      // the physics rate. Sleeping debris has no previous travel segment.
      const ex = b.prev.x - b.p.x,
        ez = b.prev.z - b.p.z
      const f = b.sleep ? 0 : clamp(((x - b.p.x) * ex + (z - b.p.z) * ez) / (ex * ex + ez * ez + 1e-7), 0, 1)
      if (b.p.y + (b.prev.y - b.p.y) * f > 1.78 + b.r) continue
      const dx = x - b.p.x - ex * f,
        dz = z - b.p.z - ez * f
      const d = Math.hypot(dx, dz),
        reach = radius + b.r
      if (d >= reach) continue
      const nx = d > 0.001 ? dx / d : 1,
        nz = d > 0.001 ? dz / d : 0
      const speed = b.v.length()
      if (!b.sleep && speed > 2.35 && cooldown <= 0) {
        hit = clamp(speed * 0.036 + b.r * 0.45, 0.1, 1)
        cooldown = 0.42
        b.v.x = -nx * speed * 0.27
        b.v.z = -nz * speed * 0.27
        b.v.y = Math.abs(b.v.y) * 0.22
        dust.puff(b, speed)
        if (Math.abs(x) < 1.5) {
          x = clamp(x + nx * hit * 0.17, -1.46, 1.46)
          z += nz * hit * 0.085
        }
      }
      // Step over low pieces. The median is a guaranteed evacuation route.
      if (Math.abs(x) < 1.5 || b.p.y > 1.43 || b.p.y + b.size.y * 0.5 < 0.21 || b.r < 0.27) continue
      x += nx * (reach - d)
      z += nz * (reach - d)
    }
    return { x, z, hit }
  }
  function update(dt, y) {
    root.visible = y < 120
    cooldown = Math.max(0, cooldown - dt)
    if (!root.visible) return
    dirty = dirty || moving.length > 0
    for (const b of moving) b.prev.copy(b.p)
    const steps = Math.ceil(dt * 90)
    for (let k = 0; k < steps && moving.length; k++) {
      for (let i = moving.length - 1; i >= 0; i--) {
        step(moving[i], dt / steps)
        if (moving[i].sleep) moving.splice(i, 1)
      }
      contacts()
    }
    dust.update(dt)
    grit.update(dt)
    if (dirty) {
      draw(bodies)
      dirty = false
    }
  }
  function clear() {
    seed = cooldown = moving.length = bodies.length = 0
    dirty = true
    dust.clear()
    grit.clear()
  }
  return { clear, update, resolve, fracture }
}
