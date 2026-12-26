import assert from 'node:assert/strict'
import { launchBrowser } from '@chenbao/toolkit/testing'
import { newGame, people, legacyLayout } from '../src/model.mjs'

const browser = await launchBrowser()
try {
  const page = await browser.newPage({
    viewport: { width: 1180, height: 820 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'no-preference',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const time = new Date('2026-01-01T12:00:00Z')
  await page.clock.install({ time })
  await page.clock.pauseAt(new Date(time.valueOf() + 5000))
  await page.goto(new URL('../dist/环岛小富翁.html', import.meta.url).href)

  // Cross each corner in turn. The last roll lands on the airport.
  for (const [id, [from, value]] of [
    [5, 4],
    [12, 3],
    [20, 2],
    [25, 5],
    [8, 6],
  ].entries()) {
    const game = newGame(people, 1500, legacyLayout)
    game.turn = id % people.length
    game.players[game.turn].pos = from
    await page.evaluate((game) => {
      localStorage.setItem('island-table-v1', JSON.stringify({ game, sound: false }))
    }, game)
    await page.reload()
    await page.clock.runFor(500)
    await page.evaluate((value) => {
      Math.random = () => (value - 0.5) / 6
      document.querySelector('[data-act=roll]').click()
    }, value)

    const steps = []
    const poses = new Set()
    const rows = new Set()
    let top,
      flightFrames = 0,
      finished = false
    for (let i = 0; i < 250; i++) {
      await page.clock.runFor(40)
      const frame = await page.evaluate(() => {
        const actor = document.querySelector('.walker')
        const rect = actor?.getBoundingClientRect()
        const board = document.querySelector('#board').getBoundingClientRect()
        return {
          top: document.querySelector('#cube')?.dataset.top,
          finished: !!document.querySelector('.event'),
          step: Number(document.querySelector('.counter')?.dataset.steps),
          pose: actor?.querySelector('.figure').style.backgroundPosition,
          inside:
            rect &&
            rect.x >= board.left &&
            rect.x <= board.right &&
            rect.y >= board.top &&
            rect.y <= board.bottom,
          flying: !!actor?.querySelector('.airplane'),
        }
      })
      if (frame.top) top = Number(frame.top)
      if (frame.pose) {
        assert.ok(frame.inside, 'Walking pawn left the board')
        poses.add(frame.pose)
        rows.add(frame.pose.split(' ')[1])
      }
      if (frame.step && frame.step !== steps.at(-1)) steps.push(frame.step)
      if (frame.flying) flightFrames++
      if (frame.finished) {
        finished = true
        break
      }
    }
    assert.ok(finished, 'The move did not reach its decision screen')
    assert.equal(top, value)
    assert.deepEqual(
      steps,
      Array.from({ length: value }, (_, index) => index + 1),
    )
    assert.ok(poses.size >= 12)
    assert.ok(rows.has((Math.floor(from / 7) + 1) * 25 + '%'))
    const flight = from + value === 14
    assert.ok(flight ? flightFrames > 12 : flightFrames === 0)
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('island-table-v1')).game)
    assert.equal(state.players[state.turn].pos, flight ? 0 : (from + value) % 28)
    assert.deepEqual(errors, [])
  }
  console.log('Island movement passed all four corners, walking cycles and the return flight.')
} finally {
  await browser.close()
}
