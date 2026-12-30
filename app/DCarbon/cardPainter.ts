import {
  CARD_SEAL_KIND,
  CARD_THEME_ID,
  type CardSealKind,
  type CardThemeId
} from '@landingpage/app/DCarbon/constants'

interface ThemePalette {
  readonly bgTop: string
  readonly bgBottom: string
  readonly backMid: string
  readonly borderOuter: string
  readonly borderInner: string
  readonly ribbonA: string
  readonly ribbonB: string
  readonly pillBg: string
  readonly pillBorder: string
  readonly pillText: string
  readonly eyebrowText: string
  readonly bodyInk: string
  readonly mutedInk: string
  readonly ruleLine: string
  readonly haloRgba: string
}

const CARD_PALETTES: Record<CardThemeId, ThemePalette> = {
  [CARD_THEME_ID.PAPER_INK]: {
    bgTop: '#fffefb',
    bgBottom: '#fdf1da',
    backMid: '#fae8c6',
    borderOuter: '#e3c697',
    borderInner: '#f1e1c6',
    ribbonA: '#fbe09a',
    ribbonB: '#fff8e7',
    pillBg: '#fbf0d8',
    pillBorder: '#e5c686',
    pillText: '#7a4710',
    eyebrowText: '#9a5b13',
    bodyInk: '#241810',
    mutedInk: '#76604e',
    ruleLine: '#eadac0',
    haloRgba: 'rgba(255, 220, 130, 0.5)'
  },
  [CARD_THEME_ID.WHITE_GARDEN]: {
    bgTop: '#fbfdf8',
    bgBottom: '#edf4e6',
    backMid: '#e3efe0',
    borderOuter: '#bdd1b3',
    borderInner: '#d8e6d0',
    ribbonA: '#cfe3c4',
    ribbonB: '#f5faf1',
    pillBg: '#e8f2e2',
    pillBorder: '#b7cfa9',
    pillText: '#2f5938',
    eyebrowText: '#3b6b45',
    bodyInk: '#1b2c20',
    mutedInk: '#586e5c',
    ruleLine: '#d4e2cd',
    haloRgba: 'rgba(195, 230, 180, 0.52)'
  },
  [CARD_THEME_ID.NIGHT_STAR]: {
    bgTop: '#101c36',
    bgBottom: '#1a2d54',
    backMid: '#152547',
    borderOuter: '#5b72a3',
    borderInner: '#314775',
    ribbonA: '#283e6e',
    ribbonB: '#1b2d54',
    pillBg: '#1e325c',
    pillBorder: '#6982b8',
    pillText: '#ffe08c',
    eyebrowText: '#ffd778',
    bodyInk: '#fff9ed',
    mutedInk: '#b9c6e2',
    ruleLine: '#2c4270',
    haloRgba: 'rgba(255, 214, 112, 0.28)'
  }
}

function wrapTextLines(ctx: CanvasRenderingContext2D, rawText: string, maxWidth: number): string[] {
  const lines: string[] = []
  let current = ''
  const normalized = rawText.trim().replace(/\s+/g, ' ')
  for (const ch of Array.from(normalized)) {
    if (ctx.measureText(current + ch).width > maxWidth) {
      const spaceCut = current.lastIndexOf(' ') + 1 || current.length
      lines.push(current.slice(0, spaceCut).trim())
      current = current.slice(spaceCut)
    }
    current += ch
  }
  if (current.trim()) lines.push(current.trim())
  return lines
}

function drawStarEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  fill: string
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = fill
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2
    const r = i % 2 === 0 ? outerR : innerR
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawCloverEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#4a8556'
  ctx.lineWidth = Math.max(2, radius * 0.11)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, radius * 0.2)
  ctx.quadraticCurveTo(radius * 0.16, radius * 0.85, -radius * 0.08, radius * 1.18)
  ctx.stroke()

  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4)
    ctx.fillStyle = i % 2 === 0 ? '#5aa068' : '#4e915c'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-radius * 0.44, -radius * 0.36, -radius * 0.48, -radius * 0.96, 0, -radius * 0.76)
    ctx.bezierCurveTo(radius * 0.48, -radius * 0.96, radius * 0.44, -radius * 0.36, 0, 0)
    ctx.fill()
    ctx.restore()
  }

  ctx.fillStyle = '#e5f4d7'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawDaisyEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save()
  ctx.translate(x, y)
  for (let i = 0; i < 10; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 10)
    ctx.fillStyle = '#fffef9'
    ctx.strokeStyle = '#e6d4b7'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.64, radius * 0.24, radius * 0.48, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = '#f5ad2b'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawSealBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  seal: CardSealKind,
  isNight: boolean
) {
  ctx.save()
  const bgMap: Record<CardSealKind, { ring: string; fill: string }> = {
    [CARD_SEAL_KIND.STAR]: {
      ring: isNight ? '#ffd26a' : '#e8b04b',
      fill: isNight ? '#213663' : '#fff4d4'
    },
    [CARD_SEAL_KIND.CLOVER]: {
      ring: isNight ? '#7dc48b' : '#78b083',
      fill: isNight ? '#1c3834' : '#edf8ee'
    },
    [CARD_SEAL_KIND.DAISY]: {
      ring: isNight ? '#f0c775' : '#e2b66d',
      fill: isNight ? '#25385e' : '#fff8e7'
    }
  }
  const style = bgMap[seal]

  ctx.fillStyle = style.fill
  ctx.strokeStyle = style.ring
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  if (seal === CARD_SEAL_KIND.STAR) {
    drawStarEmblem(ctx, x, y, radius * 0.56, radius * 0.26, '#f6ad2b')
  } else if (seal === CARD_SEAL_KIND.CLOVER) {
    drawCloverEmblem(ctx, x, y - radius * 0.06, radius * 0.54)
  } else {
    drawDaisyEmblem(ctx, x, y, radius * 0.58)
  }
  ctx.restore()
}

function drawMiniBasketIllustration(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  haloRgba: string
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(scale, scale)

  const aura = ctx.createRadialGradient(0, -10, 12, 0, -10, 185)
  aura.addColorStop(0, haloRgba)
  aura.addColorStop(1, 'rgba(255, 221, 132, 0)')
  ctx.fillStyle = aura
  ctx.beginPath()
  ctx.arc(0, -10, 185, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#b96f2d'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(0, 12, 108, Math.PI, 0)
  ctx.stroke()
  ctx.strokeStyle = '#e5a35a'
  ctx.lineWidth = 6
  ctx.setLineDash([12, 10])
  ctx.beginPath()
  ctx.arc(0, 12, 108, Math.PI, 0)
  ctx.stroke()
  ctx.setLineDash([])

  drawDaisyEmblem(ctx, -74, -4, 24)
  drawDaisyEmblem(ctx, 76, -2, 24)
  drawCloverEmblem(ctx, -40, -14, 22)
  drawCloverEmblem(ctx, 44, -14, 22)
  drawStarEmblem(ctx, -38, -28, 34, 16, '#f6b73c')
  drawStarEmblem(ctx, 40, -26, 32, 15, '#f6b73c')
  drawStarEmblem(ctx, 0, -46, 48, 22, '#f5a623')

  const bowlGrad = ctx.createLinearGradient(0, 6, 0, 118)
  bowlGrad.addColorStop(0, '#e19a52')
  bowlGrad.addColorStop(1, '#9d5922')
  ctx.fillStyle = bowlGrad
  ctx.beginPath()
  ctx.moveTo(-118, 12)
  ctx.quadraticCurveTo(-104, 114, -52, 118)
  ctx.lineTo(52, 118)
  ctx.quadraticCurveTo(104, 114, 118, 12)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = 'rgba(110, 56, 16, 0.36)'
  ctx.lineWidth = 3
  for (let y = 34; y <= 98; y += 21) {
    const shrink = (y - 12) * 0.38
    ctx.beginPath()
    ctx.moveTo(-112 + shrink, y)
    ctx.lineTo(112 - shrink, y)
    ctx.stroke()
  }

  ctx.fillStyle = '#fff9ea'
  ctx.strokeStyle = '#e7c37a'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-74, 10)
  ctx.lineTo(74, 10)
  ctx.quadraticCurveTo(56, 68, 0, 76)
  ctx.quadraticCurveTo(-56, 68, -74, 10)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#e5a35c'
  ctx.strokeStyle = '#9e5a23'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(-124, 2, 248, 22, 11)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

export function paintMemorySlipSurface(
  canvas: HTMLCanvasElement,
  quote: string,
  dateBadge: string,
  moodBadge: string,
  liked: boolean
) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 1024
  canvas.height = 680

  const paper = ctx.createLinearGradient(0, 0, 0, 680)
  paper.addColorStop(0, '#fffefb')
  paper.addColorStop(1, '#fbf1dc')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1024, 680)

  ctx.strokeStyle = liked ? '#df9c32' : '#e6cda6'
  ctx.lineWidth = liked ? 4 : 3
  ctx.beginPath()
  ctx.roundRect(26, 26, 972, 628, 34)
  ctx.stroke()

  ctx.strokeStyle = '#f2e2c7'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(42, 42, 940, 596, 24)
  ctx.stroke()

  ctx.fillStyle = '#eadbc3'
  for (let y = 268; y <= 472; y += 68) {
    ctx.fillRect(92, y, 840, 1.5)
  }

  ctx.fillStyle = '#faefd8'
  ctx.beginPath()
  ctx.roundRect(136, 76, 372, 46, 23)
  ctx.fill()
  ctx.fillStyle = '#8e571d'
  ctx.font = '660 21px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`GIỎ KÝ ỨC · ${dateBadge.toUpperCase()}`, 162, 106)

  ctx.fillStyle = liked ? '#ffeec7' : '#fff6df'
  ctx.strokeStyle = '#e8c785'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(722, 76, 210, 46, 23)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#5c3809'
  ctx.textAlign = 'center'
  ctx.fillText(liked ? `♥ ${moodBadge}` : moodBadge, 827, 106)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#9a5b13'
  ctx.font = 'italic 520 33px LandingLora, Georgia, serif'
  ctx.fillText('Mẩu kí ức rút từ chiếc giỏ nhỏ,', 92, 192)

  ctx.font = 'italic 500 43px LandingLora, Georgia, serif'
  const lines = wrapTextLines(ctx, quote, 824)
  const fontSize = lines.length > 3 ? 37 : 43
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = '#241810'
  lines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(line, 92, 252 + i * 68, 830)
  })

  drawCloverEmblem(ctx, 126, 566, 22)
  drawDaisyEmblem(ctx, 174, 574, 20)
  drawStarEmblem(ctx, 512, 568, 22, 10, '#f4a825')

  ctx.textAlign = 'right'
  ctx.fillStyle = '#735f4f'
  ctx.font = '640 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 930, 576)
}

export function paintKeepsakeFrontSurface(
  canvas: HTMLCanvasElement,
  message: string,
  moodName: string,
  seal: CardSealKind,
  themeId: CardThemeId = CARD_THEME_ID.PAPER_INK
) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 1088
  canvas.height = 736
  const palette = CARD_PALETTES[themeId]
  const isNight = themeId === CARD_THEME_ID.NIGHT_STAR

  const bg = ctx.createLinearGradient(0, 0, 0, 736)
  bg.addColorStop(0, palette.bgTop)
  bg.addColorStop(1, palette.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1088, 736)

  if (isNight) {
    for (let i = 0; i < 22; i++) {
      const sx = 72 + ((i * 173) % 940)
      const sy = 78 + ((i * 97) % 580)
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 138, 0.34)' : 'rgba(255, 255, 255, 0.16)'
      ctx.beginPath()
      ctx.arc(sx, sy, i % 3 === 0 ? 2.6 : 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(28, 28, 1032, 680, 38)
  ctx.clip()
  for (let x = 28; x < 1060; x += 26) {
    ctx.fillStyle = Math.floor((x - 28) / 26) % 2 === 0 ? palette.ribbonA : palette.ribbonB
    ctx.fillRect(x, 28, 26, 26)
  }
  ctx.restore()

  ctx.strokeStyle = palette.borderOuter
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.roundRect(28, 28, 1032, 680, 38)
  ctx.stroke()

  ctx.strokeStyle = palette.borderInner
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(44, 62, 1000, 630, 26)
  ctx.stroke()

  ctx.fillStyle = palette.pillBg
  ctx.strokeStyle = palette.pillBorder
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.roundRect(86, 94, 344, 46, 23)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = palette.pillText
  ctx.font = '680 21px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('GIỎ CẢM TẠ · HÔM NAY', 112, 124)

  ctx.fillStyle = palette.pillBg
  ctx.strokeStyle = palette.pillBorder
  ctx.beginPath()
  ctx.roundRect(448, 94, 188, 46, 23)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = palette.pillText
  ctx.textAlign = 'center'
  ctx.fillText(moodName, 542, 124)

  drawSealBadge(ctx, 944, 134, 52, seal, isNight)

  ctx.fillStyle = palette.ruleLine
  for (let y = 294; y <= 504; y += 70) {
    ctx.fillRect(88, y, 896, 1.6)
  }

  ctx.textAlign = 'left'
  ctx.fillStyle = palette.eyebrowText
  ctx.font = 'italic 520 34px LandingLora, Georgia, serif'
  ctx.fillText('Điều nhỏ mình giữ vào giỏ hôm nay,', 88, 214)

  ctx.font = 'italic 500 45px LandingLora, Georgia, serif'
  const lines = wrapTextLines(ctx, message, 876)
  const fontSize = lines.length > 3 ? 38 : 45
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = palette.bodyInk
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 88, 276 + index * 70, 886)
  })

  const dateText = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'long',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date())

  ctx.fillStyle = palette.mutedInk
  ctx.font = '540 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(dateText, 88, 624)

  drawStarEmblem(ctx, 796, 616, 15, 7, '#f4a724')
  ctx.fillStyle = palette.bodyInk
  ctx.font = '740 28px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText('Grati Memo', 984, 625)
}

export function paintKeepsakeBackSurface(
  canvas: HTMLCanvasElement,
  moodName: string,
  seal: CardSealKind,
  themeId: CardThemeId = CARD_THEME_ID.PAPER_INK
) {
  const ctx = canvas.getContext('2d')!
  canvas.width = 1088
  canvas.height = 736
  const palette = CARD_PALETTES[themeId]
  const isNight = themeId === CARD_THEME_ID.NIGHT_STAR

  const bg = ctx.createLinearGradient(0, 0, 1088, 736)
  bg.addColorStop(0, palette.bgTop)
  bg.addColorStop(0.55, palette.backMid)
  bg.addColorStop(1, palette.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1088, 736)

  ctx.strokeStyle = palette.borderOuter
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(28, 28, 1032, 680, 38)
  ctx.stroke()

  ctx.strokeStyle = palette.borderInner
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.roundRect(46, 46, 996, 644, 28)
  ctx.stroke()

  drawCloverEmblem(ctx, 104, 108, 26)
  drawDaisyEmblem(ctx, 984, 108, 28)
  drawDaisyEmblem(ctx, 104, 626, 26)
  drawCloverEmblem(ctx, 984, 622, 26)

  drawMiniBasketIllustration(ctx, 544, 284, 1.16, palette.haloRgba)

  ctx.textAlign = 'center'
  ctx.fillStyle = palette.eyebrowText
  ctx.font = '680 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`THẺ CẢM TẠ · TÂM TRẠNG ${moodName.toUpperCase()}`, 544, 500)

  ctx.fillStyle = palette.bodyInk
  ctx.font = 'italic 520 38px LandingLora, Georgia, serif'
  ctx.fillText('“Mỗi ngày gom một điều nhỏ lành vào giỏ.”', 544, 558)

  drawSealBadge(ctx, 544, 626, 30, seal, isNight)
}

export async function exportGratitudeKeepsakePng(
  message: string,
  moodName: string,
  seal: CardSealKind,
  themeId: CardThemeId
) {
  await document.fonts.ready
  const palette = CARD_PALETTES[themeId]

  const front = document.createElement('canvas')
  const back = document.createElement('canvas')
  paintKeepsakeFrontSurface(front, message, moodName, seal, themeId)
  paintKeepsakeBackSurface(back, moodName, seal, themeId)

  const sheet = document.createElement('canvas')
  sheet.width = 1280
  sheet.height = 1760
  const ctx = sheet.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 1760)
  bg.addColorStop(0, palette.bgTop)
  bg.addColorStop(1, palette.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1280, 1760)

  ctx.textAlign = 'center'
  ctx.fillStyle = palette.eyebrowText
  ctx.font = '680 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText('GRATI MEMO · THẺ CẢM TẠ HAI MẶT', 640, 86)

  ctx.save()
  ctx.shadowColor = 'rgba(20, 14, 8, 0.22)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 16
  ctx.drawImage(front, 96, 126, 1088, 736)
  ctx.drawImage(back, 96, 906, 1088, 736)
  ctx.restore()

  ctx.fillStyle = palette.mutedInk
  ctx.font = '560 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Gom điều nhỏ lành · Lưu giữ cảm tạ & lời cầu nguyện mỗi ngày', 640, 1704)

  const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Failed to render gratitude card PNG')

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'Grati Memo - The cam ta.png'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
