import { diceFace, icon } from './parts.mjs'
import { track } from './model.mjs'

// Each direction is a loop of 12 poses (two alternating strides).
// Rotation indices use the 30° increments of the standing row.
const heading = [0, 2, 0, -2, -5]
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => Math.max(0, Math.min(1, t))
const turnDelta = (from, to) => ((to - from + 18) % 12) - 6
const nextIndex = (pos) => (pos + 1) % track.length
function frames(ms, render) {
  return new Promise((resolve) => {
    let start
    function tick(now) {
      start ??= now
      const t = clamp((now - start) / ms)
      render(t)
      if (t < 1) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
}

export async function walk({ board, tiles, controls, from, steps, quick, drawTokens, onStep }) {
  const start = tiles[from].querySelector('.pawn.active')
  if (!start) return
  // Anchor the feet in board coordinates. The table scales in rem when iPad rotates.
  const anchor = (el, ratio = 1) => {
    const box = board.getBoundingClientRect()
    const unit = box.width / 48
    const r = el.getBoundingClientRect()
    return [
      (r.x + r.width / 2 - box.x - board.clientLeft) / unit,
      (r.y + r.height * ratio - box.y - board.clientTop) / unit,
    ]
  }
  const sizeOf = (el) =>
    parseFloat(getComputedStyle(el).fontSize) / (board.getBoundingClientRect().width / 48)
  const path = tiles.map((tile) => anchor(tile, 0.712))
  const begin = anchor(start)
  const startSize = sizeOf(start)
  const actor = document.createElement('span')
  actor.className = 'walker'
  actor.setAttribute('aria-hidden', 'true')
  const sprite = start.querySelector('.figure').cloneNode()
  actor.append(sprite)
  board.classList.add('in-transit')
  board.append(actor)
  let previousPose = '',
    lastScale = 0,
    here = from,
    facing = 0
  function pose(row, col) {
    const frame = (col + 12) % 12
    const key = row + '-' + frame
    if (previousPose === key) return
    previousPose = key
    sprite.style.backgroundPosition = `${(frame / 11) * 100}% ${row * 25}%`
  }
  function place(a, b, t, scale = 6.28, lift = 0) {
    actor.style.transform = `translate3d(${mix(a[0], b[0], t)}rem,${mix(a[1], b[1], t) - lift}rem,0)`
    if (scale !== lastScale) {
      actor.style.fontSize = scale + 'rem'
      lastScale = scale
    }
  }
  const counter = document.createElement('span')
  controls.innerHTML = `<div class="step">${diceFace(steps)}</div>`
  counter.className = 'counter'
  controls.firstElementChild.append(counter)
  counter.textContent = '前进 ' + steps + ' 步'
  place(begin, begin, 0, startSize)
  drawTokens(-1)
  let lit
  function focus(pos) {
    if (lit === tiles[pos]) return
    lit?.classList.remove('passing')
    lit = tiles[pos]
    lit.classList.add('passing')
  }
  try {
    focus(here)
    for (let step = 1; step <= steps; step++) {
      const row = 1 + Math.floor(here / 7)
      const next = nextIndex(here)
      const turn = turnDelta(facing, heading[row])
      if (!quick && (turn || step === 1)) {
        await frames(step === 1 ? 200 : 145, (t) => {
          pose(0, facing + Math.round(turn * t))
          if (step === 1) place(begin, path[here], t, mix(startSize, 6.28, t))
        })
      }
      facing = heading[row]
      if (quick) {
        await pause(340)
        pose(0, 0)
        place(path[next], path[next], 0, 5.15)
      } else {
        await frames(600, (t) => {
          // Ease in and out just at the edges, retaining steady, readable footfalls.
          const travel = t - Math.sin(t * 2 * Math.PI) * 0.045
          if (t >= 0.47) focus(next)
          pose(row, 9 + Math.round(t * 12))
          place(path[here], path[next], travel)
        })
      }
      here = next
      focus(here)
      counter.innerHTML = `已走 <b>${step}</b> / ${steps} 步`
      counter.dataset.steps = step
      onStep(step)
      if (!quick) await pause(step === steps ? 145 : 65)
    }

    if (track[here].type === 'plane') {
      counter.textContent = '飞回起点'
      controls.querySelector('.face').outerHTML = icon(10)
      if (!quick) {
        actor.classList.add('flying')
        actor.insertAdjacentHTML('beforeend', icon(10, 'airplane'))
        pose(0, -1)
        await frames(940, (t) => {
          const u = t * t * (3 - 2 * t)
          place(path[here], path[0], u, 5.45, 7 * Math.sin(u * Math.PI))
        })
        actor.querySelector('.airplane').remove()
        actor.classList.remove('flying')
        facing = -1
      } else await pause(430)
      here = 0
      focus(here)
    }
    drawTokens()
    const end = tiles[here].querySelector('.pawn.active')
    if (end && !quick) {
      // The player may now share the square. Interpolate to their own slot.
      const target = anchor(end)
      const size = sizeOf(end),
        lastStepSize = lastScale
      await frames(205, (t) => {
        pose(0, facing + Math.round(turnDelta(facing, 0) * t))
        place(path[here], target, t, mix(lastStepSize, size, t))
      })
    }
  } finally {
    actor.remove()
    board.classList.remove('in-transit')
    lit?.classList.remove('passing')
  }
}
