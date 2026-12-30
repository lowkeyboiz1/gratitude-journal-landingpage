import {
  CARD_PAPER_TONE,
  SEAL_THEMES,
  SEAL_THEME_ID,
  type CardPaperTone,
  type SealThemeId
} from './storyConstants'

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const ch of Array.from(text.trim().replace(/\s+/g, ' '))) {
    if (ctx.measureText(current + ch).width > maxWidth) {
      const cut = current.lastIndexOf(' ') + 1 || current.length
      lines.push(current.slice(0, cut).trim())
      current = current.slice(cut)
    }
    current += ch
  }
  if (current.trim()) lines.push(current.trim())
  return lines
}

function drawDaisyEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, dark = false) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = dark ? '#fff7e5' : '#fffef9'
  ctx.strokeStyle = dark ? 'rgba(255, 224, 154, 0.35)' : '#ead9be'
  ctx.lineWidth = Math.max(1, radius * 0.05)
  for (let i = 0; i < 10; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 10)
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.68, radius * 0.25, radius * 0.52, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = '#f5ae2e'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawStarEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number, fill: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = fill
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const r = i % 2 === 0 ? outer : inner
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawCloudEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(-size * 0.36, size * 0.1, size * 0.32, 0, Math.PI * 2)
  ctx.arc(0, -size * 0.08, size * 0.42, 0, Math.PI * 2)
  ctx.arc(size * 0.38, size * 0.12, size * 0.3, 0, Math.PI * 2)
  ctx.roundRect(-size * 0.46, size * 0.04, size * 0.92, size * 0.36, size * 0.18)
  ctx.fill()
  ctx.restore()
}

function drawLeafSprig(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, stroke: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = stroke
  ctx.fillStyle = stroke
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 26)
  ctx.quadraticCurveTo(2, 0, -2, -26)
  ctx.stroke()
  for (const [lx, ly, rot, rx, ry] of [
    [-12, 4, -0.65, 6, 12],
    [12, -6, 0.65, 6, 12],
    [-8, -18, -0.45, 5, 10]
  ]) {
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function drawGinghamStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cell: number,
  c1: string,
  c2: string,
  c3 = '#fffdf8'
) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  for (let gx = x; gx < x + w; gx += cell) {
    for (let gy = y; gy < y + h; gy += cell) {
      const ix = Math.floor((gx - x) / cell) % 2 === 0
      const iy = Math.floor((gy - y) / cell) % 2 === 0
      ctx.fillStyle = ix && iy ? c1 : ix || iy ? c2 : c3
      ctx.fillRect(gx, gy, cell, cell)
    }
  }
  ctx.restore()
}

function getSealTheme(sealId: SealThemeId) {
  return SEAL_THEMES.find((item) => item.id === sealId) ?? SEAL_THEMES[0]
}

function formatTodayVi(): string {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'long',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date())
}

export function paintStationeryCard(tile: HTMLCanvasElement, message: string, moodLabel: string) {
  const ctx = tile.getContext('2d')
  if (!ctx) return
  tile.width = 960
  tile.height = 1140

  const paper = ctx.createLinearGradient(0, 0, 0, 1140)
  paper.addColorStop(0, '#fffefb')
  paper.addColorStop(1, '#fff5e2')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 960, 1140)

  ctx.fillStyle = 'rgba(209, 185, 149, 0.28)'
  for (let py = 64; py < 1090; py += 42) {
    for (let px = 64; px < 910; px += 42) {
      ctx.beginPath()
      ctx.arc(px, py, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.strokeStyle = '#ead8bc'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(38, 38, 884, 1064, 44)
  ctx.stroke()

  ctx.fillStyle = '#fbf0d9'
  ctx.beginPath()
  ctx.roundRect(96, 152, 316, 52, 26)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.font = '680 23px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('GHI CHÉP HÔM NAY', 124, 186)

  ctx.fillStyle = '#fff3cf'
  ctx.strokeStyle = '#e5be74'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(654, 152, 210, 52, 26)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#5e390c'
  ctx.textAlign = 'center'
  ctx.font = '660 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(moodLabel, 759, 186)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#241810'
  ctx.font = '720 44px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Điều mình biết ơn', 96, 294)

  ctx.fillStyle = '#8c725a'
  ctx.font = '500 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(formatTodayVi(), 96, 336)

  ctx.fillStyle = '#fffdfa'
  ctx.strokeStyle = '#ebd9bc'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(90, 392, 780, 444, 34)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#f8e6bd'
  ctx.beginPath()
  ctx.arc(156, 466, 28, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#8a5212'
  ctx.textAlign = 'center'
  ctx.font = '740 28px LandingGeist, system-ui, sans-serif'
  ctx.fillText('1', 156, 476)

  ctx.fillStyle = '#efe1ca'
  for (let ry = 532; ry <= 752; ry += 74) {
    ctx.fillRect(210, ry, 610, 2)
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = '#241810'
  ctx.font = 'italic 500 44px LandingLora, Georgia, serif'
  const lines = wrapText(ctx, message, 595)
  const size = lines.length > 3 ? 37 : 44
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  lines.slice(0, 4).forEach((line, idx) => {
    ctx.fillText(line, 212, 514 + idx * 74, 600)
  })

  ctx.fillStyle = '#e7d5b8'
  ctx.fillRect(96, 926, 768, 2)

  ctx.fillStyle = '#7b634e'
  ctx.font = '600 25px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 96, 992)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#9b6c39'
  ctx.font = 'italic 500 26px LandingLora, Georgia, serif'
  ctx.fillText('Gìn giữ từng khoảnh khắc', 864, 992)
}

export function paintMemorySlip(
  tile: HTMLCanvasElement,
  quote: string,
  dateLabel: string,
  moodLabel: string
) {
  const ctx = tile.getContext('2d')
  if (!ctx) return
  tile.width = 960
  tile.height = 600

  const bg = ctx.createLinearGradient(0, 0, 0, 600)
  bg.addColorStop(0, '#fffefb')
  bg.addColorStop(1, '#fff4df')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 960, 600)

  ctx.strokeStyle = '#e7d1ae'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(24, 24, 912, 552, 30)
  ctx.stroke()

  ctx.fillStyle = '#fbf0d9'
  ctx.beginPath()
  ctx.roundRect(66, 60, 320, 46, 23)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.font = '680 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`MẨU KÍ ỨC · ${dateLabel.toUpperCase()}`, 90, 91)

  ctx.fillStyle = '#f6ecd8'
  ctx.beginPath()
  ctx.roundRect(722, 60, 174, 46, 23)
  ctx.fill()
  ctx.fillStyle = '#5e390c'
  ctx.textAlign = 'center'
  ctx.fillText(moodLabel, 809, 91)

  ctx.fillStyle = '#ecdec6'
  for (let y = 248; y <= 416; y += 84) {
    ctx.fillRect(68, y, 824, 2)
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = '#241810'
  ctx.font = 'italic 500 46px LandingLora, Georgia, serif'
  const lines = wrapText(ctx, `“${quote}”`, 810)
  const fontSize = lines.length > 3 ? 38 : 45
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, 68, 228 + i * 84, 820)
  })

  drawLeafSprig(ctx, 96, 514, 0.85, '#c89b5a')
  ctx.textAlign = 'right'
  ctx.fillStyle = '#866b52'
  ctx.font = '620 23px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Nhật kí biết ơn · Grati Memo', 892, 524)
}

export function paintKeepsakeFront(
  tile: HTMLCanvasElement,
  message: string,
  moodLabel: string,
  sealId: SealThemeId,
  paperTone: CardPaperTone
) {
  const ctx = tile.getContext('2d')
  if (!ctx) return
  const theme = getSealTheme(sealId)
  const isNight = paperTone === CARD_PAPER_TONE.NIGHT
  tile.width = 1280
  tile.height = 880

  const paper = ctx.createLinearGradient(0, 0, 1280, 880)
  if (isNight) {
    paper.addColorStop(0, '#0c182e')
    paper.addColorStop(0.6, '#132445')
    paper.addColorStop(1, '#1a2f57')
  } else {
    paper.addColorStop(0, '#fffefb')
    paper.addColorStop(1, '#fff3dc')
  }
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1280, 880)

  if (isNight) {
    const aura = ctx.createRadialGradient(920, 210, 20, 920, 210, 440)
    aura.addColorStop(0, 'rgba(255, 212, 112, 0.16)')
    aura.addColorStop(1, 'rgba(255, 212, 112, 0)')
    ctx.fillStyle = aura
    ctx.fillRect(0, 0, 1280, 880)

    for (let i = 0; i < 42; i++) {
      const sx = 96 + ((i * 211) % 1120)
      const sy = 64 + ((i * 137) % 750)
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 223, 138, 0.55)' : 'rgba(230, 240, 255, 0.32)'
      ctx.beginPath()
      ctx.arc(sx, sy, 1.4 + (i % 3) * 0.9, 0, Math.PI * 2)
      ctx.fill()
    }
    drawGinghamStrip(ctx, 0, 0, 44, 880, 22, '#e6b24a', '#594a36', '#162849')
  } else {
    drawGinghamStrip(ctx, 0, 0, 44, 880, 22, theme.accentHex, theme.softHex)
  }

  ctx.strokeStyle = isNight ? 'rgba(255, 218, 135, 0.42)' : '#e7d2b0'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(72, 36, 1172, 808, 36)
  ctx.stroke()

  ctx.strokeStyle = isNight ? 'rgba(255, 218, 135, 0.2)' : '#f2e3c9'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(88, 52, 1140, 776, 26)
  ctx.stroke()

  ctx.fillStyle = isNight ? 'rgba(255, 215, 116, 0.14)' : theme.softHex
  ctx.beginPath()
  ctx.roundRect(132, 98, 386, 52, 26)
  ctx.fill()
  ctx.fillStyle = isNight ? '#ffd774' : theme.inkHex
  ctx.font = '680 24px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('GIỎ CẢM TẠ · GRATI MEMO', 160, 132)

  ctx.fillStyle = isNight ? 'rgba(255, 255, 255, 0.1)' : '#fbf0dc'
  ctx.beginPath()
  ctx.roundRect(962, 98, 214, 52, 26)
  ctx.fill()
  ctx.fillStyle = isNight ? '#fff7e4' : '#4a2d0d'
  ctx.textAlign = 'center'
  ctx.fillText(moodLabel, 1069, 132)

  ctx.textAlign = 'left'
  ctx.fillStyle = isNight ? '#ffd980' : theme.inkHex
  ctx.font = 'italic 520 42px LandingLora, Georgia, serif'
  ctx.fillText('Một điều mình biết ơn hôm nay,', 132, 244)

  ctx.fillStyle = isNight ? 'rgba(255, 232, 178, 0.2)' : '#ecddc3'
  for (let y = 344; y <= 584; y += 80) {
    ctx.fillRect(132, y, 1030, 2)
  }

  ctx.fillStyle = isNight ? '#fffaf0' : '#241810'
  ctx.font = 'italic 500 54px LandingLora, Georgia, serif'
  const lines = wrapText(ctx, message, 1010)
  const size = lines.length > 3 ? 44 : 52
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  lines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(line, 132, 326 + i * 80, 1020)
  })

  if (sealId === SEAL_THEME_ID.DAISY) drawDaisyEmblem(ctx, 180, 728, 42, isNight)
  else if (sealId === SEAL_THEME_ID.STAR) drawStarEmblem(ctx, 180, 728, 44, 21, isNight ? '#ffd468' : theme.accentHex)
  else drawCloudEmblem(ctx, 184, 728, 48, isNight ? '#9ed2e6' : '#90bdcc')

  ctx.fillStyle = isNight ? '#d0dced' : '#6f5946'
  ctx.font = '560 27px LandingGeist, system-ui, sans-serif'
  ctx.fillText(formatTodayVi(), 252, 738)

  ctx.textAlign = 'right'
  ctx.fillStyle = isNight ? '#fff8ea' : '#241810'
  ctx.font = '740 32px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 1020, 738)
}

export function paintKeepsakeBack(tile: HTMLCanvasElement, sealId: SealThemeId, paperTone: CardPaperTone) {
  const ctx = tile.getContext('2d')
  if (!ctx) return
  const theme = getSealTheme(sealId)
  const isNight = paperTone === CARD_PAPER_TONE.NIGHT
  tile.width = 1280
  tile.height = 880

  const bg = ctx.createLinearGradient(0, 0, 1280, 880)
  if (isNight) {
    bg.addColorStop(0, '#0a152a')
    bg.addColorStop(1, '#182d52')
  } else if (sealId === SEAL_THEME_ID.CLOUD) {
    bg.addColorStop(0, '#f4f9fc')
    bg.addColorStop(1, '#fff8ea')
  } else {
    bg.addColorStop(0, '#fff9eb')
    bg.addColorStop(1, '#fdebc6')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1280, 880)

  if (isNight) {
    drawGinghamStrip(ctx, 0, 0, 1280, 32, 24, '#e6b24a', '#594a36', '#162849')
    drawGinghamStrip(ctx, 0, 848, 1280, 32, 24, '#e6b24a', '#594a36', '#162849')
  } else {
    drawGinghamStrip(ctx, 0, 0, 1280, 32, 24, theme.accentHex, theme.softHex)
    drawGinghamStrip(ctx, 0, 848, 1280, 32, 24, theme.accentHex, theme.softHex)
  }

  const glow = ctx.createRadialGradient(640, 390, 30, 640, 390, 380)
  glow.addColorStop(0, isNight ? 'rgba(255, 214, 114, 0.24)' : 'rgba(255, 224, 134, 0.48)')
  glow.addColorStop(1, 'rgba(255, 224, 134, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1280, 880)

  ctx.strokeStyle = isNight ? 'rgba(255, 216, 130, 0.45)' : '#dfbe89'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(56, 62, 1168, 756, 40)
  ctx.stroke()

  ctx.fillStyle = isNight ? 'rgba(255, 250, 236, 0.08)' : '#fffdfa'
  ctx.strokeStyle = isNight ? '#ffd573' : theme.accentHex
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(640, 356, 138, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.setLineDash([7, 9])
  ctx.strokeStyle = isNight ? 'rgba(255, 218, 135, 0.42)' : '#e5c690'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(640, 356, 120, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  if (sealId === SEAL_THEME_ID.DAISY) {
    drawDaisyEmblem(ctx, 640, 356, 78, isNight)
    drawStarEmblem(ctx, 434, 356, 26, 12, '#f5ae2e')
    drawStarEmblem(ctx, 846, 356, 26, 12, '#f5ae2e')
  } else if (sealId === SEAL_THEME_ID.STAR) {
    drawStarEmblem(ctx, 640, 356, 86, 40, '#f4a825')
    drawDaisyEmblem(ctx, 434, 356, 34, isNight)
    drawDaisyEmblem(ctx, 846, 356, 34, isNight)
  } else {
    drawCloudEmblem(ctx, 640, 356, 90, isNight ? '#a3d6e8' : '#8ec0d1')
    drawStarEmblem(ctx, 640, 336, 24, 11, '#f5ae2e')
    drawDaisyEmblem(ctx, 434, 356, 32, isNight)
    drawDaisyEmblem(ctx, 846, 356, 32, isNight)
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = isNight ? '#fff8ec' : '#241810'
  ctx.font = '760 54px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 640, 586)

  ctx.fillStyle = isNight ? '#ffd774' : theme.inkHex
  ctx.font = 'italic 500 38px LandingLora, Georgia, serif'
  ctx.fillText('Gom từng điều nhỏ, đầy giỏ bình an.', 640, 648)

  ctx.fillStyle = isNight ? '#c2d3eb' : '#8b6f55'
  ctx.font = '620 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`DẤU KỶ NIỆM · ${theme.label.toUpperCase()}`, 640, 724)
}

export async function saveKeepsakeCard(
  message: string,
  moodLabel: string,
  sealId: SealThemeId,
  paperTone: CardPaperTone
) {
  await document.fonts.ready
  const front = document.createElement('canvas')
  const back = document.createElement('canvas')
  const sheet = document.createElement('canvas')
  paintKeepsakeFront(front, message, moodLabel, sealId, paperTone)
  paintKeepsakeBack(back, sealId, paperTone)

  sheet.width = 1280
  sheet.height = 1760
  const ctx = sheet.getContext('2d')
  if (!ctx) throw new Error('Could not acquire 2D context')
  ctx.drawImage(back, 0, 0)
  ctx.drawImage(front, 0, 880)

  const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not encode PNG keepsake')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Grati Memo - The cam ta.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
