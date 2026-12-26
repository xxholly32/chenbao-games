import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { launchBrowser, startPreview } from '@chenbao/toolkit/testing'

const { url, close } = await startPreview()
let browser
try {
  browser = await launchBrowser()
  const context = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const tap = (selector) => page.locator(selector).tap()
  const offlineReady = page.locator('#install', { hasText: '可离线游玩' })
  await page.goto(url)
  await offlineReady.waitFor()
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await page.setViewportSize({ width: 820, height: 1180 })
  await context.setOffline(true)
  const response = await page.goto(url + '?app=ipad')
  assert.ok(response.fromServiceWorker())
  await offlineReady.waitFor()
  for (let i = 0; i < 4; i++) {
    await tap(`#chapters [data-chapter="${i}"]`)
    assert.equal(await page.getAttribute('#world', 'data-zone'), String(i + 1))
  }
  await tap('#pair .ready')
  await tap('#hint')
  await tap('.grid .hint')
  await tap('#next')
  await tap('#levels')
  assert.equal(await page.innerText('#stars'), '1')

  await tap('#player')
  const event = page.waitForEvent('download')
  await tap('#exportSave')
  const download = await event
  const buffer = await readFile(await download.path())
  const save = JSON.parse(buffer)
  assert.equal(save.format, 'xiangqi-xiaoxia-1')
  assert.deepEqual(save.profile.done, [30])
  await page
    .locator('#pickSave')
    .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer })
  await page.locator('#panel').waitFor({ state: 'hidden' })
  await page.reload()
  assert.equal(await page.innerText('#player span'), '小棋手')
  assert.equal(await page.innerText('#stars'), '1')
  assert.deepEqual(errors, [])
  console.log('象棋小侠 · 模拟 iPad 触控、离线启动、存档导出和导入通过')
} finally {
  await browser?.close()
  await close()
}
