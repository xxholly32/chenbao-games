export function paint(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  return canvas
}
function line(c, x, y, u, v) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
export const font = '"KaiTi","STKaiti","Kaiti SC","Microsoft YaHei",serif'
export const W = 9.54,
  H = 10.54
export function boardArt() {
  return paint(W * 200, H * 200, (c, w, h) => {
    let seed = 608
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const g = c.createLinearGradient(0, 0, w * 0.45, h)
    ;['#ffe8af', '#ffdb91', '#ffce80', '#ffdf96', '#fbc478'].forEach((color, i) =>
      g.addColorStop(i / 4, color),
    )
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2200; i++) {
      const v = random() * h,
        a = random() * 4 + 1
      c.strokeStyle = random() > 0.45 ? 'rgba(160,72,16,.048)' : 'rgba(255,251,210,.13)'
      c.lineWidth = random() * random() * 6 + 0.3
      c.beginPath()
      for (let j = 0; j <= w + 30; j += 30)
        c.lineTo(
          j,
          v + a * Math.sin(v * 0.02 + j * 0.009) + 4 * Math.sin(j * 0.012 + v * 0.008) + random() * 2,
        )
      c.stroke()
    }
    for (let i = 0; i < 75; i++) {
      c.strokeStyle = 'rgba(110,46,0,' + (0.002 + 0.06 * Math.pow(i / 75, 4)) + ')'
      c.lineWidth = 2
      c.strokeRect(75 - i, 75 - i, w - 150 + i * 2, h - 150 + i * 2)
    }
    c.translate(w / 2 - 800, h / 2 - 900)
    // the river
    const water = c.createLinearGradient(0, 800, 0, 1000)
    water.addColorStop(0, '#52b6ad')
    water.addColorStop(0.5, '#92e2ca')
    water.addColorStop(1, '#50bcb8')
    c.fillStyle = water
    c.fillRect(0, 800, 1600, 200)
    c.save()
    c.beginPath()
    c.rect(0, 800, 1600, 200)
    c.clip()
    c.lineWidth = 3
    c.strokeStyle = '#edfff483'
    for (let r = 0; r < 6; r++)
      for (let i = -1; i < 14; i++) {
        const cx = i * 136 + (r % 2) * 68,
          cy = 880 + r * 34
        c.fillStyle = '#51b4af'
        c.beginPath()
        c.arc(cx, cy, 68, Math.PI, Math.PI * 2)
        c.fill()
        for (let k = 0; k < 4; k++) {
          c.beginPath()
          c.arc(cx, cy, 66 - k * 14, Math.PI, Math.PI * 2)
          c.stroke()
        }
      }
    c.fillStyle = '#9ae8d1af'
    c.fillRect(0, 800, 1600, 200)
    c.restore()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 130px ' + font
    c.fillStyle = '#176463'
    c.shadowColor = '#cdfded'
    c.shadowOffsetY = 4
    ;[...'楚河汉界'].forEach((s, i) => c.fillText(s, [280, 510, 1090, 1320][i], 910))
    c.shadowOffsetY = 0
    for (let pass = 0; pass < 2; pass++) {
      c.save()
      if (!pass) c.translate(0, 4)
      c.strokeStyle = pass ? '#8b451e' : '#fff2bc'
      c.lineWidth = 5
      c.strokeRect(-22, -22, 1644, 1844)
      c.lineWidth = 7
      c.strokeRect(0, 0, 1600, 1800)
      c.lineWidth = 4.5
      for (let i = 1; i < 9; i++) line(c, 0, i * 200, 1600, i * 200)
      for (let i = 1; i < 8; i++) {
        line(c, i * 200, 0, i * 200, 800)
        line(c, i * 200, 1000, i * 200, 1800)
      }
      for (let i of [0, 1400]) {
        line(c, 600, i, 1000, 400 + i)
        line(c, 1000, i, 600, 400 + i)
      }
      for (let j of [2, 3, 6, 7])
        for (let i of j === 2 || j === 7 ? [1, 7] : [0, 2, 4, 6, 8]) {
          for (let dx of [-1, 1])
            for (let dy of [-1, 1]) {
              if (i + dx < 0 || i + dx > 8) continue
              const a = i * 200 + dx * 15,
                b = j * 200 + dy * 15
              line(c, a, b - 2 * dy, a, b + dy * 30)
              line(c, a, b, a + dx * 30, b)
            }
        }
      c.restore()
    }
    // brass inlays at the corners
    for (let i of [0, 1])
      for (let j of [0, 1]) {
        c.save()
        c.translate(i ? 1754 : -154, j ? 1954 : -154)
        c.scale(i ? -1 : 1, j ? -1 : 1)
        c.fillStyle = '#ad531d'
        c.shadowColor = '#763300'
        c.shadowBlur = 6
        c.shadowOffsetY = 4
        const p = new Path2D(
          'M0 0 H250 Q235 30 203 38 Q187 64 156 53 H98 Q94 95 54 98 V156 Q65 187 38 203 Q30 235 0 250Z',
        )
        c.fill(p)
        c.shadowBlur = 0
        c.shadowOffsetY = 0
        const gold = c.createLinearGradient(0, 0, 110, 125)
        ;['#ffbc40', '#fff4a1', '#ed9322', '#ffdf66', '#efa52d'].forEach((s, i) =>
          gold.addColorStop(i / 4, s),
        )
        c.fillStyle = gold
        c.fill(p)
        c.strokeStyle = '#ad561f'
        c.lineWidth = 5
        c.stroke(new Path2D('M12 200 V15 H200 M33 148 V33 H148 M50 50 H78 V66 L66 78 H50Z'))
        c.restore()
      }
  })
}
export function tokenArt(p, isRed) {
  return paint(512, 512, (c) => {
    const ink = isRed ? '#bf2014' : '#18324a'
    const g = c.createLinearGradient(0, 0, 210, 512)
    g.addColorStop(0, '#ffda8c')
    g.addColorStop(0.41, '#fffae4')
    g.addColorStop(1, '#ffdf9c')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = ink
    for (const [r, l] of [
      [244, 14],
      [208, 9],
      [194, 3],
    ]) {
      c.lineWidth = l
      c.beginPath()
      c.arc(256, 256, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 325px ' + font
    c.shadowColor = '#fff'
    c.shadowOffsetY = 6
    c.fillText(p, 256, 278, 345)
  })
}
