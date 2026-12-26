import {
  colours as palette,
  district,
  total,
  format,
  rent,
  paired,
  lands,
  cost,
  stages,
  BONUS,
  amounts,
  order,
  willEnd,
  boardFor,
  canBuild,
  resale,
} from './model.mjs'

let avatars = [0, 1, 2, 3],
  colours = palette
export function assignTokens(seats) {
  avatars = seats
  colours = avatars.map((index) => palette[index])
}

export const escape = (text) =>
  String(text).replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c],
  )
const signs = {
  shuffle:
    '<path d="M3 6h2c6 0 7 12 13 12h3M3 18h2c2 0 3.5-1.3 5-3m4-6c1.3-2 2.5-3 4-3h3M18 3l3 3-3 3m0 6 3 3-3 3"/>',
  edit: '<path d="m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
  help: '<path d="M6.8 8a5.2 4.7 0 1 1 9 2.8C13.3 13 12 12.5 12 15" stroke-width="3.3"/><circle fill="currentColor" r=".72" cx="12" cy="20"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16" stroke-width="3"/>',
  move: '<path d="M3 12h17M13 5l7 7-7 7" stroke-width="3.3"/>',
  arrow: '<path d="m5 6 6 6-6 6m9-12 6 6-6 6" stroke-width="3.6"/>',
  people: '<circle cx="9" cy="6" r="3"/><path d="M2 20v-2a7 6 0 0 1 14 0v2ZM16 3q6 3 0 6m2 4q4 1 4 7"/>',
  rounds: '<path d="M20 10a8 8 0 0 0-14-3L3 10M3 4v6h6m-5 4a8 8 0 0 0 14 3l3-3m0 6v-6h-6"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="3.5"/>',
  close: '<path d="m5 5 14 14M19 5 5 19" stroke-width="3"/>',
  house: '<path d="m2 11 10-8 10 8M5 9v11h5v-6h4v6h5V9"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.2M4 12h.2M4 18h.2" stroke-width="3"/>',
}
export const svg = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25">${signs[k]}</svg>`
const sprites = typeof INLINE_SPRITES === 'undefined' ? null : INLINE_SPRITES
export function icon(token, cls = '') {
  if (Number.isInteger(token) && token >= 0 && token < 4) token = avatars[token]
  const file = (typeof token === 'number' ? 'i' + token : token) + '.webp'
  return `<img class="${cls}" draggable="false" alt="" src="${sprites ? sprites[file] : 'assets/' + file}">`
}
function figure(id) {
  return `<span class="figure pet${avatars[id]}" aria-hidden="true"></span>`
}
function model(id) {
  return `<span class="avatar">${figure(id)}</span>`
}
export const money = (amount) => `<span class="money">${icon(13)}${format(amount)}</span>`
export const playerStyle = (id) => `class="player p${avatars[id]}" style="--accent:${colours[id]}"`
const selectGroup = (title, sign, list, units, action, current, tip = '') => `
 <div class="group ${action}"><h2>${svg(sign)}${title}${tip}</h2>
 <div class="switch" role="group" aria-label="${title}">${list.map((n) => `<button data-act="${action}" data-value="${n}" aria-pressed="${n === current}">${n} ${units}</button>`).join('')}</div></div>`

export function header(s, sound) {
  const title = s
    ? s.phase === 'over'
      ? '本局结束'
      : `<b>${s.players.length - s.eliminated.length}</b> 人在场`
    : '同屏对战'
  return `<h1>${icon(14)}<span>${title}</span></h1>
  <button data-act="sound" class="circle" aria-label="${sound ? '关闭' : '开启'}音效" aria-pressed="${sound}">${svg(sound ? 'sound' : 'mute')}</button>
  <button data-act="${s ? 'menu' : 'help'}" class="circle" aria-label="${s ? '游戏菜单' : '游戏规则'}">${svg(s ? 'menu' : 'help')}</button>`
}
export function setup(config) {
  const { count, money: cash, names } = config
  return `${selectGroup('玩家人数', 'people', [2, 3, 4], '人', 'count', count)}
    <div class="roster n${count}">${names
      .slice(0, count)
      .map(
        (name, id) => `
    <button ${playerStyle(id)} data-act="rename" data-value="${id}" aria-label="修改${escape(name)}的昵称">
      ${model(id)}<span class="who"><strong>${escape(name)}</strong>${svg('edit')}</span>
      ${money(cash)}
    </button>`,
      )
      .join('')}</div>
    <div class="group capital"><h2>${icon('e12')}每人本金
      <button data-act="custom" class="custom">${amounts.includes(cash) ? '自定义' : format(cash)} ${svg('edit')}</button></h2>
      <div class="switch" role="group" aria-label="每人本金">${amounts.map((n) => `<button data-act="money" data-value="${n}" aria-pressed="${cash === n}">${format(n)}</button>`).join('')}</div></div>
    <div class="aim">${icon(15)}<div><b>最后一位未破产者获胜</b><p>买地建楼，集齐同色租金翻倍</p></div></div>`
}
export function inGame(s) {
  return `<div class="roster n${s.players.length}">${s.players
    .map(
      (p, id) => `
    <button ${playerStyle(id)} data-act="profile" data-value="${id}" data-out="${p.out}" aria-current="${s.turn === id && s.phase !== 'over'}">
      ${model(id)}<span class="details"><span class="who"><strong>${escape(p.name)}</strong>
      ${p.out ? '<small>已破产</small>' : s.turn === id && s.phase !== 'over' ? '<small>当前</small>' : ''}</span>
      ${money(p.cash)}</span>
      ${perks(p)}<span class="lots">${svg('house')}${lands(s, id).length}</span>
    </button>`,
    )
    .join('')}</div>
    <div class="activity"><h2>${svg('list')}对局动态<button data-act="log">全部</button></h2>
    ${historyRows(s, s.log.slice(0, 7))}</div>`
}
function perks(p) {
  return p.shields || p.plans
    ? `<span class="perks">${p.shields ? `<span>${icon('e10')}${p.shields}</span>` : ''}${p.plans ? `<span>${icon('e11')}${p.plans}</span>` : ''}</span>`
    : ''
}
export function historyRows(s, rows = s.log) {
  return rows.length
    ? `<ol class="logs">${rows
        .map(
          (row) => `
    <li><i style="background:${colours[row.id]}"></i>
    <span>${escape(s.players[row.id].name)} · ${escape(row.text)}</span>
    ${row.amount ? `<b class="${row.amount > 0 ? 'positive' : 'negative'}">${row.amount > 0 ? '+' : ''}${row.amount}</b>` : ''}</li>`,
        )
        .join('')}</ol>`
    : `<div class="waiting">${icon(8)}<p>从起点出发，顺时针环岛</p></div>`
}

export function coord(i) {
  return i < 7 ? [1, i + 1] : i < 14 ? [i - 6, 8] : i < 21 ? [8, 22 - i] : [29 - i, 1]
}
export function makeTile(t) {
  const [r, c] = coord(t.index)
  const lot = t.type === 'lot',
    corner = t.index % 7 === 0
  const caption = lot ? `<span class="ribbon"></span>` : ''
  return `<button class="tile ${t.type} ${corner ? 'corner' : ''}" data-act="tile" data-value="${t.index}"
    style="grid-area:${r}/${c};--band:${district[t.group] || 'transparent'}">
    ${caption}${icon(t.art, 'place')}
    <strong>${t.name}${!t.index ? svg('move') : ''}</strong>
    ${lot ? money(t.price) : ''}<span class="flag"></span><span class="addition"></span><span class="pawns"></span>
  </button>`
}
export function updateTile(el, t, s, focus = false) {
  const owner = s?.owners[t.index]
  const claimed = owner != null,
    lv = claimed ? s.levels[t.index] : 0
  el.dataset.grade = lv
  const added = el.querySelector('.addition')
  if (added.dataset.level !== String(lv)) {
    added.dataset.level = lv
    added.innerHTML = lv ? icon('e' + (lv + 7)) : ''
  }
  el.classList.toggle('owned', claimed)
  el.classList.toggle('target', focus)
  el.classList.toggle('partner', s?.phase === 'choose' && t.partner === s.decision.tile)
  const price = el.querySelector('.money')
  if (price) price.innerHTML = claimed ? `租 ${rent(s, t)}` : icon(13) + format(t.price)
  el.style.setProperty('--owner', claimed ? colours[owner] : 'transparent')
  el.querySelector('.flag').innerHTML = claimed ? icon(owner) + (paired(s, t) ? '<b>×2</b>' : '') : ''
  el.setAttribute(
    'aria-label',
    t.name +
      (claimed
        ? '，' + s.players[owner].name + '的' + stages[lv] + '，租金' + rent(s, t)
        : price
          ? '，售价' + t.price
          : ''),
  )
}
export function tokens(el, t, s, pos) {
  const players = []
  s?.players.forEach((p, id) => {
    if (!p.out && (s.turn === id && pos !== undefined ? pos : p.pos) === t.index) players.push(id)
  })
  const pawns = el.querySelector('.pawns')
  const key = players.join('-') + '|' + s?.turn
  if (pawns.dataset.key === key) return
  pawns.dataset.key = key
  pawns.dataset.count = players.length
  pawns.innerHTML = players
    .map(
      (id) =>
        `<span class="pawn ${id === s.turn ? 'active' : ''}" style="--accent:${colours[id]}" title="${escape(s.players[id].name)}">${figure(id)}</span>`,
    )
    .join('')
  el.classList.toggle('occupied', players.length > 0)
}

export function mainButton(s) {
  if (s?.phase === 'over')
    return `<button class="gold primary" data-act="results">${icon(15)}最终排名${svg('arrow')}</button>`
  const id = s?.turn
  const turn = s
    ? `<div class="turn" style="--accent:${colours[id]}">${icon(id)}轮到 ${escape(s.players[id].name)}</div>`
    : ''
  const side = s
    ? `<button data-act="construct" class="side-action" aria-label="建造">${icon('e2')}${s.built ? '已建造' : '建造'}${s.players[id].plans && !s.built ? '<i>免费</i>' : ''}</button>`
    : `<button data-act="shuffle" class="side-action" aria-label="重排地产">${svg('shuffle')}重排</button>`
  return `${side}<div class="play">${turn}<button data-act="${s ? 'roll' : 'start'}" class="gold primary">${icon(12, 'big-die')}${s ? '掷骰子' : '开始游戏'}${svg('arrow')}</button></div>`
}
export function diceFace(n) {
  return `<span class="face f${n}" aria-label="${n} 点">${[[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]][n - 1].map((p) => `<i style="grid-area:${Math.ceil(p / 3)}/${((p - 1) % 3) + 1}"></i>`).join('')}</span>`
}

export function results(s) {
  const ids = order(s)
  return `<div class="winners">${icon(15)}<h2>${escape(s.players[ids[0]].name)} 获胜！</h2></div>
  <p class="center">其他玩家均已破产 · 按出局顺序排名</p>
  <div class="ranking">${ids
    .map((id, index) => {
      const p = s.players[id]
      return `<div ${playerStyle(id)}><b>${index + 1}</b>${icon(id, 'avatar')}
      <div><strong>${escape(p.name)}</strong><p>${index ? '第 ' + (ids.length - index) + ' 位破产' : '最后留在岛上的玩家'}</p></div>
      ${index ? '<small>已破产</small>' : money(total(s, id))}</div>`
    })
    .join('')}</div><div class="actions"><button class="plain" data-act="reset">重新设置</button>
  <button data-act="again" class="gold">再来一局</button></div>`
}

function upgradeButton(s, t) {
  if (s.phase !== 'roll' || s.owners[t.index] !== s.turn) return ''
  const lv = s.levels[t.index],
    fee = cost(s, t)
  if (lv === 2) return '<span class="maxed">已满级</span>'
  const caption = s.built
    ? '本回合已建造'
    : canBuild(s, t.index)
      ? '建' + stages[lv + 1]
      : '还差 ' + (fee - s.players[s.turn].cash)
  return `<button class="gold build-btn" data-act="build" data-value="${t.index}" ${canBuild(s, t.index) ? '' : 'disabled'}>${caption} ${s.built ? '' : !fee ? '用券' : canBuild(s, t.index) ? money(fee) : icon(13)}</button>`
}
export function construction(s) {
  const p = s.players[s.turn],
    list = lands(s, s.turn).sort((a, b) => s.levels[a.index] - s.levels[b.index])
  return `<div class="builder">
    <div class="builder-head">${icon(s.turn)}<strong>${escape(p.name)}</strong>${money(p.cash)}</div>
    <p class="center">${!list.length ? '先买下地产，下个回合就能在这里建造。' : s.built ? '本回合已经建造过，下回合再来吧。' : p.plans ? `持有 ${p.plans} 张建造券，本次建造免费。` : '每回合可建造一次，建好后仍能掷骰。'}</p>
    ${list
      .map((t) => {
        const lv = s.levels[t.index]
        return `<div class="build-row" style="--band:${district[t.group]}">
        ${icon(t.art)}<div><strong>${t.name}</strong><small>${stages[lv]} · 租 ${rent(s, t)}${lv < 2 ? ' → ' + rent(s, t, lv + 1) : ''}</small></div>
        ${upgradeButton(s, t)}</div>`
      })
      .join('')}
    <button class="plain return" data-act="close">返回棋盘</button></div>`
}
function partnerInfo(s, t, map) {
  const other = map[t.partner],
    i = other.index,
    corner = i - (i % 7),
    id = s?.owners[i]
  const from = map[corner].name + ['向右', '向下', '向左', '向上'][corner / 7]
  const owner = id == null ? '待出售' : escape(s.players[id].name) + '持有'
  const route = map
    .map(({ index }) => {
      const [r, c] = coord(index)
      return `<i style="grid-area:${r}/${c}" class="${index === i ? 'pin' : ''}"></i>`
    })
    .join('')
  return `<div class="pair-info" style="--band:${district[t.group]}">
    <div class="locator" aria-hidden="true">${route}${icon(other.art)}</div>
    <div><b>同色地产 · ${other.name}</b>
    <p>${from} ${i % 7} 格 · ${owner}</p>
    <p>${s && paired(s, t) ? '已集齐，两处租金均已翻倍' : '集齐两处，租金翻倍'}</p></div>
  </div>`
}
export function propertyDetail(s, t, map) {
  const owner = s?.owners[t.index]
  if (t.type !== 'lot') {
    const pool =
      s && ['bank', 'pirate'].includes(t.type) ? `<strong>宝藏池 ${money(s.pot)}</strong>` : ''
    return `<div class="spot">${icon(t.art)}<p>${t.detail}</p>${pool}</div>`
  }
  const lv = s?.levels[t.index] || 0,
    duo = s && paired(s, t)
  const levels = stages
    .map(
      (name, i) =>
        `<div class="${lv === i ? 'current' : ''}">${icon(i ? 'e' + (7 + i) : t.art)}${name}<b>租 ${s ? rent(s, t, i) : t.rent * [1, 2, 4][i]}</b></div>`,
    )
    .join('')
  return `<div class="spot">
    <strong>${owner == null ? '待出售' : '业主 · ' + escape(s.players[owner].name)}${duo ? ' · 双倍租金' : ''}</strong>
    <div class="tiers">${levels}</div>
    <p>地价 ${money(t.price)}，每次建造 ${money(t.price / 2)}</p>
    ${partnerInfo(s, t, map)}
    ${owner != null ? upgradeButton(s, t) : ''}</div>`
}
export function profile(s, id) {
  const own = lands(s, id),
    p = s.players[id]
  return `<div class="spot">${icon(id)}<strong>${p.out ? '已破产' : '位于 ' + boardFor(s)[p.pos].name}</strong>
    <div class="prices"><div>现金 ${money(p.cash)}</div><div>可用资产 ${money(total(s, id))}</div></div>
    ${perks(p) ? `<div class="coupon-list">${icon('e10')} 免租券 × ${p.shields} ${icon('e11')} 建造券 × ${p.plans}</div>` : ''}</div>
    ${own.length ? `<ul class="portfolio">${own.map((t) => `<li>${icon(t.art)}<div>${t.name} ${paired(s, t) ? '×2' : ''}<small>${stages[s.levels[t.index]]} · 变现 ${resale(s, t)}</small></div><span>租金 ${money(rent(s, t))}</span></li>`).join('')}</ul>` : '<p class="center">暂无地产</p>'}`
}
export function rules(money) {
  return `<div class="rules">
  <div>${icon(15)}<p><b>最后一位未破产者获胜</b>每人以 ${format(money)} 金币开局，轮流掷骰，顺时针环岛。每次经过或停在起点领 ${BONUS}。没有轮数上限。</p></div>
  <div>${icon('b0')}<p><b>买地收租</b>走到空地可以买下，走到别人的地产自动付租。买齐两处同色地产，两处租金都翻倍。点格子查看同色伙伴。</p></div>
  <div>${icon('e2')}<p><b>建商铺，再升酒店</b>掷骰前点「建造」，或落在自家地产时加盖。每回合限一次，费用是地价的一半。商铺租金为基础的 2 倍，酒店为 4 倍。</p></div>
  <div>${icon('e7')}<p><b>海岛奇遇</b>挑宝箱、钓鱼、转转盘或与对手比点数。免租券和建造券会自动使用。点玩家查看地产和道具。</p></div>
  <div>${icon(7)}<p><b>现金不够怎么办？</b>付租或缴费时，先卖变现价低的地产。地价全额回收，实付建造费回收一半。资产耗尽即破产，对手只能收到实际付出的金币。</p></div>
  </div>`
}
