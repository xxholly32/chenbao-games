import assert from 'node:assert/strict'
import { launchBrowser } from '@chenbao/toolkit/testing'
import { lessons, route } from '../src/rules.mjs'

const browser = await launchBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const cell = (i) => page.locator('.grid button').nth(i)
  const ready = page.locator('#pair .ready')
  const stars = page.locator('#stars')
  async function join(name) {
    await page.click('#player')
    await page.fill('#join input', name)
    await page.click('#join button')
  }

  await page.goto(new URL('../dist/象棋小侠.html', import.meta.url).href)
  await join('萌萌')
  await ready.click()
  await cell(40).click()
  assert.match(await page.innerText('#mission'), /直线/)
  await page.click('#angle')
  assert.equal(await page.innerText('#angle span'), '立体')
  await page.click('#angle')

  for (const [i, lesson] of lessons.entries()) {
    assert.equal(await page.innerText('#card h2'), lesson.title)
    assert.equal(await page.locator('.grid .hint').count(), i % 2 ? 0 : 1)
    const path = route(lesson.b, lesson.start, lesson.goal)
    for (const [step, to] of path.entries()) {
      await page.click('#hint')
      assert.ok(await cell(to).and(page.locator('.hint')).isVisible(), lesson.title)
      await cell(to).click()
      if (to === lesson.goal) break
      const active = cell(to).and(page.locator('.active'))
      await active.waitFor()

      // 第二关中途换人，切回时应恢复同一颗棋子的位置。
      if (i === 1 && step === 0) {
        await page.reload()
        assert.equal(await page.innerText('#player span'), '萌萌')
        assert.equal(await stars.innerText(), '1')
        await join('小雨')
        assert.equal(await stars.innerText(), '0')
        await page.click('#player')
        await page.click('#players button:has-text("萌萌")')
        assert.equal(await stars.innerText(), '1')
        assert.equal(await ready.getAttribute('data-n'), '1')
        await ready.click()
        await active.waitFor()
      }
    }
    await page.click('#next')
  }
  assert.equal(await stars.innerText(), '14')

  await page.click('#play')
  await cell(58).click()
  await cell(49).click()
  await page.locator('#card h2', { hasText: '黑方走棋' }).waitFor()
  await page.click('#reset')
  assert.equal(await page.innerText('#card h2'), '红方走棋')
  await page.reload()
  assert.equal(await stars.innerText(), '14')

  // 旧版游客进度迁入新昵称后，游客应可从头开始。
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('xia-stars', '[0,1,2]')
    localStorage.setItem('xia-level', '2')
  })
  await page.reload()
  assert.equal(await stars.innerText(), '3')
  await join('果果')
  await page.reload()
  assert.equal(await stars.innerText(), '3')
  assert.equal(await ready.getAttribute('data-n'), '3')
  await page.click('#player')
  await page.locator('#players button').first().click()
  assert.equal(await stars.innerText(), '0')

  await page.setViewportSize({ width: 375, height: 667 })
  const stops = await page.locator('.stop').all()
  assert.equal(stops.length, 7)
  for (const [i, stop] of stops.entries()) {
    await stop.click()
    assert.equal(await page.locator('#pair button').first().getAttribute('data-n'), String(2 * i))
  }
  await page.click('#levels')
  await page.click('.list [data-n="4"]')
  assert.equal(await page.innerText('#card h2'), '炮打隔子')
  assert.deepEqual(errors, [])
  console.log('象棋小侠 · 初级 14 关、档案切换与迁移、双人悔棋、手机地图通过')
} finally {
  await browser.close()
}
