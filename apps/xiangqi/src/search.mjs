import { red, options, moved, check, legal } from './rules.mjs'
export function actions(b, side) {
  const out = []
  b.forEach((p, i) => {
    if (p && red(p) === side) for (const j of options(b, i, true)) out.push([i, j])
  })
  return out
}
export const attacks = (b, i, j) => !!b[i] && j >= 0 && legal(b, i, j, true)
export const take = (b, j) => b.flatMap((p, i) => (p && !red(p) && attacks(b, i, j) ? [[i, j]] : []))[0]
// A checking line succeeds only if it mates against every legal defence.
export function force(b, move, depth) {
  const n = moved(b, ...move)
  if (!check(n, false)) return false
  const replies = actions(n, false)
  if (!replies.length) return { win: true }
  if (depth === 1) return false
  for (const reply of replies) {
    const child = moved(n, ...reply)
    if (!actions(child, true).some((m) => force(child, m, depth - 1))) return false
  }
  return { reply: replies[0] }
}
