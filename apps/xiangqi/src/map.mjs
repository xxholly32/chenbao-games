import { course, chapters, chapterOf, offsets } from './challenges.mjs'
import { user } from './profiles.mjs'
const points = [
  [
    [14, 79],
    [37, 77.5],
    [57, 74],
    [50, 50],
    [22, 49.7],
    [31, 24],
    [54.5, 25],
  ],
  [
    [19, 67],
    [49, 68],
    [49, 30],
    [19, 30],
  ],
  [
    [18, 71],
    [50, 71],
    [50, 34],
    [18, 34],
  ],
  [
    [18, 69],
    [51, 69],
    [51, 30],
    [18, 30],
  ],
]
const groups = [
  [],
  ['吃子选择', '识破陷阱', '守护同伴', '一子两用'],
  ['将军解围', '守帅擒将', '车炮配合', '经典杀法'],
  ['捉双牵制', '串打闪击', '引离弃子', '连将挑战'],
]
const $ = (s) => document.querySelector(s)
export function recommended() {
  const { current, done } = user()
  for (let s = 0; s < course.length; s++) {
    const i = (current + s) % course.length
    if (!done.includes(i)) return i
  }
  return current
}
let chapter = 0
const chapterButton = (c, active) =>
  '<button data-chapter="' +
  c +
  '" aria-pressed="' +
  (c === active) +
  '"><b>' +
  (c + 1) +
  '</b>' +
  chapters[c] +
  '</button>'
const rating = (i) => '★'.repeat(user().ratings?.[i] || 1)
export function showMap(start, icon, play, resuming) {
  const { done, positions } = user(),
    next = recommended()
  const world = $('#world')
  const star = (n) => '<i class="' + (done.includes(n) ? 'lit' : 'dim') + '">' + icon('star') + '</i>'
  function select(k) {
    const first = offsets[chapter] + k * 2
    world.querySelectorAll('button').forEach((btn, i) => btn.setAttribute('aria-pressed', i === k))
    $('#island h3').textContent =
      '第 ' + (k + 1) + ' 站 · ' + (chapter ? groups[chapter][k] : course[first].piece + '的走法')
    $('#island p').textContent =
      done.includes(first) && done.includes(first + 1)
        ? '这两关都过啦，随时可以复习！'
        : chapter
          ? '你走红方，果果陪你练！'
          : done.includes(first)
            ? '学会了，自己试一试！'
            : '先跟果果学，再自己练！'
    const container = $('#pair')
    container.replaceChildren()
    const preferred = [first, first + 1].includes(next) ? next : done.includes(first) ? first + 1 : first
    for (const n of [first, first + 1]) {
      const btn = document.createElement('button')
      btn.className = 'stage ' + (n === preferred && !done.includes(n) ? 'ready' : '')
      btn.dataset.n = n
      const subtitle =
        positions[n] != null
          ? '继续闯关'
          : chapter
            ? course[n].tasks.length > 1
              ? '连走挑战'
              : '走一步'
            : n % 2
              ? '自己练'
              : '跟着学'
      btn.innerHTML =
        '<span><small>' +
        subtitle +
        ' · 第 ' +
        (n + 1) +
        ' 关</small><b>' +
        course[n].title +
        '</b></span>' +
        (done.includes(n)
          ? chapter
            ? '<strong>' + rating(n) + '</strong>'
            : star(n)
          : '<i class="go"></i>')
      btn.onclick = () => start(n)
      container.append(btn)
    }
  }
  function load(c) {
    chapter = c
    const base = offsets[c],
      end = offsets[c + 1]
    world.dataset.zone = c + 1
    world.replaceChildren()
    $('#island .ribbon span').textContent = '第 ' + (c + 1) + ' 章'
    $('#chapters').innerHTML = chapters.map((_, i) => chapterButton(i, c)).join('')
    document
      .querySelectorAll('#chapters button')
      .forEach((btn) => (btn.onclick = () => load(+btn.dataset.chapter)))
    points[c].forEach(([x, y], k) => {
      const btn = document.createElement('button')
      const n = base + k * 2
      btn.className = 'stop'
      btn.style.left = x + '%'
      btn.style.top = y + '%'
      const title = c ? groups[c][k] : course[n].piece
      btn.setAttribute(
        'aria-label',
        '第' + (k + 1) + '站 ' + title + ' 第' + (n + 1) + '、' + (n + 2) + '关',
      )
      btn.innerHTML =
        '<b>' +
        (c ? k + 1 : title) +
        '</b><span>' +
        star(n) +
        '<strong>' +
        (c ? title : n + 1 + '–' + (n + 2) + ' 关') +
        '</strong>' +
        star(n + 1) +
        '</span>'
      btn.onclick = () => select(k)
      world.append(btn)
    })
    const preferred =
      chapterOf(next) === c
        ? next
        : course.findIndex((_, i) => i >= base && i < end && !done.includes(i))
    select(Math.floor((Math.max(base, preferred) - base) / 2))
  }
  load(chapterOf(next))
  $('#play').textContent = resuming ? '继续双人对弈' : '双人对弈'
  $('#play').onclick = play
}
export function listLevels(popup, start, icon) {
  const { done, positions } = user()
  const next = recommended()
  function open(c) {
    const rows = course.slice(offsets[c], offsets[c + 1]).map((l, k) => {
      const i = offsets[c] + k
      const mark = done.includes(i)
        ? c
          ? '<small>' + rating(i) + '</small>'
          : '<i>' + icon('star') + '</i>'
        : positions[i] != null
          ? '<small>续</small>'
          : ''
      return (
        '<button data-n="' +
        i +
        '" class="' +
        (next === i && !done.includes(i) ? 'current' : '') +
        '"><b>' +
        (i + 1) +
        '</b>' +
        l.title +
        mark +
        '</button>'
      )
    })
    popup(
      '<h2>全部关卡</h2><div class="tabs">' +
        chapters.map((_, i) => chapterButton(i, c)).join('') +
        '</div>' +
        (c ? '' : '<div class="columns"><span>跟着学</span><span>自己练</span></div>') +
        '<div class="list">' +
        rows.join('') +
        '</div><p>' +
        (done.length === course.length
          ? '全部通关，点任意关卡复习吧！'
          : '已通过 ' + done.length + ' 关 · 建议从第 ' + (next + 1) + ' 关继续') +
        '</p>',
    )
    document
      .querySelectorAll('.tabs button')
      .forEach((btn) => (btn.onclick = () => open(+btn.dataset.chapter)))
    document
      .querySelectorAll('.list button')
      .forEach((btn) => (btn.onclick = () => start(+btn.dataset.n)))
  }
  open(chapter)
}
