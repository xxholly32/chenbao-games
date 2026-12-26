import assert from 'node:assert/strict'
import { launchBrowser } from '@chenbao/toolkit/testing'
import { course, hintMove, judge, offsets } from '../src/challenges.mjs'
import { lessons, moved } from '../src/rules.mjs'

const browser = await launchBrowser()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const cell = (i) => page.locator('.grid button').nth(i)
  const ready = page.locator('#pair .ready')
  await page.goto(new URL('../dist/象棋小侠.html', import.meta.url).href)

  // 从第一章已完成的独立档案开始，测试可以单独执行。
  await page.evaluate((count) => {
    const done = Array.from({ length: count }, (_, i) => i)
    const player = { name: '棋童', positions: {}, done, current: count - 1 }
    localStorage.setItem('xia-players-1', JSON.stringify({ id: 0, players: [player] }))
  }, lessons.length)
  await page.reload()
  for (const lesson of course.slice(lessons.length)) {
    const { id, title, tasks } = lesson
    if (offsets.includes(id - 1)) {
      assert.equal(await ready.getAttribute('data-n'), String(id - 1))
      await ready.click()
    }
    assert.equal(await page.innerText('#card h2'), title)
    let board = lesson.b
    if (id === 18) {
      // 误入陷阱后回看，确认红车离开原位并在演示结束后复原。
      await cell(56).click()
      await cell(29).click()
      await page.click('#replay')
      const rook = cell(56).and(page.locator('.piece'))
      await rook.waitFor({ state: 'hidden' })
      await rook.waitFor()
      assert.match(await page.innerText('#mission'), /吃掉红车/)
    }
    if (id === 25) {
      await cell(40).click()
      await cell(41).click()
      assert.match(await page.innerText('#mission'), /照面/)
      await cell(40).click()
    }
    for (let step = 0; step < tasks.length; step++) {
      if (id === 38 && step === 1) {
        await page.reload()
        await ready.click()
        assert.match(await page.innerText('#tag'), /2\/3/)
      }
      const move = hintMove(lesson, board, step)
      const answer = judge(lesson, board, step, move)
      if (id === 18 || id === 37) {
        await page.click('#hint')
        assert.ok(await cell(move[1]).and(page.locator('.hint')).isVisible(), title)
      } else {
        await cell(move[0]).click()
      }
      await cell(move[1]).click()
      if (answer.reply) board = moved(moved(board, ...move), ...answer.reply)
      if (step + 1 < tasks.length) {
        await page.locator('#tag', { hasText: `${step + 2}/${tasks.length}` }).waitFor()
      }
    }
    await page.locator('#next').waitFor()
    const score = id === 18 ? 1 : [25, 37].includes(id) ? 2 : 3
    assert.equal(await page.locator('.medals i:not(.dim)').count(), score, title)
    await page.click('#next')
  }
  await page.reload()
  assert.equal(await page.innerText('#stars'), '38')
  await page.click('#levels')
  assert.match(await page.innerText('#content'), /全部通关/)
  assert.deepEqual(errors, [])
  console.log('象棋小侠 · 进阶 24 关、错误回放、评分和断点恢复通过')
} finally {
  await browser.close()
}
