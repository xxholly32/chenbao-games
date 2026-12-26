import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { boardArt, tokenArt, W, H, paint } from './art.mjs'
import { cells, red, x, y } from './rules.mjs'
const surface = boardArt(),
  skins = {},
  models = {},
  dist = 25
const skin = (p) => (skins[p] ??= tokenArt(p, red(p)))
const shadow = paint(256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 56, 128, 128, 128)
  g.addColorStop(0, '#411300b0')
  g.addColorStop(0.42, '#41130068')
  g.addColorStop(1, '#41130000')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
})
function texture(canvas) {
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return new T.MeshBasicMaterial({
    map: t,
    transparent: canvas === shadow,
    depthWrite: canvas !== shadow,
  })
}
const mat = (color) => new T.MeshStandardMaterial({ color, roughness: 0.48 })
function mesh(parent, geo, m, height = 0) {
  const obj = new T.Mesh(geo, m)
  parent.add(obj)
  obj.position.y = height
  return obj
}
function createToken(p) {
  const group = new T.Group(),
    body = mat(red(p) ? 0xde341b : 0x203957)
  const cyl = (r1, r2, h, color, level) =>
    mesh(group, new T.CylinderGeometry(r1, r2, h, 80), color, level)
  cyl(0.466, 0.42, 0.06, body, 0.032)
  cyl(0.467, 0.466, 0.145, body, 0.134)
  cyl(0.465, 0.467, 0.024, mat(0xffb83d), 0.089)
  cyl(0.429, 0.467, 0.045, body, 0.228)
  cyl(0.408, 0.43, 0.015, mat(0xffc55c), 0.256)
  mesh(group, new T.CircleGeometry(0.408, 80), texture(skin(p)), 0.265).rotation.x = -Math.PI / 2
  return group
}
const slabs = [
  [10.04, 11.04, 0.28, -0.49, 0x743319],
  [10.13, 11.13, 0.09, -0.34, 0xffb238],
  [10.18, 11.18, 0.28, -0.19, 0xa8471b],
  [10.13, 11.13, 0.105, -0.081, 0xf99232],
  [9.93, 10.93, 0.115, -0.063, 0x8f3612],
  [9.74, 10.74, 0.095, -0.05, 0xffc55e],
]
export function makeBoard(host, onCell) {
  const canvas = host.querySelector('canvas'),
    grid = host.querySelector('.grid')
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(25, 1, 0.1, 100)
  const ctx = canvas.getContext('webgl2', { antialias: true, alpha: true })
  const renderer = ctx
    ? new T.WebGLRenderer({ canvas, context: ctx, antialias: true, alpha: true })
    : null
  const c = !ctx && canvas.getContext('2d')
  const buttons = cells.map((i) => {
    const btn = document.createElement('button')
    btn.tabIndex = -1
    btn.onclick = () => onCell(i)
    grid.append(btn)
    return btn
  })
  let width,
    height,
    scale,
    angle = 0.55,
    flat = false,
    state,
    animation,
    frame,
    tilt
  const men = new T.Group(),
    shade = new T.Group()
  const foot = new T.PlaneGeometry(1.39, 1.39),
    blur = texture(shadow)
  const guide = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  guide.classList.add('guide')
  grid.before(guide)
  if (renderer) {
    scene.add(men, shade, new T.HemisphereLight(0xfff7ec, 0xffd4ae, 1.83))
    const sun = new T.DirectionalLight(0xfff9e5, 2.22)
    sun.position.set(-4, 8, -4)
    scene.add(sun)
    for (const [w, h, d, Y, col] of slabs)
      mesh(scene, new RoundedBoxGeometry(w, d, h, 4, 0.08), mat(col), Y)
    const outline = new T.Shape()
    const r = 0.13,
      a = W / 2,
      b = H / 2
    outline.moveTo(-a + r, -b)
    outline.lineTo(a - r, -b)
    outline.quadraticCurveTo(a, -b, a, -b + r)
    outline.lineTo(a, b - r)
    outline.quadraticCurveTo(a, b, a - r, b)
    outline.lineTo(-a + r, b)
    outline.quadraticCurveTo(-a, b, -a, b - r)
    outline.lineTo(-a, -b + r)
    outline.quadraticCurveTo(-a, -b, -a + r, -b)
    const geo = new T.ShapeGeometry(outline),
      attr = geo.attributes
    for (let i = 0; i < attr.uv.count; i++)
      attr.uv.setXY(i, attr.position.getX(i) / W + 0.5, attr.position.getY(i) / H + 0.5)
    mesh(scene, geo, texture(surface), 0.002).rotation.x = -Math.PI / 2
  }
  let offset = 0
  function project(X, Z, Y = 0) {
    const d = dist - Z * Math.sin(angle) - Y * Math.cos(angle)
    const s = (scale * dist) / d
    return [width / 2 + s * X, height / 2 + offset + s * (Z * Math.cos(angle) - Y * Math.sin(angle)), s]
  }
  function fit() {
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    const top = (-5.59 * cos * dist) / (dist + 5.59 * sin)
    const bottom = ((5.59 * cos + 0.63 * sin) * dist) / (dist - 5.59 * sin + 0.63 * cos)
    scale = Math.min(width / ((10.18 * dist) / (dist - 5.59 * sin)), height / (bottom - top)) * 0.987
    offset = (-(bottom + top) * scale) / 2
    cam.aspect = width / height
    cam.fov = (Math.atan(height / (2 * scale * dist)) * 360) / Math.PI
    cam.position.set(0, dist * cos, dist * sin)
    cam.up.set(0, 0, -1)
    cam.lookAt(0, 0, 0)
    cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[9] = (2 * offset) / height
  }
  function position(i) {
    let X = x(i) - 4,
      Z = y(i) - 4.5,
      Y = i === state.active ? 0.082 : 0
    if (animation && i === animation.to) {
      const { from, t } = animation,
        e = t * t * (3 - 2 * t)
      X += (x(from) - x(i)) * (1 - e)
      Z += (y(from) - y(i)) * (1 - e)
      Y += Math.sin(Math.PI * t) * 0.68
    }
    return [X, Z, Y]
  }
  function software() {
    c.clearRect(0, 0, width, height)
    for (const [w, h, d, Y, col] of slabs) {
      for (const v of [Y - d / 2, Y + d / 2]) {
        c.fillStyle = '#' + col.toString(16)
        c.beginPath()
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          c.lineTo(...project((a * w) / 2, (b * h) / 2, v).slice(0, 2))
        c.fill()
      }
    }
    for (let i = 0; i < surface.height; i += 2) {
      const [u, v] = project(-W / 2, -H / 2 + i / 200),
        [, end] = project(0, -H / 2 + (i + 2) / 200)
      c.drawImage(surface, 0, i, surface.width, 2, u, v, width - 2 * u, end - v + 0.8)
    }
    state.b.forEach((p, i) => {
      if (!p) return
      const [a, b, h] = position(i),
        [u, v, s] = project(a, b, h),
        [U, V] = project(a, b, h + 0.26)
      const r = 0.465 * s,
        z = r * Math.cos(angle)
      c.drawImage(shadow, u - r * 1.6, v - z * 1.48, 3.4 * r, 3.4 * z)
      for (const [o, t, f] of [
        [u, v, red(p) ? '#962510' : '#132336'],
        [U, V, red(p) ? '#da3920' : '#273e58'],
      ]) {
        c.fillStyle = f
        c.beginPath()
        c.ellipse(o, t, r, z, 0, 0, 7)
        c.fill()
      }
      c.save()
      c.beginPath()
      c.ellipse(U, V, r * 0.9, z * 0.9, 0, 0, 7)
      c.clip()
      c.drawImage(skin(p), U - r * 0.9, V - z * 0.9, r * 1.8, z * 1.8)
      c.restore()
    })
  }
  function drawGuide() {
    const { active: i, hint: j, b } = state
    if (j < 0 || i < 0) {
      guide.replaceChildren()
      return
    }
    const dx = x(j) - x(i),
      dy = y(j) - y(i)
    const path = [i]
    if (b[i] === '马') path.push(i + (Math.abs(dx) === 2 ? dx / 2 : (9 * dy) / 2))
    if (b[i] === '相') path.push((i + j) / 2)
    path.push(j)
    const points = path.map((k) => project(x(k) - 4, y(k) - 4.5).slice(0, 2))
    // Leave the character on each disc unobstructed.
    for (const n of [0, points.length - 1]) {
      if (!b[path[n]]) continue
      const [u, v] = points[n],
        [a, z] = points[n ? n - 1 : 1]
      const f = (0.48 * scale) / Math.hypot(a - u, z - v)
      points[n] = [u + (a - u) * f, v + (z - v) * f]
    }
    const coords = points.map((p) => p.join(',')).join(' ')
    guide.innerHTML =
      '<polyline points="' +
      coords +
      '" stroke="#fffde3" stroke-width="' +
      scale * 0.13 +
      '"/><polyline points="' +
      coords +
      '" stroke="#00977a" stroke-width="' +
      scale * 0.07 +
      '"/>'
  }
  function draw() {
    if (!width || !height) return
    fit()
    drawGuide()
    for (const i of cells) {
      const btn = buttons[i],
        isPiece = !!state.b[i]
      const [u, v, s] = project(x(i) - 4, y(i) - 4.5, isPiece ? (i === state.active ? 0.23 : 0.155) : 0)
      btn.style.cssText =
        'left:' + u + 'px;top:' + v + 'px;font-size:' + s + 'px;--squash:' + Math.cos(angle)
      if (isPiece && renderer) {
        const [X, Z, Y] = position(i)
        men.getObjectByName('p' + i).position.set(X, Y + 0.006, Z)
        shade.getObjectByName('s' + i).position.set(X + 0.07, 0.005, Z + 0.1)
      }
    }
    if (renderer) renderer.render(scene, cam)
    else software()
  }
  function tick(time) {
    frame = 0
    let done
    if (tilt) {
      const t = Math.min(1, (time - tilt.start) / 420)
      angle = tilt.a + ((flat ? 0 : 0.55) - tilt.a) * t * t * (3 - 2 * t)
      if (t >= 1) tilt = null
    }
    if (animation) {
      animation.t = Math.min(1, (time - animation.start) / 360)
      if (animation.t >= 1) {
        done = animation.done
        animation = null
      }
    }
    draw()
    if (tilt || animation) frame = requestAnimationFrame(tick)
    if (done) done()
  }
  function run() {
    if (!frame) frame = requestAnimationFrame(tick)
  }
  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    const ratio = Math.min(window.devicePixelRatio * 1.25, 2)
    if (renderer) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
    } else {
      canvas.width = width * ratio
      canvas.height = height * ratio
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    if (state) draw()
  }
  new ResizeObserver(resize).observe(host)
  resize()
  return {
    set(data, move) {
      state = data
      animation = move ? { ...move, t: 0, start: performance.now() } : null
      men.clear()
      shade.clear()
      const { b, active, goal, moves, hint, last = [] } = data
      cells.forEach((i) => {
        const p = b[i],
          btn = buttons[i]
        if (p && renderer) {
          const model = (models[p] ??= createToken(p)).clone()
          men.add(model)
          model.name = 'p' + i
          const sh = mesh(shade, foot, blur)
          sh.rotation.x = -Math.PI / 2
          sh.name = 's' + i
        }
        btn.className = [
          p ? 'piece' : '',
          i === active ? 'active' : '',
          i === goal ? 'goal' : '',
          moves.includes(i) ? 'valid' : '',
          i === hint ? 'hint' : '',
          last.includes(i) ? 'last' : '',
        ].join(' ')
        btn.setAttribute(
          'aria-label',
          (p ? (red(p) ? '红' : '黑') + p : '空位') +
            ' 左起' +
            (x(i) + 1) +
            '列 第' +
            (y(i) + 1) +
            '行' +
            (i === goal ? ' 目标' : ''),
        )
        btn.tabIndex = p || moves.includes(i) ? 0 : -1
      })
      if (animation) run()
      else draw()
    },
    flip() {
      flat = !flat
      tilt = { a: angle, start: performance.now() }
      run()
      return flat
    },
  }
}
