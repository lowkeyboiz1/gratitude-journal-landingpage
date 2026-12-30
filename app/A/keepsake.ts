// Render locally at print resolution, independent of the screen pixel ratio.
export async function saveStar(message: string) {
  await document.fonts.ready
  const tile = document.createElement('canvas')
  tile.width = 1200
  tile.height = 1500
  const c = tile.getContext('2d')!
  const sky = c.createRadialGradient(572, 433, 50, 589, 624, 980)
  sky.addColorStop(0, '#434884')
  sky.addColorStop(0.52, '#212b58')
  sky.addColorStop(1, '#0b1127')
  c.fillStyle = sky
  c.fillRect(0, 0, 1200, 1500)
  const gold = '#ffdb95'
  c.strokeStyle = '#ffe1a165'
  c.lineWidth = 2
  c.beginPath()
  c.roundRect(49, 49, 1102, 1402, 52)
  c.stroke()
  for (let i = 1; i <= 480; i++) {
    const x = 600 + 541 * Math.sin(i * 8.12),
      y = 750 + 678 * Math.cos(i * 1.64)
    if (y > 501 && y < 1190) continue
    c.fillStyle = i % 3 ? '#f0effa7d' : '#ffdd97'
    c.beginPath()
    c.arc(x, y, 0.8 + ((i * 137) % 21) * 0.088, 0, Math.PI * 2)
    c.fill()
  }
  c.save()
  c.shadowColor = '#ffca59ae'
  c.shadowBlur = 62
  c.fillStyle = gold
  c.beginPath()
  c.moveTo(613, 191)
  c.bezierCurveTo(366, 217, 485, 572, 715, 386)
  c.bezierCurveTo(564, 418, 508, 270, 613, 191)
  c.fill()
  for (const [x, y, r] of [
    [662, 286, 53],
    [769, 193, 17],
    [411, 363, 17],
    [485, 159, 15]
  ]) {
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * 0.2 - 0.45) * Math.PI
      const d = i % 2 ? r * 0.5 : r
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
    }
    c.fill()
  }
  c.restore()
  c.textAlign = 'center'
  c.fillStyle = gold
  c.font = '550 31px LandingGeist,sans-serif'
  c.fillText('ĐIỀU MÌNH BIẾT ƠN', 600, 566)
  const lines: string[] = []
  const letters = Array.from(message.trim().replace(/\s+/g, ' '))
  c.font = 'italic 65px LandingLora,serif'
  let line = ''
  for (const ch of letters) {
    if (c.measureText(line + ch).width > 920) {
      const split = line.lastIndexOf(' ') + 1 || line.length
      lines.push(line.slice(0, split).trim())
      line = line.slice(split)
    }
    line += ch
  }
  if (line.trim()) lines.push(line.trim())
  c.fillStyle = '#fff9ef'
  const height = Math.min(100, 498 / lines.length)
  c.font = 'italic ' + Math.min(65, height * 0.79) + 'px LandingLora,serif'
  lines.forEach((s, i) => c.fillText(s, 600, 863 + (i - (lines.length - 1) / 2) * height, 946))
  c.fillStyle = gold
  c.font = '500 31px LandingGeist,sans-serif'
  c.fillText(
    new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    600,
    1220
  )
  c.fillStyle = '#fff9ef'
  c.font = '700 47px LandingGeist,sans-serif'
  c.fillText('Grati Memo', 600, 1365)
  tile.toBlob((blob) => {
    if (!blob) return
    const a = document.createElement('a')
    a.download = 'Grati Memo - Điều mình biết ơn.png'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
