import assert from 'node:assert/strict'
import { launchBrowser } from '@chenbao/toolkit/testing'

const browser = await launchBrowser()
try {
  const page = await browser.newPage({
    viewport: { width: 1180, height: 820 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  const time = new Date('2026-01-01T12:00:00Z')
  await page.clock.install({ time })
  await page.clock.pauseAt(new Date(time.valueOf() + 5000))
  await page.goto(new URL('../dist/环岛小富翁.html', import.meta.url).href)
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('island-table-v1')).game)
  const click = (selector) => page.locator(selector).evaluate((button) => button.click())
  await click('[data-act=start]')
  await page.clock.runFor(300)

  for (let value = 1; value <= 6; value++) {
    const before = await read()
    const from = before.players[before.turn].pos
    await page.evaluate((n) => {
      Math.random = () => (n - 0.5) / 6
    }, value)
    await click('[data-act=roll]')
    await page.clock.runFor(100)
    assert.equal(await page.locator('#cube').getAttribute('data-top'), String(value))
    await page.clock.runFor(3000)
    const result = await read()
    assert.equal(result.die, value)
    assert.equal(result.players[result.turn].pos, from + value)
    assert.equal(await page.locator('.target .pawn.active').count(), 1)
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll('.tile:not(.occupied) .place')].every(
          (img) => getComputedStyle(img).visibility === 'visible' && img.naturalWidth,
        ),
      ),
    )
    if (result.phase === 'event') {
      await click('[data-act=openBox][data-value="0"]')
      await page.clock.runFor(300)
    }
    await click('.actions .gold')
    await page.clock.runFor(300)
    assert.equal((await read()).phase, 'roll')
  }
  assert.deepEqual(errors, [])
  console.log('Island single-file build passed all six die rolls and pawn placements.')
} finally {
  await browser.close()
}
