import {
  newGame,
  loadGame,
  people,
  START_MONEY,
  validMoney,
  shuffleLayout,
  validLayout,
  mapFor,
  roll,
  finish,
  build,
  interact,
} from './model.mjs'
import * as view from './parts.mjs'
import { throwDie } from './dice.mjs'
import { decision, readFloat, reveal } from './events.mjs'
import { walk } from './walk.mjs'
import { watchOffline } from '@chenbao/toolkit/offline'

const $ = (q) => document.querySelector(q)
const root = $('#table'),
  panel = $('#panel'),
  board = $('#board'),
  controls = $('#controls'),
  dialog = $('#dialog')
const key = 'island-table-v1'
let sound = true,
  config = { names: [...people], avatars: [0, 1, 2, 3], count: 4, money: START_MONEY, layout: null },
  game = null
let busy = false,
  storage = true,
  audio,
  toastTimer,
  offline = '正在准备离线资源'
const noMotion = matchMedia('(prefers-reduced-motion:reduce)')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved) {
    sound = saved.sound !== false
    const c = saved.config
    if (
      [2, 3, 4].includes(c?.count) &&
      Array.isArray(c.names) &&
      c.names.length === 4 &&
      c.names.every((n) => typeof n === 'string')
    )
      config = c
    game = loadGame(saved.game)
    if (saved.game?.version === 1) localStorage.setItem(key + '-before-buildings', JSON.stringify(saved))
  }
} catch {
  storage = false
}
if (!validMoney(config.money)) config.money = START_MONEY
if (!validLayout(config.layout)) config.layout = shuffleLayout()
delete config.limit
if (
  !Array.isArray(config.avatars) ||
  config.avatars.length !== 4 ||
  ![0, 1, 2, 3].every((i) => config.avatars.includes(i))
)
  config.avatars = [0, 1, 2, 3]
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ sound, config, game }))
    storage = true
  } catch {
    if (storage) toast('浏览器暂时无法存档，请保持页面打开')
    storage = false
  }
}
function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  $('#toast').hidden = false
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 2300)
}

// CSS scales the entire table in one unit. Only the available safe area is measured.
function resize() {
  const frame = $('#viewport'),
    w = frame.clientWidth,
    h = frame.clientHeight
  const vertical = w / h < 1.16
  const sidebar = Math.min(24, Math.max(20.6, (w / h) * 15.2))
  const scale = vertical ? Math.min(w / 49.8, h / 69.4) : Math.min(w / (sidebar + 52.5), h / 51.3)
  root.classList.toggle('portrait', vertical)
  root.style.setProperty('--side', sidebar + 'rem')
  document.documentElement.style.fontSize = scale + 'px'
}
new ResizeObserver(resize).observe($('#viewport'))
window.addEventListener('resize', resize)
resize()

function enableAudio() {
  if (!sound) return
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state !== 'running') audio.resume().catch(() => {})
  } catch {}
}
function tone(pitch, ms = 100, volume = 0.045, delay = 0, wave = 'sine') {
  if (!sound || !audio) return
  const start = audio.currentTime + delay / 1000,
    osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.type = wave
  osc.frequency.value = pitch
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.009)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + ms / 1000)
  osc.connect(gain).connect(audio.destination)
  osc.start(start)
  osc.stop(start + ms / 1000 + 0.02)
}
function tune(notes) {
  notes.forEach((n, i) => tone(n, 310, 0.066, 100 * i))
}
let tiles = [],
  track
function syncBoard() {
  const map = mapFor(game?.layout || config.layout)
  if (track === map) return
  track = map
  for (const tile of tiles) tile.remove()
  board.insertAdjacentHTML('beforeend', track.map(view.makeTile).join(''))
  tiles = [...board.querySelectorAll('.tile')]
}
function drawTokens(pos) {
  track.forEach((t) => view.tokens(tiles[t.index], t, game, pos))
}
function draw() {
  syncBoard()
  const playing = Boolean(game)
  view.assignTokens(config.avatars)
  $('#bar').innerHTML = view.header(game, sound)
  panel.className = playing ? 'live' : 'setup'
  panel.innerHTML = playing ? view.inGame(game) : view.setup(config)
  track.forEach((t) => view.updateTile(tiles[t.index], t, game, game?.decision?.tile === t.index))
  drawTokens()
  controls.innerHTML = game?.decision ? decision(game, noMotion.matches) : view.mainButton(game)
}
function show(title, html, extra = '') {
  dialog.className = extra
  dialog.innerHTML = `<div class="modal-top"><h2 id="heading">${view.escape(title)}</h2>
    <button class="circle close" aria-label="关闭" data-act="close">${view.svg('close')}</button></div>
    <div class="modal-body">${html}</div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function menu() {
  show(
    '游戏菜单',
    `<div class="stack">
    <button class="plain" data-act="help">${view.svg('help')} 游戏规则</button>
    <button class="plain" data-act="restart">${view.svg('rounds')} 重新开局</button>
    <p class="center status">${storage ? '进度已保存在这台设备' : '当前浏览器无法保存进度'}<br><span data-offline>${offline}</span></p>
    <button data-act="close" class="gold">返回棋盘</button></div>`,
  )
}
function rename(i) {
  const choices = [i, ...config.avatars.map((_, j) => j).slice(config.count)]
  const picker =
    choices.length === 1
      ? view.icon(i)
      : `<div class="picker" role="group" aria-label="选择棋子">
    ${choices.map((j) => `<button type="button" data-act="swap" data-value="${j}" aria-pressed="${i === j}" aria-label="${people[config.avatars[j]]}">${view.icon(j)}</button>`).join('')}
    </div>`
  show(
    choices.length === 1 ? '修改昵称' : '选择棋子和昵称',
    `<form id="edit" data-id="${i}" data-choice="${i}">${picker}
    <input type="text" autocomplete="off" autofocus aria-label="玩家昵称" maxlength="12" value="${view.escape(config.names[i])}">
    <p id="validation">最多 5 个字</p><button class="gold" type="submit">确定</button></form>`,
  )
  const input = $('#edit input')
  input.focus()
  input.select()
}
function customCash() {
  show(
    '每人起始金币',
    `<form id="capital"><div class="fund-title">${view.icon('e12')}所有玩家使用相同本金</div>
  <input type="text" autocomplete="off" inputmode="numeric" maxlength="5" aria-label="自定义本金" value="${config.money}">
  <p id="validation">输入 500 到 10,000 之间的整数</p><button class="gold" type="submit">确定</button></form>`,
  )
  $('#capital input').focus()
  $('#capital input').select()
}
dialog.addEventListener('submit', (event) => {
  event.preventDefault()
  if (event.target.id === 'capital') {
    const input = $('#capital input').value.trim()
    if (!/^\d+$/.test(input) || !validMoney(Number(input))) {
      $('#validation').textContent = '请输入 500 到 10,000 之间的整数'
      $('#validation').className = 'negative'
      return
    }
    config.money = Number(input)
    persist()
    dialog.close()
    draw()
    return
  }
  const i = Number(event.target.dataset.id),
    choice = Number(event.target.dataset.choice)
  const value = $('#edit input')
    .value.trim()
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '')
  const error = !value
    ? '请输入昵称'
    : Array.from(value).length > 5
      ? '最多 5 个字'
      : config.names.some((name, j) => name === value && j !== i && j !== choice)
        ? '换个名字，避免和其他人重复'
        : ''
  if (error) {
    $('#validation').textContent = error
    $('#validation').className = 'negative'
    return
  }
  if (i !== choice) {
    const old = config.avatars[i]
    config.avatars[i] = config.avatars[choice]
    config.avatars[choice] = old
    if (value !== config.names[i]) config.names[choice] = config.names[i]
  }
  config.names[i] = value
  persist()
  dialog.close()
  draw()
})
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    dialog.close()
})

function start() {
  game = newGame(config.names.slice(0, config.count), config.money, config.layout)
  persist()
  draw()
  tune([523, 659, 784])
}
function celebrate() {
  if (noMotion.matches) return
  const bursts = document.createElement('div')
  bursts.className = 'confetti'
  for (let i = 0; i < 28; i++) {
    const paper = document.createElement('i')
    paper.style.cssText = `left:${Math.random() * 100}%;background:${['#f74d61', '#4fc8fa', '#ffcd32', '#3fda94', '#a27bf9'][i % 5]};animation-delay:${Math.random() * 0.45}s`
    bursts.append(paper)
  }
  dialog.append(bursts)
  setTimeout(() => bursts.remove(), 2000)
}
function ranking(animate = false) {
  show('最终排名', view.results(game), 'final')
  if (animate) {
    celebrate()
    tune([523, 659, 784, 1047, 784, 1047])
  }
}
let acceptAfter = 0
async function play() {
  if (!game || game.phase !== 'roll') return
  const from = game.players[game.turn].pos
  const value = 1 + Math.floor(Math.random() * 6)
  // Persist before animating, so reloading cannot grant another roll.
  if (!roll(game, value)) return
  persist()
  busy = true
  try {
    const quick = noMotion.matches
    controls.innerHTML = `<div class="roll-shade"><canvas id="cube" width="512" height="512" aria-label="${value} 点"></canvas></div>`
    if (!quick) {
      for (let j = 0; j < 7; j++) tone(310 + 70 * (j % 3), 75, 0.043, j * 82, 'triangle')
    }
    await throwDie($('#cube'), value, quick)
    tone(880, 175)
    controls.firstElementChild.insertAdjacentHTML(
      'beforeend',
      `<div class="readout">前进 <b>${value}</b> 步</div>`,
    )
    await wait(quick ? 540 : 920)
    await walk({
      board,
      tiles,
      controls,
      from,
      steps: value,
      quick,
      drawTokens,
      onStep: (n) => tone(392 + n * 55, 155, 0.052),
    })
    if (game.decision.amount > 0 || game.decision.passed) tune([784, 1047])
    else if (game.decision.amount < 0) tune([440, 330])
    else tone(659, 210)
  } finally {
    busy = false
    draw()
    acceptAfter = performance.now() + 170
  }
}
async function respond(action, index) {
  if (game?.phase !== 'event') return
  const d = game.decision,
    type = track[d.tile].type,
    quick = noMotion.matches
  const choice =
    action === 'openBox' ? index : action === 'fish' ? readFloat(controls, quick, d) : action
  if (!interact(game, choice)) return
  persist()
  busy = true
  try {
    if (!quick && type === 'wheel')
      for (let k = 0; k < 15; k++) tone(540 + k * 25, 80, 0.03, 70 * k + 4 * k * k)
    await reveal(controls, d, type, quick)
    tune(d.amount < 0 ? [440, 330] : [659, 880, 1047])
  } finally {
    busy = false
    draw()
    acceptAfter = performance.now() + 245
  }
}
function resolve(action) {
  if (!game || !finish(game, action)) return
  if (action === 'buy' || action === 'build') tune([659, 988, 1319])
  persist()
  draw()
  acceptAfter = performance.now() + 250
  if (game.phase === 'over') ranking(true)
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]')
  if (!el || busy || !el.isConnected) return
  const act = el.dataset.act,
    i = Number(el.dataset.value)
  if (
    [
      'start',
      'roll',
      'buy',
      'pass',
      'next',
      'again',
      'upgrade',
      'openBox',
      'spin',
      'duel',
      'fish',
    ].includes(act) &&
    performance.now() < acceptAfter
  )
    return
  enableAudio()
  if (!['sound', 'roll', 'buy', 'start', 'again'].includes(act)) tone(570, 75, 0.035)
  switch (act) {
    case 'sound':
      sound = !sound
      if (sound) {
        enableAudio()
        tune([660, 880])
      }
      $('#bar').innerHTML = view.header(game, sound)
      persist()
      break
    case 'count':
    case 'money':
      config[act] = i
      persist()
      draw()
      break
    case 'custom':
      customCash()
      break
    case 'shuffle':
      config.layout = shuffleLayout()
      persist()
      draw()
      tune([587, 784])
      break
    case 'construct':
      show('建造中心', view.construction(game), 'projects')
      break
    case 'build': {
      if (!game || game.phase !== 'roll' || !build(game, i)) break
      persist()
      dialog.close()
      draw()
      tune([523, 784, 1047])
      tiles[i].classList.add('built-now')
      setTimeout(() => tiles[i]?.classList.remove('built-now'), 950)
      toast(track[i].name + '已升级 · ' + tiles[i].querySelector('.money').textContent + ' 金币')
      break
    }
    case 'upgrade':
      resolve('build')
      break
    case 'openBox':
    case 'spin':
    case 'fish':
    case 'duel':
      respond(act, i)
      break
    case 'rename':
      rename(i)
      break
    case 'swap': {
      const form = $('#edit'),
        previous = Number(form.dataset.choice)
      if ($('#edit input').value === config.names[previous]) $('#edit input').value = config.names[i]
      form.dataset.choice = i
      form
        .querySelectorAll('[data-act=swap]')
        .forEach((b) => b.setAttribute('aria-pressed', String(el === b)))
      break
    }
    case 'tile':
      show(track[i].name, view.propertyDetail(game, track[i], track))
      break
    case 'profile':
      show(game.players[i].name + '的资产', view.profile(game, i))
      break
    case 'help':
      show(
        '游戏规则',
        view.rules(game?.money ?? config.money) + `<p class="center status" data-offline>${offline}</p>`,
      )
      break
    case 'menu':
      menu()
      break
    case 'log':
      show('对局动态', view.historyRows(game))
      break
    case 'close':
      dialog.close()
      break
    case 'restart':
      show(
        '重新开局？',
        `<p class="center">返回玩家设置后，当前对局进度将清除。</p>
      <div class="actions"><button class="plain" data-act="close">继续玩</button><button class="gold" data-act="reset">重新设置</button></div>`,
      )
      break
    case 'reset':
      dialog.close()
      game = null
      config.layout = shuffleLayout()
      persist()
      draw()
      break
    case 'again':
      dialog.close()
      config.layout = shuffleLayout()
      start()
      break
    case 'start':
      start()
      acceptAfter = performance.now() + 250
      break
    case 'roll':
      play()
      break
    case 'buy':
    case 'pass':
    case 'next':
      resolve(act)
      break
    case 'results':
      ranking()
      break
  }
})
function status(text) {
  offline = text
  const element = dialog.querySelector('[data-offline]')
  if (element) element.textContent = text
}
draw()
if (!storage) toast('未能读取本机存档')
watchOffline(status)
if (game?.phase === 'over') ranking()
