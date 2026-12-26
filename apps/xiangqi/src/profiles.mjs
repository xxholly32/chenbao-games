// Local profiles are a child-friendly account chooser, not a password boundary.
const key = 'xia-players-1'
const fresh = (name) => ({ name, done: [], positions: {}, current: 0 })
function load() {
  const guest = fresh('')
  const empty = { players: [guest], id: 0 }
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (data?.players?.[data.id]) return data
    const legacy = JSON.parse(localStorage.getItem('xia-stars') || '[]')
    guest.done = [...new Set(legacy)].filter((i) => Number.isInteger(i) && i >= 0 && i < 14)
    const level = Number(localStorage.getItem('xia-level'))
    if (Number.isInteger(level) && level >= 0 && level < 14) guest.current = level
  } catch {}
  return empty
}
const db = load()
export const user = () => db.players[db.id]
export function store() {
  try {
    localStorage.setItem(key, JSON.stringify(db))
    return true
  } catch {
    return false
  }
}
const faces = ['🐼', '🐯', '🐰', '🐵', '🐲', '🐶', '🐱', '🐨']
export function display() {
  const saved = store()
  const player = document.querySelector('#player')
  player.querySelector('i').textContent = faces[db.id % faces.length]
  player.querySelector('span').textContent = user().name || '登录'
  player.setAttribute('aria-label', user().name ? '切换小棋手，当前登录 ' + user().name : '登录小棋手')
  if (!saved && !document.querySelector('.warning')) {
    const warning = document.createElement('div')
    warning.className = 'warning'
    warning.textContent = '浏览器禁止存档，进度仅本次有效'
    document.body.append(warning)
  }
}
export function login(popup, switched) {
  popup(
    '<h2>小棋手登录</h2><p>点昵称登录，自动记住上次的小棋手。</p><div id="players"></div><form id="join"><input placeholder="新昵称，最多 6 个字" maxlength="6" aria-label="新昵称" required autocomplete="off"><button class="action" type="submit">创建并登录</button></form><p id="loginNote"></p>',
  )
  const $ = (s) => document.querySelector(s)
  function choose(id) {
    if (id === db.id) {
      $('#panel').close()
      return
    }
    db.id = id
    display()
    switched()
  }
  db.players.forEach(({ name, done }, id) => {
    const btn = document.createElement('button')
    btn.innerHTML =
      '<i>' +
      faces[id % faces.length] +
      '</i><b></b><small>' +
      done.length +
      ' / 38 关</small><span>' +
      (id === db.id ? '当前' : id ? '登录' : '退出') +
      '</span>'
    btn.querySelector('b').textContent = name || '游客'
    btn.onclick = () => choose(id)
    $('#players').append(btn)
  })
  transfer(switched)
  const copy = !db.id && (user().done.length || Object.keys(user().positions).length)
  $('#loginNote').textContent = copy
    ? '游客的进度将转入新昵称，游客从头开始。'
    : '免密登录，记录只保存在本机浏览器。'
  $('#join').onsubmit = (e) => {
    e.preventDefault()
    const name = $('#join input').value.trim()
    if (!name || name === '游客' || db.players.some((p) => p.name === name)) {
      $('#loginNote').textContent = '请换个昵称，已有昵称可以直接点选。'
      return
    }
    const profile = copy ? { ...user(), name } : fresh(name)
    if (copy) db.players[0] = fresh('')
    choose(db.players.push(profile) - 1)
  }
}

// Backups contain only the selected child's local progress. Import as a new
// profile so an existing child's best scores can never be overwritten.
function transfer(switched) {
  const note = document.querySelector('#loginNote')
  note.insertAdjacentHTML(
    'afterend',
    '<div class="backup"><button id="exportSave">导出当前存档</button><button id="importSave">导入存档</button><input type="file" id="pickSave" accept=".json,application/json" hidden></div>',
  )
  const file = document.querySelector('#pickSave')
  document.querySelector('#exportSave').onclick = () => {
    const a = document.createElement('a')
    const data = JSON.stringify({ format: 'xiangqi-xiaoxia-1', profile: user() })
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    a.download = '象棋小侠-' + (user().name || '游客') + '.json'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    note.textContent = '请将存档保存在「文件」中。只含当前小棋手的记录。'
  }
  document.querySelector('#importSave').onclick = () => file.click()
  file.onchange = async () => {
    const picked = file.files[0]
    if (!picked) return
    file.value = ''
    try {
      if (picked.size > 128 * 1024) throw Error()
      const { format, profile: p } = JSON.parse(await picked.text())
      const inRange = (i, max) => Number.isInteger(i) && i >= 0 && i < max
      if (
        format !== 'xiangqi-xiaoxia-1' ||
        typeof p.name !== 'string' ||
        !inRange(p.current, 38) ||
        !Array.isArray(p.done) ||
        !p.done.every((i) => inRange(i, 38))
      )
        throw Error()
      const base = p.name.trim().slice(0, 6) || '小棋手'
      let nickname = base
      for (let i = 2; db.players.some((a) => a.name === nickname) || nickname === '游客'; i++)
        nickname = base.slice(0, 6 - String(i).length) + i
      const next = fresh(nickname)
      next.done = [...new Set(p.done)]
      next.current = p.current
      next.ratings = {}
      for (let i = 0; i < 38; i++) {
        if (next.done.includes(i) && [1, 2, 3].includes(p.ratings?.[i])) next.ratings[i] = p.ratings[i]
        const pos = p.positions?.[i]
        if (pos == null) continue
        if (i < 14 && inRange(pos, 90)) next.positions[i] = pos
        else if (
          i >= 14 &&
          Array.isArray(pos.path) &&
          pos.path.length <= 3 &&
          pos.path.every((m) => Array.isArray(m) && m.length === 2 && m.every((n) => inRange(n, 90)))
        ) {
          next.positions[i] = { path: pos.path, helped: !!pos.helped, errors: pos.errors ? 1 : 0 }
        } else throw Error()
      }
      const old = db.id
      db.id = db.players.push(next) - 1
      if (!store()) {
        db.id = old
        db.players.pop()
        note.textContent = '浏览器无法保存，请检查存储空间。'
        return
      }
      display()
      switched()
    } catch {
      note.textContent = '无法读取存档。请选择从象棋小侠导出的 JSON 文件。'
    }
  }
}
