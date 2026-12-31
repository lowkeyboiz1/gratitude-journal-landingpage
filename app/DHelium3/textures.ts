import * as T from 'three'
import {
  BRAND_NAME,
  KEEPSAKE_FILENAME,
  PAPER_PALETTE_MAP,
  SEAL_MAP,
  SEAL_THEME,
  type MemorySlipSpec,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium3/constants'

export interface PbrMapSet {
  readonly map: T.CanvasTexture
  readonly bumpMap: T.CanvasTexture
  readonly roughnessMap: T.CanvasTexture
  readonly dispose: () => void
}

function makeSeeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

function wrapTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): T.CanvasTexture {
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = T.RepeatWrapping
  tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 4
  if (isColor) tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines: string[] = []
  let line = words[0]
  for (let i = 1; i < words.length; i++) {
    const candidate = `${line} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate
    } else {
      lines.push(line)
      line = words[i]
      if (lines.length === maxLines - 1) break
    }
  }
  lines.push(line)
  if (lines.length > maxLines) lines.length = maxLines
  const consumedWords = lines.join(' ').split(/\s+/).length
  if (consumedWords < words.length) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,;:!?…]+$/, '')}…`
  }
  return lines
}

// Custom conservatory lightbox environment baked through PMREMGenerator for crisp real reflections on brass, ceramic, water & glass.
export function buildConservatoryEnvironment(renderer: T.WebGLRenderer): T.WebGLRenderTarget {
  const pmrem = new T.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const envScene = new T.Scene()

  // Warm upper conservatory dome shell
  const domeMat = new T.MeshBasicMaterial({ color: '#e9d8c2', side: T.BackSide })
  envScene.add(new T.Mesh(new T.SphereGeometry(24, 24, 16), domeMat))

  // Bright warm sunlit skylight oculus
  const skylight = new T.Mesh(
    new T.CircleGeometry(7.2, 24),
    new T.MeshBasicMaterial({ color: '#fff8ea', side: T.DoubleSide })
  )
  skylight.position.set(0, 14, 0)
  skylight.rotation.x = Math.PI / 2
  envScene.add(skylight)

  // Warm golden key window panel on left-front
  const keyPanel = new T.Mesh(
    new T.PlaneGeometry(14, 9),
    new T.MeshBasicMaterial({ color: '#ffe5b4', side: T.DoubleSide })
  )
  keyPanel.position.set(-12, 7.5, 9)
  keyPanel.lookAt(0, 0, 0)
  envScene.add(keyPanel)

  // Soft cool sky bounce window on right-back
  const coolPanel = new T.Mesh(
    new T.PlaneGeometry(12, 8),
    new T.MeshBasicMaterial({ color: '#b9d8e2', side: T.DoubleSide })
  )
  coolPanel.position.set(13, 6.5, -8)
  coolPanel.lookAt(0, 0, 0)
  envScene.add(coolPanel)

  // Botanical warm floor bounce disc
  const floorBounce = new T.Mesh(
    new T.CircleGeometry(18, 24),
    new T.MeshBasicMaterial({ color: '#5c4b3a', side: T.DoubleSide })
  )
  floorBounce.position.set(0, -8, 0)
  floorBounce.rotation.x = -Math.PI / 2
  envScene.add(floorBounce)

  // Crisp narrow rim highlight strip for metallic brass edges
  const rimStrip = new T.Mesh(
    new T.PlaneGeometry(16, 2.2),
    new T.MeshBasicMaterial({ color: '#fff4d8', side: T.DoubleSide })
  )
  rimStrip.position.set(6, 5, 13)
  rimStrip.lookAt(0, 0, 0)
  envScene.add(rimStrip)

  const target = pmrem.fromScene(envScene, 0.04)
  envScene.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.geometry.dispose()
      if (obj.material instanceof T.Material) obj.material.dispose()
    }
  })
  pmrem.dispose()
  return target
}

export function createTravertineMaps(repeatX = 2, repeatY = 2): PbrMapSet {
  const size = 512
  const rng = makeSeeded(101)
  const [cCol, col] = makeCanvas(size, size)
  const [cBump, bump] = makeCanvas(size, size)
  const [cRough, rough] = makeCanvas(size, size)

  col.fillStyle = '#cab494'
  col.fillRect(0, 0, size, size)
  bump.fillStyle = '#b4b4b4'
  bump.fillRect(0, 0, size, size)
  rough.fillStyle = '#b8b8b8'
  rough.fillRect(0, 0, size, size)

  // Sedimentary stone veins
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.cos(y * 0.13) * 0.35 + (rng() - 0.5) * 0.45
    const alpha = Math.max(0.04, Math.min(0.28, 0.11 + wave * 0.1))
    const warm = rng() > 0.5 ? '#a28765' : '#dfd0b8'
    col.fillStyle = warm
    col.globalAlpha = alpha
    col.fillRect(0, y, size, 2 + Math.floor(rng() * 5))
  }
  col.globalAlpha = 1

  // Subtle mineral pores
  for (let i = 0; i < 650; i++) {
    const x = rng() * size
    const y = rng() * size
    const w = 3 + rng() * 18
    const h = 1 + rng() * 3.2
    const darkness = 0.06 + rng() * 0.12
    col.fillStyle = `rgba(148, 121, 92, ${darkness})`
    col.fillRect(x, y, w, h)
    bump.fillStyle = `rgba(55, 55, 55, ${darkness * 2.2})`
    bump.fillRect(x, y, w, h)
    rough.fillStyle = `rgba(218, 218, 218, ${darkness * 2.5})`
    rough.fillRect(x, y, w, h)
  }

  // Fine warm speckle
  for (let i = 0; i < 1400; i++) {
    const x = rng() * size
    const y = rng() * size
    const r = 0.6 + rng() * 1.4
    col.fillStyle = rng() > 0.5 ? 'rgba(255,250,240,0.22)' : 'rgba(130,104,76,0.12)'
    col.fillRect(x, y, r, r)
  }

  const map = wrapTexture(cCol, repeatX, repeatY, true)
  const bumpMap = wrapTexture(cBump, repeatX, repeatY, false)
  const roughnessMap = wrapTexture(cRough, repeatX, repeatY, false)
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

export function createRattanMaps(repeatX = 4, repeatY = 2): PbrMapSet {
  const size = 512
  const rng = makeSeeded(202)
  const [cCol, col] = makeCanvas(size, size)
  const [cBump, bump] = makeCanvas(size, size)
  const [cRough, rough] = makeCanvas(size, size)

  col.fillStyle = '#43200b'
  col.fillRect(0, 0, size, size)
  bump.fillStyle = '#181818'
  bump.fillRect(0, 0, size, size)
  rough.fillStyle = '#d4d4d4'
  rough.fillRect(0, 0, size, size)

  const cols = 8
  const rows = 12
  const cellW = size / cols
  const cellH = size / rows

  // Under/over interlaced deep caramel-honey rattan bands
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const over = (r + c) % 2 === 0
      const x = c * cellW
      const y = r * cellH
      if (over) {
        const grad = col.createLinearGradient(x, y, x, y + cellH)
        const hueShift = (rng() - 0.5) * 14
        grad.addColorStop(0, `rgb(${118 + hueShift}, ${64 + hueShift * 0.4}, 24)`)
        grad.addColorStop(0.28, `rgb(${176 + hueShift}, ${112 + hueShift * 0.5}, 48)`)
        grad.addColorStop(0.55, `rgb(${202 + hueShift}, ${134 + hueShift * 0.5}, 62)`)
        grad.addColorStop(0.88, `rgb(${144 + hueShift}, ${84 + hueShift * 0.4}, 32)`)
        grad.addColorStop(1, '#4f280e')
        col.fillStyle = grad
        roundRect(col, x - 3, y + 2.5, cellW + 6, cellH - 5, 7)
        col.fill()

        const bGrad = bump.createLinearGradient(x, y, x, y + cellH)
        bGrad.addColorStop(0, '#505050')
        bGrad.addColorStop(0.45, '#f0f0f0')
        bGrad.addColorStop(1, '#4a4a4a')
        bump.fillStyle = bGrad
        roundRect(bump, x - 3, y + 2.5, cellW + 6, cellH - 5, 7)
        bump.fill()

        rough.fillStyle = '#8f8f8f'
        roundRect(rough, x - 3, y + 2.5, cellW + 6, cellH - 5, 7)
        rough.fill()

        // Natural fiber streaks along reed
        col.strokeStyle = 'rgba(120, 62, 22, 0.24)'
        col.lineWidth = 1
        for (let s = 0; s < 3; s++) {
          const sy = y + 8 + s * (cellH - 16) / 2
          col.beginPath()
          col.moveTo(x, sy)
          col.lineTo(x + cellW, sy + (rng() - 0.5) * 2)
          col.stroke()
        }
      } else {
        // Vertical stake showing through crevice
        const grad = col.createLinearGradient(x, y, x + cellW, y)
        grad.addColorStop(0, '#5d3214')
        grad.addColorStop(0.32, '#c8803c')
        grad.addColorStop(0.55, '#dfa05b')
        grad.addColorStop(0.85, '#aa652b')
        grad.addColorStop(1, '#4f2810')
        col.fillStyle = grad
        roundRect(col, x + 5, y - 3, cellW - 10, cellH + 6, 6)
        col.fill()

        const bGrad = bump.createLinearGradient(x, y, x + cellW, y)
        bGrad.addColorStop(0, '#3a3a3a')
        bGrad.addColorStop(0.5, '#c8c8c8')
        bGrad.addColorStop(1, '#363636')
        bump.fillStyle = bGrad
        roundRect(bump, x + 5, y - 3, cellW - 10, cellH + 6, 6)
        bump.fill()

        rough.fillStyle = '#a8a8a8'
        roundRect(rough, x + 5, y - 3, cellW - 10, cellH + 6, 6)
        rough.fill()
      }
    }
  }

  const map = wrapTexture(cCol, repeatX, repeatY, true)
  const bumpMap = wrapTexture(cBump, repeatX, repeatY, false)
  const roughnessMap = wrapTexture(cRough, repeatX, repeatY, false)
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

export function createOakWoodMaps(repeatX = 1, repeatY = 1): PbrMapSet {
  const size = 512
  const rng = makeSeeded(303)
  const [cCol, col] = makeCanvas(size, size)
  const [cBump, bump] = makeCanvas(size, size)
  const [cRough, rough] = makeCanvas(size, size)

  col.fillStyle = '#8b5b34'
  col.fillRect(0, 0, size, size)
  bump.fillStyle = '#999999'
  bump.fillRect(0, 0, size, size)
  rough.fillStyle = '#7f7f7f'
  rough.fillRect(0, 0, size, size)

  for (let i = 0; i < 240; i++) {
    const baseY = (i / 240) * size
    const amp = 2 + rng() * 5.5
    const freq = 0.008 + rng() * 0.012
    const phase = rng() * Math.PI * 2
    const tone = rng() > 0.45 ? 'rgba(92,56,28,0.17)' : 'rgba(218,176,128,0.16)'
    col.strokeStyle = tone
    col.lineWidth = 1 + rng() * 2.5
    col.beginPath()
    bump.strokeStyle = rng() > 0.5 ? 'rgba(65,65,65,0.2)' : 'rgba(180,180,180,0.16)'
    bump.lineWidth = 1.2
    bump.beginPath()
    for (let x = 0; x <= size; x += 16) {
      const y = baseY + Math.sin(x * freq + phase) * amp
      if (x === 0) {
        col.moveTo(x, y)
        bump.moveTo(x, y)
      } else {
        col.lineTo(x, y)
        bump.lineTo(x, y)
      }
    }
    col.stroke()
    bump.stroke()
  }

  for (let i = 0; i < 90; i++) {
    const x = rng() * size
    const y = rng() * size
    rough.fillStyle = `rgba(115, 115, 115, ${0.15 + rng() * 0.25})`
    rough.fillRect(x, y, 25 + rng() * 50, 2)
  }

  const map = wrapTexture(cCol, repeatX, repeatY, true)
  const bumpMap = wrapTexture(cBump, repeatX, repeatY, false)
  const roughnessMap = wrapTexture(cRough, repeatX, repeatY, false)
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

export function createLinenMaps(tintHex = '#faf2e4', repeatX = 3, repeatY = 3): PbrMapSet {
  const size = 256
  const rng = makeSeeded(404)
  const [cCol, col] = makeCanvas(size, size)
  const [cBump, bump] = makeCanvas(size, size)
  const [cRough, rough] = makeCanvas(size, size)

  col.fillStyle = tintHex
  col.fillRect(0, 0, size, size)
  bump.fillStyle = '#808080'
  bump.fillRect(0, 0, size, size)
  rough.fillStyle = '#dcdcdc'
  rough.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += 4) {
    col.fillStyle = `rgba(155, 130, 102, ${0.03 + rng() * 0.045})`
    col.fillRect(0, y, size, 1.5)
    bump.fillStyle = 'rgba(205,205,205,0.22)'
    bump.fillRect(0, y, size, 1.5)
  }
  for (let x = 0; x < size; x += 4) {
    col.fillStyle = `rgba(155, 130, 102, ${0.025 + rng() * 0.04})`
    col.fillRect(x, 0, 1.5, size)
    bump.fillStyle = 'rgba(70,70,70,0.2)'
    bump.fillRect(x, 0, 1.5, size)
  }

  const map = wrapTexture(cCol, repeatX, repeatY, true)
  const bumpMap = wrapTexture(cBump, repeatX, repeatY, false)
  const roughnessMap = wrapTexture(cRough, repeatX, repeatY, false)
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

export function createCeladonGlazeTexture(baseHex = '#6c988e'): T.CanvasTexture {
  const size = 256
  const rng = makeSeeded(505)
  const [c, ctx] = makeCanvas(size, size)
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0, '#9fc2b7')
  grad.addColorStop(0.55, baseHex)
  grad.addColorStop(1, '#486e66')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Subtle ceramic crackle glaze filaments
  ctx.strokeStyle = 'rgba(244, 249, 244, 0.22)'
  ctx.lineWidth = 0.85
  for (let i = 0; i < 42; i++) {
    let x = rng() * size
    let y = rng() * size
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 44
      y += (rng() - 0.5) * 44
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // Gentle mineral flecks
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,245,0.12)' : 'rgba(30,52,48,0.14)'
    ctx.beginPath()
    ctx.arc(rng() * size, rng() * size, 0.6 + rng() * 1.4, 0, Math.PI * 2)
    ctx.fill()
  }

  return wrapTexture(c, 1, 1, true)
}

export function createSoftGlowTexture(): T.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.22, 'rgba(255,248,225,0.72)')
  g.addColorStop(0.55, 'rgba(255,222,150,0.2)')
  g.addColorStop(1, 'rgba(255,222,150,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

export function createPetalSpriteTexture(): T.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64)
  ctx.translate(32, 32)
  const g = ctx.createRadialGradient(0, -6, 2, 0, 2, 26)
  g.addColorStop(0, 'rgba(255, 253, 244, 0.98)')
  g.addColorStop(0.65, 'rgba(255, 238, 205, 0.85)')
  g.addColorStop(1, 'rgba(255, 224, 175, 0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2)
  ctx.fill()
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createBrassMedallionTexture(): T.CanvasTexture {
  const size = 256
  const [c, ctx] = makeCanvas(size, size)
  const g = ctx.createRadialGradient(96, 86, 12, 128, 128, 128)
  g.addColorStop(0, '#fff3cf')
  g.addColorStop(0.45, '#e5b961')
  g.addColorStop(1, '#a97422')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  ctx.strokeStyle = 'rgba(116, 70, 12, 0.65)'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(128, 128, 108, 0, Math.PI * 2)
  ctx.stroke()

  ctx.setLineDash([4, 6])
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(128, 128, 94, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Embossed 5-point star center
  ctx.fillStyle = '#7f4d10'
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const r = i % 2 === 0 ? 44 : 19
    const px = 128 + Math.cos(a) * r
    const py = 120 + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()

  ctx.font = '600 26px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#6c3e0a'
  ctx.fillText('GM', 128, 198)

  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function createOpenJournalPageTexture(): T.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384)
  ctx.fillStyle = '#fcf6e8'
  ctx.fillRect(0, 0, 512, 384)

  // Center binding crease shadow
  const gutter = ctx.createLinearGradient(224, 0, 288, 0)
  gutter.addColorStop(0, 'rgba(130, 98, 66, 0)')
  gutter.addColorStop(0.5, 'rgba(105, 76, 48, 0.3)')
  gutter.addColorStop(1, 'rgba(130, 98, 66, 0)')
  ctx.fillStyle = gutter
  ctx.fillRect(224, 0, 64, 384)

  // Ruled delicate lines on both pages
  ctx.strokeStyle = 'rgba(176, 146, 108, 0.32)'
  ctx.lineWidth = 1.4
  for (let y = 74; y < 342; y += 26) {
    ctx.beginPath()
    ctx.moveTo(28, y)
    ctx.lineTo(234, y)
    ctx.moveTo(278, y)
    ctx.lineTo(484, y)
    ctx.stroke()
  }

  ctx.fillStyle = '#9c6e38'
  ctx.font = 'italic 600 18px LandingLora, Georgia, serif'
  ctx.fillText('Điều biết ơn hôm nay', 32, 48)
  ctx.fillText('Ghi nhớ nhỏ', 282, 48)

  ctx.fillStyle = '#4e3927'
  ctx.font = 'italic 15px LandingLora, Georgia, serif'
  ctx.fillText('“Bữa cơm nóng cả nhà.”', 32, 96)
  ctx.fillText('“Nắng mai qua vòm kính.”', 32, 122)
  ctx.fillText('“Tách trà gừng thơm dịu.”', 282, 96)

  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function paintDraftCardCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  moodLabel: string,
  accentHex: string
) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#fffdf7')
  bg.addColorStop(1, '#f7e9cb')
  ctx.fillStyle = bg
  roundRect(ctx, 10, 10, w - 20, h - 20, 28)
  ctx.fill()

  ctx.strokeStyle = 'rgba(182, 138, 68, 0.45)'
  ctx.lineWidth = 3
  roundRect(ctx, 26, 26, w - 52, h - 52, 18)
  ctx.stroke()

  // Mood dot & label
  ctx.fillStyle = accentHex
  ctx.beginPath()
  ctx.arc(62, 66, 9, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#735436'
  ctx.font = '600 22px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(`Cảm xúc: ${moodLabel}`, 84, 74)

  ctx.strokeStyle = 'rgba(182, 138, 68, 0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(52, 102)
  ctx.lineTo(w - 52, 102)
  ctx.stroke()

  const content =
    text.trim().length > 0 ? text.trim() : 'Hãy viết một điều nhỏ khiến lòng bạn thấy ấm áp hôm nay…'
  ctx.fillStyle = text.trim().length > 0 ? '#2b1c12' : '#967c63'
  ctx.font = 'italic 30px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, content, w - 112, 4)
  lines.forEach((line, idx) => {
    ctx.fillText(line, 56, 166 + idx * 46)
  })

  ctx.fillStyle = '#a37b4b'
  ctx.font = '500 18px LandingGeist, system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(BRAND_NAME, w - 56, h - 48)
}

export function paintMemorySlipCanvas(canvas: HTMLCanvasElement, slip: MemorySlipSpec) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#fffdf8')
  bg.addColorStop(1, '#f4e8d2')
  ctx.fillStyle = bg
  roundRect(ctx, 8, 8, w - 16, h - 16, 22)
  ctx.fill()

  ctx.strokeStyle = 'rgba(176, 142, 88, 0.42)'
  ctx.lineWidth = 2.5
  roundRect(ctx, 22, 22, w - 44, h - 44, 14)
  ctx.stroke()

  // Envelope top fold shading
  ctx.fillStyle = 'rgba(214, 186, 140, 0.28)'
  ctx.beginPath()
  ctx.moveTo(22, 22)
  ctx.lineTo(w / 2, 118)
  ctx.lineTo(w - 22, 22)
  ctx.closePath()
  ctx.fill()

  // Small wax seal circle (no cross)
  ctx.fillStyle = slip.accentHex
  ctx.beginPath()
  ctx.arc(w / 2, 112, 26, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(w / 2, 112, 18, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#fff9ee'
  ctx.beginPath()
  ctx.arc(w / 2, 112, 5, 0, Math.PI * 2)
  ctx.fill()

  // Date & mood pill
  ctx.textAlign = 'center'
  ctx.fillStyle = slip.accentHex
  ctx.font = '600 20px LandingGeist, system-ui, sans-serif'
  ctx.fillText(slip.dateLabel, w / 2, 182)

  ctx.fillStyle = '#73583f'
  ctx.font = '500 18px LandingGeist, system-ui, sans-serif'
  ctx.fillText(slip.moodLabel.toUpperCase(), w / 2, 212)

  // Quote
  ctx.fillStyle = '#261a11'
  ctx.font = 'italic 26px LandingLora, Georgia, serif'
  const lines = wrapLines(ctx, `“${slip.quote}”`, w - 82, 4)
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, 276 + idx * 42)
  })

  // Footer
  ctx.fillStyle = '#997349'
  ctx.font = '500 17px LandingGeist, system-ui, sans-serif'
  ctx.fillText(slip.title, w / 2, h - 48)
}

function drawBotanicalSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  seal: SealTheme
) {
  const spec = SEAL_MAP[seal]
  ctx.save()
  ctx.translate(cx, cy)

  // Scalloped outer wax disc
  ctx.fillStyle = spec.accentHex
  ctx.beginPath()
  const lobes = 16
  for (let i = 0; i <= lobes * 2; i++) {
    const a = (i * Math.PI) / lobes
    const rad = i % 2 === 0 ? r * 1.06 : r * 0.94
    const px = Math.cos(a) * rad
    const py = Math.sin(a) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,248,230,0.65)'
  ctx.lineWidth = r * 0.08
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#fffaf0'
  if (seal === SEAL_THEME.DAISY) {
    for (let i = 0; i < 8; i++) {
      ctx.save()
      ctx.rotate((i * Math.PI) / 4)
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.3, r * 0.13, r * 0.24, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = '#ffcf54'
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2)
    ctx.fill()
  } else if (seal === SEAL_THEME.STAR) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const rad = i % 2 === 0 ? r * 0.48 : r * 0.22
      const px = Math.cos(a) * rad
      const py = Math.sin(a) * rad
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(-r * 0.18, r * 0.08, r * 0.22, 0, Math.PI * 2)
    ctx.arc(r * 0.02, -r * 0.06, r * 0.26, 0, Math.PI * 2)
    ctx.arc(r * 0.22, r * 0.09, r * 0.2, 0, Math.PI * 2)
    ctx.fillRect(-r * 0.2, r * 0.04, r * 0.42, r * 0.25)
    ctx.fill()
  }
  ctx.restore()
}

export interface KeepsakePaintInput {
  readonly message: string
  readonly moodLabel: string
  readonly dateLabel: string
  readonly starCount: number
  readonly seal: SealTheme
  readonly palette: PaperPalette
}

export function paintKeepsakeFront(canvas: HTMLCanvasElement, input: KeepsakePaintInput) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height
  const p = PAPER_PALETTE_MAP[input.palette]
  const scale = w / 768

  const bg = ctx.createLinearGradient(0, 0, w * 0.4, h)
  bg.addColorStop(0, p.topHex)
  bg.addColorStop(1, p.bottomHex)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle cotton fiber speckles
  const rng = makeSeeded(707)
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = input.palette === 'sapphire' ? 'rgba(255,244,214,0.04)' : 'rgba(130,96,60,0.035)'
    ctx.fillRect(rng() * w, rng() * h, 2 * scale, 2 * scale)
  }

  // Ornamental double gold-foil frame
  ctx.strokeStyle = p.foilHex
  ctx.lineWidth = 4 * scale
  roundRect(ctx, 38 * scale, 38 * scale, w - 76 * scale, h - 76 * scale, 32 * scale)
  ctx.stroke()

  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 2 * scale
  roundRect(ctx, 56 * scale, 56 * scale, w - 112 * scale, h - 112 * scale, 22 * scale)
  ctx.stroke()

  // Corner botanical dots
  const corners = [
    [76 * scale, 76 * scale],
    [w - 76 * scale, 76 * scale],
    [76 * scale, h - 76 * scale],
    [w - 76 * scale, h - 76 * scale]
  ]
  ctx.fillStyle = p.foilHex
  corners.forEach(([cx, cy]) => {
    ctx.beginPath()
    ctx.arc(cx, cy, 5.5 * scale, 0, Math.PI * 2)
    ctx.fill()
  })

  // Top seal
  drawBotanicalSeal(ctx, w / 2, 168 * scale, 58 * scale, input.seal)

  ctx.textAlign = 'center'
  ctx.fillStyle = p.foilHex
  ctx.font = `600 ${21 * scale}px LandingGeist, system-ui, sans-serif`
  ctx.fillText('THẺ CẢM TẠ KỶ NIỆM', w / 2, 272 * scale)

  ctx.fillStyle = p.mutedHex
  ctx.font = `500 ${20 * scale}px LandingGeist, system-ui, sans-serif`
  ctx.fillText(`${input.dateLabel} · ${input.moodLabel}`, w / 2, 308 * scale)

  // Rule
  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 1.6 * scale
  ctx.beginPath()
  ctx.moveTo(220 * scale, 344 * scale)
  ctx.lineTo(w - 220 * scale, 344 * scale)
  ctx.stroke()

  // Quote body
  const messageText =
    input.message.trim() || 'Tối nay cả nhà ngồi ăn cơm cùng nhau, bình an và chẳng ai phải vội.'
  ctx.fillStyle = p.inkHex
  ctx.font = `italic ${42 * scale}px LandingLora, Georgia, serif`
  const lines = wrapLines(ctx, `“${messageText}”`, w - 160 * scale, 6)
  const startY = 448 * scale + Math.max(0, (4 - lines.length) * 28 * scale)
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * 64 * scale)
  })

  // Bottom emblem + star tally
  ctx.strokeStyle = p.borderHex
  ctx.lineWidth = 1.5 * scale
  ctx.beginPath()
  ctx.moveTo(148 * scale, h - 168 * scale)
  ctx.lineTo(w - 148 * scale, h - 168 * scale)
  ctx.stroke()

  ctx.fillStyle = p.mutedHex
  ctx.font = `500 ${20 * scale}px LandingGeist, system-ui, sans-serif`
  ctx.fillText(`Đã lưu ${input.starCount} ngôi sao trong giỏ`, w / 2, h - 122 * scale)

  ctx.fillStyle = p.foilHex
  ctx.font = `600 ${24 * scale}px LandingGeist, system-ui, sans-serif`
  ctx.fillText(BRAND_NAME, w / 2, h - 82 * scale)
}

export function paintKeepsakeBack(canvas: HTMLCanvasElement, palette: PaperPalette) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const h = canvas.height
  const p = PAPER_PALETTE_MAP[palette]
  const scale = w / 768

  ctx.fillStyle = p.stripeB
  ctx.fillRect(0, 0, w, h)

  // Soft woven linen gingham pattern
  const step = 64 * scale
  ctx.fillStyle = p.stripeA
  ctx.globalAlpha = palette === 'sapphire' ? 0.16 : 0.24
  for (let x = 0; x < w; x += step * 2) ctx.fillRect(x, 0, step, h)
  for (let y = 0; y < h; y += step * 2) ctx.fillRect(0, y, w, step)
  ctx.globalAlpha = 1

  // Solid center medallion panel
  ctx.fillStyle = p.topHex
  roundRect(ctx, 84 * scale, 118 * scale, w - 168 * scale, h - 236 * scale, 36 * scale)
  ctx.fill()

  ctx.strokeStyle = p.foilHex
  ctx.lineWidth = 4 * scale
  roundRect(ctx, 98 * scale, 132 * scale, w - 196 * scale, h - 264 * scale, 28 * scale)
  ctx.stroke()

  // Engraved miniature basket illustration
  ctx.save()
  ctx.translate(w / 2, h * 0.44)
  ctx.strokeStyle = p.foilHex
  ctx.lineWidth = 5 * scale
  // Handle arc
  ctx.beginPath()
  ctx.arc(0, -18 * scale, 92 * scale, Math.PI, 0, false)
  ctx.stroke()
  // Bowl outline
  ctx.fillStyle = p.bottomHex
  ctx.beginPath()
  ctx.moveTo(-124 * scale, -18 * scale)
  ctx.quadraticCurveTo(-110 * scale, 118 * scale, -66 * scale, 128 * scale)
  ctx.lineTo(66 * scale, 128 * scale)
  ctx.quadraticCurveTo(110 * scale, 118 * scale, 124 * scale, -18 * scale)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Subtle weave arcs
  ctx.lineWidth = 2.5 * scale
  for (let row = 0; row < 4; row++) {
    const yy = (16 + row * 26) * scale
    ctx.beginPath()
    ctx.moveTo((-108 + row * 10) * scale, yy)
    ctx.quadraticCurveTo(0, yy + 10 * scale, (108 - row * 10) * scale, yy)
    ctx.stroke()
  }

  // Three golden stars peeking above rim
  const starOffsets = [
    [-46, -42, 22],
    [0, -68, 30],
    [48, -36, 20]
  ]
  ctx.fillStyle = p.foilHex
  starOffsets.forEach(([ox, oy, sr]) => {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const rad = (i % 2 === 0 ? sr : sr * 0.45) * scale
      const px = ox * scale + Math.cos(a) * rad
      const py = oy * scale + Math.sin(a) * rad
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  })
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.fillStyle = p.inkHex
  ctx.font = `italic ${38 * scale}px LandingLora, Georgia, serif`
  ctx.fillText('Mỗi ngày một điều nhỏ', w / 2, h * 0.72)

  ctx.fillStyle = p.foilHex
  ctx.font = `600 ${24 * scale}px LandingGeist, system-ui, sans-serif`
  ctx.fillText(BRAND_NAME.toUpperCase(), w / 2, h * 0.79)
}

export function saveKeepsakePng(input: KeepsakePaintInput) {
  const [canvas] = makeCanvas(1200, 1600)
  paintKeepsakeFront(canvas, input)
  const link = document.createElement('a')
  link.download = KEEPSAKE_FILENAME
  link.href = canvas.toDataURL('image/png')
  link.click()
}
