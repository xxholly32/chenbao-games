// Coordinates run from black's upper-left corner (0,0) to (8,9).
export const red = (p) => '车马相仕帅炮兵'.includes(p)
export const x = (i) => i % 9,
  y = (i) => Math.floor(i / 9)
export const cells = Array.from({ length: 90 }, (_, i) => i)
export function setup(s) {
  const b = Array(90).fill('')
  for (const [p, a, r] of s.split(' ')) b[+a + 9 * r] = p
  return b
}
export const standard = () =>
  setup(
    '車00 馬10 象20 士30 将40 士50 象60 馬70 車80 砲12 砲72 卒03 卒23 卒43 卒63 卒83 兵06 兵26 兵46 兵66 兵86 炮17 炮77 车09 马19 相29 仕39 帅49 仕59 相69 马79 车89',
  )
export function moved(b, i, j) {
  const n = b.slice()
  n[j] = b[i]
  n[i] = ''
  return n
}
export function reason(b, i, j) {
  const p = b[i],
    q = b[j],
    dx = x(j) - x(i),
    dy = y(j) - y(i),
    a = Math.abs(dx),
    c = Math.abs(dy)
  const side = red(p),
    ownHalf = side ? y(j) >= 5 : y(j) <= 4
  if (i === j) return '再点一个落脚点吧！'
  if (q && red(q) === side) return '那是自己人，不能吃哦！'
  const palace = (a) => x(a) >= 3 && x(a) <= 5 && (side ? y(a) >= 7 : y(a) <= 2)
  switch (p) {
    case '车':
    case '車':
    case '炮':
    case '砲': {
      const rook = p === '车' || p === '車'
      if (a && c) return rook ? '车要走直线，拐弯要分两步。' : '炮只能横着或竖着走。'
      const d = Math.sign(dx) + 9 * Math.sign(dy)
      let count = 0
      for (let k = i + d; k !== j; k += d) if (b[k]) count++
      if (rook) return count ? '车不能跳过棋子，换条路吧！' : ''
      if (q)
        return count === 1
          ? ''
          : count === 0
            ? '少了炮架！中间要隔一颗子。'
            : '炮架太多啦，只能隔一颗子。'
      return count ? '炮不吃子时，不能跳过棋子。' : ''
    }
    case '马':
    case '馬':
      if (a * c !== 2) return '马走日，先直走一格，再斜走一格。'
      return b[i + (a === 2 ? dx / 2 : (9 * dy) / 2)] ? '被蹩马腿啦！第一格有棋子挡着。' : ''
    case '相':
    case '象':
      if (!ownHalf) return '相要守在自己这边，不能过河。'
      if (a !== 2 || c !== 2) return '相走田，沿斜线走两格。'
      return b[(i + j) / 2] ? '象眼被堵住了！田字中间要空着。' : ''
    case '仕':
    case '士':
      if (!palace(j)) return '仕只能待在九宫里。'
      return a * c === 1 ? '' : '仕每次只能斜走一格。'
    case '将':
    case '帅':
      if (!palace(j)) return '将帅都不能走出九宫。'
      return a + c === 1 ? '' : '将帅每次只能横走或竖走一格。'
    case '兵':
    case '卒':
      if (dy === (side ? 1 : -1) && !a) return '兵卒只能向前或过河后横走，不能后退。'
      if (a + c !== 1) return '兵卒每次只能走一格。'
      return a && ownHalf ? '还没过河，只能向前走。' : ''
  }
  return '先选一颗棋子。'
}
export function check(b, side) {
  const k = b.indexOf(side ? '帅' : '将'),
    other = b.indexOf(side ? '将' : '帅')
  if (k < 0) return true
  if (x(k) === x(other)) {
    let clear = true
    for (let i = Math.min(k, other) + 9; i < Math.max(k, other); i += 9) if (b[i]) clear = false
    if (clear) return true
  }
  return b.some((p, i) => p && red(p) !== side && !reason(b, i, k))
}
export function legal(b, i, j, match = false) {
  return !reason(b, i, j) && (!match || !check(moved(b, i, j), red(b[i])))
}
export const options = (b, i, match = false) => cells.filter((j) => legal(b, i, j, match))
export const canPlay = (b, side) => b.some((p, i) => p && red(p) === side && options(b, i, true).length)
// Single-piece drills keep all other pieces still. Compute a new shortest route after each move.
export function route(b, i, goal) {
  const queue = [[b, i, []]],
    seen = new Set([i])
  for (const [board, k, path] of queue) {
    for (const j of options(board, k)) {
      if (j === goal) return [...path, j]
      if (board[j] || seen.has(j)) continue
      seen.add(j)
      queue.push([moved(board, k, j), j, [...path, j]])
    }
  }
  return []
}
// First piece is the student, second is the goal. The rest are scenery and blockers.
export const lessons = [
  ['车走直线', '车可以横着走，也可以竖着走。', '车37 卒33 将40 士50 馬72 卒63 兵46 兵66 相29 帅49'],
  ['车不跳子', '前面有人挡路，绕个弯就好！', '车16 卒13 兵15 兵46 帅49 将40 象60 卒73'],
  ['马走日', '先直走一格，再斜走一格。', '马46 卒34 卒63 兵26 兵66 帅49 将40'],
  ['小心蹩马腿', '第一格被挡住了，试试换个方向。', '马36 卒24 兵35 帅49 将40 士50 兵66'],
  ['炮打隔子', '中间隔一颗棋子，炮才能吃子。', '炮17 卒12 兵15 兵46 帅49 将40 卒63 砲72'],
  ['寻找炮架', '先平移炮，找到能当炮架的兵。', '炮17 卒63 兵66 帅49 将40 士30'],
  ['相走田', '相沿斜线走两格，不能过河。', '相29 卒47 兵06 兵66 帅49'],
  ['别堵象眼', '田字中间有棋子，相就过不去。', '相47 卒25 兵36 帅49 兵86'],
  ['仕走斜线', '沿九宫里的斜线，每次走一格。', '仕39 卒48 帅49 相69'],
  ['九宫小卫士', '仕不能出九宫，经过中心再去角落。', '仕59 卒37 帅49 相29'],
  ['帅走一步', '帅在九宫里，每次横走或竖走一格。', '帅49 卒48 仕39 仕59 兵26'],
  ['帅不走斜线', '斜着到不了，分两步走吧！', '帅49 卒38 仕59 兵66'],
  ['小兵向前', '过河以前，兵每次只能向前走一格。', '兵46 卒44 兵26 帅49 将40 卒63'],
  ['过河的小兵', '过河后还能左右走，但不能后退。', '兵34 卒64 卒13 帅49 将40 兵46'],
].map(([title, rule, s]) => {
  const [p, t] = s.split(' ')
  const index = (v) => +v[1] + 9 * v[2]
  return { title, rule, b: setup(s), start: index(p), goal: index(t), piece: p[0] }
})
