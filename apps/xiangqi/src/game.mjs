import './install.js'
import { makeBoard } from './board.mjs'
import { course as lessons, chapterOf } from './challenges.mjs'
import { train } from './training.mjs'
let drill
import { red, reason, options, moved, route, standard, check, canPlay } from './rules.mjs'
const $ = (s) => document.querySelector(s)
const icons = {
  star: '<path fill="#ffbc0d" stroke="#ae5206" stroke-width="1.5" d="M10.6 3Q12 0 13.4 3L16 8L21 8.7Q24 9 22 11.5L18 15.5L18.9 21Q19 23 16.7 22L12 19.4L7.3 22Q5 23 5.1 21L6 15.5L2 11.5Q0 9 3 8.7L8 8Z"/><path stroke="#fff488" d="M5 11L9.5 10L12 5"/>',
  map: '<path d="M2 5L8 2L16 5L22 2V19L16 22L8 19L2 22Z" fill="#ffcc56"/><path d="M8 2V19L16 22V5Z" fill="#fff1ab"/><path d="M5 15L10 11L15 14L19 9" stroke="#159887" stroke-dasharray="2 3"/>',
  audio:
    '<path fill="currentColor" d="M2 9H6L11 4V20L6 15H2Z"/><path d="M15 8Q19 12 15 16M18 4Q25 12 18 20"/>',
  mute: '<path fill="currentColor" d="M2 9H6L11 4V20L6 15H2Z"/><path d="M15 9L22 16M22 9L15 16"/>',
  reset: '<path d="M5 8A9 9 0 1 1 4 16M4 2V9H11" stroke-width="3" stroke="#0a8883"/>',
  cube: '<path d="M2 6.5L12 1L22 6.5V17.5L12 23L2 17.5Z" stroke="#086c6e" fill="#45bfab"/><path d="M2 6.5L12 12L22 6.5L12 1Z" stroke="#086c6e" fill="#c9fff0"/><path d="M12 12V22" stroke="#086c6e"/>',
  bulb: '<path d="M9 17C9 14 4.8 14 4.8 8.8A7.2 7.2 0 1 1 19.2 8.8C19.2 14 15 14 15 17Z" fill="#fff399"/><path d="M9 20H15M11 23H13M12 17V12L10 10M12 12L14 10"/><path stroke="white" d="M8 8L10 5.5"/>',
  close: '<path d="M4 4L20 20M4 20L20 4" stroke-width="4"/>',
}
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
  icons[k] +
  '</svg>'
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
for (let i = 0; i < 13; i++) {
  const petal = document.createElement('i')
  petal.style.cssText =
    'left:' +
    Math.random() * 120 +
    '%;animation-duration:' +
    (12 + Math.random() * 12) +
    's;animation-delay:-' +
    Math.random() * 22 +
    's'
  $('#particles').append(petal)
}
const board = makeBoard($('#board'), tap),
  dialog = $('#panel')
let sound = true,
  audio,
  level = 0,
  lesson,
  b,
  active,
  goal,
  match = false,
  turn = true,
  history = [],
  busy = false,
  won = false,
  hint = -1,
  stars = new Set()
import { user, store, login, display } from './profiles.mjs'
import { showMap, listLevels } from './map.mjs'
const home = () => document.body.classList.contains('home')
const learning = () => !match && level % 2 === 0
function save() {
  const profile = user()
  profile.done = [...stars]
  if (!match && !drill) {
    profile.current = level
    if (won || active === lesson.start) delete profile.positions[level]
    else profile.positions[level] = active
  }
  if (!store()) display()
}
function guide() {
  if (learning()) hint = route(b, active, goal)[0]
}
function note(f, d = 0.14, wait = 0) {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const t = audio.currentTime + wait,
    osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.type = 'sine'
  osc.frequency.value = f
  gain.gain.setValueAtTime(0.001, t)
  gain.gain.exponentialRampToValueAtTime(0.14, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.001, t + d)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + d + 0.01)
}
function cheer() {
  ;[523, 659, 784, 1047].forEach((f, i) => note(f, 0.45, i * 0.105))
}
function speak() {
  if (!window.speechSynthesis) return message('这里暂时没有语音，跟着箭头试试吧！')
  if (!sound) toggleSound()
  speechSynthesis.cancel()
  const words = ['h2', '#rule', '#mission']
    .map((k) => $(k).innerText)
    .join('。')
    .replaceAll('车', '居')
    .replaceAll('卒', '足')
  const u = new SpeechSynthesisUtterance(words)
  u.lang = 'zh-CN'
  u.rate = 0.88
  u.onerror = (e) => {
    if (!['interrupted', 'canceled'].includes(e.error)) message('设备没有可用的中文语音，看看文字吧。')
  }
  speechSynthesis.speak(u)
}
function toggleSound() {
  sound = !sound
  $('#sound').innerHTML = '<i>' + icon(sound ? 'audio' : 'mute') + '</i>'
  $('#sound').setAttribute('aria-label', sound ? '关闭声音' : '打开声音')
  if (sound) note(780)
  else window.speechSynthesis?.cancel()
}
function message(html) {
  $('#mission').innerHTML = '<div>' + html + '</div>'
}
function objective() {
  if (match) {
    const side = turn ? '红' : '黑'
    $('#tag').textContent = '双人对弈'
    $('h2').textContent = side + '方走棋'
    $('#rule').textContent = check(b, turn)
      ? '被将军啦，快保护你的' + (turn ? '帅' : '将') + '！'
      : '和伙伴轮流走棋，试着将死对方。'
    message(
      active < 0
        ? '点选一颗' + side + '棋，<br>再点想去的位置。'
        : '绿点可以走，<br>金圈里的棋子可以吃。',
    )
  } else {
    $('#tag').textContent = (learning() ? '跟着学' : '自己练') + ' · ' + (level + 1) + ' 关'
    $('h2').textContent = lesson.title
    $('#rule').textContent = learning() || hint >= 0 ? lesson.rule : '这次没有绿线，试试自己找路！'
    const goalText = '用<b>红' + lesson.piece + '</b>吃掉箭头指的<em>黑卒</em>。'
    message(
      goalText +
        '<br>' +
        (learning()
          ? hint === goal
            ? '沿绿线，点黑卒试试吧！'
            : '先点绿色箭头指的位置。'
          : '需要帮忙就点「提示」。'),
    )
  }
}
function update(move) {
  const moves =
    (!match && !learning() && hint < 0) || active < 0 || won || move
      ? []
      : options(b, active, match).filter(
          (j) =>
            match ||
            j === goal ||
            (!b[j] && (b[active] !== '兵' || route(moved(b, active, j), j, goal).length)),
        )
  board.set(
    {
      b,
      active: move || won ? -1 : active,
      goal: won || move ? -1 : goal,
      moves,
      hint,
      last: match ? history.at(-1)?.points : [],
    },
    move,
  )
}
function start(n = level, duo = false, reset = false) {
  window.speechSynthesis?.cancel()
  dialog.close()
  document.body.classList.remove('home')
  $('#levels span').textContent = '地图'
  level = n
  match = duo
  turn = true
  lesson = lessons[level]
  history = []
  busy = won = false
  hint = -1
  b = match ? standard() : lesson.b.slice()
  active = match ? -1 : lesson.start
  goal = match ? -1 : lesson.goal
  drill = null
  $('#replay').hidden = true
  $('#stars').textContent = stars.size
  $('#reset span').textContent = match ? '悔棋' : '重来'
  $('#hint span').textContent = match ? '新局' : '提示'
  $('#hint i').innerHTML = icon(match ? 'map' : 'bulb')
  if (!match && lesson.tasks) {
    drill = train(lesson, board, { message, note, win, lock: (v) => (busy = v) }, reset)
    return
  }
  const pos = user().positions[level]
  if (
    !match &&
    !reset &&
    Number.isInteger(pos) &&
    pos >= 0 &&
    pos < 90 &&
    !b[pos] &&
    route(moved(b, active, pos), pos, goal).length
  ) {
    b = moved(b, active, pos)
    active = pos
  }
  guide()
  save()
  objective()
  update()
}
function tap(j) {
  if (busy || won) return
  window.speechSynthesis?.cancel()
  if (drill) return drill.tap(j)
  if (match && b[j] && red(b[j]) === turn) {
    active = active === j ? -1 : j
    note(580)
    objective()
    update()
    return
  }
  if (j === active) {
    note(580)
    objective()
    return
  }
  let error = active < 0 ? '先选一颗自己的棋子吧！' : reason(b, active, j)
  if (!error && !match && b[j] && j !== goal) error = '先找箭头指着的黑卒吧！'
  const next = moved(b, active, j)
  if (!error && match && check(next, turn)) error = '这样将帅会照面或被吃，换一步试试！'
  if (!error && !match && j !== goal && !route(next, j, goal).length)
    error = '再走就追不上黑卒啦，试试别的方向。'
  if (error) {
    note(255)
    message(error)
    return
  }
  const from = active
  if (match) history.push({ b, points: [from, j] })
  busy = true
  hint = -1
  b = next
  active = match ? -1 : j
  note(420, 0.09)
  update({
    from,
    to: j,
    done() {
      busy = false
      note(295, 0.12)
      if (match) {
        turn = !turn
        if (!canPlay(b, turn)) return win()
      } else if (j === goal) return win()
      guide()
      save()
      objective()
      update()
    },
  })
}
function popup(html) {
  $('#content').innerHTML = html
  if (!dialog.open) dialog.showModal()
}
function win(score = 0, errors = 0, helped = false) {
  won = true
  cheer()
  if (!match) {
    stars.add(level)
    save()
    $('#stars').textContent = stars.size
  }
  if (!drill) update()
  const next = lessons.findIndex((_, i) => i > level && !stars.has(i))
  const last = next < 0 || chapterOf(next) !== chapterOf(level)
  const title = match
    ? (turn ? '黑' : '红') + '方获胜！'
    : stars.size === lessons.length
      ? '全部通关啦！'
      : '闯关成功！'
  const rule = match ? (check(b, turn) ? '将死！' : '困毙！') + '对方没有可走的棋了。' : lesson.rule
  $('h2').textContent = title
  $('#rule').textContent = rule
  message('打开关卡，继续挑战吧！')
  const award = score
    ? '<div class="medals">' +
      [1, 2, 3]
        .map((n) => '<i class="' + (n > score ? 'dim' : '') + '">' + icon('star') + '</i>')
        .join('') +
      '</div>'
    : '<i class="trophy">' + icon('star') + '</i>'
  const recap = score
    ? '<p class="recap">★ 过关　' +
      (errors ? '☆' : '★') +
      ' 一次答对　' +
      (helped ? '☆' : '★') +
      ' 独立完成</p>'
    : ''
  popup(
    award +
      '<h2>' +
      title +
      '</h2><p>' +
      rule +
      '</p>' +
      recap +
      '<div class="actions"><button class="action green" id="again">再来一次</button><button class="action" id="next">' +
      (last || match ? '回地图' : !drill && next % 2 ? '自己练' : '下一关') +
      '</button></div>',
  )
  $('#again').onclick = () => start(level, match)
  $('#next').onclick = () => (last || match ? menu() : start(next))
}
function menu() {
  if (busy) return
  window.speechSynthesis?.cancel()
  dialog.close()
  document.body.classList.add('home')
  display()
  stars = new Set(user().done)
  $('#stars').textContent = stars.size
  $('#levels span').textContent = '全部关卡'
  const resume = match && !won
  showMap(
    start,
    icon,
    () => {
      if (!resume) return start(level, true)
      document.body.classList.remove('home')
      $('#levels span').textContent = '地图'
      objective()
      update()
    },
    resume,
  )
}
$('#replay').onclick = () => {
  if (!busy && drill) drill.replay()
}
$('#player').onclick = () => {
  if (busy) return
  window.speechSynthesis?.cancel()
  login(popup, () => {
    match = false
    level = user().current
    menu()
  })
}
$('#close').onclick = () => dialog.close()
$('#levels').onclick = () => (home() ? listLevels(popup, start, icon) : menu())
$('#sound').onclick = toggleSound
$('#read').onclick = speak
$('#angle').onclick = () => {
  $('#angle span').textContent = board.flip() ? '立体' : '俯视'
  note(660)
}
$('#hint').onclick = () => {
  if (busy) return
  if (match) {
    popup(
      '<h2>重新开一局？</h2><p>当前这盘棋将会结束。</p><div class="actions"><button class="action green" id="back">继续下棋</button><button class="action" id="new">开新局</button></div>',
    )
    $('#back').onclick = () => dialog.close()
    $('#new').onclick = () => start(level, true)
    return
  }
  if (won) return menu()
  if (drill) return drill.showHint()
  hint = route(b, active, goal)[0]
  $('#rule').textContent = lesson.rule
  message(
    hint === goal
      ? '沿着绿线走，<br>现在就能吃掉黑卒！'
      : '先点<em>绿色箭头</em>指的位置，<br>再向黑卒靠近。',
  )
  note(800)
  update()
}
$('#reset').onclick = () => {
  if (busy) return
  if (!match) return start(level, false, true)
  if (!history.length) return message('还没走棋呢！')
  b = history.pop().b
  turn = !turn
  won = false
  active = -1
  objective()
  update()
  note(470)
}
$('#sound').innerHTML = '<i>' + icon('audio') + '</i>'
level = user().current
menu()
