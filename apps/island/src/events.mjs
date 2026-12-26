import { boardFor, cost, rent, stages, format, willEnd, wheelLabels, BONUS } from './model.mjs'
import { icon, escape, diceFace, money, svg } from './parts.mjs'
import { throwDie } from './dice.mjs'

const notice = (title, note, art) =>
  `<div class="event-title">${art ? icon(art) : ''}<h2>${escape(title)}</h2></div><p>${escape(note)}</p>`
const go = (tag, caption) =>
  `<div class="actions"><button class="gold" data-act="${tag}">${caption}</button></div>`
const detail = (label, a, label2, b) =>
  `<div class="prices"><div>${label} ${money(a)}</div><div>${label2} ${money(b)}</div></div>`
function treasure(d, locked) {
  return `<div class="treasure">${d.boxes
    .map((prize, i) => {
      const chosen = d.choice === i
      const token = typeof prize === 'number' ? 6 : prize === 'shield' ? 'e10' : 'e11'
      return `<button data-act="openBox" data-value="${i}" class="${chosen ? 'chosen' : ''}" ${locked ? '' : 'disabled'}>
      ${icon(locked ? 'e7' : token)}<span>${locked ? ['左边', '中间', '右边'][i] : token === 6 ? '+' + prize : token === 'e10' ? '免租券' : '建造券'}</span></button>`
    })
    .join('')}</div>`
}
function match(s, d, ready) {
  return `<div class="match">${[s.turn, d.other]
    .map(
      (id, i) => `<div>${icon(id)}<b>${escape(s.players[id].name)}</b>
    ${ready ? `<div class="duel-die">${icon(12)}</div>` : diceFace(i ? d.b : d.a)}</div>`,
    )
    .join('<em>VS</em>')}</div>`
}
function activity(s, t, quick) {
  const d = s.decision
  switch (t.type) {
    case 'chest':
      return notice(t.name, '选一个箱子，另外两个也会揭晓。') + treasure(d, true)
    case 'fish':
      return (
        notice(t.name, quick ? '试试手气，看今天能钓到什么！' : '浮标到中间绿区时，点「收竿」。') +
        `<div class="fishing">${icon('e3')}${icon('e15')}${icon('e13')}</div>
      ${quick ? '' : '<div class="gauge"><i></i></div>'}
      <div class="payout">空竿 −40　小鱼 +70　金鱼 +180</div>` +
        go('fish', '收竿')
      )
    case 'duel':
      return (
        notice(t.name, '各掷一次，高点赢 200 金币，平局不付钱。') +
        match(s, d, true) +
        go('duel', '一起掷骰')
      )
    case 'wheel':
      return (
        `<h2>幸运转盘</h2><div class="spinner"><div class="wheel">
      ${wheelLabels.map((label, i) => `<span style="transform:rotate(${i * 60}deg)">${label}</span>`).join('')}</div></div>` +
        go('spin', '转一转')
      )
  }
}
export function decision(s, quick) {
  const d = s.decision,
    board = boardFor(s),
    t = board[d.tile],
    p = s.players[s.turn]
  const passed =
    d.passed && t.index !== 0 ? `<div class="bonus">经过起点 +${d.legacy ? 300 : BONUS}</div>` : ''
  const title = `<div class="event-title">${icon(t.art)}<h2>${escape(d.title)}</h2></div>`
  let body
  if (s.phase === 'event') body = activity(s, t, quick)
  else if (s.phase === 'choose') {
    const other = board[t.partner],
      owner = s.owners[other.index],
      duo = owner === s.turn
    const pairNote = duo
      ? '买下后与 ' + other.name + ' 的租金一起翻倍！'
      : '同色地产 · ' +
        other.name +
        (owner == null ? '（待出售）' : '（' + escape(s.players[owner].name) + '持有）')
    body =
      title +
      detail('地价', t.price, '租金', t.rent * (duo ? 2 : 1)) +
      `<p>${pairNote}<br>买下后剩余 ${format(p.cash - t.price)} 金币</p>
      <div class="actions"><button data-act="pass" class="plain">路过</button><button data-act="buy" class="gold">买下 ${money(t.price)}</button></div>`
  } else if (s.phase === 'upgrade') {
    const lv = s.levels[t.index],
      fee = cost(s, t)
    body =
      notice(
        '建' + stages[lv + 1],
        '你回到了自己的' + t.name + (fee ? '。' : '，可使用免费建造券。'),
        'e' + (lv + 8),
      ) +
      detail('现租金', rent(s, t), '建造后', rent(s, t, lv + 1)) +
      `<div class="actions"><button class="plain" data-act="pass">暂不建造</button><button class="gold" data-act="upgrade">建造 ${fee ? money(fee) : '· 用券'}</button></div>`
  } else {
    let extra = '',
      art = t.art
    if (!d.legacy) {
      if (t.type === 'duel') {
        extra = match(s, d, false)
        art = null
      }
      if (t.type === 'chest') {
        extra = treasure(d, false)
        art = null
      }
      if (t.type === 'fish') art = ['e13', 'e3', 'e15'][d.catch]
      if (d.reward) art = d.reward.startsWith('免') ? 'e10' : 'e11'
    }
    const sold = d.sold.length
      ? `<p class="sold">${escape(s.players[d.seller ?? s.turn].name)} 已卖出${d.sold.map(escape).join('、')}</p>`
      : ''
    const out = d.bankrupt ?? (p.out ? s.turn : null)
    body =
      notice(d.title, d.note, art) +
      extra +
      (d.amount
        ? `<b class="amount ${d.amount > 0 ? 'positive' : 'negative'}">${icon(13)}${d.amount > 0 ? '+' : ''}${d.amount}</b>`
        : '') +
      (d.reward ? `<b class="positive">${escape(d.reward)}</b>` : '') +
      sold +
      (out !== null ? `<p class="negative">${escape(s.players[out].name)} 破产出局</p>` : '') +
      go('next', (willEnd(s) ? '揭晓赢家' : '下一位') + svg('move'))
  }
  return `<div class="veil"><article class="event scene-${t.type}">
    <div class="mini">${icon(s.turn)}<strong>${escape(p.name)}</strong>${diceFace(s.die)}<span>${s.die} 步</span></div>
    ${passed}${body}</article></div>`
}

export function readFloat(controls, quick, d) {
  const gauge = controls.querySelector('.gauge')
  if (quick || !gauge) return d.water
  const needle = gauge.firstElementChild
  needle.style.animationPlayState = 'paused'
  const box = gauge.getBoundingClientRect(),
    r = needle.getBoundingClientRect()
  return Math.min(1, Math.max(0, (r.left + r.width / 2 - box.left) / box.width))
}
// Only animate a result that has already been committed to the local save.
export async function reveal(controls, d, type, quick) {
  if (quick) return
  if (type === 'wheel') {
    const wheel = controls.querySelector('.wheel')
    await wheel.animate(
      [{ transform: 'rotate(0deg)' }, { transform: `rotate(${1440 - d.slot * 60}deg)` }],
      { duration: 1950, easing: 'cubic-bezier(.18,.65,.18,1)', fill: 'forwards' },
    ).finished
  } else if (type === 'duel') {
    const dice = [...controls.querySelectorAll('.duel-die')]
    await Promise.all(
      dice.map((el, i) => {
        const c = document.createElement('canvas')
        c.width = c.height = 512
        el.replaceChildren(c)
        return throwDie(c, i ? d.b : d.a, false)
      }),
    )
  } else if (type === 'chest') {
    const box = controls.querySelectorAll('.treasure button')[d.choice]
    await box.animate(
      [
        { transform: 'rotate(-7deg)' },
        { transform: 'rotate(7deg)' },
        { transform: 'rotate(0) scale(1.15)' },
      ],
      { duration: 225, iterations: 2 },
    ).finished
    return
  }
  await new Promise((resolve) => setTimeout(resolve, type === 'fish' ? 260 : 670))
}
