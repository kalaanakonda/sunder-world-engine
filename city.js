import * as THREE from 'three'
import { materials } from './city/materials.js'
import { boroughs } from './city/manhattan.js'
import { launchWorks } from './city/launch.js'
import { traffic } from './city/traffic.js'
import { rescue, drift } from './city/search.js'
import { utilities } from './city/works.js'
import { ruptures } from './city/rupture.js'
import { promenade } from './city/street.js'

export function createCity(scene) {
  const group = new THREE.Group()
  group.name = 'Manhattan • Meridian District'
  scene.add(group)
  const time = { value: 0 }
  const m = materials(time)
  const damage = ruptures(group, m, time)
  const skyline = boroughs(group, m)
  const route = promenade(group, m)
  const site = launchWorks(group, m)
  const autos = traffic(group, m)
  const heli = rescue(group, m),
    dust = drift(group, m),
    works = utilities(group, m)
  function update(t, dt, camera, age = t) {
    const y = camera.position.y
    time.value = t
    damage.update(t, y, age)
    skyline.update(y, t)
    route.update(y)
    site.update(y)
    autos.update(y, t)
    heli.update(y, t)
    dust.update(y, t)
    works.update(y, t)
  }
  update(0, 0, { position: { y: 1.7 } })
  return { group, update, damage }
}
