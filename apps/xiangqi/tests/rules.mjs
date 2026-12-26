import assert from 'node:assert/strict'
import { course, hintMove, judge, mistake } from '../src/challenges.mjs'
import { canPlay, check, legal, lessons, moved, red, route } from '../src/rules.mjs'
import { actions, force } from '../src/search.mjs'

assert.equal(lessons.length, 14)
assert.equal(course.length, 38)

// 初级关卡只有指定的红棋可动，沿途不能吃掉其他棋子。
for (const { title, b, start, goal, piece } of lessons) {
  assert.equal(b[start], piece, title)
  assert.equal(b[goal], '卒', title)
  let board = b
  let from = start
  const path = route(board, from, goal)
  assert.ok(path.length, title + ' 未找到路线')
  for (const to of path) {
    assert.ok(legal(board, from, to), title + ' 提示了非法走法')
    if (to !== goal) assert.equal(board[to], '', title)
    board = moved(board, from, to)
    from = to
  }
  assert.equal(from, goal, title)
  assert.equal(board[goal], piece, title)
}

const mateLessons = new Set([26, 27, 28, 29, 30, 36, 37, 38])
let lines = 0

function visit(lesson, board, step) {
  const label = `第 ${lesson.id} 关第 ${step + 1} 步`
  const hint = hintMove(lesson, board, step)
  assert.ok(hint && judge(lesson, board, step, hint), label + ' 缺少有效提示')
  let found = false
  for (const move of actions(board, true)) {
    const result = judge(lesson, board, step, move)
    const after = moved(board, ...move)
    const { reply } = result || mistake(lesson, board, step, move)
    if (reply) {
      assert.ok(after[reply[0]] && !red(after[reply[0]]), label)
      assert.ok(legal(after, ...reply, true), label + ' 黑方应手非法')
    }
    if (!result) continue
    found = true
    if (step + 1 === lesson.tasks.length || result.win) {
      if (mateLessons.has(lesson.id)) {
        assert.ok(check(after, false) && !canPlay(after, false), label + ' 未将死')
      }
      lines++
    } else {
      assert.ok(reply, label + ' 缺少黑方应手')
      visit(lesson, moved(after, ...reply), step + 1)
    }
  }
  assert.ok(found, label + ' 无解')
}

for (const lesson of course.slice(lessons.length)) {
  assert.ok(!check(lesson.b, false), lesson.title)
  assert.equal(check(lesson.b, true), lesson.id === 24, lesson.title)
  if (mateLessons.has(lesson.id) && lesson.tasks.length > 1) {
    assert.ok(
      !actions(lesson.b, true).some((m) => force(lesson.b, m, lesson.tasks.length - 1)),
      lesson.title + ' 存在更短的杀棋路线',
    )
  }
  visit(lesson, lesson.b, 0)
}
console.log(`象棋小侠 · ${course.length} 关规则通过，进阶题共 ${lines} 条获胜路线`)
