import { KEEPSAKE_THEMES, type KeepsakeTheme } from './constants'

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

function drawDaisy(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#fffef9'
  for (let i = 0; i < 10; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 10)
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.72, radius * 0.27, radius * 0.56, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = '#f6b635'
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

export async function saveKeepsakeCard(
  message: string,
  moodLabel: string,
  themeId: KeepsakeTheme,
  starCount: number
) {
  const theme = KEEPSAKE_THEMES.find((t) => t.id === themeId) ?? KEEPSAKE_THEMES[0]
  await document.fonts.ready

  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1520
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 0, 1520)
  bg.addColorStop(0, theme.bgTop)
  bg.addColorStop(1, theme.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1200, 1520)

  // Soft warm ambient halo
  const halo = ctx.createRadialGradient(600, 360, 40, 600, 360, 500)
  halo.addColorStop(0, theme.id === 'night' ? 'rgba(255, 214, 118, 0.24)' : 'rgba(255, 224, 138, 0.42)')
  halo.addColorStop(1, 'rgba(255, 224, 138, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 1200, 1520)

  // Main keepsake card frame
  ctx.fillStyle = theme.cardFill
  ctx.shadowColor = theme.id === 'night' ? 'rgba(4, 10, 26, 0.46)' : 'rgba(116, 72, 24, 0.14)'
  ctx.shadowBlur = 50
  ctx.shadowOffsetY = 20
  ctx.beginPath()
  ctx.roundRect(84, 96, 1032, 1328, 56)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  // Inner border
  ctx.strokeStyle = theme.border
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(114, 126, 972, 1268, 40)
  ctx.stroke()

  // Woven gingham-inspired top ribbon
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(114, 126, 972, 38, [40, 40, 0, 0])
  ctx.clip()
  for (let x = 114; x < 1086; x += 30) {
    ctx.fillStyle = Math.floor((x - 114) / 30) % 2 === 0 ? theme.stripeA : theme.stripeB
    ctx.fillRect(x, 126, 30, 38)
  }
  ctx.restore()

  // Emblem row
  drawDaisy(ctx, 466, 294, 42)
  drawDaisy(ctx, 734, 294, 42)
  drawStar(ctx, 600, 290, 74, 34, theme.id === 'night' ? '#ffd26b' : '#f5a928')

  // Mood badge pill
  const badgeText = `GIỎ CẢM TẠ · ${moodLabel.toUpperCase()}`
  ctx.font = '680 24px LandingGeist, system-ui, sans-serif'
  const pillW = Math.min(760, ctx.measureText(badgeText).width + 68)
  ctx.fillStyle = theme.accentSoft
  ctx.beginPath()
  ctx.roundRect(600 - pillW / 2, 404, pillW, 56, 28)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = theme.accent
  ctx.fillText(badgeText, 600, 441)

  // Ruled note lines
  ctx.fillStyle = theme.rule
  for (let y = 630; y <= 960; y += 102) {
    ctx.fillRect(190, y, 820, 2)
  }

  // Gratitude message
  ctx.font = 'italic 500 54px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, message, 790)
  const lineHeight = Math.min(102, 408 / Math.max(1, lines.length))
  const fontSize = Math.min(54, Math.floor(lineHeight * 0.62))
  ctx.font = `italic 500 ${fontSize}px LandingLora, Georgia, serif`
  ctx.fillStyle = theme.ink
  lines.forEach((row, index) => {
    const y = 740 + (index - (lines.length - 1) / 2) * lineHeight
    ctx.fillText(row, 600, y, 810)
  })

  // Footer meta
  ctx.fillStyle = theme.muted
  ctx.font = '550 25px LandingGeist, system-ui, sans-serif'
  const dateLabel = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'long',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date())
  ctx.fillText(`${dateLabel}  ·  ${starCount} ngôi sao trong giỏ`, 600, 1178)

  drawStar(ctx, 514, 1266, 16, 7.5, theme.id === 'night' ? '#ffd26b' : '#f5a928')
  ctx.fillStyle = theme.ink
  ctx.font = '760 42px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Grati Memo', 618, 1281)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('Could not export keepsake image')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Grati Memo - The cam ta (${theme.id}).png`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
