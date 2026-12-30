// Reuse the artwork for the live texture and the optional local download.
export function drawNote(tile: HTMLCanvasElement, message: string) {
  const ctx = tile.getContext('2d')!
  ctx.save()
  ctx.scale(tile.width / 1024, tile.height / 640)
  const paper = ctx.createLinearGradient(0, 0, 0, 640)
  paper.addColorStop(0, '#fffcf3')
  paper.addColorStop(1, '#fff1d4')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1024, 640)
  ctx.strokeStyle = '#d4aa62'
  ctx.lineWidth = 2
  ctx.strokeRect(21, 21, 982, 598)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#267165'
  ctx.font = '600 39px LandingGeist, sans-serif'
  ctx.fillText('Gửi mình ngày mai', 512, 106)

  // Fit Vietnamese text and long, unbroken words within the physical insert.
  let lines: string[] = []
  let size = 64
  const words = message.trim().split(/\s+/)
  do {
    lines = []
    ctx.font = 'italic ' + size + 'px LandingLora, Georgia, serif'
    let line = ''
    for (const word of words) {
      if (line && ctx.measureText(line + ' ' + word).width > 858) {
        lines.push(line)
        line = ''
      }
      if (line) line += ' '
      for (const ch of word) {
        if (ctx.measureText(line + ch).width > 858) {
          lines.push(line)
          line = ''
        }
        line += ch
      }
    }
    if (line) lines.push(line)
    if (lines.length * size * 1.29 <= 304 || size <= 32) break
    size -= 4
  } while (true)
  ctx.fillStyle = '#412c20'
  lines.forEach((row, i) => ctx.fillText(row, 512, 294 + (i - (lines.length - 1) / 2) * size * 1.29, 875))
  ctx.strokeStyle = '#d9b16c'
  ctx.beginPath()
  ctx.moveTo(342, 485)
  ctx.lineTo(472, 485)
  ctx.moveTo(552, 485)
  ctx.lineTo(682, 485)
  ctx.stroke()
  ctx.fillStyle = '#e69a36'
  ctx.beginPath()
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5 - Math.PI / 2,
      r = j % 2 ? 12 : 24
    ctx.lineTo(512 + Math.cos(a) * r, 485 + Math.sin(a) * r)
  }
  ctx.fill()
  ctx.fillStyle = '#796349'
  ctx.font = '600 28px LandingGeist, sans-serif'
  ctx.fillText('Grati Memo', 512, 566)
  ctx.restore()
}

export function saveNote(message: string) {
  const tile = document.createElement('canvas')
  tile.width = 2048
  tile.height = 1280
  drawNote(tile, message)
  tile.toBlob((blob) => {
    if (!blob) return
    const link = document.createElement('a')
    link.download = 'Grati Memo - Gửi mình ngày mai.png'
    link.href = URL.createObjectURL(blob)
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  })
}
