// Orthographic projection: compose a rigid cube in 3D and paint its visible
// faces in depth order. This avoids platform differences in CSS preserve-3d.
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1]
const faces = [
  [1, Z, X, Y],
  [2, X, Z, Y],
  [3, Y, X, Z],
  [4, [0, -1, 0], X, Z],
  [5, [-1, 0, 0], Z, Y],
  [6, [0, 0, -1], X, Y],
]
const pips = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]]
const landing = [
  [0, 0],
  [0, -90],
  [90, 0],
  [-90, 0],
  [0, 90],
  [0, 180],
]
const rad = Math.PI / 180
function spin([x, y, z], pitch, yaw, roll) {
  const a = x * Math.cos(yaw) + z * Math.sin(yaw),
    b = z * Math.cos(yaw) - x * Math.sin(yaw)
  const c = y * Math.cos(pitch) - b * Math.sin(pitch),
    d = b * Math.cos(pitch) + y * Math.sin(pitch)
  return [a * Math.cos(roll) - c * Math.sin(roll), a * Math.sin(roll) + c * Math.cos(roll), d]
}
// Board space has -Y pointing up. Orient the selected face on the table
// before applying the camera pitch, so a camera change can't change the roll.
function onTable(normal, value, t) {
  const [x, y] = landing[value - 1]
  const rest = 1 - t
  const rotating = spin(normal, (x - 360 * rest) * rad, (y + 540 * rest) * rad, 85 * rest * rad)
  return spin(rotating, Math.PI / 2, 0, 0)
}
function project(value, t) {
  const pitch = -(36 + 32 * t) * rad
  const rot = (v) => spin(onTable(v, value, t), pitch, -23 * rad, 0)
  return faces
    .map(([n, normal, u, v]) => ({ n, a: rot(normal), u: rot(u), v: rot(v) }))
    .filter((f) => f.a[2] > 0.0001)
    .sort((l, r) => l.a[2] - r.a[2])
}
export function topFace(value) {
  return faces.find(([, v]) => onTable(v, value, 1)[1] < -0.9999)[0]
}
export function visibleFaces(value) {
  return project(value, 1).map(({ n, a }) => ({ value: n, height: -a[1], area: a[2] }))
}
function paint(ctx, value, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, 512, 512)
  const center = 252
  const size = 121
  ctx.save()
  ctx.translate(256, center)
  ctx.scale(size, size)
  ctx.lineJoin = 'round'
  const sides = project(value, t)
  for (const { a, u, v } of sides) {
    ctx.beginPath()
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      ctx.lineTo(a[0] + u[0] * x + v[0] * y, a[1] + u[1] * x + v[1] * y)
    }
    ctx.closePath()
    const light = Math.max(0, Math.min(1, 0.61 * a[2] - 0.34 * a[1] - 0.32 * a[0] + 0.35))
    const shade = `rgb(${Math.round(218 + 37 * light)},${Math.round(159 + 94 * light)},${Math.round(126 + 109 * light)})`
    ctx.lineWidth = 0.11
    ctx.strokeStyle = shade
    ctx.stroke()
    ctx.fillStyle = shade
    ctx.fill()
  }
  ctx.restore()
  for (const { n, a, u, v } of sides) {
    // Pips and highlights lie on the outer surface of the rounded edges.
    ctx.setTransform(
      size * u[0],
      size * u[1],
      size * v[0],
      size * v[1],
      256 + 1.055 * size * a[0],
      center + 1.055 * size * a[1],
    )
    const sheen = ctx.createLinearGradient(-1, -1, 0.6, 1)
    sheen.addColorStop(0, 'rgba(255,255,255,.76)')
    sheen.addColorStop(0.5, 'rgba(255,250,230,.07)')
    sheen.addColorStop(1, 'rgba(177,100,67,.14)')
    ctx.beginPath()
    ctx.moveTo(-0.75, -1.02)
    ctx.arcTo(1.02, -1.02, 1.02, 1.02, 0.26)
    ctx.arcTo(1.02, 1.02, -1.02, 1.02, 0.26)
    ctx.arcTo(-1.02, 1.02, -1.02, -1.02, 0.26)
    ctx.arcTo(-1.02, -1.02, 1.02, -1.02, 0.26)
    ctx.closePath()
    ctx.fillStyle = sheen
    ctx.fill()
    for (const cell of pips[n - 1]) {
      const x = (((cell - 1) % 3) - 1) * 0.59,
        y = (Math.floor((cell - 1) / 3) - 1) * 0.59
      const r = n === 1 ? 0.34 : 0.193
      const red = n === 1 || n === 4
      const gradient = ctx.createLinearGradient(x, y - r, x, y + r)
      gradient.addColorStop(0, red ? '#ae2d18' : '#0c1e34')
      gradient.addColorStop(0.69, red ? '#f44930' : '#223959')
      gradient.addColorStop(1, red ? '#ff7255' : '#405371')
      ctx.fillStyle = gradient
      ctx.strokeStyle = '#fff5df'
      ctx.lineWidth = 0.02
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fill()
    }
  }
}

export function throwDie(canvas, value, quick) {
  const ctx = canvas.getContext('2d')
  const duration = 880
  function land() {
    paint(ctx, value, 1)
    canvas.dataset.top = String(topFace(value))
  }
  if (quick) {
    land()
    return Promise.resolve()
  }
  return new Promise((done) => {
    const begin = performance.now()
    function frame(now) {
      const t = Math.max(0, Math.min(1, (now - begin) / duration))
      const flight =
        t < 0.62
          ? 1 - (t / 0.62) ** 2
          : t < 0.86
            ? 0.22 * Math.sin(((t - 0.62) / 0.24) * Math.PI)
            : 0.065 * Math.sin(((t - 0.86) / 0.14) * Math.PI)
      canvas.style.transform = 'translateY(' + -22 * flight + '%)'
      if (t < 1) {
        paint(ctx, value, 1 - (1 - t) ** 1.85)
        requestAnimationFrame(frame)
      } else {
        land()
        done()
      }
    }
    requestAnimationFrame(frame)
  })
}
