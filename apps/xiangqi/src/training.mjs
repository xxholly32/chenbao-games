import { red, reason, moved, check, options, x } from './rules.mjs'
import { judge, hintMove, mistake, name } from './challenges.mjs'
import { user, store, display } from './profiles.mjs'
const $ = (s) => document.querySelector(s)
const wait = (t) => new Promise((resolve) => setTimeout(resolve, t))
const describe = (board, [i, j]) =>
  (red(board[i]) ? '红' : '黑') +
  name(board[i]) +
  (board[j] ? '吃了' + (red(board[j]) ? '红' : '黑') + name(board[j]) : '走了一步')
export function train(l, board, { message, note, win, lock }, reset) {
  const level = l.id - 1,
    profile = user()
  const saved = !reset && profile.positions[level]
  let b = l.b.slice(),
    active = -1,
    hint = -1,
    step = 0,
    last = [],
    clip,
    finished = false
  let errors = saved?.errors || 0,
    helped = !!saved?.helped
  const path = []
  function save() {
    profile.current = level
    if (path.length || errors || helped) profile.positions[level] = { path, errors, helped }
    else delete profile.positions[level]
    if (!store()) display()
  }
  // Reconstruct a saved drill using legal moves instead of trusting stored board data.
  for (const m of saved?.path || []) {
    if (!red(b[m[0]]) || !options(b, m[0], true).includes(m[1])) break
    const result = judge(l, b, step, m)
    if (!result?.reply || step + 1 >= l.tasks.length) break
    b = moved(moved(b, ...m), ...result.reply)
    path.push(m)
    step++
    last = result.reply
  }
  function view(position = b, animation = null) {
    const selected = animation || finished ? -1 : active
    board.set(
      {
        b: position,
        active: selected,
        hint: animation ? -1 : hint,
        goal: -1,
        last: animation ? [] : last,
        moves: selected < 0 ? [] : options(position, selected, true),
      },
      animation,
    )
  }
  function objective() {
    $('#tag').textContent =
      '第 ' + l.id + ' 关' + (l.tasks.length > 1 ? ' · ' + (step + 1) + '/' + l.tasks.length : '')
    $('h2').textContent = l.title
    $('#rule').textContent = l.tasks[step]
    message(active < 0 ? '你走<b>红方</b>，先点一颗红子。' : '绿点能走，金圈能吃。<br>再点落脚的地方。')
  }
  function animate(position, move) {
    note(430, 0.09)
    return new Promise((done) => view(position, { from: move[0], to: move[1], done }))
  }
  async function play(record, review = false) {
    lock(true)
    const { before, m, reply, text } = record
    const after = moved(before, ...m)
    active = hint = -1
    if (review) {
      view(before)
      message('回看刚才这一步。')
      await wait(620)
    }
    message(describe(before, m) + (check(after, false) ? '，将军！' : '。'))
    await animate(after, m)
    if (reply) {
      await wait(480)
      message(describe(after, reply) + '。')
      await animate(moved(after, ...reply), reply)
      await wait(530)
    }
    if (text) {
      message(text)
      note(238)
      await wait(900)
    }
    if (review) {
      view()
      message(text || l.rule)
    }
    lock(false)
  }
  async function tap(j) {
    if (b[j] && red(b[j])) {
      active = active === j ? -1 : j
      hint = -1
      note(590)
      objective()
      view()
      return
    }
    if (active < 0) return message('先点一颗红色的棋子吧！')
    const m = [active, j]
    let error = reason(b, ...m)
    const next = moved(b, ...m)
    if (!error && check(next, true)) {
      const k = next.indexOf('帅'),
        t = next.indexOf('将')
      const face = x(k) === x(t) && !next.slice(t + 9, k).some((p, i) => i % 9 === 0 && p)
      error = face ? '将帅照面啦！中间要留一颗棋子。' : '红帅还在被攻击！换一步试试。'
      errors++
      save()
    }
    if (error) {
      note(255)
      message(error)
      return
    }
    const result = judge(l, b, step, m)
    const sample = result || mistake(l, b, step, m)
    clip = { before: b, m, ...sample }
    if (!result) errors++
    await play(clip)
    $('#replay').hidden = false
    if (!result) {
      save()
      active = m[0]
      view()
      message(sample.text)
      return
    }
    b = result.reply ? moved(next, ...result.reply) : next
    last = result.reply || m
    path.push(m)
    step++
    if (result.win || step === l.tasks.length) {
      finished = true
      view()
      const score = 1 + Number(!helped) + Number(!errors)
      profile.ratings ??= {}
      profile.ratings[level] = Math.max(score, profile.ratings[level] || 0)
      delete profile.positions[level]
      win(score, errors, helped)
      return
    }
    save()
    objective()
    view()
  }
  function showHint() {
    const m = hintMove(l, b, step)
    if (!m) return message('重来一次，再试试吧！')
    helped = true
    save()
    ;[active, hint] = m
    const [i, j] = m
    const action = b[j] ? '吃掉黑' + name(b[j]) : '走到绿箭头处'
    message(step ? '沿着绿线，用红' + b[i] + action + '。' : l.rule)
    note(800)
    view()
  }
  $('#replay').hidden = true
  save()
  objective()
  view()
  return { tap, showHint, replay: () => clip && play(clip, true) }
}
