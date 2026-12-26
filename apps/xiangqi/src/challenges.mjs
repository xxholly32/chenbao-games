import { lessons, setup, x, y, check, moved, options } from './rules.mjs'
import { actions, attacks, take, force } from './search.mjs'

// One step per red turn. The coach can give a different instruction after Black replies.
const data = [
  ['寻找机会', '沿着车所在的横线和竖线找目标。', '将40 帅39 车17 馬13 卒63 兵66', '用红车吃掉黑马。'],
  [
    '棋子价值',
    '都能安全吃到时，车通常比卒更有用。',
    '将40 帅59 马46 車34 卒54 兵06',
    '用马吃掉价值更高的棋子。',
  ],
  [
    '谁有保护',
    '有同伴能回吃的棋子叫有根子。',
    '将40 帅39 车16 馬13 馬66 車73',
    '找出没有保护的黑马，吃掉它。',
  ],
  [
    '小心陷阱',
    '先看看，吃完后黑车能不能吃回来。',
    '将40 帅39 车26 馬23 車73 卒66 兵86',
    '吃一颗黑子，还要保住红车。',
  ],
  [
    '保护同伴',
    '保护就是对方吃过来时，你能吃回去。',
    '将40 帅39 馬72 車13 马16 车78',
    '移动红车保护红马。',
    '黑车吃了马，快用车吃回来！',
  ],
  [
    '逃离危险',
    '黑马能吃红车。走出它的攻击范围。',
    '将40 帅39 馬24 车36 卒63 兵86',
    '把车移到安全的空位。',
  ],
  [
    '一举两得',
    '站在两匹马中间，车能同时盯住两边。',
    '将40 帅39 车17 馬03 馬63',
    '走一步，用车同时攻击两匹马。',
  ],
  [
    '将军得车',
    '攻击黑将叫将军。黑方必须先解围。',
    '将40 帅39 马44 車13 卒83',
    '跳马，既将军又攻击黑车。',
    '局面变了！现在用马吃黑车。',
  ],
  [
    '什么是将军',
    '走完这步能直接攻击黑将，就叫将军。',
    '将40 帅39 车16 卒63 兵26',
    '走一步，用红车将军。',
  ],
  [
    '解救红帅',
    '可以躲开、挡住，或者吃掉将军的子。',
    '将50 帅49 車45 车15 相29',
    '黑车正在将军，帮帅解围！',
  ],
  [
    '将帅不照面',
    '中路只有红兵挡着，将帅不能直接照面。',
    '将40 帅49 兵44 卒63 象20',
    '过河的兵能横走吗？安全走一步。',
  ],
  ['一步杀棋', '一辆车封住出口，另一辆车将军。', '将40 帅39 车27 车81', '一步将军，让黑将无路可逃。'],
  [
    '双车错',
    '两辆车轮流将军，逐行封住退路。',
    '将41 帅39 车12 车83',
    '两步杀。先把黑将逼回底线。',
    '换另一辆车，封住底线！',
  ],
  ['马后炮', '马封住两侧，还能给后面的炮当炮架。', '将40 帅39 马42 炮27', '炮跟在马后，一步将死。'],
  [
    '卧槽马',
    '马跳到九宫外的侧前方，能将军。',
    '将40 士30 士50 帅39 车81 马02',
    '车守住出口，用马一步将死。',
  ],
  [
    '重炮将军',
    '两门炮排成一线，前炮给后炮当炮架。',
    '将40 士30 士50 帅39 炮44 炮27',
    '把两门炮排好，一步将死。',
  ],
  ['马捉双', '找两个日字共用的落脚点。', '将40 帅39 马46 車13 砲53', '让红马同时攻击黑车和黑炮。'],
  [
    '牵制黑马',
    '把马夹在车和将之间，马一走就会露将。',
    '将40 帅39 马76 车17 馬43',
    '用车牵制黑马，让它不能动。',
  ],
  [
    '串打得车',
    '让车、黑将、黑车排成一行。',
    '将41 帅39 車01 车87',
    '先将军，逼黑将让路。',
    '沿刚才的横线吃掉黑车！',
  ],
  [
    '闪击将军',
    '移开挡路的马，让后面的车将军。',
    '将40 帅39 车47 马44 砲23',
    '跳马吃炮，同时让红车将军。',
  ],
  [
    '引离保护',
    '黑车守着黑马。用兵将军，引开黑车。',
    '将40 帅39 兵42 車11 馬15 车75 马62',
    '走兵将军，看看黑车怎么应对。',
    '黑车离开了，快吃掉黑马！',
  ],
  [
    '弃车取胜',
    '用一辆车引出黑将，再用另一辆车收尾。',
    '将50 帅39 车46 车11 马53',
    '连续将军，两步取胜。',
    '黑将已被引开。再找一步杀！',
  ],
  [
    '车马两步杀',
    '先用马改变黑将的位置，再让车封路。',
    '将32 帅49 车06 马36',
    '连续将军，两步之内将死。',
    '马已封住退路，用车将死。',
  ],
  [
    '三步闯天关',
    '每一步都要将军。先用车把黑将逼到底线。',
    '将31 帅59 车16 炮72 马34',
    '三步之内将死。第一步走哪里？',
    '再将一次军，想想马能去哪。',
    '最后一步，封住黑将的退路！',
  ],
]
export const course = [
  ...lessons,
  ...data.map(([title, rule, s, ...tasks], k) => ({ title, rule, b: setup(s), tasks, id: k + 15 })),
]
export const chapters = ['认识棋子', '吃子保护', '将军绝杀', '小小战术家']
export const offsets = [0, 14, 22, 30, 38]
export const chapterOf = (n) => offsets.findIndex((end) => end > n) - 1
const idx = (a, r) => a + r * 9
const names = { 車: '车', 馬: '马', 砲: '炮' }
export const name = (p) => names[p] || p
function response(choices) {
  return choices.length ? { reply: choices[0] } : false
}
function safeFork(n, j, targets) {
  return targets.every((q) => attacks(n, j, q)) && !take(n, j)
}
// This function receives a legal red move, evaluates its teaching goal and
// computes an actual defence on the resulting board.
export function judge(l, b, step, m) {
  const [i, j] = m,
    piece = b[i],
    q = b[j],
    n = moved(b, i, j)
  const rook = piece === '车',
    horse = piece === '马',
    king = n.indexOf('将')
  const checked = check(n, false),
    blackRook = n.indexOf('車')
  const win = { win: true }
  switch (l.id) {
    case 15:
      return rook && q === '馬' && win
    case 16:
      return horse && q === '車' && win
    case 17:
      return rook && q === '馬' && !take(n, j) && win
    case 18:
      return !!q && !take(n, j) && win
    case 25:
      return piece === '兵' && x(j) === 4 && win
    case 19: {
      if (step) return rook && q === '車' && win
      const target = n.indexOf('马')
      const reply = take(n, target)
      if (rook && reply && attacks(moved(n, ...reply), j, target)) return { reply }
      return false
    }
    case 20:
      return rook && !q && !take(n, j) && win
    case 21:
      return rook && !q && safeFork(n, j, [idx(0, 3), idx(6, 3)]) && win
    case 22:
      if (step) return horse && q === '車' && win
      return (
        horse &&
        checked &&
        safeFork(n, j, [blackRook]) &&
        response(actions(n, false).filter((r) => attacks(moved(n, ...r), j, blackRook)))
      )
    case 23:
      return rook && checked && response(actions(n, false))
    case 24:
      return !check(n, true) && win
    case 31:
      return horse && safeFork(n, j, [blackRook, n.indexOf('砲')]) && win
    case 32: {
      const target = n.indexOf('馬')
      return (
        rook &&
        target >= 0 &&
        x(j) === x(king) &&
        y(j) > y(target) &&
        attacks(n, j, target) &&
        !options(n, target, true).length &&
        win
      )
    }
    case 33:
      if (step) return rook && q === '車' && win
      return (
        rook &&
        checked &&
        y(j) === y(king) &&
        response(actions(n, false).filter((r) => attacks(moved(n, ...r), j, blackRook)))
      )
    case 34:
      return (
        horse &&
        q === '砲' &&
        checked &&
        attacks(n, n.indexOf('车'), king) &&
        response(actions(n, false))
      )
    case 35:
      if (step) return rook && q === '馬' && win
      return piece === '兵' && checked && attacks(n, blackRook, j) && { reply: [blackRook, j] }
    default:
      if ((l.id === 29 && !horse) || ([28, 30].includes(l.id) && piece !== '炮')) return false
      return force(b, m, l.tasks.length - step)
  }
}
export function hintMove(l, b, step) {
  return actions(b, true).find((m) => judge(l, b, step, m))
}
export function mistake(l, b, step, m) {
  const n = moved(b, ...m),
    j = m[1]
  const replies = actions(n, false)
  const target = l.id === 19 ? n.indexOf('马') : j
  const remaining = l.tasks.length - step - 1
  const refutation =
    remaining &&
    check(n, false) &&
    [27, 36, 37, 38].includes(l.id) &&
    replies.find((r) => {
      const child = moved(n, ...r)
      return !actions(child, true).some((a) => force(child, a, remaining))
    })
  const reply =
    refutation ||
    take(n, target) ||
    replies.find((r) => n[r[1]]) ||
    (check(n, false) ? replies[0] : null)
  let text = l.tasks[step]
  if (reply && n[reply[1]]) text = '黑' + name(n[reply[0]]) + '能吃掉红' + n[reply[1]] + '。再想一想！'
  else if (check(n, false) && reply) text = '黑方还能解围！看看它能走到哪里。'
  else if (l.id === 21 || l.id === 31) text = '一个目标还不够，两边都要能吃到哦。'
  else if (l.id === 32) text = '让红车对准黑将，中间只隔一匹黑马。'
  else if (l.id === 16 && b[j] === '卒') text = '卒能吃，但还有一颗更有用的棋子。'
  else if (l.id === 20) text = '试着把红车移到没有危险的空位。'
  else if ((l.id >= 26 && l.id <= 30) || l.id >= 36) text = '这一步没有将军，试试另一条路线。'
  return { reply, text }
}
