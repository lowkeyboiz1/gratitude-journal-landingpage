import * as T from 'three'
import {
  BRAND_NAME,
  KEEPSAKE_FILENAME,
  PAPER_PALETTE_MAP,
  SEAL_THEME,
  type MemorySlipItem,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium4/constants'

const { PI, sin, cos } = Math

export interface PbrMapSet {
  readonly map: T.CanvasTexture
  readonly bumpMap: T.CanvasTexture
  readonly roughnessMap?: T.CanvasTexture
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

function configureRepeat(tex: T.CanvasTexture, rx: number, ry: number, srgb: boolean): T.CanvasTexture {
  tex.wrapS = T.RepeatWrapping
  tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rx, ry)
  tex.anisotropy = 8
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates a luminous PMREM studio environment so brass, alabaster porcelain,
 * golden stars, ceramic glaze, and the 3D glass phone reflect rich sky + lagoon bounce.
 */
export function buildSanctuaryEnvironment(renderer: T.WebGLRenderer): T.WebGLRenderTarget {
  const pmrem = new T.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new T.Scene()
  envScene.background = new T.Color('#8ec8d2')

  // Top sunlit sky dome light panel
  const skyPanel = new T.Mesh(
    new T.PlaneGeometry(24, 24),
    new T.MeshBasicMaterial({ color: new T.Color('#fff5df').multiplyScalar(1.75), side: T.DoubleSide })
  )
  skyPanel.position.set(0, 11, 0)
  skyPanel.rotation.x = PI / 2
  envScene.add(skyPanel)

  // Warm golden key softbox
  const keyPanel = new T.Mesh(
    new T.PlaneGeometry(14, 10),
    new T.MeshBasicMaterial({ color: new T.Color('#ffdfa0').multiplyScalar(2.4), side: T.DoubleSide })
  )
  keyPanel.position.set(-10, 6, -8)
  keyPanel.lookAt(0, 0, 0)
  envScene.add(keyPanel)

  // Cool turquoise lagoon rim light panel
  const rimPanel = new T.Mesh(
    new T.PlaneGeometry(16, 8),
    new T.MeshBasicMaterial({ color: new T.Color('#6fe2d6').multiplyScalar(1.45), side: T.DoubleSide })
  )
  rimPanel.position.set(11, 3, 7)
  rimPanel.lookAt(0, 0, 0)
  envScene.add(rimPanel)

  // Warm coral-peach fill panel for lively metallic & ceramic highlights
  const fillPanel = new T.Mesh(
    new T.PlaneGeometry(12, 8),
    new T.MeshBasicMaterial({ color: new T.Color('#ffc4a6').multiplyScalar(1.25), side: T.DoubleSide })
  )
  fillPanel.position.set(8, 5, -9)
  fillPanel.lookAt(0, 0, 0)
  envScene.add(fillPanel)

  // Lagoon jade floor bounce
  const floorPanel = new T.Mesh(
    new T.PlaneGeometry(28, 28),
    new T.MeshBasicMaterial({ color: new T.Color('#1d8488').multiplyScalar(0.95), side: T.DoubleSide })
  )
  floorPanel.position.set(0, -9, 0)
  floorPanel.rotation.x = -PI / 2
  envScene.add(floorPanel)

  const target = pmrem.fromScene(envScene, 0.035)
  pmrem.dispose()
  envScene.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.geometry.dispose()
      if (obj.material instanceof T.Material) obj.material.dispose()
    }
  })
  return target
}

/**
 * Woven honey-rattan wicker PBR maps (albedo + bump + roughness)
 */
export function createRattanMaps(): PbrMapSet {
  const size = 512
  const [albedoC, aCtx] = makeCanvas(size, size)
  const [bumpC, bCtx] = makeCanvas(size, size)
  const [roughC, rCtx] = makeCanvas(size, size)

  aCtx.fillStyle = '#5c3114'
  aCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#181818'
  bCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#dadada'
  rCtx.fillRect(0, 0, size, size)

  const rows = 16
  const cols = 8
  const rowH = size / rows
  const colW = size / cols

  // Vertical stakes
  for (let c = 0; c < cols; c++) {
    const cx = c * colW + colW * 0.5
    const grad = aCtx.createLinearGradient(cx - 10, 0, cx + 10, 0)
    grad.addColorStop(0, '#78411b')
    grad.addColorStop(0.5, '#ba7233')
    grad.addColorStop(1, '#6f3b18')
    aCtx.fillStyle = grad
    aCtx.fillRect(cx - 11, 0, 22, size)
  }

  // Interlaced horizontal rattan reeds
  for (let r = 0; r < rows; r++) {
    const y = r * rowH
    const offset = (r % 2) * (colW * 0.5)
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset
      const w = colW * 0.94
      const h = rowH * 0.82

      // Albedo reed dome gradient
      const reedGrad = aCtx.createLinearGradient(x, y, x, y + h)
      reedGrad.addColorStop(0, '#8d4f22')
      reedGrad.addColorStop(0.28, '#dda059')
      reedGrad.addColorStop(0.52, '#f0be7a')
      reedGrad.addColorStop(0.8, '#bd7536')
      reedGrad.addColorStop(1, '#6b3816')

      aCtx.save()
      aCtx.beginPath()
      aCtx.roundRect(x + 2, y + 3, w - 4, h, 8)
      aCtx.fillStyle = reedGrad
      aCtx.fill()

      // Fine lengthwise fiber streaks
      aCtx.strokeStyle = 'rgba(105, 52, 18, 0.22)'
      aCtx.lineWidth = 1
      for (let f = 1; f <= 3; f++) {
        const fy = y + 3 + (h * f) / 4
        aCtx.beginPath()
        aCtx.moveTo(x + 6, fy)
        aCtx.lineTo(x + w - 6, fy)
        aCtx.stroke()
      }
      aCtx.restore()

      // Bump height dome
      const bGrad = bCtx.createLinearGradient(x, y, x, y + h)
      bGrad.addColorStop(0, '#555555')
      bGrad.addColorStop(0.45, '#f2f2f2')
      bGrad.addColorStop(1, '#444444')
      bCtx.beginPath()
      bCtx.roundRect(x + 2, y + 3, w - 4, h, 8)
      bCtx.fillStyle = bGrad
      bCtx.fill()

      // Roughness: smoother glossy center ridge, rougher dark gaps
      rCtx.beginPath()
      rCtx.roundRect(x + 3, y + 4, w - 6, h - 2, 7)
      rCtx.fillStyle = '#929292'
      rCtx.fill()
    }
  }

  return {
    map: configureRepeat(new T.CanvasTexture(albedoC), 3.6, 1.9, true),
    bumpMap: configureRepeat(new T.CanvasTexture(bumpC), 3.6, 1.9, false),
    roughnessMap: configureRepeat(new T.CanvasTexture(roughC), 3.6, 1.9, false)
  }
}

/**
 * Warm honey-cream embroidered linen gingham cloth for the hero basket
 */
export function createGinghamMaps(): PbrMapSet {
  const size = 512
  const [albedoC, aCtx] = makeCanvas(size, size)
  const [bumpC, bCtx] = makeCanvas(size, size)

  const cell = 64
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const gx = (x / cell) % 2 === 0
      const gy = (y / cell) % 2 === 0
      aCtx.fillStyle = gx && gy ? '#efb13a' : gx || gy ? '#fbe2a2' : '#fffdf7'
      aCtx.fillRect(x, y, cell, cell)
    }
  }

  // Subtle woven linen threads
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)
  for (let i = 0; i < size; i += 4) {
    aCtx.fillStyle = i % 8 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(130,85,30,0.05)'
    aCtx.fillRect(i, 0, 1, size)
    aCtx.fillRect(0, i, size, 1)

    bCtx.fillStyle = i % 8 === 0 ? '#a4a4a4' : '#646464'
    bCtx.fillRect(i, 0, 2, size)
    bCtx.fillRect(0, i, size, 2)
  }

  return {
    map: configureRepeat(new T.CanvasTexture(albedoC), 2.4, 2.4, true),
    bumpMap: configureRepeat(new T.CanvasTexture(bumpC), 4.0, 4.0, false)
  }
}

/**
 * Warm Hinoki cedar timber planks with gentle organic grain
 */
export function createHinokiWoodMaps(): PbrMapSet {
  const size = 512
  const [albedoC, aCtx] = makeCanvas(size, size)
  const [bumpC, bCtx] = makeCanvas(size, size)

  aCtx.fillStyle = '#d4a674'
  aCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#888888'
  bCtx.fillRect(0, 0, size, size)

  const planks = 6
  const plankH = size / planks
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH
    const toneShift = (p % 3 - 1) * 8
    aCtx.fillStyle = `rgb(${214 + toneShift}, ${166 + toneShift}, ${116 + Math.round(toneShift * 0.7)})`
    aCtx.fillRect(0, y0, size, plankH - 2)

    // Fine wood grain fibers
    for (let g = 0; g < 18; g++) {
      const gy = y0 + (g / 18) * (plankH - 3)
      aCtx.strokeStyle = g % 3 === 0 ? 'rgba(138, 86, 44, 0.14)' : 'rgba(255, 236, 206, 0.12)'
      aCtx.lineWidth = 1.4
      aCtx.beginPath()
      for (let x = 0; x <= size; x += 32) {
        const wave = sin((x / size) * PI * 2 + p * 1.7 + g * 0.4) * 2.2
        if (x === 0) aCtx.moveTo(x, gy + wave)
        else aCtx.lineTo(x, gy + wave)
      }
      aCtx.stroke()

      bCtx.strokeStyle = g % 2 === 0 ? '#9e9e9e' : '#737373'
      bCtx.lineWidth = 1
      bCtx.beginPath()
      bCtx.moveTo(0, gy)
      bCtx.lineTo(size, gy)
      bCtx.stroke()
    }

    // Crisp plank bevel seam
    aCtx.fillStyle = 'rgba(98, 58, 28, 0.42)'
    aCtx.fillRect(0, y0 + plankH - 2, size, 2)
    bCtx.fillStyle = '#252525'
    bCtx.fillRect(0, y0 + plankH - 2, size, 2)
  }

  return {
    map: configureRepeat(new T.CanvasTexture(albedoC), 2.2, 2.2, true),
    bumpMap: configureRepeat(new T.CanvasTexture(bumpC), 2.2, 2.2, false)
  }
}

/**
 * Sculpted Ivory Alabaster & Travertine stone maps for Monument-Valley arches & courtyard
 */
export function createAlabasterStoneMaps(): PbrMapSet {
  const size = 512
  const [albedoC, aCtx] = makeCanvas(size, size)
  const [bumpC, bCtx] = makeCanvas(size, size)

  const baseGrad = aCtx.createLinearGradient(0, 0, size, size)
  baseGrad.addColorStop(0, '#f8f2e6')
  baseGrad.addColorStop(0.5, '#f2e8d8')
  baseGrad.addColorStop(1, '#ede0cc')
  aCtx.fillStyle = baseGrad
  aCtx.fillRect(0, 0, size, size)

  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  // Soft mineral veining
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * size
    aCtx.strokeStyle = i % 2 === 0 ? 'rgba(186, 166, 138, 0.14)' : 'rgba(255, 255, 252, 0.28)'
    aCtx.lineWidth = 1.5 + (i % 4)
    aCtx.beginPath()
    for (let x = 0; x <= size; x += 24) {
      const dy = sin(x * 0.018 + i * 0.9) * 5 + cos(x * 0.042 - i) * 2
      if (x === 0) aCtx.moveTo(x, y + dy)
      else aCtx.lineTo(x, y + dy)
    }
    aCtx.stroke()
  }

  // Fine mineral grain speckles
  let seed = 4219
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
  for (let i = 0; i < 1600; i++) {
    const px = rand() * size
    const py = rand() * size
    const r = 0.6 + rand() * 1.4
    const light = rand() > 0.5
    aCtx.fillStyle = light ? 'rgba(255,255,255,0.16)' : 'rgba(148,128,104,0.11)'
    aCtx.fillRect(px, py, r, r)
    bCtx.fillStyle = light ? '#969696' : '#6c6c6c'
    bCtx.fillRect(px, py, r, r)
  }

  return {
    map: configureRepeat(new T.CanvasTexture(albedoC), 2.5, 2.5, true),
    bumpMap: configureRepeat(new T.CanvasTexture(bumpC), 2.5, 2.5, false)
  }
}

/**
 * Artisan Celadon-Jade Glaze for waterfall basins & planter rims
 */
export function createCeladonGlazeMap(): T.CanvasTexture {
  const size = 256
  const [c, ctx] = makeCanvas(size, size)
  const g = ctx.createLinearGradient(0, 0, 0, size)
  g.addColorStop(0, '#a8e3d9')
  g.addColorStop(0.48, '#66beb5')
  g.addColorStop(1, '#318987')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.lineWidth = 1
  for (let i = 0; i < 24; i++) {
    ctx.beginPath()
    ctx.moveTo(0, (i / 24) * size)
    ctx.bezierCurveTo(size * 0.3, ((i + 0.5) / 24) * size, size * 0.7, ((i - 0.3) / 24) * size, size, (i / 24) * size)
    ctx.stroke()
  }
  return configureRepeat(new T.CanvasTexture(c), 1, 1, true)
}

/**
 * Soft additive glow sprite for stars, lanterns, and mist
 */
export function createSoftGlowTexture(): T.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.24, 'rgba(255, 250, 232, 0.65)')
  grad.addColorStop(0.58, 'rgba(255, 230, 175, 0.16)')
  grad.addColorStop(1, 'rgba(255, 220, 140, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

/**
 * Delicate blossom petal sprite for floating petals around the sanctuary
 */
export function createPetalSpriteTexture(): T.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64)
  ctx.translate(32, 32)
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.bezierCurveTo(18, -16, 20, 14, 0, 24)
  ctx.bezierCurveTo(-20, 14, -18, -16, 0, -24)
  ctx.closePath()
  const grad = ctx.createRadialGradient(0, -4, 2, 0, 0, 24)
  grad.addColorStop(0, '#fff7f5')
  grad.addColorStop(0.65, '#ffc4c4')
  grad.addColorStop(1, '#f3989e')
  ctx.fillStyle = grad
  ctx.fill()
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines: string[] = []
  let current = words[0]
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length >= maxLines - 1) break
    }
  }
  lines.push(current)
  return lines.slice(0, maxLines)
}

function drawEmblemIcon(ctx: CanvasRenderingContext2D, seal: SealTheme, cx: number, cy: number, radius: number, color: string) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = color
  ctx.strokeStyle = color

  if (seal === SEAL_THEME.STAR) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i * PI) / 5
      const r = i % 2 === 0 ? radius : radius * 0.44
      const x = cos(a) * r
      const y = sin(a) * r
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
  } else if (seal === SEAL_THEME.DAISY) {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI * 2) / 8
      ctx.save()
      ctx.rotate(a)
      ctx.beginPath()
      ctx.ellipse(0, -radius * 0.56, radius * 0.22, radius * 0.42, 0, 0, PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.beginPath()
    ctx.arc(0, 0, radius * 0.28, 0, PI * 2)
    ctx.fillStyle = '#fff5d8'
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(-radius * 0.36, radius * 0.14, radius * 0.34, 0, PI * 2)
    ctx.arc(0, -radius * 0.1, radius * 0.44, 0, PI * 2)
    ctx.arc(radius * 0.4, radius * 0.14, radius * 0.32, 0, PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/**
 * Paints the live open 3D Grati Memo journal spread (left prompt + right user Vietnamese note)
 */
export function paintJournalPages(
  canvas: HTMLCanvasElement,
  noteText: string,
  moodLabel: string,
  promptText: string
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height

  // Warm archival paper base
  ctx.fillStyle = '#fdf7eb'
  ctx.fillRect(0, 0, w, h)

  // Center book gutter shadow
  const gutter = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0)
  gutter.addColorStop(0, 'rgba(130, 96, 56, 0)')
  gutter.addColorStop(0.5, 'rgba(104, 72, 38, 0.24)')
  gutter.addColorStop(1, 'rgba(130, 96, 56, 0)')
  ctx.fillStyle = gutter
  ctx.fillRect(w * 0.44, 0, w * 0.12, h)

  // Left page: Brand crest, mood pill & daily prompt
  ctx.strokeStyle = 'rgba(14, 124, 118, 0.25)'
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, w * 0.42, h - 72)

  ctx.fillStyle = '#0d7a73'
  ctx.font = '600 18px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_NAME.toUpperCase(), 64, 86)

  ctx.fillStyle = '#8b7355'
  ctx.font = '500 16px LandingGeist, system-ui, sans-serif'
  ctx.fillText('Thứ Tư · 30 Tháng 12, 2026', 64, 116)

  // Mood badge pill on left page
  ctx.fillStyle = '#e5f5f2'
  ctx.beginPath()
  ctx.roundRect(64, 140, 170, 38, 19)
  ctx.fill()
  ctx.fillStyle = '#0f6a64'
  ctx.font = '600 17px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`Tâm trạng: ${moodLabel}`, 82, 165)

  drawEmblemIcon(ctx, SEAL_THEME.STAR, 224, 250, 28, '#dfa032')

  ctx.fillStyle = '#5c4b39'
  ctx.font = 'italic 22px LandingLora, Georgia, serif'
  const promptLines = wrapLines(ctx, `“${promptText}”`, w * 0.36, 4)
  promptLines.forEach((line, idx) => {
    ctx.fillText(line, 64, 324 + idx * 34)
  })

  // Right page: Ruled stationery lines + live gratitude note
  const rx = w * 0.55
  const rw = w * 0.39
  ctx.fillStyle = '#9c621b'
  ctx.font = '600 17px LandingGeist, system-ui, sans-serif'
  ctx.fillText('ĐIỀU MÌNH BIẾT ƠN HÔM NAY', rx, 86)

  ctx.strokeStyle = 'rgba(182, 152, 112, 0.32)'
  ctx.lineWidth = 1.5
  for (let row = 0; row < 9; row++) {
    const ly = 148 + row * 40
    ctx.beginPath()
    ctx.moveTo(rx, ly)
    ctx.lineTo(rx + rw, ly)
    ctx.stroke()
  }

  ctx.fillStyle = '#241a12'
  ctx.font = 'italic 24px LandingLora, Georgia, serif'
  const bodyLines = wrapLines(ctx, noteText || 'Viết một điều nhỏ hôm nay khiến lòng bạn dịu lại…', rw - 8, 7)
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, rx + 2, 140 + idx * 40)
  })
}

/**
 * Paints a tactile memory postcard for the 3D Music-Box Carousel
 */
export function paintMemoryCard(canvas: HTMLCanvasElement, slip: MemorySlipItem): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height

  // Warm porcelain paper background
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#fffcf5')
  bg.addColorStop(1, '#f4ebd9')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Inner double border
  ctx.strokeStyle = slip.accent
  ctx.globalAlpha = 0.4
  ctx.lineWidth = 3
  ctx.strokeRect(24, 24, w - 48, h - 48)
  ctx.globalAlpha = 1

  // Accent arch header strip
  ctx.fillStyle = slip.accent
  ctx.beginPath()
  ctx.roundRect(44, 48, 170, 40, 20)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = '600 18px LandingGeist, system-ui, sans-serif'
  ctx.fillText(slip.moodLabel, 66, 74)

  ctx.fillStyle = '#7c6a56'
  ctx.font = '600 18px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(slip.dateLabel, w - 48, 74)
  ctx.textAlign = 'left'

  // Ornamental star divider
  drawEmblemIcon(ctx, SEAL_THEME.STAR, w * 0.5, 152, 26, '#e2a332')

  // Title
  ctx.fillStyle = '#241a12'
  ctx.font = 'italic 700 32px LandingLora, Georgia, serif'
  const titleLines = wrapLines(ctx, slip.title, w - 96, 2)
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 48, 224 + i * 42)
  })

  // Excerpt
  ctx.fillStyle = '#4e3f30'
  ctx.font = '400 24px LandingGeist, system-ui, sans-serif'
  const bodyLines = wrapLines(ctx, `“${slip.excerpt}”`, w - 96, 5)
  bodyLines.forEach((line, i) => {
    ctx.fillText(line, 48, 332 + i * 38)
  })

  // Bottom footer signature
  ctx.strokeStyle = 'rgba(130, 100, 62, 0.25)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(48, h - 86)
  ctx.lineTo(w - 48, h - 86)
  ctx.stroke()

  ctx.fillStyle = '#8b745a'
  ctx.font = '600 17px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`${BRAND_NAME} · Mẩu ký ức`, 48, h - 52)
}

/**
 * Paints the FRONT face of the 3D Keepsake Postcard (1024x1360)
 */
export function paintKeepsakeFront(
  canvas: HTMLCanvasElement,
  message: string,
  moodLabel: string,
  seal: SealTheme,
  paletteId: PaperPalette
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  const pal = PAPER_PALETTE_MAP[paletteId]

  ctx.fillStyle = pal.bgHex
  ctx.fillRect(0, 0, w, h)

  // Soft sunlit corner radial glow
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.22, 20, w * 0.5, h * 0.22, w * 0.7)
  glow.addColorStop(0, paletteId === 'midnight_gold' ? 'rgba(246,200,96,0.16)' : 'rgba(255,210,120,0.22)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  // Architectural Monument-Valley double arch frame
  ctx.strokeStyle = pal.borderHex
  ctx.lineWidth = 4
  ctx.strokeRect(48, 48, w - 96, h - 96)

  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(84, h - 96)
  ctx.lineTo(84, 340)
  ctx.arc(w / 2, 340, w / 2 - 84, PI, 0, false)
  ctx.lineTo(w - 84, h - 96)
  ctx.closePath()
  ctx.stroke()

  // Top emblem
  drawEmblemIcon(ctx, seal, w / 2, 210, 54, pal.accentHex)

  // Header brand
  ctx.fillStyle = pal.accentHex
  ctx.textAlign = 'center'
  ctx.font = '600 28px LandingGeist, system-ui, sans-serif'
  ctx.fillText(BRAND_NAME.toUpperCase(), w / 2, 330)

  // Mood badge
  ctx.fillStyle = pal.mutedHex
  ctx.font = '500 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`Tâm trạng hôm nay · ${moodLabel}`, w / 2, 380)

  // Main gratitude quote
  ctx.fillStyle = pal.inkHex
  ctx.font = 'italic 600 50px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, `“${message.trim() || 'Cảm ơn vì những điều bình dị hôm nay.'}”`, w - 230, 7)
  const startY = 530 - Math.min(lines.length, 6) * 14
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, startY + i * 72)
  })

  // Bottom wax seal & date
  ctx.beginPath()
  ctx.arc(w / 2, h - 220, 44, 0, PI * 2)
  ctx.fillStyle = pal.accentHex
  ctx.fill()
  drawEmblemIcon(ctx, seal, w / 2, h - 220, 22, pal.bgHex)

  ctx.fillStyle = pal.mutedHex
  ctx.font = '500 22px LandingGeist, system-ui, sans-serif'
  ctx.fillText('30 Tháng 12, 2026 · Đảo Thác Ngọc', w / 2, h - 126)
  ctx.textAlign = 'left'
}

/**
 * Paints the BACK face of the 3D Keepsake Postcard
 */
export function paintKeepsakeBack(
  canvas: HTMLCanvasElement,
  moodLabel: string,
  seal: SealTheme,
  paletteId: PaperPalette
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  const pal = PAPER_PALETTE_MAP[paletteId]

  ctx.fillStyle = pal.bgHex
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = pal.borderHex
  ctx.lineWidth = 4
  ctx.strokeRect(48, 48, w - 96, h - 96)

  // Concentric decorative astrolabe rings
  ctx.save()
  ctx.translate(w / 2, h * 0.44)
  ctx.strokeStyle = pal.borderHex
  ctx.globalAlpha = 0.55
  ctx.lineWidth = 2.5
  for (const r of [140, 210, 280]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, PI * 2)
    ctx.stroke()
  }
  ctx.restore()

  drawEmblemIcon(ctx, seal, w / 2, h * 0.44, 72, pal.accentHex)

  ctx.textAlign = 'center'
  ctx.fillStyle = pal.inkHex
  ctx.font = 'italic 600 44px LandingLora, Georgia, serif'
  ctx.fillText('Giữ lại một chút ánh sáng', w / 2, h * 0.72)

  ctx.fillStyle = pal.mutedHex
  ctx.font = '500 24px LandingGeist, system-ui, sans-serif'
  ctx.fillText(`${BRAND_NAME} · Dấu kỷ niệm ${moodLabel}`, w / 2, h * 0.78)
  ctx.fillText('gratimemo.app', w / 2, h - 115)
  ctx.textAlign = 'left'
}

/**
 * Exports a crisp 1024x1360 PNG keepsake file directly to user downloads
 */
export async function saveKeepsakePng(
  message: string,
  moodLabel: string,
  seal: SealTheme,
  paletteId: PaperPalette
): Promise<void> {
  if (typeof document === 'undefined') return
  await document.fonts.ready
  const [canvas] = makeCanvas(1024, 1360)
  paintKeepsakeFront(canvas, message, moodLabel, seal, paletteId)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1))
  if (!blob) throw new Error('Unable to export keepsake PNG')
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = KEEPSAKE_FILENAME
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1200)
}
