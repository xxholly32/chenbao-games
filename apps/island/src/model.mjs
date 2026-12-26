import {
  START_MONEY,
  BONUS,
  boardFor,
  validMoney,
  legacyLayout,
  validLayout,
  shuffleLayout,
  shuffled,
  lands,
  paired,
  floors,
  rent,
  cost,
  resale,
  living,
  willEnd,
  stages,
} from './map.mjs'
export * from './map.mjs'
const empty = () => Array(28).fill(0)
const effects = [
  ['珍珠丰收', '珍珠商人买走了你的珍珠。', 180],
  ['摄影获奖', '灯塔日落照片获得了银奖。', 120],
  ['海鸥偷吃', '赔偿游客被叼走的野餐篮。', -90],
  ['失物招领', '你送回了相机，失主送你一张免租券。', 'shield'],
  ['设计大赛', '设计图被选中，领取建造券一张。', 'plan'],
  ['海岛展销', '每处地产获得 50 金币，另有 40 金币补贴。', 'expo'],
  ['临时检修', '支付 70 金币，名下每处地产另付 30。', 'fix'],
  ['码头封航', '你包了一艘快艇回岛。', -170],
  ['神秘地图', '从银行宝藏池中分走一半，保底领取 60 金币。', 'map'],
  ['热带暴雨', '赔偿受损的露天摊位。', -130],
  ['生日派对', '请所有在场对手吃冰淇淋，每人花费 60 金币。', 'party'],
  ['搭起帐篷', '在海边露营省下了住宿费。', 80],
]
export const wheel = [240, -80, 100, 'plan', -160, 60]
export const wheelLabels = ['+240', '−80', '+100', '建造券', '−160', '+60']
const minigames = ['chest', 'fish', 'duel', 'wheel']

export function newGame(names, money = START_MONEY, layout = shuffleLayout()) {
  if (!validMoney(money) || names.length < 2 || names.length > 4 || !validLayout(layout))
    throw Error('对局设置无效')
  return {
    version: 2,
    phase: 'roll',
    players: names.map((name) => ({ name, cash: money, pos: 0, out: false, plans: 0, shields: 0 })),
    money,
    layout: [...layout],
    round: 1,
    turn: 0,
    owners: empty().fill(null),
    levels: empty(),
    invested: empty(),
    built: false,
    pot: 0,
    deck: [],
    eliminated: [],
    log: [],
    decision: null,
    die: null,
  }
}
function migrate(old) {
  // Keep the exact properties and pending decision of a game started on the old board.
  const s = newGame(
    old.players.map((p) => p.name),
    START_MONEY,
    legacyLayout,
  )
  Object.assign(s, {
    turn: old.turn,
    round: old.round,
    owners: old.owners,
    phase: old.phase,
    die: old.die,
    log: old.log,
    decision: old.decision ? { ...old.decision, legacy: true } : null,
  })
  old.players.forEach((p, id) => {
    Object.assign(s.players[id], p)
    if (p.out) s.eliminated.push(id)
  })
  if (s.phase === 'over' && !willEnd(s)) return null
  return s
}

export function loadGame(data) {
  if (
    !data ||
    ![1, 2].includes(data.version) ||
    !Array.isArray(data.players) ||
    !data.players.every((p) => p)
  )
    return null
  if (data.players.length < 2 || data.players.length > 4) return null
  const s = data.version === 1 ? migrate(data) : data
  if (
    !s ||
    !validMoney(s.money) ||
    !validLayout(s.layout) ||
    !['roll', 'choose', 'upgrade', 'notice', 'event', 'over'].includes(s.phase)
  )
    return null
  const {
    players,
    round,
    turn,
    owners,
    phase,
    decision: d,
    log,
    die,
    levels,
    invested,
    deck,
    eliminated,
  } = s
  const board = boardFor(s)
  const count = (n) => Number.isSafeInteger(n) && n >= 0
  if (
    !count(round) ||
    round === 0 ||
    !count(turn) ||
    !players[turn] ||
    !count(s.pot) ||
    typeof s.built !== 'boolean'
  )
    return null
  if (
    players.some(
      (p) =>
        !count(p.pos) ||
        !board[p.pos] ||
        typeof p.name !== 'string' ||
        !count(p.cash) ||
        !count(p.plans) ||
        !count(p.shields) ||
        typeof p.out !== 'boolean',
    )
  )
    return null
  if (![owners, levels, invested].every((a) => Array.isArray(a) && a.length === 28)) return null
  if (
    owners.some(
      (id, i) =>
        !count(levels[i]) ||
        levels[i] > 2 ||
        !count(invested[i]) ||
        (id === null
          ? levels[i] || invested[i]
          : !count(id) || !players[id] || players[id].out || board[i].type !== 'lot'),
    )
  )
    return null
  if (!Array.isArray(log) || log.some((e) => !e || !players[e.id] || typeof e.text !== 'string'))
    return null
  if (
    !Array.isArray(deck) ||
    deck.some((i) => !count(i) || !effects[i]) ||
    !Array.isArray(eliminated) ||
    eliminated.some((i) => !count(i) || !players[i]?.out) ||
    new Set(eliminated).size !== players.length - living(s).length ||
    !living(s).length
  )
    return null
  if (phase === 'roll' || phase === 'over') {
    if (
      d ||
      die !== null ||
      (phase === 'over') !== willEnd(s) ||
      (phase === 'roll' && players[turn].out)
    )
      return null
  } else {
    if (
      !d ||
      !count(die) ||
      die < 1 ||
      die > 6 ||
      !count(d.tile) ||
      !board[d.tile] ||
      typeof d.note !== 'string' ||
      typeof d.title !== 'string' ||
      !Array.isArray(d.sold)
    )
      return null
    const t = board[d.tile]
    if (
      phase === 'choose' &&
      (t.type !== 'lot' || owners[t.index] !== null || players[turn].cash < t.price)
    )
      return null
    if (phase === 'upgrade' && !canBuild(s, t.index)) return null
    if (phase === 'event' && !minigames.includes(t.type)) return null
    if (
      !d.legacy &&
      t.type === 'chest' &&
      (!Array.isArray(d.boxes) ||
        d.boxes.length !== 3 ||
        d.boxes.some((b) => !['shield', 'plan', 60, 140, 240].includes(b)))
    )
      return null
    if (
      !d.legacy &&
      t.type === 'duel' &&
      (!count(d.other) ||
        !players[d.other] ||
        d.other === turn ||
        ![d.a, d.b].every((x) => count(x) && x >= 1 && x <= 6))
    )
      return null
    if (!d.legacy && t.type === 'wheel' && (!count(d.slot) || d.slot >= wheel.length)) return null
  }
  return s
}

function record(s, text, amount = 0, id = s.turn) {
  s.log.unshift({ round: s.round, id, text, amount })
}
export function canBuild(s, index) {
  if (
    !['roll', 'upgrade'].includes(s.phase) ||
    s.built ||
    s.owners[index] !== s.turn ||
    s.levels[index] >= 2
  )
    return false
  if (s.phase === 'upgrade' && s.decision.tile !== index) return false
  return s.players[s.turn].cash >= cost(s, boardFor(s)[index])
}
export function build(s, index) {
  if (!Number.isInteger(index) || !canBuild(s, index)) return false
  const t = boardFor(s)[index],
    p = s.players[s.turn],
    fee = cost(s, t)
  if (!fee) p.plans--
  p.cash -= fee
  s.levels[index]++
  s.invested[index] += fee
  s.built = true
  record(s, t.name + '建成' + stages[s.levels[index]] + (fee ? '' : '（用券）'), -fee)
  if (s.phase === 'upgrade') advance(s)
  return true
}
function charge(s, id, due) {
  const p = s.players[id],
    d = s.decision
  for (const t of lands(s, id).sort((a, b) => resale(s, a) - resale(s, b))) {
    if (p.cash >= due) break
    const price = resale(s, t)
    s.owners[t.index] = null
    s.levels[t.index] = s.invested[t.index] = 0
    p.cash += price
    d.sold.push(t.name)
    d.seller = id
    record(s, '售出' + t.name, price, id)
  }
  const paid = Math.min(p.cash, due)
  p.cash -= paid
  if (!p.cash && !lands(s, id).length) {
    p.out = true
    p.plans = p.shields = 0
    s.eliminated.push(id)
    d.bankrupt = id
  }
  return paid
}
function movedMoney(s, from, to, due) {
  const paid = charge(s, from, due)
  s.players[to].cash += paid
  s.decision.amount = from === s.turn ? -paid : paid
  return paid
}
function award(s, outcome) {
  const d = s.decision,
    p = s.players[s.turn]
  if (outcome === 'shield') {
    p.shields++
    d.reward = '免租券 × 1'
  } else if (outcome === 'plan') {
    p.plans++
    d.reward = '建造券 × 1'
  } else if (outcome < 0) d.amount = -charge(s, s.turn, -outcome)
  else {
    p.cash += outcome
    d.amount = outcome
  }
  record(s, d.title + (d.reward ? ' · ' + d.reward : ''), d.amount)
}
function finalNotice(s) {
  const id = s.decision.bankrupt
  if (id != null) record(s, '破产出局', 0, id)
  s.phase = 'notice'
}
function openBottle(s, random) {
  if (!s.deck.length)
    s.deck = shuffled(
      effects.map((_, i) => i),
      random,
    )
  const d = s.decision
  let [title, note, action] = effects[s.deck.pop()]
  d.title = title
  d.note = note
  const n = lands(s, s.turn).length
  if (action === 'expo') action = 40 + n * 50
  if (action === 'fix') action = -70 - n * 30
  if (action === 'party') action = -60 * (living(s).length - 1)
  if (action === 'map') {
    const amount = Math.floor(s.pot / 2)
    s.pot -= amount
    action = Math.max(60, amount)
  }
  award(s, action)
}
function special(s, t, random) {
  const d = s.decision
  d.note = t.detail
  if (minigames.includes(t.type)) {
    s.phase = 'event'
    // Decide hidden outcomes once, before the animation. Reloads cannot redraw them.
    if (t.type === 'chest') d.boxes = shuffled([60, 140, 240, 'plan', 'shield'], random).slice(0, 3)
    if (t.type === 'duel') {
      const rivals = living(s).filter((id) => id !== s.turn)
      d.other = rivals[Math.floor(random() * rivals.length)]
      d.a = 1 + Math.floor(random() * 6)
      d.b = 1 + Math.floor(random() * 6)
    }
    if (t.type === 'wheel') d.slot = Math.floor(random() * wheel.length)
    if (t.type === 'fish') d.water = random()
    return
  }
  switch (t.type) {
    case 'start':
      d.title = '回到起点'
      d.amount = BONUS
      d.note = '完成一圈，已领取环岛奖励。'
      break
    case 'plane':
      s.players[s.turn].pos = 0
      d.title = '飞回起点'
      award(s, BONUS)
      break
    case 'bottle':
      openBottle(s, random)
      break
    case 'bank':
      d.note = `利息 80 金币，加上海盗宝藏 ${s.pot} 金币。`
      award(s, s.pot + 80)
      s.pot = 0
      break
    case 'storm': {
      const n = floors(s, s.turn)
      d.note = `修船费 120 金币，另付 ${n} 层建筑的修缮费 ${n * 30} 金币。`
      award(s, -120 - n * 30)
      break
    }
    case 'beach':
      award(s, 'shield')
      break
    case 'works':
      award(s, 'plan')
      break
    case 'pirate':
      award(s, -160)
      s.pot -= d.amount
      d.note = `宝藏池已累积 ${s.pot} 金币，下一个停在银行的人可以取走。`
      break
  }
  finalNotice(s)
}

export function interact(s, input) {
  if (s.phase !== 'event') return false
  const d = s.decision,
    t = boardFor(s)[d.tile]
  switch (t.type) {
    case 'chest': {
      if (!Number.isInteger(input) || input < 0 || input > 2) return false
      d.choice = input
      d.title = '宝箱打开了'
      const prize = d.boxes[input]
      d.note =
        prize === 'shield'
          ? '下次付租时自动免单。'
          : prize === 'plan'
            ? '下次建造不用付钱。'
            : '金币已经放进你的口袋。'
      award(s, prize)
      break
    }
    case 'fish': {
      if (!Number.isFinite(input) || input < 0 || input > 1) return false
      d.catch = Math.abs(0.5 - input) <= 0.1 ? 2 : Math.abs(0.5 - input) <= 0.27 ? 1 : 0
      d.title = ['空竿了', '钓到小鱼', '钓到金鱼！'][d.catch]
      d.note = [
        '付了鱼饵费，下次瞄准中间的绿区。',
        '今天有收获！绿区里还有更大的金鱼。',
        '收竿时机刚好，金鱼卖了个好价钱！',
      ][d.catch]
      award(s, [-40, 70, 180][d.catch])
      break
    }
    case 'wheel': {
      if (input !== 'spin') return false
      const prize = wheel[d.slot]
      d.note =
        prize === 'plan'
          ? '下次建造免费。'
          : prize > 0
            ? '恭喜，转到了金币奖励！'
            : '需要支付转盘上的费用。'
      award(s, prize)
      break
    }
    case 'duel': {
      if (input !== 'duel') return false
      const win = d.a > d.b
      d.title = d.a === d.b ? '打成平手' : win ? '对决胜利！' : '对决失利'
      if (d.a === d.b) d.note = '点数相同，双方都不付金币。'
      else {
        const from = win ? d.other : s.turn,
          to = win ? s.turn : d.other
        const paid = movedMoney(s, from, to, 200)
        d.note = `${s.players[from].name} 付给 ${s.players[to].name} ${paid} 金币。`
      }
      record(s, '与' + s.players[d.other].name + d.title, d.amount)
      break
    }
    default:
      return false
  }
  finalNotice(s)
  return true
}

export function roll(s, die, random = Math.random) {
  if (s.phase !== 'roll' || !Number.isInteger(die) || die < 1 || die > 6) return false
  const id = s.turn,
    p = s.players[id]
  const passed = p.pos + die >= trackSize(s)
  p.pos = (p.pos + die) % trackSize(s)
  const t = boardFor(s)[p.pos]
  s.die = die
  s.phase = 'notice'
  const d = (s.decision = { tile: t.index, title: t.name, amount: 0, note: '', passed, sold: [] })
  if (passed) {
    p.cash += BONUS
    record(s, t.index ? '经过起点' : '回到起点', BONUS)
  }
  if (t.type !== 'lot') {
    special(s, t, random)
    return true
  }
  const owner = s.owners[t.index]
  if (owner === null) {
    if (p.cash >= t.price) s.phase = 'choose'
    else {
      d.note = '还差 ' + (t.price - p.cash) + ' 金币，暂时无法买下。'
      record(s, '路过' + t.name)
    }
  } else if (owner === id) {
    if (!s.built && s.levels[t.index] < 2 && p.cash >= cost(s, t)) s.phase = 'upgrade'
    else {
      d.note =
        '这是你的地产，免费停留。' +
        (s.levels[t.index] === 2
          ? '酒店已建成。'
          : s.built
            ? '本回合已建造。'
            : '金币不足，暂时不能建造。')
      record(s, '回到' + t.name)
    }
  } else {
    const due = rent(s, t)
    if (p.shields) {
      p.shields--
      d.note = `自动使用免租券，省下 ${due} 金币。`
      record(s, '使用免租券，免付 ' + due)
    } else {
      movedMoney(s, id, owner, due)
      d.note = '向 ' + s.players[owner].name + ' 支付租金' + (paired(s, t) ? '（同色双倍）' : '') + '。'
      record(s, '付给' + s.players[owner].name + '租金', d.amount)
      finalNotice(s)
    }
  }
  return true
}
function trackSize(s) {
  return s.owners.length
}
function advance(s) {
  s.decision = null
  s.die = null
  s.built = false
  if (willEnd(s)) {
    s.phase = 'over'
    return
  }
  do {
    s.turn = (s.turn + 1) % s.players.length
    if (s.turn === 0) s.round++
  } while (s.players[s.turn].out)
  s.phase = 'roll'
}
export function finish(s, action) {
  if (s.phase === 'choose') {
    if (!['buy', 'pass'].includes(action)) return false
    const t = boardFor(s)[s.decision.tile],
      p = s.players[s.turn]
    if (action === 'buy') {
      if (p.cash < t.price || s.owners[t.index] !== null) return false
      p.cash -= t.price
      s.owners[t.index] = s.turn
      record(s, '买下' + t.name, -t.price)
      if (paired(s, t)) record(s, '集齐同色，租金翻倍')
    } else record(s, '路过' + t.name)
  } else if (s.phase === 'upgrade') {
    if (action === 'build') return build(s, s.decision.tile)
    if (action !== 'pass') return false
    record(s, '保留原建筑')
  } else if (s.phase !== 'notice' || action !== 'next') return false
  advance(s)
  return true
}
