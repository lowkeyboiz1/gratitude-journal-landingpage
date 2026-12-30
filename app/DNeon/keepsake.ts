import {
  KEEPSAKE_THEME_BY_ID,
  SEAL_MOTIF_ID,
  type KeepsakeThemeId,
  type SealMotifId
} from './constants'

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const ch of Array.from(text.trim().replace(/\s+/g, ' '))) {
    if (ctx.measureText(line + ch).width > maxWidth) {
      const cut = line.lastIndexOf(' ') + 1 || line.length
      lines.push(line.slice(0, cut).trim())
      line = line.slice(cut)
    }
    line += ch
  }
  if (line.trim()) lines.push(line.trim())
  return lines
}

function drawDaisy(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, petalColor = '#fffef9') {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = petalColor
  for (let i = 0; i < 10; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 10)
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.72, radius * 0.27, radius * 0.55, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = '#f6b331'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(0, size * 0.34)
  ctx.bezierCurveTo(-size * 0.95, -size * 0.22, -size * 0.62, -size * 0.98, 0, -size * 0.42)
  ctx.bezierCurveTo(size * 0.62, -size * 0.98, size * 0.95, -size * 0.22, 0, size * 0.34)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawLeafSprig(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 26)
  ctx.quadraticCurveTo(3, 2, 0, -24)
  ctx.stroke()

  const leaves: [number, number, number, number, number][] = [
    [-11, -14, -0.55, 11, 5.5],
    [12, -4, 0.55, 11, 5.5],
    [-10, 8, -0.62, 10, 5]
  ]
  for (const [lx, ly, rot, rx, ry] of leaves) {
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

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number, fill: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = fill
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2
    const r = i % 2 === 0 ? outer : inner
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawSealEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  motif: SealMotifId,
  dark: boolean
) {
  // Embossed wax disk
  ctx.save()
  ctx.fillStyle = dark ? '#d49a38' : '#e6a536'
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = dark ? '#ffdf98' : '#fff5d8'
  ctx.lineWidth = Math.max(2, radius * 0.06)
  ctx.beginPath()
  ctx.arc(x, y, radius * 0.82, 0, Math.PI * 2)
  ctx.stroke()

  if (motif === SEAL_MOTIF_ID.STAR) {
    drawStar(ctx, x, y, radius * 0.56, radius * 0.25, '#fffdf5')
  } else if (motif === SEAL_MOTIF_ID.DAISY) {
    drawDaisy(ctx, x, y, radius * 0.52, '#fffdf5')
  } else {
    drawHeart(ctx, x, y + radius * 0.14, radius * 0.66, '#fffdf5')
  }
  ctx.restore()
}

function drawDotGrid(ctx: CanvasRenderingContext2D, width: number, height: number, dotColor: string, step = 34) {
  ctx.fillStyle = dotColor
  for (let y = 52; y < height - 48; y += step) {
    for (let x = 52; x < width - 48; x += step) {
      ctx.beginPath()
      ctx.arc(x, y, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export function paintJournalSpread(tile: HTMLCanvasElement, note: string, moodName: string) {
  const ctx = tile.getContext('2d')!
  tile.width = 768
  tile.height = 560

  const paper = ctx.createLinearGradient(0, 0, 768, 560)
  paper.addColorStop(0, '#fffcf5')
  paper.addColorStop(1, '#fff3dc')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 768, 560)

  // Soft spine shadow on left edge
  const spine = ctx.createLinearGradient(0, 0, 62, 0)
  spine.addColorStop(0, 'rgba(130, 82, 32, 0.16)')
  spine.addColorStop(1, 'rgba(130, 82, 32, 0)')
  ctx.fillStyle = spine
  ctx.fillRect(0, 0, 62, 560)

  // Delicate margin rule + notebook lines
  ctx.fillStyle = '#e7d5b8'
  for (let y = 216; y <= 436; y += 55) {
    ctx.fillRect(72, y, 634, 1.5)
  }

  // Header badge
  ctx.fillStyle = '#fbf0d8'
  ctx.beginPath()
  ctx.roundRect(72, 52, 224, 38, 19)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.font = '700 17px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('NHẬT KÍ HÔM NAY', 96, 77)

  ctx.fillStyle = '#f6e7c5'
  ctx.beginPath()
  ctx.roundRect(548, 52, 158, 38, 19)
  ctx.fill()
  ctx.fillStyle = '#6c3e0d'
  ctx.textAlign = 'center'
  ctx.fillText(moodName, 627, 77)

  // Numbered pill + title
  ctx.fillStyle = '#f7e0a8'
  ctx.beginPath()
  ctx.arc(92, 144, 20, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.font = '760 19px LandingGeist, system-ui, sans-serif'
  ctx.fillText('1', 92, 151)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#945315'
  ctx.font = 'italic 520 28px LandingLora, Georgia, serif'
  ctx.fillText('Điều mình biết ơn...', 128, 153)

  ctx.font = 'italic 500 34px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, note, 616)
  const size = lines.length > 3 ? 30 : 34
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = '#241810'
  lines.slice(0, 4).forEach((line, idx) => {
    ctx.fillText(line, 76, 205 + idx * 55, 624)
  })

  drawDaisy(ctx, 102, 496, 20)
  drawStar(ctx, 682, 496, 17, 8, '#f5aa29')
  ctx.fillStyle = '#856b53'
  ctx.font = '600 18px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 136, 503)
}

export function paintMemoryCard(
  tile: HTMLCanvasElement,
  quote: string,
  dateLabel: string,
  moodName: string,
  favorited = false
) {
  const ctx = tile.getContext('2d')!
  tile.width = 1024
  tile.height = 680

  const paper = ctx.createLinearGradient(0, 0, 0, 680)
  paper.addColorStop(0, '#fffdf8')
  paper.addColorStop(1, '#fff5e1')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1024, 680)

  drawDotGrid(ctx, 1024, 680, '#efe1ca', 34)

  ctx.strokeStyle = '#e5cba0'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(24, 24, 976, 632, 34)
  ctx.stroke()

  ctx.fillStyle = '#945315'
  ctx.font = '700 20px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('MẨU KÍ ỨC', 162, 92)

  ctx.fillStyle = '#241810'
  ctx.font = '680 30px LandingGeist, system-ui, sans-serif'
  ctx.fillText(dateLabel, 162, 134)

  ctx.fillStyle = '#fbf0d8'
  ctx.beginPath()
  ctx.roundRect(746, 72, 188, 48, 24)
  ctx.fill()
  ctx.strokeStyle = '#e5c795'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#6c3e0d'
  ctx.font = '650 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(moodName, 840, 104)

  ctx.fillStyle = '#ecdac0'
  ctx.fillRect(92, 166, 840, 2)

  ctx.fillStyle = '#fffefb'
  ctx.beginPath()
  ctx.roundRect(92, 206, 840, 316, 28)
  ctx.fill()
  ctx.strokeStyle = '#ebd9bc'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = '#f8e6bd'
  ctx.beginPath()
  ctx.arc(154, 276, 28, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.font = '750 26px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('1', 154, 285)

  if (favorited) {
    drawHeart(ctx, 882, 272, 24, '#e35b4f')
  }

  ctx.textAlign = 'left'
  ctx.font = 'italic 500 40px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, quote, 640)
  const size = lines.length > 3 ? 34 : 40
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = '#241810'
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 210, 284 + index * 58, 650)
  })

  drawDaisy(ctx, 126, 588, 22)
  drawLeafSprig(ctx, 174, 586, 0.72, '#8e9f76')

  ctx.fillStyle = '#7b634d'
  ctx.font = '600 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('Nhật kí biết ơn', 216, 596)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#8e5b24'
  ctx.font = 'italic 500 24px LandingLora, Georgia, serif'
  ctx.fillText('Gìn giữ từng khoảnh khắc · Grati Memo', 928, 596)
}

export function paintKeepsakeFront(
  tile: HTMLCanvasElement,
  message: string,
  moodName: string,
  themeId: KeepsakeThemeId,
  sealMotif: SealMotifId
) {
  const theme = KEEPSAKE_THEME_BY_ID[themeId]
  const ctx = tile.getContext('2d')!
  tile.width = 1280
  tile.height = 840

  const grad = ctx.createLinearGradient(0, 0, 0, 840)
  grad.addColorStop(0, theme.paperTop)
  grad.addColorStop(1, theme.paperBottom)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1280, 840)

  drawDotGrid(ctx, 1280, 840, theme.dotColor, 38)

  if (theme.dark) {
    const glow = ctx.createRadialGradient(640, 210, 30, 640, 210, 540)
    glow.addColorStop(0, 'rgba(255, 214, 118, 0.16)')
    glow.addColorStop(1, 'rgba(255, 214, 118, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 1280, 840)
  }

  ctx.strokeStyle = theme.border
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(28, 28, 1224, 784, 42)
  ctx.stroke()

  ctx.strokeStyle = theme.dark ? 'rgba(255, 216, 130, 0.24)' : 'rgba(229, 199, 151, 0.65)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(44, 44, 1192, 752, 32)
  ctx.stroke()

  ctx.fillStyle = theme.pillBg
  ctx.beginPath()
  ctx.roundRect(96, 86, 390, 52, 26)
  ctx.fill()
  ctx.fillStyle = theme.pillText
  ctx.font = '700 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('GIỎ CẢM TẠ · GRATI MEMO', 124, 120)

  ctx.fillStyle = theme.pillBg
  ctx.beginPath()
  ctx.roundRect(974, 86, 210, 52, 26)
  ctx.fill()
  ctx.fillStyle = theme.pillText
  ctx.textAlign = 'center'
  ctx.fillText(moodName, 1079, 120)

  ctx.textAlign = 'left'
  ctx.fillStyle = theme.accent
  ctx.font = 'italic 520 38px LandingLora, Georgia, serif'
  ctx.fillText('Điều mình biết ơn hôm nay,', 96, 232)

  ctx.fillStyle = theme.dark ? 'rgba(255, 224, 156, 0.16)' : 'rgba(186, 149, 100, 0.28)'
  for (let y = 328; y <= 580; y += 84) {
    ctx.fillRect(96, y, 1088, 2)
  }

  ctx.font = 'italic 500 54px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 1060)
  const fontSize = lines.length > 3 ? 44 : 52
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = theme.ink
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 96, 312 + index * 84, 1076)
  })

  drawDaisy(ctx, 134, 712, 30, theme.dark ? '#f7eed9' : '#fffef9')
  drawDaisy(ctx, 194, 730, 21, theme.dark ? '#f7eed9' : '#fffef9')
  drawSealEmblem(ctx, 640, 710, 42, sealMotif, theme.dark)

  const dateText = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'long',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date())
  ctx.textAlign = 'right'
  ctx.fillStyle = theme.muted
  ctx.font = '600 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(dateText, 1182, 725)
}

export function paintKeepsakeBack(tile: HTMLCanvasElement, themeId: KeepsakeThemeId, sealMotif: SealMotifId) {
  const theme = KEEPSAKE_THEME_BY_ID[themeId]
  const ctx = tile.getContext('2d')!
  tile.width = 1280
  tile.height = 840

  const grad = ctx.createLinearGradient(0, 0, 1280, 840)
  grad.addColorStop(0, theme.paperTop)
  grad.addColorStop(1, theme.paperBottom)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1280, 840)

  // Gingham corner ribbon echoing the gratitude basket cloth
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(310, 0)
  ctx.lineTo(0, 310)
  ctx.closePath()
  ctx.clip()
  const cell = 28
  for (let y = 0; y < 320; y += cell) {
    for (let x = 0; x < 320; x += cell) {
      const gx = (x / cell) % 2 === 0
      const gy = (y / cell) % 2 === 0
      ctx.fillStyle = theme.dark
        ? gx && gy
          ? '#c78c2e'
          : gx || gy
            ? '#70552c'
            : '#223654'
        : gx && gy
          ? '#f6ba3c'
          : gx || gy
            ? '#fce093'
            : '#fffdf7'
      ctx.fillRect(x, y, cell, cell)
    }
  }
  ctx.restore()

  ctx.strokeStyle = theme.border
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(28, 28, 1224, 784, 42)
  ctx.stroke()

  const halo = ctx.createRadialGradient(640, 326, 20, 640, 326, 240)
  halo.addColorStop(0, theme.dark ? 'rgba(255, 212, 112, 0.3)' : 'rgba(246, 179, 49, 0.28)')
  halo.addColorStop(1, 'rgba(246, 179, 49, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(360, 76, 560, 500)

  drawDaisy(ctx, 470, 332, 46, theme.dark ? '#f7eed9' : '#fffef9')
  drawDaisy(ctx, 810, 332, 46, theme.dark ? '#f7eed9' : '#fffef9')
  drawLeafSprig(ctx, 534, 396, 1.05, theme.dark ? '#93b699' : '#739867')
  drawLeafSprig(ctx, 746, 396, 1.05, theme.dark ? '#93b699' : '#739867')
  drawSealEmblem(ctx, 640, 326, 86, sealMotif, theme.dark)

  ctx.textAlign = 'center'
  ctx.fillStyle = theme.ink
  ctx.font = '760 56px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 640, 524)

  ctx.fillStyle = theme.accent
  ctx.font = 'italic 500 38px LandingLora, Georgia, serif'
  ctx.fillText('Gìn giữ từng khoảnh khắc biết ơn.', 640, 592)

  ctx.fillStyle = theme.muted
  ctx.font = '600 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('NHẬT KÍ CẢM TẠ & CẦU NGUYỆN', 640, 720)
}

export async function saveKeepsakeCard(
  message: string,
  moodName: string,
  themeId: KeepsakeThemeId,
  sealMotif: SealMotifId
) {
  await document.fonts.ready
  const theme = KEEPSAKE_THEME_BY_ID[themeId]
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1500
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 1500)
  bg.addColorStop(0, theme.paperTop)
  bg.addColorStop(1, theme.paperBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1200, 1500)

  const halo = ctx.createRadialGradient(600, 360, 40, 600, 360, 480)
  halo.addColorStop(0, theme.dark ? 'rgba(255, 212, 112, 0.22)' : 'rgba(255, 218, 124, 0.44)')
  halo.addColorStop(1, 'rgba(255, 218, 124, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 1200, 1500)

  ctx.fillStyle = theme.dark ? '#10203a' : '#fffdfa'
  ctx.shadowColor = theme.dark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(124, 78, 22, 0.14)'
  ctx.shadowBlur = 46
  ctx.shadowOffsetY = 18
  ctx.beginPath()
  ctx.roundRect(84, 92, 1032, 1316, 54)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(114, 122, 972, 1256, 38)
  ctx.clip()
  drawDotGrid(ctx, 1120, 1380, theme.dotColor, 38)
  ctx.restore()

  ctx.strokeStyle = theme.border
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(114, 122, 972, 1256, 38)
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(114, 122, 972, 34, [38, 38, 0, 0])
  ctx.clip()
  for (let x = 114; x < 1086; x += 28) {
    ctx.fillStyle = theme.dark
      ? Math.floor((x - 114) / 28) % 2 === 0
        ? '#c78c2e'
        : '#223654'
      : Math.floor((x - 114) / 28) % 2 === 0
        ? '#fbd67a'
        : '#fff7e2'
    ctx.fillRect(x, 122, 28, 34)
  }
  ctx.restore()

  drawDaisy(ctx, 456, 290, 44, theme.dark ? '#f7eed9' : '#fffef9')
  drawDaisy(ctx, 744, 290, 44, theme.dark ? '#f7eed9' : '#fffef9')
  drawSealEmblem(ctx, 600, 288, 76, sealMotif, theme.dark)

  ctx.textAlign = 'center'
  ctx.fillStyle = theme.accent
  ctx.font = '680 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`GIỎ CẢM TẠ · ${moodName.toUpperCase()}`, 600, 438)

  ctx.fillStyle = theme.dark ? 'rgba(255, 224, 156, 0.16)' : '#efe0c7'
  for (let y = 632; y <= 944; y += 98) {
    ctx.fillRect(190, y, 820, 2)
  }

  ctx.font = 'italic 500 54px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 790)
  const lineHeight = Math.min(98, 392 / Math.max(1, lines.length))
  const fontSize = Math.min(54, Math.floor(lineHeight * 0.62))
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = theme.ink
  lines.forEach((row, index) => {
    const y = 738 + (index - (lines.length - 1) / 2) * lineHeight
    ctx.fillText(row, 600, y, 810)
  })

  ctx.fillStyle = theme.muted
  ctx.font = '550 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(
    new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    600,
    1168
  )

  drawStar(ctx, 514, 1255, 16, 7.5, '#f5a928')
  ctx.fillStyle = theme.ink
  ctx.font = '760 40px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 616, 1269)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('Could not export keepsake image')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Grati Memo - The cam ta.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
