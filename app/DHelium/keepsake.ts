import { BRAND_LABEL, KEEPSAKE_FILENAME, RIBBON_THEME_MAP, type RibbonTheme } from './constants'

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

function drawDaisy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  petalColor = '#fffef9',
  strokeColor?: string
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = petalColor
  if (strokeColor) {
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = Math.max(1.4, radius * 0.06)
  }
  for (let i = 0; i < 10; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 10)
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.7, radius * 0.27, radius * 0.54, 0, 0, Math.PI * 2)
    ctx.fill()
    if (strokeColor) ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = '#f6b12f'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2)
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

function drawGinghamBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  theme: RibbonTheme
) {
  const palette = RIBBON_THEME_MAP[theme]
  const step = Math.round(height * 0.85)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, [radius, radius, 0, 0])
  ctx.clip()
  for (let gy = y; gy < y + height; gy += step) {
    for (let gx = x; gx < x + width; gx += step) {
      const ix = Math.floor((gx - x) / step) % 2 === 0
      const iy = Math.floor((gy - y) / step) % 2 === 0
      ctx.fillStyle = ix && iy ? palette.checkPrimary : ix || iy ? palette.checkSoft : palette.checkBase
      ctx.fillRect(gx, gy, step, step)
    }
  }
  ctx.restore()
}

export function paintGinghamCanvas(canvas: HTMLCanvasElement, theme: RibbonTheme) {
  const palette = RIBBON_THEME_MAP[theme]
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const step = 32
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const gx = (x / step) % 2 === 0
      const gy = (y / step) % 2 === 0
      ctx.fillStyle = gx && gy ? palette.checkPrimary : gx || gy ? palette.checkSoft : palette.checkBase
      ctx.fillRect(x, y, step, step)
    }
  }
}

export function paintLetterSurface(
  tile: HTMLCanvasElement,
  message: string,
  moodLabel: string,
  tagLabel = 'GIỎ KÝ ỨC · HÔM NAY'
) {
  const ctx = tile.getContext('2d')!
  tile.width = 1024
  tile.height = 680

  const paper = ctx.createLinearGradient(0, 0, 0, 680)
  paper.addColorStop(0, '#fffdf8')
  paper.addColorStop(1, '#fff2d8')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1024, 680)

  ctx.strokeStyle = '#e4c798'
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.roundRect(24, 24, 976, 632, 34)
  ctx.stroke()

  ctx.strokeStyle = '#f1dec0'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.roundRect(40, 40, 944, 600, 24)
  ctx.stroke()

  // Delicate dot-grid paper matching screen-memory.webp
  ctx.fillStyle = 'rgba(208, 178, 134, 0.36)'
  for (let y = 66; y < 626; y += 36) {
    for (let x = 66; x < 968; x += 36) {
      ctx.beginPath()
      ctx.arc(x, y, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Ruled lines
  ctx.fillStyle = '#e6d2b4'
  for (let y = 266; y <= 470; y += 68) ctx.fillRect(96, y, 832, 2)

  // Dynamic tag pill
  ctx.font = '680 21px LandingGeist, system-ui, sans-serif'
  const tagWidth = Math.min(540, Math.max(250, ctx.measureText(tagLabel).width + 56))
  ctx.fillStyle = '#faedd3'
  ctx.beginPath()
  ctx.roundRect(142, 74, tagWidth, 48, 24)
  ctx.fill()
  ctx.fillStyle = '#8e5b24'
  ctx.textAlign = 'left'
  ctx.fillText(tagLabel, 170, 106)

  // Mood badge
  ctx.fillStyle = '#f5e8ce'
  ctx.beginPath()
  ctx.roundRect(744, 74, 192, 48, 24)
  ctx.fill()
  ctx.fillStyle = '#593406'
  ctx.textAlign = 'center'
  ctx.fillText(moodLabel, 840, 106)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#945315'
  ctx.font = 'italic 540 34px LandingLora, Georgia, serif'
  ctx.fillText('Mẩu kí ức nhỏ,', 96, 194)

  const lines = wrapLines(ctx, message, 820)
  const size = lines.length > 3 ? 38 : 44
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = '#241810'
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 96, 252 + index * 68, 824)
  })

  drawDaisy(ctx, 134, 566, 26, '#fffef9', '#dfc59c')
  drawDaisy(ctx, 180, 584, 18, '#fffef9', '#dfc59c')
  drawStar(ctx, 512, 568, 24, 11, '#f4a827')

  ctx.textAlign = 'right'
  ctx.fillStyle = '#735f4f'
  ctx.font = '660 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_LABEL, 926, 578)
}

export function paintKeepsakeFront(tile: HTMLCanvasElement, theme: RibbonTheme, moodLabel: string) {
  const palette = RIBBON_THEME_MAP[theme]
  tile.width = 768
  tile.height = 960
  const ctx = tile.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 960)
  bg.addColorStop(0, palette.cardBgTop)
  bg.addColorStop(1, palette.cardBgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 960)

  const halo = ctx.createRadialGradient(384, 390, 20, 384, 390, 330)
  halo.addColorStop(0, theme === 'night' ? 'rgba(255, 215, 116, 0.28)' : 'rgba(255, 224, 135, 0.48)')
  halo.addColorStop(1, 'rgba(255, 224, 135, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 768, 960)

  drawGinghamBand(ctx, 0, 0, 768, 44, 0, theme)

  ctx.strokeStyle = palette.cardBorder
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(44, 72, 680, 844, 42)
  ctx.stroke()

  ctx.strokeStyle = palette.rule
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(62, 90, 644, 808, 30)
  ctx.stroke()

  // Delicate circular wreath ring behind basket emblem
  ctx.strokeStyle = theme === 'night' ? 'rgba(255, 216, 118, 0.35)' : 'rgba(196, 146, 78, 0.32)'
  ctx.lineWidth = 2.5
  ctx.setLineDash([7, 9])
  ctx.beginPath()
  ctx.arc(384, 390, 198, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  const daisyOutline = theme === 'night' ? undefined : '#dfc59c'
  drawDaisy(ctx, 196, 390, 18, '#fffdf7', daisyOutline)
  drawDaisy(ctx, 572, 390, 18, '#fffdf7', daisyOutline)
  drawStar(ctx, 384, 188, 16, 7.5, '#f5ad2e')

  // Center woven basket emblem silhouette
  ctx.save()
  ctx.translate(384, 405)
  ctx.strokeStyle = theme === 'night' ? '#d9a452' : '#c07533'
  ctx.lineWidth = 20
  ctx.beginPath()
  ctx.arc(0, -10, 126, Math.PI, 0)
  ctx.stroke()
  drawDaisy(ctx, -96, -12, 34, '#fffdf7', daisyOutline)
  drawDaisy(ctx, 96, -12, 34, '#fffdf7', daisyOutline)
  drawDaisy(ctx, -46, -24, 24, '#fffdf7', daisyOutline)
  drawDaisy(ctx, 46, -24, 24, '#fffdf7', daisyOutline)
  drawStar(ctx, -64, -46, 48, 22, '#f4b032')
  drawStar(ctx, 64, -46, 48, 22, '#f4b032')
  drawStar(ctx, 0, -68, 68, 31, '#ffcf54')
  const bodyGrad = ctx.createLinearGradient(0, -6, 0, 128)
  bodyGrad.addColorStop(0, '#df9951')
  bodyGrad.addColorStop(1, '#a95f24')
  ctx.fillStyle = bodyGrad
  ctx.beginPath()
  ctx.moveTo(-142, -6)
  ctx.lineTo(142, -6)
  ctx.quadraticCurveTo(126, 122, 82, 130)
  ctx.lineTo(-82, 130)
  ctx.quadraticCurveTo(-126, 122, -142, -6)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(110, 52, 14, 0.35)'
  ctx.lineWidth = 5
  for (let y = 22; y <= 104; y += 26) {
    ctx.beginPath()
    ctx.moveTo(-130 + y * 0.25, y)
    ctx.lineTo(130 - y * 0.25, y)
    ctx.stroke()
  }
  ctx.fillStyle = '#c87c37'
  ctx.beginPath()
  ctx.roundRect(-148, -16, 296, 24, 12)
  ctx.fill()
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.fillStyle = palette.accent
  ctx.font = '680 23px LandingGeist, system-ui, sans-serif'
  ctx.fillText('GIỎ CẢM TẠ · ' + moodLabel.toUpperCase(), 384, 636)

  ctx.fillStyle = palette.ink
  ctx.font = 'italic 540 50px LandingLora, Georgia, serif'
  ctx.fillText('Gom điều nhỏ,', 384, 710)
  ctx.fillText('giữ bình an.', 384, 770)

  drawStar(ctx, 276, 840, 13, 6, '#f5a928')
  ctx.fillStyle = palette.muted
  ctx.font = '680 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_LABEL, 398, 849)
}

export function paintKeepsakeBack(
  tile: HTMLCanvasElement,
  message: string,
  moodLabel: string,
  theme: RibbonTheme
) {
  const palette = RIBBON_THEME_MAP[theme]
  tile.width = 768
  tile.height = 960
  const ctx = tile.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 960)
  bg.addColorStop(0, palette.cardBgTop)
  bg.addColorStop(1, palette.cardBgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 960)

  drawGinghamBand(ctx, 0, 0, 768, 40, 0, theme)

  ctx.strokeStyle = palette.cardBorder
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(44, 70, 680, 846, 42)
  ctx.stroke()

  ctx.strokeStyle = palette.rule
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(62, 88, 644, 810, 30)
  ctx.stroke()

  const daisyOutline = theme === 'night' ? undefined : '#dfc59c'
  drawStar(ctx, 384, 186, 46, 21, '#f5ad2e')
  drawDaisy(ctx, 294, 190, 22, '#fffef9', daisyOutline)
  drawDaisy(ctx, 474, 190, 22, '#fffef9', daisyOutline)

  ctx.textAlign = 'center'
  ctx.fillStyle = palette.accent
  ctx.font = '680 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('GIỎ CẢM TẠ · ' + moodLabel.toUpperCase(), 384, 272)

  ctx.fillStyle = palette.rule
  for (let y = 418; y <= 650; y += 78) ctx.fillRect(108, y, 552, 2)

  ctx.font = 'italic 500 42px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 520)
  const size = lines.length > 4 ? 32 : lines.length > 3 ? 36 : 42
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = palette.ink
  lines.slice(0, 4).forEach((line, index) => {
    const startY = 480 + (index - (Math.min(lines.length, 4) - 1) / 2) * 78
    ctx.fillText(line, 384, startY, 530)
  })

  ctx.fillStyle = palette.muted
  ctx.font = '560 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(
    new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    384,
    756
  )

  drawStar(ctx, 276, 828, 13, 6, '#f5a928')
  ctx.fillStyle = palette.ink
  ctx.font = '740 30px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_LABEL, 398, 838)
}

export async function saveKeepsakeCard(message: string, moodLabel: string, theme: RibbonTheme) {
  await document.fonts.ready
  const palette = RIBBON_THEME_MAP[theme]
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1500
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 1500)
  bg.addColorStop(0, palette.cardBgTop)
  bg.addColorStop(1, palette.cardBgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1200, 1500)

  const halo = ctx.createRadialGradient(600, 390, 40, 600, 390, 460)
  halo.addColorStop(0, theme === 'night' ? 'rgba(255, 215, 116, 0.28)' : 'rgba(255, 221, 133, 0.46)')
  halo.addColorStop(1, 'rgba(255, 221, 133, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 1200, 1500)

  ctx.fillStyle = theme === 'night' ? '#102140' : '#fffdfa'
  ctx.shadowColor = theme === 'night' ? 'rgba(4, 9, 22, 0.48)' : 'rgba(128, 78, 22, 0.14)'
  ctx.shadowBlur = 46
  ctx.shadowOffsetY = 18
  ctx.beginPath()
  ctx.roundRect(84, 96, 1032, 1308, 52)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  drawGinghamBand(ctx, 114, 126, 972, 42, 34, theme)

  ctx.strokeStyle = palette.cardBorder
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(114, 126, 972, 1248, 38)
  ctx.stroke()

  const daisyOutline = theme === 'night' ? undefined : '#dfc59c'
  drawDaisy(ctx, 466, 304, 42, '#fffef9', daisyOutline)
  drawDaisy(ctx, 734, 304, 42, '#fffef9', daisyOutline)
  drawStar(ctx, 600, 300, 74, 34, '#f5a928')

  ctx.textAlign = 'center'
  ctx.fillStyle = palette.accent
  ctx.font = '680 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText('GIỎ CẢM TẠ · ' + moodLabel.toUpperCase(), 600, 444)

  ctx.fillStyle = palette.rule
  for (let y = 638; y <= 932; y += 98) ctx.fillRect(190, y, 820, 2.2)

  ctx.font = 'italic 500 54px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 790)
  const lineHeight = Math.min(98, 392 / Math.max(1, lines.length))
  const fontSize = Math.min(54, Math.floor(lineHeight * 0.62))
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = palette.ink
  lines.forEach((row, index) => {
    const y = 735 + (index - (lines.length - 1) / 2) * lineHeight
    ctx.fillText(row, 600, y, 810)
  })

  ctx.fillStyle = palette.muted
  ctx.font = '560 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(
    new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    600,
    1168
  )

  drawStar(ctx, 502, 1255, 16, 7.5, '#f5a928')
  ctx.fillStyle = palette.ink
  ctx.font = '760 40px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_LABEL, 618, 1269)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('Could not export keepsake image')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = KEEPSAKE_FILENAME
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
