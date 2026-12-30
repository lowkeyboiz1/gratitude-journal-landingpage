import { KEEPSAKE_THEME, type KeepsakeTheme } from './constants'

type ThemePalette = {
  bgTop: string
  bgBottom: string
  card: string
  border: string
  innerBorder: string
  heading: string
  ink: string
  muted: string
  pillBg: string
  pillInk: string
  rule: string
  star: string
  petal: string
  center: string
  ginghamA: string
  ginghamB: string
  dark: boolean
}

const PALETTES: Record<KeepsakeTheme, ThemePalette> = {
  [KEEPSAKE_THEME.PAPER_INK]: {
    bgTop: '#fffdf7',
    bgBottom: '#fdecc9',
    card: '#fffdfa',
    border: '#ead8bc',
    innerBorder: '#f2e2c8',
    heading: '#945315',
    ink: '#241810',
    muted: '#735f4f',
    pillBg: '#fbf0d9',
    pillInk: '#8e5b24',
    rule: '#efe0c7',
    star: '#f5a928',
    petal: '#fffef9',
    center: '#f8b739',
    ginghamA: '#fbd67a',
    ginghamB: '#fff7e2',
    dark: false
  },
  [KEEPSAKE_THEME.GARDEN]: {
    bgTop: '#f9fbf4',
    bgBottom: '#e4eedb',
    card: '#fcfdf9',
    border: '#cdddc0',
    innerBorder: '#dde9d4',
    heading: '#4a7241',
    ink: '#1f2c1c',
    muted: '#5f705a',
    pillBg: '#ebf3e4',
    pillInk: '#3f6736',
    rule: '#dde7d4',
    star: '#edb039',
    petal: '#ffffff',
    center: '#f5b83d',
    ginghamA: '#c3d9ad',
    ginghamB: '#f7fbf2',
    dark: false
  },
  [KEEPSAKE_THEME.NIGHT_GARDEN]: {
    bgTop: '#0b1629',
    bgBottom: '#162849',
    card: '#12213d',
    border: '#354e7a',
    innerBorder: '#273c61',
    heading: '#ffd474',
    ink: '#fff8ec',
    muted: '#cad5ea',
    pillBg: '#1c3056',
    pillInk: '#ffd474',
    rule: '#263a5f',
    star: '#ffd262',
    petal: '#f6f2e9',
    center: '#ffbe44',
    ginghamA: '#3a5586',
    ginghamB: '#1b2e52',
    dark: true
  }
}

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

function drawDaisy(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, petal: string, center: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = petal
  for (let i = 0; i < 10; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 10)
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.72, radius * 0.28, radius * 0.56, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = center
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2)
  ctx.fill()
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

// Live handwriting onto the 3D open hardcover journal page in Chapter 1
export function paintJournalPage(tile: HTMLCanvasElement, message: string, moodLabel: string) {
  const ctx = tile.getContext('2d')!
  tile.width = 768
  tile.height = 560

  const paper = ctx.createLinearGradient(0, 0, 768, 560)
  paper.addColorStop(0, '#fff7e5')
  paper.addColorStop(1, '#fffef9')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 768, 560)

  // Left vertical margin & ruled notebook lines
  ctx.fillStyle = '#d99e82'
  ctx.fillRect(88, 36, 2, 488)
  ctx.fillStyle = '#e5d4b8'
  for (let y = 178; y <= 442; y += 66) {
    ctx.fillRect(58, y, 654, 1.8)
  }

  ctx.fillStyle = '#fbf0d9'
  ctx.beginPath()
  ctx.roundRect(108, 54, 168, 42, 21)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.font = '680 21px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(moodLabel, 192, 82)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#945315'
  ctx.font = '600 20px LandingGeist, system-ui, sans-serif'
  ctx.fillText('NHẬT KÍ CẢM TẠ', 706, 82)

  ctx.textAlign = 'left'
  ctx.font = 'italic 500 38px LandingLora, Georgia, serif'
  ctx.fillStyle = '#241810'
  const lines = wrapLines(ctx, message, 575)
  const size = lines.length > 3 ? 33 : 38
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 112, 166 + index * 66, 588)
  })

  drawDaisy(ctx, 646, 484, 24, '#ffffff', '#f6b83e')
  drawStar(ctx, 134, 488, 18, 8.5, '#f4a827')
}

export function paintLetterSurface(
  tile: HTMLCanvasElement,
  message: string,
  moodLabel: string,
  tagLabel = 'GIỎ CẢM TẠ · GRATI MEMO',
  theme: KeepsakeTheme = KEEPSAKE_THEME.PAPER_INK
) {
  const pal = PALETTES[theme]
  const ctx = tile.getContext('2d')!
  tile.width = 1024
  tile.height = 680

  const paper = ctx.createLinearGradient(0, 0, 0, 680)
  paper.addColorStop(0, pal.card)
  paper.addColorStop(1, pal.bgBottom)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1024, 680)

  ctx.strokeStyle = pal.border
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(26, 26, 972, 628, 34)
  ctx.stroke()

  ctx.strokeStyle = pal.innerBorder
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(40, 40, 944, 600, 24)
  ctx.stroke()

  ctx.fillStyle = pal.rule
  for (let y = 264; y <= 468; y += 68) {
    ctx.fillRect(96, y, 832, 1.5)
  }

  ctx.fillStyle = pal.pillBg
  ctx.beginPath()
  ctx.roundRect(142, 76, 396, 46, 23)
  ctx.fill()
  ctx.fillStyle = pal.pillInk
  ctx.font = '650 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(tagLabel, 168, 107)

  ctx.fillStyle = pal.pillBg
  ctx.beginPath()
  ctx.roundRect(746, 76, 190, 46, 23)
  ctx.fill()
  ctx.fillStyle = pal.pillInk
  ctx.textAlign = 'center'
  ctx.fillText(moodLabel, 841, 107)

  ctx.textAlign = 'left'
  ctx.fillStyle = pal.heading
  ctx.font = 'italic 520 34px LandingLora, Georgia, serif'
  ctx.fillText('Điều mình biết ơn hôm nay,', 96, 192)

  ctx.font = 'italic 500 44px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 820)
  const size = lines.length > 3 ? 38 : 44
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = pal.ink
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 96, 250 + index * 68, 824)
  })

  drawDaisy(ctx, 138, 562, 28, pal.petal, pal.center)
  drawDaisy(ctx, 186, 582, 20, pal.petal, pal.center)
  drawStar(ctx, 512, 566, 24, 11, pal.star)

  ctx.textAlign = 'right'
  ctx.fillStyle = pal.muted
  ctx.font = '600 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 926, 575)
}

export async function saveBasketKeepsake(
  message: string,
  moodLabel: string,
  theme: KeepsakeTheme = KEEPSAKE_THEME.PAPER_INK
) {
  await document.fonts.ready
  const pal = PALETTES[theme]
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1500
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 1500)
  bg.addColorStop(0, pal.bgTop)
  bg.addColorStop(1, pal.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1200, 1500)

  if (pal.dark) {
    for (let i = 1; i <= 260; i++) {
      const x = 600 + 540 * Math.sin(i * 7.13)
      const y = 750 + 680 * Math.cos(i * 1.91)
      ctx.fillStyle = i % 4 === 0 ? '#ffd778' : 'rgba(255,250,240,0.45)'
      ctx.beginPath()
      ctx.arc(x, y, 1.1 + (i % 3) * 0.7, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.fillStyle = pal.card
  ctx.shadowColor = pal.dark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(128, 78, 22, 0.12)'
  ctx.shadowBlur = 46
  ctx.shadowOffsetY = 18
  ctx.beginPath()
  ctx.roundRect(84, 96, 1032, 1308, 52)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  ctx.strokeStyle = pal.border
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(114, 126, 972, 1248, 38)
  ctx.stroke()

  // Signature gingham accent stripe along the top edge of the card
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(114, 126, 972, 34, [38, 38, 0, 0])
  ctx.clip()
  for (let x = 114; x < 1086; x += 28) {
    ctx.fillStyle = Math.floor((x - 114) / 28) % 2 === 0 ? pal.ginghamA : pal.ginghamB
    ctx.fillRect(x, 126, 28, 34)
  }
  ctx.restore()

  drawDaisy(ctx, 470, 290, 44, pal.petal, pal.center)
  drawDaisy(ctx, 730, 290, 44, pal.petal, pal.center)
  drawStar(ctx, 600, 286, 74, 34, pal.star)

  ctx.textAlign = 'center'
  ctx.fillStyle = pal.heading
  ctx.font = '680 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText('GIỎ CẢM TẠ · ' + moodLabel.toUpperCase(), 600, 434)

  ctx.fillStyle = pal.rule
  for (let y = 630; y <= 940; y += 98) {
    ctx.fillRect(190, y, 820, 2)
  }

  ctx.font = 'italic 500 54px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 790)
  const lineHeight = Math.min(98, 392 / Math.max(1, lines.length))
  const fontSize = Math.min(54, Math.floor(lineHeight * 0.62))
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = pal.ink
  lines.forEach((row, index) => {
    const y = 735 + (index - (lines.length - 1) / 2) * lineHeight
    ctx.fillText(row, 600, y, 810)
  })

  ctx.fillStyle = pal.muted
  ctx.font = '550 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(
    new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    600,
    1168
  )

  drawStar(ctx, 514, 1255, 16, 7.5, pal.star)
  ctx.fillStyle = pal.ink
  ctx.font = '760 40px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 616, 1269)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('Could not export keepsake image')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'Grati Memo - Gio cam ta.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
