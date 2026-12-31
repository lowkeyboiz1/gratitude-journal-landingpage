import * as T from 'three'
import {
  BRAND_NAME,
  KEEPSAKE_FILENAME,
  PAPER_PALETTE_MAP,
  SEAL_THEME,
  SEAL_THEME_MAP,
  type MemorySlipItem,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium5/constants'

export interface SilkTextureSet {
  readonly map: T.CanvasTexture
  readonly bumpMap: T.CanvasTexture
  readonly roughnessMap: T.CanvasTexture
  readonly dispose: () => void
}

export interface MaterialTextureSet {
  readonly map: T.CanvasTexture
  readonly bumpMap: T.CanvasTexture
  readonly dispose: () => void
}

const makeCanvas = (width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx }
}

const drawSunburst = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string
) => {
  ctx.save()
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (i * Math.PI) / points - Math.PI / 2
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

const drawDaisySeal = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string) => {
  ctx.save()
  ctx.fillStyle = color
  const petals = 8
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2
    ctx.beginPath()
    ctx.ellipse(cx + Math.cos(a) * radius * 0.56, cy + Math.sin(a) * radius * 0.56, radius * 0.42, radius * 0.24, a, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 0.28, 0, Math.PI * 2)
  ctx.fillStyle = '#fff5d8'
  ctx.fill()
  ctx.restore()
}

const drawCloudSeal = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string) => {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(cx - radius * 0.42, cy + radius * 0.14, radius * 0.38, 0, Math.PI * 2)
  ctx.arc(cx, cy - radius * 0.12, radius * 0.48, 0, Math.PI * 2)
  ctx.arc(cx + radius * 0.42, cy + radius * 0.14, radius * 0.35, 0, Math.PI * 2)
  ctx.roundRect(cx - radius * 0.72, cy + radius * 0.08, radius * 1.44, radius * 0.44, radius * 0.22)
  ctx.fill()
  ctx.restore()
}

const drawSealEmblem = (ctx: CanvasRenderingContext2D, seal: SealTheme, cx: number, cy: number, r: number, color: string) => {
  if (seal === SEAL_THEME.DAISY) drawDaisySeal(ctx, cx, cy, r, color)
  else if (seal === SEAL_THEME.STAR) drawSunburst(ctx, cx, cy, r * 0.92, r * 0.36, 8, color)
  else drawCloudSeal(ctx, cx, cy, r * 0.85, color)
}

const wrapTextLines = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] => {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const lines: string[] = []
  let current = words[0]
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) break
    }
  }
  const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length
  const rest = words.slice(consumed).join(' ')
  if (rest) {
    let lastLine = rest
    while (ctx.measureText(lastLine).width > maxWidth && lastLine.length > 4) {
      lastLine = `${lastLine.slice(0, -2)}…`
    }
    lines.push(lastLine)
  }
  return lines.slice(0, maxLines)
}

const configureColorTexture = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): T.CanvasTexture => {
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = repeatX > 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping
  tex.wrapT = repeatY > 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

const configureDataTexture = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): T.CanvasTexture => {
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = repeatX > 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping
  tex.wrapT = repeatY > 1 ? T.RepeatWrapping : T.ClampToEdgeWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export const createBalloonSilkTextures = (): SilkTextureSet => {
  const w = 2048
  const h = 1024
  const { canvas: albedoCanvas, ctx } = makeCanvas(w, h)
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(w, h)
  const { canvas: roughCanvas, ctx: rCtx } = makeCanvas(w, h)

  const goreCount = 16
  const goreWidth = w / goreCount
  const gorePalette = ['#fbf2df', '#f1b97a', '#fff7e8', '#df8e6f', '#fbf2df', '#8ab4a6', '#fff7e8', '#e8a864'] as const

  // Base silk linen wash
  ctx.fillStyle = '#fbf2df'
  ctx.fillRect(0, 0, w, h)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#c8c8c8'
  rCtx.fillRect(0, 0, w, h)

  // Paint 16 scalloped gores (vertical strips matching balloon UV u = 0..1)
  for (let i = 0; i < goreCount; i++) {
    const x = i * goreWidth
    const baseHex = gorePalette[i % gorePalette.length]
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0.0, '#f3dfb8')
    grad.addColorStop(0.14, baseHex)
    grad.addColorStop(0.72, baseHex)
    grad.addColorStop(1.0, '#ead4ad')
    ctx.fillStyle = grad
    ctx.fillRect(x, 0, goreWidth + 1, h)

    // Subtle pillow shading toward each gore seam
    const edgeShade = ctx.createLinearGradient(x, 0, x + goreWidth, 0)
    edgeShade.addColorStop(0, 'rgba(92, 52, 26, 0.24)')
    edgeShade.addColorStop(0.1, 'rgba(92, 52, 26, 0.04)')
    edgeShade.addColorStop(0.5, 'rgba(255, 250, 236, 0.14)')
    edgeShade.addColorStop(0.9, 'rgba(92, 52, 26, 0.04)')
    edgeShade.addColorStop(1, 'rgba(92, 52, 26, 0.24)')
    ctx.fillStyle = edgeShade
    ctx.fillRect(x, 0, goreWidth, h)

    // Subtle seam line & stitching bump
    bCtx.fillStyle = '#383838'
    bCtx.fillRect(x, 0, 4, h)
    bCtx.fillRect(x + goreWidth - 4, 0, 4, h)

    // Gold meridian piping at seams
    ctx.fillStyle = '#d3a24b'
    ctx.fillRect(x, 0, 3, h)
    ctx.fillRect(x + goreWidth - 3, 0, 3, h)
    rCtx.fillStyle = '#484848'
    rCtx.fillRect(x, 0, 5, h)
    rCtx.fillRect(x + goreWidth - 5, 0, 5, h)
  }

  // Note: Three.js canvas UV v=0 is bottom (throat), v=1 is top (crown)
  // On 2D canvas, y=0 is top (crown), y=h is bottom (throat)
  // Decorative horizontal bands in gold leaf & warm cream
  const drawBand = (yCenter: number, height: number, fill: string, goldTrim = true) => {
    ctx.fillStyle = fill
    ctx.fillRect(0, yCenter - height / 2, w, height)
    if (goldTrim) {
      ctx.fillStyle = '#d5a145'
      ctx.fillRect(0, yCenter - height / 2, w, 6)
      ctx.fillRect(0, yCenter + height / 2 - 6, w, 6)
      rCtx.fillStyle = '#4a4a4a'
      rCtx.fillRect(0, yCenter - height / 2, w, 8)
      rCtx.fillRect(0, yCenter + height / 2 - 8, w, 8)
    }
  }

  // Crown medallion ring (near top y ~ 155)
  drawBand(175, 48, '#2d535c', true)
  // Equatorial artisan gallery band (near widest shoulder y ~ 430)
  drawBand(435, 118, '#244652', true)
  // Inner warm cream stripe inside equatorial band
  ctx.fillStyle = '#fdf4df'
  ctx.fillRect(0, 405, w, 60)
  ctx.fillStyle = '#cf973c'
  ctx.fillRect(0, 405, w, 4)
  ctx.fillRect(0, 461, w, 4)
  // Lower scalloped apron band (near y ~ 745)
  drawBand(745, 58, '#c9724e', true)

  // Scalloped gold swags right beneath the equatorial band
  for (let i = 0; i < goreCount; i++) {
    const cx = (i + 0.5) * goreWidth
    ctx.save()
    ctx.strokeStyle = '#d5a145'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(cx, 494, goreWidth * 0.44, 0, Math.PI, false)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, 494, goreWidth * 0.34, 0, Math.PI, false)
    ctx.strokeStyle = '#fdf3dd'
    ctx.lineWidth = 2.5
    ctx.stroke()
    // Small hanging gold drop dot
    ctx.fillStyle = '#d5a145'
    ctx.beginPath()
    ctx.arc(cx, 548, 7, 0, Math.PI * 2)
    ctx.fill()
    // Sunburst emblem centered inside each cream equatorial medallion
    if (i % 2 === 0) {
      drawSunburst(ctx, cx, 435, 21, 8, 8, '#c98827')
      rCtx.fillStyle = '#404040'
      rCtx.beginPath()
      rCtx.arc(cx, 435, 22, 0, Math.PI * 2)
      rCtx.fill()
    } else {
      drawDaisySeal(ctx, cx, 435, 19, '#55877b')
    }
    // Delicate gold celestial dot in crown band
    drawSunburst(ctx, cx, 175, 12, 5, 6, '#f6d181')
    // Upper gore motif (alternating tiny gold stars and crescent moons)
    if (i % 2 === 0) {
      drawSunburst(ctx, cx, 290, 26, 9, 8, '#d49a3a')
      rCtx.fillStyle = '#3c3c3c'
      rCtx.beginPath()
      rCtx.arc(cx, 290, 26, 0, Math.PI * 2)
      rCtx.fill()
    } else {
      ctx.fillStyle = '#fff9ec'
      ctx.strokeStyle = '#d49a3a'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(cx, 290, 18, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#d49a3a'
      ctx.beginPath()
      ctx.arc(cx, 290, 7, 0, Math.PI * 2)
      ctx.fill()
    }
    // Lower skirt scalloped triangles / diamonds
    ctx.fillStyle = '#fdf3df'
    ctx.beginPath()
    ctx.moveTo(cx, 625)
    ctx.lineTo(cx + 15, 648)
    ctx.lineTo(cx, 671)
    ctx.lineTo(cx - 15, 648)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#d5a145'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
  }

  // Fine woven ripstop silk grid bump texture
  bCtx.strokeStyle = 'rgba(200,200,200,0.28)'
  bCtx.lineWidth = 1
  for (let y = 0; y < h; y += 8) {
    bCtx.beginPath()
    bCtx.moveTo(0, y)
    bCtx.lineTo(w, y)
    bCtx.stroke()
  }
  for (let x = 0; x < w; x += 8) {
    bCtx.beginPath()
    bCtx.moveTo(x, 0)
    bCtx.lineTo(x, h)
    bCtx.stroke()
  }

  const map = configureColorTexture(albedoCanvas)
  map.wrapS = T.RepeatWrapping
  const bumpMap = configureDataTexture(bumpCanvas)
  bumpMap.wrapS = T.RepeatWrapping
  const roughnessMap = configureDataTexture(roughCanvas)
  roughnessMap.wrapS = T.RepeatWrapping

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose()
      bumpMap.dispose()
      roughnessMap.dispose()
    }
  }
}

export const createRattanTextures = (): MaterialTextureSet => {
  const size = 512
  const { canvas: albedoCanvas, ctx } = makeCanvas(size, size)
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(size, size)

  ctx.fillStyle = '#6c3c1b'
  ctx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#262626'
  bCtx.fillRect(0, 0, size, size)

  const rows = 16
  const cols = 12
  const rowH = size / rows
  const colW = size / cols

  // Vertical bamboo/willow stakes
  for (let c = 0; c < cols; c++) {
    const x = c * colW + colW * 0.5
    const stakeGrad = ctx.createLinearGradient(x - colW * 0.24, 0, x + colW * 0.24, 0)
    stakeGrad.addColorStop(0, '#78441e')
    stakeGrad.addColorStop(0.5, '#ba793d')
    stakeGrad.addColorStop(1, '#713e19')
    ctx.fillStyle = stakeGrad
    ctx.fillRect(x - colW * 0.22, 0, colW * 0.44, size)
  }

  // Horizontal woven rattan reeds going over/under stakes
  for (let r = 0; r < rows; r++) {
    const yCenter = (r + 0.5) * rowH
    for (let c = -1; c <= cols; c++) {
      const over = (r + c) % 2 === 0
      const xStart = c * colW
      const reedGrad = ctx.createLinearGradient(0, yCenter - rowH * 0.46, 0, yCenter + rowH * 0.46)
      if (over) {
        reedGrad.addColorStop(0, '#8d5124')
        reedGrad.addColorStop(0.28, '#e19f58')
        reedGrad.addColorStop(0.62, '#c87e3c')
        reedGrad.addColorStop(1, '#73401c')
      } else {
        reedGrad.addColorStop(0, '#5a3114')
        reedGrad.addColorStop(0.45, '#9d5e2b')
        reedGrad.addColorStop(1, '#4c280f')
      }
      ctx.fillStyle = reedGrad
      ctx.beginPath()
      ctx.roundRect(xStart + 1, yCenter - rowH * 0.43, colW - 2, rowH * 0.86, 6)
      ctx.fill()

      const bumpGrad = bCtx.createLinearGradient(0, yCenter - rowH * 0.43, 0, yCenter + rowH * 0.43)
      const peak = over ? '#f0f0f0' : '#787878'
      bumpGrad.addColorStop(0, '#3a3a3a')
      bumpGrad.addColorStop(0.5, peak)
      bumpGrad.addColorStop(1, '#323232')
      bCtx.fillStyle = bumpGrad
      bCtx.beginPath()
      bCtx.roundRect(xStart + 1, yCenter - rowH * 0.43, colW - 2, rowH * 0.86, 6)
      bCtx.fill()

      // Fine cane fibers
      ctx.strokeStyle = over ? 'rgba(255, 232, 186, 0.22)' : 'rgba(60, 28, 10, 0.2)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(xStart + 4, yCenter - rowH * 0.14)
      ctx.lineTo(xStart + colW - 4, yCenter - rowH * 0.14)
      ctx.stroke()
    }
  }

  const map = configureColorTexture(albedoCanvas, 2, 1)
  const bumpMap = configureDataTexture(bumpCanvas, 2, 1)
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose()
      bumpMap.dispose()
    }
  }
}

export const createQuiltedLinenTextures = (): MaterialTextureSet => {
  const size = 256
  const { canvas: albedoCanvas, ctx } = makeCanvas(size, size)
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(size, size)

  ctx.fillStyle = '#fbf0dc'
  ctx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#c8c8c8'
  bCtx.fillRect(0, 0, size, size)

  const step = 64
  ctx.strokeStyle = '#dec9a4'
  ctx.lineWidth = 2
  bCtx.strokeStyle = '#4a4a4a'
  bCtx.lineWidth = 3

  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + size, size)
    ctx.moveTo(i, size)
    ctx.lineTo(i + size, 0)
    ctx.stroke()

    bCtx.beginPath()
    bCtx.moveTo(i, 0)
    bCtx.lineTo(i + size, size)
    bCtx.moveTo(i, size)
    bCtx.lineTo(i + size, 0)
    bCtx.stroke()
  }

  const map = configureColorTexture(albedoCanvas, 2, 1)
  const bumpMap = configureDataTexture(bumpCanvas, 2, 1)
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose()
      bumpMap.dispose()
    }
  }
}

export const createLeatherTexture = (): MaterialTextureSet => {
  const size = 256
  const { canvas: albedoCanvas, ctx } = makeCanvas(size, size)
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(size, size)

  ctx.fillStyle = '#6c3e24'
  ctx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  for (let i = 0; i < 640; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1
    const px = Math.abs(x) * size
    const py = Math.abs(y) * size
    const r = 1.5 + (i % 4) * 0.7
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 82, 48, 0.25)' : 'rgba(65, 34, 18, 0.28)'
    ctx.beginPath()
    ctx.arc(px, py, r, 0, Math.PI * 2)
    ctx.fill()

    bCtx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#626262'
    bCtx.beginPath()
    bCtx.arc(px, py, r, 0, Math.PI * 2)
    bCtx.fill()
  }

  const map = configureColorTexture(albedoCanvas, 1, 1)
  const bumpMap = configureDataTexture(bumpCanvas, 1, 1)
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose()
      bumpMap.dispose()
    }
  }
}

export const createGlowSpriteTexture = (): T.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 256)
  const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 124)
  grad.addColorStop(0.0, 'rgba(255, 255, 248, 1)')
  grad.addColorStop(0.18, 'rgba(255, 234, 178, 0.85)')
  grad.addColorStop(0.45, 'rgba(255, 200, 112, 0.32)')
  grad.addColorStop(1.0, 'rgba(255, 180, 90, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  return configureColorTexture(canvas)
}

export const createPetalTexture = (): T.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(128, 128)
  ctx.clearRect(0, 0, 128, 128)
  const grad = ctx.createLinearGradient(64, 12, 64, 116)
  grad.addColorStop(0, '#fffdf7')
  grad.addColorStop(0.65, '#ffe8d8')
  grad.addColorStop(1, '#f4c0b8')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(64, 114)
  ctx.bezierCurveTo(22, 86, 20, 26, 64, 10)
  ctx.bezierCurveTo(108, 26, 106, 86, 64, 114)
  ctx.closePath()
  ctx.fill()
  return configureColorTexture(canvas)
}

export const paintPostcardCanvas = (
  canvas: HTMLCanvasElement,
  note: string,
  moodLabel: string,
  weatherLabel: string,
  starCount: number
) => {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')!

  // Soft warm parchment background (calibrated so zero bloom wash-out in daylight!)
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#f5ead3')
  bg.addColorStop(1, '#e8d5b0')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Fine double border
  ctx.strokeStyle = '#d4b078'
  ctx.lineWidth = 4
  ctx.strokeRect(24, 24, w - 48, h - 48)
  ctx.strokeStyle = 'rgba(212, 176, 120, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, w - 72, h - 72)

  // Header brand + postage stamp
  ctx.fillStyle = '#8b5420'
  ctx.font = '600 26px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_NAME.toUpperCase(), 64, 92)

  ctx.fillStyle = '#6c5643'
  ctx.font = '500 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`${moodLabel} · ${weatherLabel}`, 64, 128)

  // Tiny stamp box top-right
  ctx.fillStyle = '#f3e1bd'
  ctx.strokeStyle = '#c49142'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(w - 196, 62, 126, 86, 8)
  ctx.fill()
  ctx.stroke()
  drawSunburst(ctx, w - 133, 100, 22, 8, 8, '#c98827')
  ctx.fillStyle = '#7e4d17'
  ctx.font = '600 18px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`${starCount} sao`, w - 133, 138)
  ctx.textAlign = 'left'

  // Ruled writing lines
  ctx.strokeStyle = 'rgba(182, 148, 102, 0.35)'
  ctx.lineWidth = 2
  for (let i = 0; i < 4; i++) {
    const ly = 248 + i * 74
    ctx.beginPath()
    ctx.moveTo(64, ly)
    ctx.lineTo(w - 64, ly)
    ctx.stroke()
  }

  // Note quote
  ctx.fillStyle = '#2d1d12'
  ctx.font = 'italic 42px LandingLora, Georgia, serif'
  const lines = wrapTextLines(ctx, note || 'Viết đôi dòng biết ơn để gửi lên bầu trời hôm nay…', w - 136, 4)
  lines.forEach((line, i) => {
    ctx.fillText(line, 68, 232 + i * 74)
  })

  // Footer wax mark
  ctx.fillStyle = '#c97834'
  ctx.beginPath()
  ctx.arc(w - 108, h - 102, 34, 0, Math.PI * 2)
  ctx.fill()
  drawSunburst(ctx, w - 108, h - 102, 17, 7, 8, '#fff4dc')

  ctx.fillStyle = '#8b6f54'
  ctx.font = '500 21px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Chạm thẻ để viết thêm điều cảm tạ hôm nay', 64, h - 94)
}

export const createEnvelopeTexture = (slip: MemorySlipItem): T.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(768, 512)
  const w = 768
  const h = 512

  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#f7ecd6')
  bg.addColorStop(1, '#e8d5b3')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle top envelope flap fold line
  ctx.fillStyle = 'rgba(220, 198, 162, 0.25)'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(w, 0)
  ctx.lineTo(w * 0.5, 168)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(182, 148, 96, 0.45)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Wax seal at tip of flap
  ctx.fillStyle = slip.accentHex
  ctx.beginPath()
  ctx.arc(w * 0.5, 148, 36, 0, Math.PI * 2)
  ctx.fill()
  drawDaisySeal(ctx, w * 0.5, 148, 22, '#fff7e6')

  // Air-mail stripes along bottom edge
  for (let x = 24; x < w - 24; x += 52) {
    ctx.fillStyle = x % 104 === 24 ? slip.accentHex : '#325a66'
    ctx.globalAlpha = 0.65
    ctx.fillRect(x, h - 32, 32, 10)
  }
  ctx.globalAlpha = 1

  // Stamp top-right
  ctx.fillStyle = '#faf0da'
  ctx.strokeStyle = slip.accentHex
  ctx.lineWidth = 2
  ctx.fillRect(w - 156, 36, 118, 66)
  ctx.strokeRect(w - 156, 36, 118, 66)
  ctx.fillStyle = slip.accentHex
  ctx.font = '700 18px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(slip.stampCode, w - 97, 76)
  ctx.textAlign = 'left'

  // Date & mood chip
  ctx.fillStyle = '#7b5f47'
  ctx.font = '600 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`${slip.dateLabel} · ${slip.moodLabel}`, 52, 232)

  // Quote
  ctx.fillStyle = '#2a1c13'
  ctx.font = 'italic 34px LandingLora, Georgia, serif'
  const lines = wrapTextLines(ctx, `“${slip.quote}”`, w - 104, 4)
  lines.forEach((line, i) => {
    ctx.fillText(line, 52, 294 + i * 52)
  })

  return configureColorTexture(canvas)
}

export interface KeepsakePaintInput {
  readonly quote: string
  readonly moodLabel: string
  readonly seal: SealTheme
  readonly palette: PaperPalette
  readonly starCount: number
  readonly dateLabel: string
}

export const paintKeepsakeFront = (canvas: HTMLCanvasElement, input: KeepsakePaintInput) => {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')!
  const p = PAPER_PALETTE_MAP[input.palette]
  const s = SEAL_THEME_MAP[input.seal]

  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, p.topHex)
  bg.addColorStop(1, p.bottomHex)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle decorative sky arc at top-right
  ctx.save()
  ctx.strokeStyle = p.ruleHex
  ctx.lineWidth = 2
  ctx.setLineDash([8, 10])
  ctx.beginPath()
  ctx.arc(w - 220, 220, 290, 0.3, Math.PI * 1.4)
  ctx.stroke()
  ctx.restore()

  // Boarding pass outer frame & perforation divider
  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(30, 30, w - 60, h - 60, 28)
  ctx.stroke()

  const stubX = w - 340
  ctx.save()
  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 3
  ctx.setLineDash([12, 12])
  ctx.beginPath()
  ctx.moveTo(stubX, 68)
  ctx.lineTo(stubX, h - 68)
  ctx.stroke()
  ctx.restore()

  // Crisp punched semicircular ticket notches + perforation line
  ctx.save()
  ctx.fillStyle = p.isDark ? '#0d1528' : '#cbb48c'
  ctx.beginPath()
  ctx.arc(stubX, 30, 22, 0, Math.PI)
  ctx.arc(stubX, h - 30, 22, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Main left section: Brand + Title + Quote
  ctx.fillStyle = s.accentHex
  ctx.font = '700 28px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_NAME.toUpperCase(), 78, 114)

  ctx.fillStyle = p.mutedHex
  ctx.font = '500 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('VÉ BAY CẢM TẠ · BIỂN MÂY ÁNH SÁNG', 78, 152)

  ctx.fillStyle = p.inkHex
  ctx.font = 'italic 52px LandingLora, Georgia, serif'
  const lines = wrapTextLines(
    ctx,
    `“${input.quote || 'Gom từng điều bình dị nhỏ bé thành ánh sáng nâng cả ngày dài.'}”`,
    stubX - 150,
    5
  )
  lines.forEach((line, i) => {
    ctx.fillText(line, 78, 290 + i * 74)
  })

  // Bottom metadata row
  ctx.strokeStyle = p.ruleHex
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(78, h - 170)
  ctx.lineTo(stubX - 52, h - 170)
  ctx.stroke()

  ctx.fillStyle = p.mutedHex
  ctx.font = '600 18px LandingGeist, system-ui, sans-serif'
  ctx.fillText('TÂM TRẠNG', 78, h - 128)
  ctx.fillText('NGÀY GỬI', 298, h - 128)
  ctx.fillText('HÀNH TRÌNH', 572, h - 128)

  ctx.fillStyle = p.inkHex
  ctx.font = '600 28px LandingGeist, system-ui, sans-serif'
  ctx.fillText(input.moodLabel, 78, h - 88)
  ctx.fillText(input.dateLabel, 298, h - 88)
  ctx.fillText('1.200 m', 572, h - 88)

  // Right ticket stub: Wax Seal + Star Counter + Code
  const scx = stubX + (w - stubX - 30) / 2
  ctx.fillStyle = s.waxHex
  ctx.beginPath()
  ctx.arc(scx, 224, 78, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fff5da'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(scx, 224, 62, 0, Math.PI * 2)
  ctx.stroke()
  drawSealEmblem(ctx, input.seal, scx, 224, 42, '#fff7e5')

  ctx.textAlign = 'center'
  ctx.fillStyle = p.inkHex
  ctx.font = '700 44px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`${input.starCount}`, scx, 386)
  ctx.fillStyle = p.mutedHex
  ctx.font = '600 20px LandingGeist, system-ui, sans-serif'
  ctx.fillText('NGÔI SAO TRONG GIỎ', scx, 424)

  ctx.fillStyle = p.inkHex
  ctx.font = '600 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(s.label, scx, 514)
  ctx.fillStyle = p.mutedHex
  ctx.font = '500 18px LandingGeist, system-ui, sans-serif'
  ctx.fillText(s.subtitle, scx, 548)

  // Subtle decorative barcode lines
  ctx.fillStyle = p.inkHex
  ctx.globalAlpha = 0.45
  for (let i = 0; i < 26; i++) {
    const bw = i % 3 === 0 ? 5 : 2
    ctx.fillRect(stubX + 54 + i * 8, h - 148, bw, 58)
  }
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'
}

export const paintKeepsakeBack = (canvas: HTMLCanvasElement, input: KeepsakePaintInput) => {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')!
  const p = PAPER_PALETTE_MAP[input.palette]
  const s = SEAL_THEME_MAP[input.seal]

  const bg = ctx.createLinearGradient(0, h, w, 0)
  bg.addColorStop(0, p.bottomHex)
  bg.addColorStop(1, p.topHex)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(30, 30, w - 60, h - 60, 28)
  ctx.stroke()

  ctx.strokeStyle = p.ruleHex
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(54, 54, w - 108, h - 108, 20)
  ctx.stroke()

  // Center filigree emblem
  const cx = w / 2
  const cy = h / 2 - 42

  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(cx, cy, 134, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = s.waxHex
  ctx.beginPath()
  ctx.arc(cx, cy, 94, 0, Math.PI * 2)
  ctx.fill()
  drawSealEmblem(ctx, input.seal, cx, cy, 56, '#fff8e8')

  ctx.textAlign = 'center'
  ctx.fillStyle = p.inkHex
  ctx.font = 'italic 44px LandingLora, Georgia, serif'
  ctx.fillText('Mỗi điều biết ơn là một làn gió nâng mình bay lên.', cx, cy + 206)

  ctx.fillStyle = p.mutedHex
  ctx.font = '600 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`${BRAND_NAME.toUpperCase()} · LƯU GIỮ TỪ ${input.dateLabel}`, cx, cy + 266)
  ctx.textAlign = 'left'
}

export const saveKeepsakePng = (input: KeepsakePaintInput) => {
  const { canvas } = makeCanvas(1280, 800)
  paintKeepsakeFront(canvas, input)
  const link = document.createElement('a')
  link.download = KEEPSAKE_FILENAME
  link.href = canvas.toDataURL('image/png')
  link.click()
}
