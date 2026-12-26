import assert from 'node:assert/strict'
import {
  newGame,
  roll,
  loadGame,
  finish,
  people,
  track,
  build,
  canBuild,
  shuffleLayout,
  legacyLayout,
  mapFor,
  boardFor,
  paired,
  interact,
  order,
  lands,
  resale,
  total,
  rent,
  living,
  BONUS,
} from '../src/model.mjs'
import { coord } from '../src/parts.mjs'
import { topFace, visibleFaces } from '../src/dice.mjs'

// Each settled die must expose the intended face, independent of camera angle.
for (let i = 1; i <= 6; i++) {
  assert.equal(topFace(i), i)
  const sides = visibleFaces(i)
  assert.equal(sides.at(-1).value, i)
  assert.ok(sides.at(-1).area > 0.91)
  assert.equal(sides.sort((a, b) => b.height - a.height)[0].value, i)
}

// A seeded generator makes both layout and full-game failures reproducible.
let seed = 256
const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const sample = (n = 2) => newGame(people.slice(0, n), 1500, legacyLayout)
const copy = (s) => loadGame(JSON.parse(JSON.stringify(s)))
const goto = (s, pos, rand = rng) => {
  s.players[s.turn].pos = (pos + 27) % 28
  assert(roll(s, 1, rand))
}
assert.equal(new Set(track.map((t) => coord(t.index).join('-'))).size, 28)
assert.equal(new Set(track.filter((t) => t.type !== 'lot').map((t) => t.type)).size, 12)
assert.throws(() => newGame(people, 0))
assert.throws(() => newGame(people, 10001))
assert.equal(newGame(people, 2765).players[2].cash, 2765)
assert.equal(loadGame({ ...sample(), turn: 4 }), null)
assert.equal(loadGame({ ...sample(), layout: legacyLayout.slice(1) }), null)
for (let i = 0; i < 500; i++) {
  const map = mapFor(shuffleLayout(rng)),
    lots = map.filter((t) => t.type === 'lot')
  assert.equal(new Set(lots.map((t) => t.id)).size, 16)
  for (const t of lots) {
    const d = Math.abs(t.partner - t.index)
    assert(t.group === map[t.partner].group && d >= 4 && d <= 24)
  }
  for (let k = 0; k < 4; k++)
    assert.equal(lots.slice(k * 4, k * 4 + 4).filter((t) => t.price <= 300).length, 2)
}

// Purchases, construction, matching properties, shields and bankruptcy.
let s = sample()
goto(s, 1)
assert.equal(s.phase, 'choose')
assert.equal(roll(s, 2), false)
assert.equal(finish(s, 'next'), false)
assert.deepEqual(copy(s), s)
assert(finish(s, 'buy'))
assert.equal(total(s, 0), 1500)
assert.equal(finish(s, 'buy'), false)
assert.equal(build(s, 1), false)
goto(s, 1)
assert.equal(s.decision.amount, -80)
assert.equal(total(s, 0), 1580)
finish(s, 'next')
assert(build(s, 1))
assert.equal(s.players[0].cash, 1340)
assert.equal(resale(s, track[1]), 200)
assert.equal(rent(s, track[1]), 160)
assert(!build(s, 1))
assert.deepEqual(copy(s), s)
goto(s, 2)
finish(s, 'buy')
assert(paired(s, track[1]))
assert.equal(rent(s, track[1]), 320)
s.players[1].shields = 1
goto(s, 1)
assert.equal(s.decision.amount, 0)
assert.equal(s.players[1].shields, 0)
finish(s, 'next')
goto(s, 1)
assert.equal(s.phase, 'upgrade')
assert(finish(s, 'build'))
assert.equal(rent(s, track[1]), 640)
assert.equal(resale(s, track[1]), 240)
s.players[1].cash = 37
goto(s, 1)
assert.equal(s.decision.amount, -37)
assert(s.players[1].out)
assert.deepEqual(copy(s), s)
finish(s, 'next')
assert.equal(s.phase, 'over')
assert.deepEqual(order(s), [0, 1])
assert.deepEqual(copy(s), s)

// Coupons, forced sales, the pirate pot and passing the start square.
s = sample(3)
goto(s, 13)
finish(s, 'next')
assert.equal(s.players[0].plans, 1)
s.turn = 0
s.owners[1] = 0
assert(build(s, 1))
assert.equal(s.players[0].cash, 1500)
assert.equal(resale(s, track[1]), 160)
assert.equal(s.players[0].plans, 0)
s.players[0].cash = 10
s.owners[2] = 0
goto(s, 10)
assert.equal(s.players[0].cash, 20)
assert.equal(s.owners[1], null)
assert.equal(s.levels[1], 0)
assert(!s.players[0].out)
finish(s, 'next')
s.players[1].cash = 51
goto(s, 24)
assert.equal(s.pot, 51)
assert(s.players[1].out)
finish(s, 'next')
assert.equal(s.turn, 2)
goto(s, 7)
assert.equal(s.pot, 0)
assert.equal(s.players[2].cash, 1631)
finish(s, 'next')
s.round = 1000
goto(s, 14)
assert.equal(s.players[0].pos, 0)
assert.equal(s.decision.amount, BONUS)
finish(s, 'next')
assert.equal(s.turn, 2)
goto(s, 0)
assert.equal(s.players[2].cash, 1631 + BONUS)
finish(s, 'next')
assert.equal(s.phase, 'roll')

// Event choices must survive a reload and can only be applied once.
s = sample()
s.players[1].cash = 99
const seq = [0, 0.99, 0]
goto(s, 20, () => seq.shift())
assert(!finish(s, 'next'))
assert.deepEqual(copy(s), s)
interact(s, 'duel')
assert.equal(s.decision.bankrupt, 1)
assert.equal(s.players[0].cash, 1599)
finish(s, 'next')
assert.deepEqual(order(s), [0, 1])
s = sample()
const cards = new Set()
for (let i = 0; i < 12; i++) {
  goto(s, 3)
  cards.add(s.decision.title)
  finish(s, 'next')
}
assert.equal(cards.size, 12)
for (const [pos, input] of [
  [6, 1],
  [17, 0.5],
  [20, 'duel'],
  [27, 'spin'],
]) {
  s = sample()
  goto(s, pos)
  assert.equal(s.phase, 'event')
  const before = copy(s)
  assert.deepEqual(before, s)
  assert(!interact(s, -1))
  assert(interact(s, input))
  assert(!interact(s, input))
  assert(interact(before, input))
  assert.deepEqual(before, s)
  assert.deepEqual(copy(s), s)
}

// Old saves keep the original map, pending purchase and cash.
const old = {
  version: 1,
  phase: 'choose',
  players: [
    { name: '甲', pos: 1, out: false, cash: 1500 },
    { name: '乙', pos: 6, out: false, cash: 1200 },
  ],
  owners: track.map((t) => (t.index === 12 ? 1 : null)),
  limit: 8,
  round: 8,
  turn: 0,
  die: 1,
  decision: { tile: 1, title: '椰林屋', amount: 0, passed: false, note: '', sold: [] },
  log: [],
}
s = loadGame(old)
assert.equal(boardFor(s)[12].name, track[12].name)
assert.equal(s.owners[12], 1)
assert.equal(s.players[1].cash, 1200)
assert.deepEqual(copy(s), s)
finish(s, 'buy')
goto(s, 14)
finish(s, 'next')
assert.equal(s.round, 9)
assert.equal(s.phase, 'roll')

// Run every combination of player count and starting capital to completion.
let turns = 0,
  games = 0
for (let i = 0; i < 360; i++) {
  const n = 2 + (i % 3)
  s = newGame(people.slice(0, n), [1000, 1500, 2500][Math.floor(i / 3) % 3], shuffleLayout(rng))
  let steps = 0
  while (s.phase !== 'over') {
    assert(++steps < 1800)
    assert.equal(s.phase, 'roll')
    assert(!s.players[s.turn].out)
    const own = lands(s, s.turn).filter((t) => canBuild(s, t.index))
    if (own.length && rng() < 0.65) build(s, own[0].index)
    assert(roll(s, Math.floor(rng() * 6) + 1, rng))
    assert(loadGame(s))
    if (s.phase === 'event') {
      const type = boardFor(s)[s.decision.tile].type
      assert(interact(s, { chest: i % 3, duel: 'duel', wheel: 'spin', fish: rng() }[type]))
    }
    assert(loadGame(s))
    assert(
      finish(
        s,
        s.phase === 'choose' ? (rng() < 0.9 ? 'buy' : 'pass') : s.phase === 'upgrade' ? 'build' : 'next',
      ),
    )
    assert(loadGame(s))
    for (const [id, p] of s.players.entries()) {
      assert.equal(p.out, total(s, id) === 0)
      assert(p.cash >= 0 && p.pos >= 0 && p.pos < 28)
    }
    turns++
  }
  assert.equal(living(s).length, 1)
  assert.equal(order(s)[0], living(s)[0])
  assert.equal(new Set(order(s)).size, n)
  games++
}
console.log(
  'Map, buildings, coupons, event persistence, bankruptcy and old saves OK.',
  games,
  'full games,',
  turns,
  'moves.',
)
