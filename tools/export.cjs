// Capture opaque static triangles in world space from the same builders used by WebGL.
const { chromium } = require('playwright')
const fs = require('fs')
;(async () => {
  const b = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-gpu', '--ignore-gpu-blocklist'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } })
    p.on('pageerror', (e) => console.log(e))
    p.on('console', (e) => {
      if (e.type() === 'error') console.log(e.text().slice(0, 760))
    })
    await p.goto('http://127.0.0.1:8722/?test')
    await p.waitForFunction(() => window.sim !== undefined)
    await p.evaluate(() => {
      sim.play(true)
      sim.pause()
    })
    for (let desert of [false, true]) {
      let path = desert ? 'vesper.tris' : 'meridian.tris',
        out = fs.openSync(path, 'w')
      await p.exposeFunction(desert ? 'saveB' : 'saveA', (x) => fs.writeSync(out, Buffer.from(x, 'base64')))
      let total = await p.evaluate(async (desert) => {
        const T = await import('three')
        let a = new T.Vector3(),
          b = new T.Vector3(),
          d = new T.Vector3(),
          t = new T.Matrix4(),
          model = t.clone(),
          ic = new T.Color(),
          c = ic.clone()
        const batch = new Float32Array(12 * 16384)
        let n = 0,
          total = 0,
          pending = []
        function flush() {
          if (!n) return
          const bytes = new Uint8Array(batch.buffer, 0, n * 4)
          let s = ''
          for (let i = 0; i < bytes.length; i += 16384) s += String.fromCharCode(...bytes.subarray(i, i + 16384))
          pending.push((desert ? window.saveB : window.saveA)(btoa(s)))
          total += n / 12
          n = 0
        }
        const g = desert ? sim.arid.root : sim.scene
        g.updateMatrixWorld(true)
        function visit(o) {
          if (
            o === sim.camera ||
            o === sim.cabin.root ||
            o === sim.people.crowd ||
            o === sim.arid.tender.ship ||
            o === sim.arid.engine.root ||
            (!desert && o === sim.arid.root)
          )
            return
          if (!o.visible && o !== g) return
          if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent && !o.material.alphaTest) {
            let geo = o.geometry,
              pos = geo.attributes.position,
              index = geo.index,
              col = geo.attributes.color
            for (let j = 0; j < (o.isInstancedMesh ? o.count : 1); j++) {
              model.copy(o.matrixWorld)
              ic.set(0xffffff)
              if (o.isInstancedMesh) {
                o.getMatrixAt(j, t)
                model.multiply(t)
                if (o.instanceColor) o.getColorAt(j, ic)
              }
              let { elements: e } = model
              if (o.isInstancedMesh && (Math.abs(e[12]) > 75 || Math.abs(e[14] + 27) > 123 || e[13] > 98)) continue
              for (let k = 0; k < (index?.count || pos.count); k += 3) {
                const l = index ? index.getX(k) : k
                a.fromBufferAttribute(pos, l).applyMatrix4(model)
                b.fromBufferAttribute(pos, index ? index.getX(k + 1) : k + 1).applyMatrix4(model)
                d.fromBufferAttribute(pos, index ? index.getX(k + 2) : k + 2).applyMatrix4(model)
                if (
                  Math.min(a.x, b.x, d.x) > 49 ||
                  Math.max(a.x, b.x, d.x) < -49 ||
                  Math.min(a.z, b.z, d.z) > 58 ||
                  Math.max(a.z, b.z, d.z) < -114 ||
                  Math.min(a.y, b.y, d.y) > 35 ||
                  Math.max(a.y, b.y, d.y) < -5
                )
                  continue
                if (a.distanceToSquared(b) + a.distanceToSquared(d) < 0.032) continue
                if (col) c.fromBufferAttribute(col, l)
                else c.setHex(0xffffff)
                c.multiply(o.material.color).multiply(ic)
                if (o.material.map) c.multiplyScalar(0.69)
                a.toArray(batch, n)
                b.toArray(batch, n + 3)
                d.toArray(batch, n + 6)
                c.toArray(batch, n + 9)
                n += 12
                if (n === batch.length) flush()
              }
            }
          }
          for (let child of o.children) visit(child)
        }
        visit(g)
        flush()
        await Promise.all(pending)
        return total
      }, desert)
      fs.closeSync(out)
      console.log(path, total)
    }
  } finally {
    await b.close()
  }
})()
