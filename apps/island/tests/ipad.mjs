import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { launchBrowser, startPreview } from '@chenbao/toolkit/testing'
import { newGame, people, roll, boardFor, legacyLayout } from '../src/model.mjs'

// A missing install icon should leave online play available and report the failed download.
async function checkIncompleteDeployment(browser) {
  const root = mkdtempSync(join(tmpdir(), 'chenbao-partial-'))
  let preview
  try {
    cpSync('dist/web', root, { recursive: true, filter: (path) => basename(path) !== 'icon-512.png' })
    preview = await startPreview({ root })
    const page = await browser.newPage()
    await page.goto(preview.url)
    await page.click('[data-act=help]')
    await page.locator('[data-offline]', { hasText: '离线准备失败' }).waitFor({ timeout: 15000 })
    assert.equal(await page.locator('.tile').count(), 28)
    await page.close()
  } finally {
    await preview?.close()
    rmSync(root, { recursive: true, force: true })
  }
}

const { url, close } = await startPreview()
let browser
try {
  browser = await launchBrowser()
  const context = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (request.url().startsWith('http') && !request.url().startsWith(url)) errors.push(request.url())
  })

  const tap = (action, value) => {
    const suffix = value === undefined ? '' : '[data-value="' + value + '"]'
    const selector = action === 'close' ? 'dialog button.close' : '[data-act="' + action + '"]' + suffix
    return page.locator(selector).tap()
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('island-table-v1')))
  async function load(game) {
    await page.evaluate((game) => {
      const key = 'island-table-v1'
      localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), game }))
    }, game)
    await page.reload()
    await page.waitForSelector('[data-act=profile]')
  }
  async function size(width, height) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(() => {
      const r = document.querySelector('#table').getBoundingClientRect()
      return r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    })
    const invalid = await page.evaluate(() => {
      const selector = '#table,#panel,#bar,.tile,#controls button,.roster .player'
      return [...document.querySelectorAll(selector)].flatMap((el) => {
        const { x, y, right, bottom, width, height } = el.getBoundingClientRect()
        if (x < 0 || y < 0 || right > innerWidth || bottom > innerHeight || width < 41 || height < 41) {
          return [{ text: el.textContent.slice(0, 12), x, y, width, height }]
        }
        return []
      })
    })
    assert.deepEqual(invalid, [], width + 'x' + height + ' ' + JSON.stringify(invalid))
  }

  await page.goto(url)
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  const manifest = await page.evaluate(async () => {
    const response = await fetch(document.querySelector('link[rel=manifest]').href)
    return response.json()
  })
  const startUrl = new URL(manifest.start_url, url)
  assert.equal(startUrl.origin, new URL(url).origin)
  assert.equal(await page.locator('.tile').count(), 28)
  for (const viewport of [
    [1024, 668],
    [768, 928],
    [1133, 744],
    [744, 1020],
    [1366, 1024],
    [1024, 1366],
    [1180, 820],
  ]) {
    await size(...viewport)
  }
  await tap('help')
  assert.match(await page.innerText('#dialog'), /可离线游玩/)
  await tap('close')

  // Shuffle the map, then check that the displayed partner matches the saved layout.
  const prices = () => page.locator('.lot strong').allTextContents()
  const before = await prices()
  await tap('shuffle')
  assert.notDeepEqual(await prices(), before)
  const layout = (await read()).config.layout
  const map = boardFor({ layout })
  await tap('tile', 12)
  assert.ok((await page.innerText('#dialog')).includes(map[map[12].partner].name))
  assert.equal(await page.locator('.locator .pin').count(), 1)
  await tap('close')

  await tap('count', 3)
  assert.equal(await page.locator('.roster button').count(), 3)
  await tap('count', 2)
  await tap('money', 2500)
  assert.equal((await read()).config.money, 2500)
  await tap('custom')
  await page.fill('#capital input', '0')
  await page.tap('#capital button')
  assert.equal(await page.locator('#capital').count(), 1)
  await page.fill('#capital input', '1800')
  await page.tap('#capital button')
  assert.equal((await read()).config.money, 1800)

  await tap('sound')
  await tap('rename', 0)
  await tap('swap', 2)
  assert.equal(await page.inputValue('#edit input'), '团团')
  await page.tap('#edit [type=submit]')
  assert.deepEqual((await read()).config.avatars, [2, 1, 0, 3])
  await tap('rename', 0)
  await tap('swap', 2)
  await page.fill('#edit input', '泡泡')
  await page.tap('#edit [type=submit]')
  assert.equal(await page.locator('#dialog[open]').count(), 1)
  await page.fill('#edit input', '快乐小船长')
  await page.tap('#edit [type=submit]')
  assert.equal((await read()).config.names[0], '快乐小船长')

  // Disconnect during the roll. The cached app must restore the pending purchase.
  await tap('start')
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await page.waitForTimeout(300) // The game ignores immediate double taps after starting.
  await tap('roll')
  await page.waitForSelector('#cube')
  const rolled = (await read()).game
  assert.equal(rolled.die, 1)
  assert.deepEqual(rolled.layout, layout)
  assert.equal(rolled.players[1].cash, 1800)
  assert.equal(rolled.phase, 'choose')
  await context.setOffline(true)
  const response = await page.reload()
  assert.ok(response.fromServiceWorker())
  // An installed PWA also needs to launch offline at the manifest's start URL.
  const launch = await page.goto(startUrl.href)
  assert.ok(launch.fromServiceWorker())
  await page.waitForSelector('[data-act=buy]')
  assert.deepEqual((await read()).game, rolled)
  assert.equal(await page.locator('.tile.partner').getAttribute('data-value'), String(map[1].partner))
  assert.ok(
    await page.evaluate(() => [...document.images].every((img) => img.complete && img.naturalWidth)),
  )
  await tap('buy')
  assert.equal(await page.locator('.tile.partner').count(), 0)
  assert.equal((await read()).game.owners[1], 0)
  await tap('profile', 0)
  assert.ok((await page.innerText('#dialog')).includes(map[1].name))
  await tap('close')
  await size(820, 1180)
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await page.waitForTimeout(300)
  await tap('roll')
  await page.waitForSelector('.event')
  assert.equal((await read()).game.players[1].cash, 1800 - map[1].rent)
  await page.waitForTimeout(200)
  await tap('next')
  await tap('menu')
  await tap('restart')
  await tap('close')
  assert.equal((await read()).game.round, 2)
  await context.setOffline(false)
  await page.reload()

  await size(1180, 820)
  await tap('construct')
  await tap('build', 1)
  const built = (await read()).game
  assert.equal(built.levels[1], 1)
  assert.equal(built.players[0].cash, 1800 - map[1].price)
  assert.equal(built.phase, 'roll')
  await page.reload()
  await tap('construct')
  assert.ok(await page.locator('[data-act=build]').isDisabled())
  await tap('close')

  const end = newGame(people.slice(0, 2), 1800, layout)
  end.owners[1] = 1
  end.players[0].cash = 50
  await load(end)
  await page.evaluate(() => {
    Math.random = () => 0
  })
  await tap('roll')
  await page.waitForSelector('.event')
  assert.match(await page.innerText('.event'), /破产/)
  await page.waitForTimeout(200)
  await tap('next')
  await page.waitForSelector('dialog.final[open]')
  assert.equal((await read()).game.phase, 'over')
  await page.waitForTimeout(300)
  await tap('again')
  assert.equal((await read()).game.round, 1)
  await tap('menu')
  await tap('restart')
  await tap('reset')
  assert.equal((await read()).game, null)

  // Four pawns share a tile, then the first player passes the start square.
  await tap('count', 4)
  await tap('money', 1500)
  const crowded = newGame(people, 1500, legacyLayout)
  crowded.players.forEach((player) => {
    player.pos = 26
  })
  crowded.owners[25] = 0
  crowded.owners[26] = 0
  await load(crowded)
  assert.equal(await page.locator('[data-act=tile][data-value="26"] .pawn').count(), 4)
  await size(768, 926)
  await page.evaluate(() => {
    Math.random = () => 0.57
  })
  await tap('roll')
  await page.waitForSelector('#cube[data-top="4"]')
  await page.waitForSelector('.event')
  assert.equal((await read()).game.decision.passed, true)
  await size(1180, 820)

  // Each minigame must commit exactly one result across a reload.
  for (const [pos, action] of [
    [6, 'openBox'],
    [17, 'fish'],
    [20, 'duel'],
    [27, 'spin'],
  ]) {
    const pending = newGame(people, 1500, layout)
    pending.players[0].pos = pos - 1
    assert.ok(roll(pending, 1, () => 0.42))
    await load(pending)
    await tap(action, action === 'openBox' ? 1 : undefined)
    await page.waitForSelector('[data-act=next]')
    const result = (await read()).game
    assert.equal(result.phase, 'notice')
    await page.reload()
    assert.deepEqual((await read()).game, result)
    await tap('next')
    assert.equal((await read()).game.turn, 1)
  }
  const own = newGame(people, 2000, layout)
  own.owners[1] = 0
  assert.ok(roll(own, 1))
  await load(own)
  await tap('upgrade')
  assert.equal((await read()).game.levels[1], 1)
  assert.equal((await read()).game.turn, 1)
  await tap('log')
  await page.waitForSelector('dialog[open] .logs')
  await tap('close')
  assert.deepEqual(errors, [])
  await checkIncompleteDeployment(browser)
  console.log('Island PWA passed touch, rotation, offline reload, rent, bankruptcy and event checks.')
} finally {
  await Promise.all([browser?.close(), close()])
}
