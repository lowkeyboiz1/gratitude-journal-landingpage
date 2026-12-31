import * as T from 'three'
import {
  BRAND_LABEL,
  KEEPSAKE_FILENAME,
  RIBBON_PALETTE_MAP,
  RIBBON_THEME,
  type RibbonTheme
} from '@landingpage/app/DHelium2/constants'

function seededNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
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

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  inner: number,
  fill: string | CanvasGradient
) {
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

function drawDaisyEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  petalColor: string,
  centerColor: string,
  strokeColor?: string
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = petalColor
  if (strokeColor) {
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = Math.max(1.2, radius * 0.05)
  }
  for (let i = 0; i < 9; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI * 2) / 9)
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.68, radius * 0.25, radius * 0.52, 0, 0, Math.PI * 2)
    ctx.fill()
    if (strokeColor) ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = centerColor
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawGinghamStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  theme: RibbonTheme
) {
  const palette = RIBBON_PALETTE_MAP[theme]
  const step = 28
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, width, height)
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

export function createSoftGlowTexture(): T.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.18, 'rgba(255, 248, 224, 0.85)')
  grad.addColorStop(0.45, 'rgba(255, 220, 148, 0.28)')
  grad.addColorStop(0.75, 'rgba(255, 198, 108, 0.06)')
  grad.addColorStop(1, 'rgba(255, 198, 108, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export function createMarblePBR(): { map: T.CanvasTexture; bumpMap: T.CanvasTexture } {
  const size = 512
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = colorCanvas.height = size
  const cCtx = colorCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')!

  cCtx.fillStyle = '#252936'
  cCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  // Soft cloudy slate patches
  for (let i = 0; i < 65; i++) {
    const x = seededNoise(i, 1, 9) * size
    const y = seededNoise(i, 2, 9) * size
    const r = 40 + seededNoise(i, 3, 9) * 110
    const alpha = 0.04 + seededNoise(i, 4, 9) * 0.07
    const g = cCtx.createRadialGradient(x, y, 4, x, y, r)
    g.addColorStop(0, i % 3 === 0 ? `rgba(218, 186, 126, ${alpha * 0.75})` : `rgba(110, 122, 152, ${alpha})`)
    g.addColorStop(1, 'rgba(37, 41, 54, 0)')
    cCtx.fillStyle = g
    cCtx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // Flowing champagne gold & quartz veins
  for (let v = 0; v < 18; v++) {
    const isGold = v % 3 === 0
    cCtx.strokeStyle = isGold ? 'rgba(232, 194, 114, 0.28)' : 'rgba(182, 194, 218, 0.16)'
    cCtx.lineWidth = isGold ? 1.4 : 2.1
    bCtx.strokeStyle = 'rgba(200, 200, 200, 0.24)'
    bCtx.lineWidth = 1.6

    let x = seededNoise(v, 10, 4) * size
    let y = 0
    cCtx.beginPath()
    bCtx.beginPath()
    cCtx.moveTo(x, y)
    bCtx.moveTo(x, y)
    for (let s = 1; s <= 18; s++) {
      y = (s / 18) * size
      x += Math.sin(s * 0.75 + v * 1.9) * 24 + (seededNoise(v, s, 12) - 0.5) * 18
      cCtx.lineTo(x, y)
      bCtx.lineTo(x, y)
    }
    cCtx.stroke()
    bCtx.stroke()
  }

  const map = new T.CanvasTexture(colorCanvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  const bumpMap = new T.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping
  return { map, bumpMap }
}

export function createLightTravertineTexture(): T.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#efe5d3'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 42; i++) {
    const y = seededNoise(i, 2, 15) * size
    const h = 3 + seededNoise(i, 3, 15) * 14
    ctx.fillStyle = i % 2 === 0 ? 'rgba(205, 184, 150, 0.16)' : 'rgba(255, 250, 240, 0.22)'
    ctx.fillRect(0, y, size, h)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function createBrushedBrassRoughness(): T.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#484848'
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 180; i++) {
    const y = seededNoise(i, 1, 21) * size
    const l = 50 + Math.floor(seededNoise(i, 2, 21) * 54)
    ctx.fillStyle = `rgb(${l}, ${l}, ${l})`
    ctx.fillRect(0, y, size, 1 + seededNoise(i, 3, 21) * 1.6)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

/**
 * Astronomical floor inlay dial — zero crosses, strictly radial ticks, concentric gold rings,
 * crescent arcs, and five-point stars!
 */
export function createCompassDialTexture(): T.CanvasTexture {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2

  ctx.fillStyle = '#141a2b'
  ctx.fillRect(0, 0, size, size)

  const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 490)
  glow.addColorStop(0, 'rgba(244, 193, 98, 0.24)')
  glow.addColorStop(0.55, 'rgba(54, 72, 114, 0.14)')
  glow.addColorStop(1, 'rgba(12, 16, 28, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, size, size)

  const ringRadii = [148, 224, 308, 386, 444, 480]
  ringRadii.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(246, 204, 118, 0.85)' : 'rgba(214, 174, 98, 0.42)'
    ctx.lineWidth = idx === 4 ? 5 : idx === 0 ? 3.5 : 2
    if (idx === 1) ctx.setLineDash([8, 12])
    else ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  })
  ctx.setLineDash([])

  // 72 degree ticks along the brass azimuth ring
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI * 2) / 72
    const major = i % 6 === 0
    const r0 = major ? 416 : 428
    const r1 = 444
    ctx.strokeStyle = major ? 'rgba(255, 224, 146, 0.92)' : 'rgba(220, 182, 108, 0.45)'
    ctx.lineWidth = major ? 3 : 1.5
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.stroke()
  }

  // 6-petal sacred lotus geometry inside the compass (no crossbars!)
  ctx.strokeStyle = 'rgba(244, 198, 108, 0.48)'
  ctx.lineWidth = 2.4
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * 154, cy + Math.sin(a) * 154, 154, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 12 radial five-point star constellation nodes
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12 - Math.PI / 2
    drawFivePointStar(ctx, cx + Math.cos(a) * 348, cy + Math.sin(a) * 348, 16, 7.5, '#ffd982')
  }

  // Orbit dots
  ctx.fillStyle = 'rgba(255, 232, 166, 0.65)'
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * 266, cy + Math.sin(a) * 266, 4.2, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createRattanTexture(): { map: T.CanvasTexture; bumpMap: T.CanvasTexture } {
  const size = 256
  const cCanvas = document.createElement('canvas')
  cCanvas.width = cCanvas.height = size
  const cCtx = cCanvas.getContext('2d')!

  const bCanvas = document.createElement('canvas')
  bCanvas.width = bCanvas.height = size
  const bCtx = bCanvas.getContext('2d')!

  cCtx.fillStyle = '#703d19'
  cCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#202020'
  bCtx.fillRect(0, 0, size, size)

  const rows = 8
  const cols = 8
  const cw = size / cols
  const ch = size / rows

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shift = r % 2 === 0 ? 0 : cw * 0.5
      const x = ((c * cw + shift) % size)
      const y = r * ch
      const drawCell = (ox: number) => {
        const g = cCtx.createLinearGradient(ox, y, ox, y + ch)
        g.addColorStop(0, '#a05c29')
        g.addColorStop(0.5, '#e2a35d')
        g.addColorStop(1, '#7c431b')
        cCtx.fillStyle = g
        cCtx.beginPath()
        cCtx.roundRect(ox + 2, y + 3, cw - 4, ch - 6, 8)
        cCtx.fill()

        const bg = bCtx.createRadialGradient(ox + cw / 2, y + ch / 2, 2, ox + cw / 2, y + ch / 2, cw * 0.6)
        bg.addColorStop(0, '#efefef')
        bg.addColorStop(1, '#444444')
        bCtx.fillStyle = bg
        bCtx.beginPath()
        bCtx.roundRect(ox + 2, y + 3, cw - 4, ch - 6, 8)
        bCtx.fill()
      }
      drawCell(x)
      if (x + cw > size) drawCell(x - size)
    }
  }

  const map = new T.CanvasTexture(cCanvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3, 1.5)
  map.colorSpace = T.SRGBColorSpace
  const bumpMap = new T.CanvasTexture(bCanvas)
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping
  bumpMap.repeat.set(3, 1.5)
  return { map, bumpMap }
}

export function createGinghamTexture(theme: RibbonTheme = RIBBON_THEME.HONEY): T.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  paintGinghamCanvas(canvas, theme)
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function paintGinghamCanvas(canvas: HTMLCanvasElement, theme: RibbonTheme) {
  const p = RIBBON_PALETTE_MAP[theme]
  const ctx = canvas.getContext('2d')!
  const step = 32
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const gx = (x / step) % 2 === 0
      const gy = (y / step) % 2 === 0
      ctx.fillStyle = gx && gy ? p.checkPrimary : gx || gy ? p.checkSoft : p.checkBase
      ctx.fillRect(x, y, step, step)
    }
  }
}

export function createMoonTexture(): T.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(200, 190, 20, 256, 256, 260)
  g.addColorStop(0, '#fffdf5')
  g.addColorStop(0.55, '#f2e8cf')
  g.addColorStop(1, '#c8bfa8')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 48; i++) {
    const x = seededNoise(i, 1, 31) * size
    const y = seededNoise(i, 2, 31) * size
    const r = 8 + seededNoise(i, 3, 31) * 42
    const alpha = 0.06 + seededNoise(i, 4, 31) * 0.1
    const cg = ctx.createRadialGradient(x, y, r * 0.15, x, y, r)
    cg.addColorStop(0, `rgba(128, 124, 118, ${alpha * 0.4})`)
    cg.addColorStop(0.75, `rgba(104, 102, 106, ${alpha})`)
    cg.addColorStop(1, 'rgba(104, 102, 106, 0)')
    ctx.fillStyle = cg
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function paintMemoryMonolith(
  canvas: HTMLCanvasElement,
  dateLabel: string,
  moodLabel: string,
  quote: string,
  accentHex: string,
  isFocused: boolean
) {
  canvas.width = 640
  canvas.height = 820
  const ctx = canvas.getContext('2d')!

  // Midnight museum velvet card face with gold filigree frame
  const bg = ctx.createLinearGradient(0, 0, 0, 820)
  bg.addColorStop(0, isFocused ? '#efe2c7' : '#182138')
  bg.addColorStop(1, isFocused ? '#dfc492' : '#0d1324')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 640, 820)

  // Soft dot-grid
  ctx.fillStyle = isFocused ? 'rgba(166, 124, 58, 0.24)' : 'rgba(255, 224, 152, 0.12)'
  for (let y = 84; y < 740; y += 34) {
    for (let x = 64; x < 580; x += 34) {
      ctx.beginPath()
      ctx.arc(x, y, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Outer brass border
  ctx.strokeStyle = isFocused ? '#c88c28' : 'rgba(244, 198, 106, 0.56)'
  ctx.lineWidth = isFocused ? 5 : 3
  ctx.beginPath()
  ctx.roundRect(26, 26, 588, 768, 30)
  ctx.stroke()

  ctx.strokeStyle = isFocused ? 'rgba(196, 146, 62, 0.35)' : 'rgba(244, 198, 106, 0.22)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.roundRect(42, 42, 556, 736, 20)
  ctx.stroke()

  // Accent orb header
  const halo = ctx.createRadialGradient(320, 142, 6, 320, 142, 92)
  halo.addColorStop(0, accentHex + (isFocused ? '66' : '88'))
  halo.addColorStop(1, accentHex + '00')
  ctx.fillStyle = halo
  ctx.fillRect(210, 40, 220, 200)

  drawFivePointStar(ctx, 320, 142, 28, 12.5, accentHex)

  // Date & mood pills
  ctx.textAlign = 'center'
  ctx.font = '620 22px LandingGeist, system-ui, sans-serif'
  ctx.fillStyle = isFocused ? '#8d5114' : '#f4cf80'
  ctx.fillText(dateLabel.toUpperCase() + '  ·  ' + moodLabel.toUpperCase(), 320, 224)

  // Subtle divider line
  ctx.fillStyle = isFocused ? 'rgba(182, 132, 62, 0.32)' : 'rgba(255, 224, 150, 0.22)'
  ctx.fillRect(108, 258, 424, 2)

  // Quote body
  const lines = wrapLines(ctx, quote, 480)
  const size = lines.length > 4 ? 33 : 38
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = isFocused ? '#23170d' : '#f6efe0'
  const lineH = 58
  const startY = 442 - ((Math.min(lines.length, 5) - 1) * lineH) / 2
  lines.slice(0, 5).forEach((line, i) => {
    ctx.fillText(line, 320, startY + i * lineH, 496)
  })

  // Footer mark
  drawDaisyEmblem(
    ctx,
    256,
    706,
    18,
    isFocused ? '#fffef8' : '#e8d7b2',
    '#f2ae2e',
    isFocused ? '#d2ad72' : undefined
  )
  drawDaisyEmblem(
    ctx,
    384,
    706,
    18,
    isFocused ? '#fffef8' : '#e8d7b2',
    '#f2ae2e',
    isFocused ? '#d2ad72' : undefined
  )
  ctx.font = '660 22px LandingGeist, system-ui, sans-serif'
  ctx.fillStyle = isFocused ? '#7a5834' : '#b7a991'
  ctx.fillText(BRAND_LABEL, 320, 756)
}

export function paintKeepsakeFront(canvas: HTMLCanvasElement, theme: RibbonTheme, moodLabel: string) {
  const p = RIBBON_PALETTE_MAP[theme]
  canvas.width = 768
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 768, 1024)
  bg.addColorStop(0, p.cardBgTop)
  bg.addColorStop(1, p.cardBgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 1024)

  const radial = ctx.createRadialGradient(384, 412, 24, 384, 412, 340)
  radial.addColorStop(0, theme === RIBBON_THEME.NIGHT ? 'rgba(255, 214, 114, 0.34)' : 'rgba(255, 224, 138, 0.56)')
  radial.addColorStop(1, 'rgba(255, 224, 138, 0)')
  ctx.fillStyle = radial
  ctx.fillRect(0, 0, 768, 1024)

  drawGinghamStrip(ctx, 0, 0, 768, 34, theme)

  // Museum foil borders
  ctx.strokeStyle = p.foilHex
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.roundRect(44, 68, 680, 908, 42)
  ctx.stroke()
  ctx.strokeStyle = theme === RIBBON_THEME.NIGHT ? 'rgba(241, 194, 100, 0.32)' : 'rgba(182, 130, 52, 0.28)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(62, 86, 644, 872, 30)
  ctx.stroke()

  // Celestial armillary emblem (pure circles + stars, zero crosses!)
  ctx.save()
  ctx.translate(384, 420)
  ctx.strokeStyle = p.foilHex
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.arc(0, 0, 196, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([7, 10])
  ctx.beginPath()
  ctx.arc(0, 0, 162, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Tilted orbital ellipses
  for (const angle of [-0.55, 0.55]) {
    ctx.save()
    ctx.rotate(angle)
    ctx.strokeStyle = p.foilHex + 'aa'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.ellipse(0, 0, 180, 68, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Radiant golden star center
  const sg = ctx.createRadialGradient(0, -14, 10, 0, 0, 92)
  sg.addColorStop(0, '#fff7cc')
  sg.addColorStop(0.55, '#f6be42')
  sg.addColorStop(1, '#c9821e')
  drawFivePointStar(ctx, 0, 0, 86, 38, sg)

  const outline = theme === RIBBON_THEME.NIGHT ? undefined : '#cfaf76'
  drawDaisyEmblem(ctx, -128, 72, 26, '#fffef8', '#f5b232', outline)
  drawDaisyEmblem(ctx, 128, 72, 26, '#fffef8', '#f5b232', outline)
  drawFivePointStar(ctx, 0, -196, 18, 8, p.foilHex)
  drawFivePointStar(ctx, 0, 196, 14, 6, p.foilHex)
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.fillStyle = p.foilHex
  ctx.font = '680 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('ĐÀI THIÊN VĂN · ' + moodLabel.toUpperCase(), 384, 706)

  ctx.fillStyle = p.inkHex
  ctx.font = 'italic 540 52px LandingLora, Georgia, serif'
  ctx.fillText('Gom điều nhỏ,', 384, 782)
  ctx.fillText('thắp đêm bình an.', 384, 846)

  drawFivePointStar(ctx, 272, 916, 13, 6, p.foilHex)
  ctx.fillStyle = p.mutedHex
  ctx.font = '680 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_LABEL, 398, 925)
}

export function paintKeepsakeBack(
  canvas: HTMLCanvasElement,
  message: string,
  moodLabel: string,
  theme: RibbonTheme
) {
  const p = RIBBON_PALETTE_MAP[theme]
  canvas.width = 768
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 768, 1024)
  bg.addColorStop(0, p.cardBgTop)
  bg.addColorStop(1, p.cardBgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 768, 1024)

  drawGinghamStrip(ctx, 0, 0, 768, 34, theme)

  ctx.strokeStyle = p.foilHex
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.roundRect(44, 68, 680, 908, 42)
  ctx.stroke()

  ctx.strokeStyle = theme === RIBBON_THEME.NIGHT ? 'rgba(241, 194, 100, 0.28)' : 'rgba(182, 130, 52, 0.26)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(62, 86, 644, 872, 30)
  ctx.stroke()

  const outline = theme === RIBBON_THEME.NIGHT ? undefined : '#cfaf76'
  drawDaisyEmblem(ctx, 286, 196, 24, '#fffef8', '#f5b232', outline)
  drawDaisyEmblem(ctx, 482, 196, 24, '#fffef8', '#f5b232', outline)
  drawFivePointStar(ctx, 384, 194, 46, 21, p.foilHex)

  ctx.textAlign = 'center'
  ctx.fillStyle = p.foilHex
  ctx.font = '680 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('LỜI CẢM TẠ · ' + moodLabel.toUpperCase(), 384, 294)

  ctx.fillStyle = theme === RIBBON_THEME.NIGHT ? 'rgba(241, 194, 100, 0.22)' : 'rgba(182, 130, 52, 0.24)'
  for (let y = 432; y <= 676; y += 82) ctx.fillRect(112, y, 544, 2)

  const lines = wrapLines(ctx, message, 520)
  const size = lines.length > 4 ? 32 : lines.length > 3 ? 38 : 44
  ctx.font = `italic 500 ${size}px LandingLora, Georgia, serif`
  ctx.fillStyle = p.inkHex
  lines.slice(0, 4).forEach((line, idx) => {
    const startY = 508 + (idx - (Math.min(lines.length, 4) - 1) / 2) * 82
    ctx.fillText(line, 384, startY, 530)
  })

  ctx.fillStyle = p.mutedHex
  ctx.font = '560 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(
    new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    384,
    798
  )

  drawFivePointStar(ctx, 272, 886, 13, 6, p.foilHex)
  ctx.fillStyle = p.inkHex
  ctx.font = '720 30px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_LABEL, 398, 897)
}

export async function downloadObservatoryKeepsake(
  message: string,
  moodLabel: string,
  theme: RibbonTheme
): Promise<void> {
  await document.fonts.ready
  const face = document.createElement('canvas')
  paintKeepsakeBack(face, message, moodLabel, theme)

  const p = RIBBON_PALETTE_MAP[theme]
  const out = document.createElement('canvas')
  out.width = 1200
  out.height = 1500
  const ctx = out.getContext('2d')!

  const backdrop = ctx.createRadialGradient(600, 520, 60, 600, 750, 960)
  backdrop.addColorStop(0, '#1e2748')
  backdrop.addColorStop(1, '#090d1b')
  ctx.fillStyle = backdrop
  ctx.fillRect(0, 0, 1200, 1500)

  ctx.shadowColor = p.foilHex + '44'
  ctx.shadowBlur = 72
  ctx.shadowOffsetY = 24
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(148, 128, 904, 1206, 52)
  ctx.clip()
  ctx.drawImage(face, 148, 128, 904, 1206)
  ctx.restore()
  ctx.shadowColor = 'transparent'

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not export keepsake card')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = KEEPSAKE_FILENAME
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
