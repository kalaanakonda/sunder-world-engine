const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--enable-gpu'],
  })
  let issues = []
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    p.on('pageerror', (e) => {
      issues.push(e.message)
      console.error('pageerror', e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        issues.push(m.text())
        console.error(m.text().slice(0, 560))
      }
    })
    await p.goto('http://127.0.0.1:8722/?test')
    const wait = async (f, t = 16000) => p.waitForFunction(f, null, { timeout: t })
    await wait(() => !!window.sim, 35000)
    const get = () => p.evaluate(() => sim.state()),
      btn = (s) => p.locator(s).click()
    const sampled = new Set()
    for (let pass = 0; pass < 4; pass++) {
      sampled.add(await p.locator('#aliasing').textContent())
      await p.waitForTimeout(400)
      assert.equal(await p.evaluate(() => sim.renderer.getContext().getError()), 0)
      await btn('#aliasing')
    }
    console.log('PASS AA modes', Array.from(sampled))
    await btn('#quality')
    await btn('#quality')
    await btn('#audio')
    assert.equal(await p.locator('#quality').innerText(), 'LOW')
    await btn('#play')
    await p.keyboard.down('w')
    await p.waitForTimeout(1100)
    await p.keyboard.up('w')
    assert.ok((await get()).z < 40)
    await p.keyboard.press('p')
    await wait(() => !sim.state().active)
    const paused = await get()
    await p.waitForTimeout(500)
    assert.equal((await get()).age, paused.age)
    await btn('#play')
    await wait(() => sim.state().active)
    await p.keyboard.press('p')
    await btn('#restart')
    await wait(() => sim.state().age < 1)
    assert.equal((await get()).z, 42)
    console.log('PASS quality, mute, start, movement, pause, resume, restart')
    const countDamage = () =>
      p.evaluate(() => {
        let n = 0
        sim.scene.traverse((o) => {
          if (o.name.startsWith('Structural failure') && o.visible) n++
        })
        return n
      })
    await p.evaluate(() => sim.go('street', 10, 0, -49, 0, 0.2))
    assert.equal(await countDamage(), 6)
    await p.keyboard.down('q')
    await wait(() => sim.camera.rotation.x > 1)
    await p.keyboard.up('q')
    await wait(() => sim.camera.rotation.x < 0.28)
    await p.evaluate(() => sim.go('street', 0))
    assert.equal(await countDamage(), 2)
    console.log('PASS four facade impacts, planet view, damage reset')
    for (let [t, depth] of [
      [5, 'CRUST'],
      [12, 'MANTLE'],
      [18, 'OUTER CORE'],
    ]) {
      await p.evaluate((t) => sim.go('land', t), t)
      await wait(() => sim.state().y < 0)
      assert.ok((await p.locator('#sector').textContent()).includes(depth))
    }
    await p.evaluate(() => sim.go('land', 23.8))
    await wait(() => sim.state().phase === 'walk')
    await p.keyboard.down('e')
    await wait(() => sim.state().deploy === 1)
    await p.waitForTimeout(400)
    assert.equal((await get()).phase, 'walk')
    await p.keyboard.up('e')
    await p.keyboard.press('Space')
    await wait(() => sim.state().warp > 0.5)
    await wait(() => sim.state().phase === 'end')
    console.log('PASS breach, reactor, separate jump command and orbit')
    await p.evaluate(() => sim.go('end', 11.8))
    await wait(() => sim.state().age > 13)
    await p.evaluate(() => sim.go('end', 21.5))
    await wait(() => sim.state().done)
    await btn('#again')
    await wait(() => sim.state().phase === 'street')
    assert.ok((await get()).active)
    console.log('PASS ending, play again')
    const gl = await p.evaluate(() => sim.renderer.getContext().getError())
    assert.equal(gl, 0)
    assert.deepEqual(issues, [])
    console.log('ALL PASS')
  } finally {
    await browser.close()
  }
})()
