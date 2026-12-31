import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { screens, type Screen } from '@landingpage/app/content'
import { MEMORY_SLIPS, type PaperPalette, type SealTheme } from '@landingpage/app/DHelium5/constants'
import {
  createEnvelopeTexture,
  paintKeepsakeBack,
  paintKeepsakeFront,
  paintPostcardCanvas,
  type KeepsakePaintInput
} from '@landingpage/app/DHelium5/textures'

const { PI, sin, cos } = Math
const TAU = PI * 2

export interface WritingFolioRig {
  readonly group: T.Group
  readonly hitCard: T.Mesh
  readonly updateContent: (note: string, moodLabel: string, weatherLabel: string, starCount: number) => void
  readonly update: (time: number, dt: number, visibleTarget: number, draftLength: number) => void
  readonly dispose: () => void
}

export const createWritingFolio = (glowTex: T.CanvasTexture): WritingFolioRig => {
  const group = new T.Group()
  group.name = 'writing_folio_prop'
  group.position.set(-2.22, 0.56, 0.96)
  group.rotation.set(-0.08, 0.34, 0.03)
  group.visible = false

  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  paintPostcardCanvas(canvas, '', 'Vui vẻ', 'Nắng sớm vàng', 5)
  tex.needsUpdate = true

  // Carved walnut backing clipboard + brass frame clip
  const walnutMat = new T.MeshStandardMaterial({ color: '#4d2e1c', roughness: 0.54, metalness: 0.08 })
  const brassMat = new T.MeshStandardMaterial({ color: '#d8aa54', metalness: 0.88, roughness: 0.24 })

  const board = new T.Mesh(new RoundedBoxGeometry(1.78, 1.18, 0.052, 3, 0.04), walnutMat)
  board.castShadow = true
  group.add(board)

  const clipBar = new T.Mesh(new RoundedBoxGeometry(0.56, 0.11, 0.068, 2, 0.022), brassMat)
  clipBar.position.set(0, 0.54, 0.03)
  group.add(clipBar)

  // Live canvas-textured parchment postcard (crisp, fog-free, zero glare)
  const cardMat = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.06,
    fog: false
  })
  const hitCard = new T.Mesh(new T.PlaneGeometry(1.62, 1.01), cardMat)
  hitCard.position.set(0, -0.02, 0.03)
  group.add(hitCard)

  // Floating brass fountain pen gently poised beside corner
  const penGroup = new T.Group()
  const penBody = new T.Mesh(new T.CylinderGeometry(0.024, 0.018, 0.62, 12), walnutMat)
  const penBand = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.06, 12), brassMat)
  penBand.position.y = -0.18
  const penNib = new T.Mesh(new T.ConeGeometry(0.02, 0.12, 8), brassMat)
  penNib.rotation.x = PI
  penNib.position.y = -0.36
  penGroup.add(penBody, penBand, penNib)
  penGroup.position.set(0.92, -0.18, 0.22)
  penGroup.rotation.set(0.18, 0.12, -0.45)
  group.add(penGroup)

  const nibGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#ffdf86',
      opacity: 0.35,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  nibGlow.position.set(0, -0.38, 0)
  nibGlow.scale.setScalar(0.45)
  penGroup.add(nibGlow)

  let lastKey = ''
  let visAlpha = 0

  return {
    group,
    hitCard,
    updateContent: (note, moodLabel, weatherLabel, starCount) => {
      const key = `${note}|${moodLabel}|${weatherLabel}|${starCount}`
      if (key === lastKey) return
      lastKey = key
      paintPostcardCanvas(canvas, note, moodLabel, weatherLabel, starCount)
      tex.needsUpdate = true
    },
    update: (time, dt, visibleTarget, draftLength) => {
      const safeDt = Math.min(dt, 0.05)
      visAlpha = T.MathUtils.damp(visAlpha, visibleTarget, 5.2, safeDt)
      group.visible = visAlpha > 0.02
      if (!group.visible) return
      // Gentle vertical slide + fade (NO scale bounce zoom!)
      group.position.y = 0.56 + (1 - visAlpha) * -0.42 + sin(time * 0.85) * 0.05
      group.rotation.y = 0.34 + sin(time * 0.42) * 0.04
      board.material.opacity = visAlpha
      board.material.transparent = visAlpha < 0.99
      cardMat.opacity = visAlpha
      cardMat.transparent = visAlpha < 0.99
      penGroup.position.y = -0.18 + sin(time * 1.6) * 0.045
      const typing = draftLength > 0 ? 1 : 0
      penGroup.rotation.z = -0.45 + sin(time * (typing ? 7.5 : 1.4)) * (typing ? 0.09 : 0.03)
      nibGlow.material.opacity = (0.22 + typing * 0.45) * visAlpha
    },
    dispose: () => {
      tex.dispose()
      group.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
          if (obj instanceof T.Mesh) obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
    }
  }
}

export interface MemoryCarouselRig {
  readonly group: T.Group
  readonly carouselHitGroup: T.Group
  readonly phoneFace: T.Mesh
  readonly updateMemory: (memoryIndex: number, screenId: Screen) => void
  readonly update: (time: number, dt: number, visibleTarget: number) => void
  readonly dispose: () => void
}

export const createMemoryMailCarousel = (onTextureReady: () => void): MemoryCarouselRig => {
  const group = new T.Group()
  group.name = 'memory_mail_carousel'
  group.visible = false

  const carouselHitGroup = new T.Group()
  const brassMat = new T.MeshStandardMaterial({ color: '#d8aa54', metalness: 0.88, roughness: 0.24 })

  // Subtle brass orbital rail connecting the 3 floating memory envelopes (strictly clears basket!)
  const ringRadius = 2.74
  const orbitalRail = new T.Mesh(new T.TorusGeometry(ringRadius, 0.016, 8, 96), brassMat)
  orbitalRail.rotation.x = PI / 2
  orbitalRail.position.y = 0.56
  group.add(orbitalRail)

  // 3 floating wax-sealed envelopes arrayed at 120° around the orbital ring
  const envTexes = MEMORY_SLIPS.map((slip) => createEnvelopeTexture(slip))
  const envMats = envTexes.map(
    (map) =>
      new T.MeshStandardMaterial({
        map,
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.06,
        fog: false
      })
  )
  const backPaperMat = new T.MeshStandardMaterial({ color: '#f5e8cf', roughness: 0.82 })
  const envBodyGeo = new RoundedBoxGeometry(1.56, 1.04, 0.042, 3, 0.028)
  const envFaceGeo = new T.PlaneGeometry(1.48, 0.98)

  MEMORY_SLIPS.forEach((slip, i) => {
    const angle = (i / MEMORY_SLIPS.length) * TAU
    const holder = new T.Group()
    holder.position.set(sin(angle) * ringRadius, 0.58, cos(angle) * ringRadius)
    holder.rotation.y = angle
    holder.userData.memoryIndex = i
    holder.userData.memoryId = slip.id

    const body = new T.Mesh(envBodyGeo, backPaperMat)
    body.castShadow = true
    holder.add(body)

    const face = new T.Mesh(envFaceGeo, envMats[i])
    face.position.z = 0.024
    holder.add(face)

    // Brass clip tab at top edge joining orbital vibe
    const clip = new T.Mesh(new RoundedBoxGeometry(0.18, 0.14, 0.064, 2, 0.015), brassMat)
    clip.position.set(0, 0.52, 0)
    holder.add(clip)

    carouselHitGroup.add(holder)
  })
  group.add(carouselHitGroup)

  // Sculpted brass-framed miniature smartphone floating cleanly beside right side
  const phoneGroup = new T.Group()
  phoneGroup.position.set(2.38, 0.62, 1.55)
  phoneGroup.rotation.set(-0.04, -0.34, 0.03)

  const chassis = new T.Mesh(new RoundedBoxGeometry(0.92, 1.88, 0.068, 4, 0.085), brassMat)
  chassis.castShadow = true
  phoneGroup.add(chassis)

  const bezel = new T.Mesh(new RoundedBoxGeometry(0.84, 1.79, 0.072, 3, 0.065), new T.MeshStandardMaterial({ color: '#1e1815', roughness: 0.34 }))
  phoneGroup.add(bezel)

  const screenLoader = new T.TextureLoader()
  const screenTexCache = new Map<Screen, T.Texture>()
  const screenMat = new T.MeshBasicMaterial({ color: '#f5f2eb', fog: false })
  const phoneFace = new T.Mesh(new T.PlaneGeometry(0.76, 1.66), screenMat)
  phoneFace.position.z = 0.039
  phoneGroup.add(phoneFace)

  const loadScreen = (screenId: Screen) => {
    const cached = screenTexCache.get(screenId)
    if (cached) {
      screenMat.map = cached
      screenMat.needsUpdate = true
      onTextureReady()
      return
    }
    const asset = screens[screenId].image
    const url = typeof asset === 'string' ? asset : asset.src
    screenLoader.load(url, (loaded) => {
      loaded.colorSpace = T.SRGBColorSpace
      loaded.anisotropy = 4
      screenTexCache.set(screenId, loaded)
      screenMat.map = loaded
      screenMat.needsUpdate = true
      onTextureReady()
    })
  }
  loadScreen('memory')

  group.add(phoneGroup)

  let targetAngle = 0
  let currentAngle = 0
  let currentIndex = 0
  let visAlpha = 0

  return {
    group,
    carouselHitGroup,
    phoneFace,
    updateMemory: (memoryIndex, screenId) => {
      if (memoryIndex !== currentIndex) {
        currentIndex = memoryIndex
        targetAngle = -(memoryIndex / MEMORY_SLIPS.length) * TAU
      }
      loadScreen(screenId)
    },
    update: (time, dt, visibleTarget) => {
      const safeDt = Math.min(dt, 0.05)
      visAlpha = T.MathUtils.damp(visAlpha, visibleTarget, 5.0, safeDt)
      group.visible = visAlpha > 0.02
      if (!group.visible) return
      // Smooth ease-out angular turn without overshoot
      const alpha = 1 - Math.exp(-4.6 * safeDt)
      currentAngle = T.MathUtils.lerp(currentAngle, targetAngle, alpha)
      carouselHitGroup.rotation.y = currentAngle + sin(time * 0.25) * 0.04
      carouselHitGroup.position.y = (1 - visAlpha) * -0.45 + sin(time * 0.65) * 0.06
      phoneGroup.position.y = 0.68 + (1 - visAlpha) * -0.35 + cos(time * 0.78) * 0.07
      orbitalRail.material.opacity = visAlpha * 0.85
      orbitalRail.material.transparent = true
    },
    dispose: () => {
      envTexes.forEach((t) => t.dispose())
      screenTexCache.forEach((t) => t.dispose())
      envBodyGeo.dispose()
      envFaceGeo.dispose()
      group.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
    }
  }
}

export interface KeepsakeCardRig {
  readonly group: T.Group
  readonly cardHitMesh: T.Mesh
  readonly updatePaint: (input: KeepsakePaintInput) => void
  readonly update: (time: number, dt: number, visibleTarget: number, flipped: boolean) => void
  readonly dispose: () => void
}

export const createKeepsakeCard = (): KeepsakeCardRig => {
  const group = new T.Group()
  group.name = 'keepsake_boarding_pass'
  group.position.set(1.48, 1.48, 3.85)
  group.visible = false

  const frontCanvas = document.createElement('canvas')
  frontCanvas.width = 1280
  frontCanvas.height = 800
  const frontTex = new T.CanvasTexture(frontCanvas)
  frontTex.colorSpace = T.SRGBColorSpace
  frontTex.anisotropy = 4

  const backCanvas = document.createElement('canvas')
  backCanvas.width = 1280
  backCanvas.height = 800
  const backTex = new T.CanvasTexture(backCanvas)
  backTex.colorSpace = T.SRGBColorSpace
  backTex.anisotropy = 4

  const brassMat = new T.MeshStandardMaterial({
    color: '#d8ab56',
    metalness: 0.88,
    roughness: 0.22
  })
  const cardPivot = new T.Group()
  const coreSlab = new T.Mesh(new RoundedBoxGeometry(2.58, 1.62, 0.048, 3, 0.055), brassMat)
  coreSlab.castShadow = true
  cardPivot.add(coreSlab)

  const frontMat = new T.MeshStandardMaterial({
    map: frontTex,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.06,
    fog: false
  })
  const backMat = new T.MeshStandardMaterial({
    map: backTex,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.06,
    fog: false
  })

  const faceGeo = new T.PlaneGeometry(2.48, 1.54)
  const frontFace = new T.Mesh(faceGeo, frontMat)
  frontFace.position.z = 0.026
  const backFace = new T.Mesh(faceGeo, backMat)
  backFace.position.z = -0.026
  backFace.rotation.y = PI
  cardPivot.add(frontFace, backFace)

  group.add(cardPivot)

  let lastKey = ''
  let flipAngle = 0
  let visAlpha = 0

  return {
    group,
    cardHitMesh: coreSlab,
    updatePaint: (input) => {
      const key = `${input.quote}|${input.moodLabel}|${input.seal}|${input.palette}|${input.starCount}|${input.dateLabel}`
      if (key === lastKey) return
      lastKey = key
      paintKeepsakeFront(frontCanvas, input)
      paintKeepsakeBack(backCanvas, input)
      frontTex.needsUpdate = true
      backTex.needsUpdate = true
    },
    update: (time, dt, visibleTarget, flipped) => {
      const safeDt = Math.min(dt, 0.05)
      visAlpha = T.MathUtils.damp(visAlpha, visibleTarget, 5.2, safeDt)
      group.visible = visAlpha > 0.02
      if (!group.visible) return

      const targetFlip = flipped ? PI : 0
      // Smooth damped rotation (ease-out, zero overshoot spring!)
      flipAngle = T.MathUtils.lerp(flipAngle, targetFlip, 1 - Math.exp(-5.4 * safeDt))
      cardPivot.rotation.y = flipAngle + sin(time * 0.55) * 0.08
      cardPivot.rotation.x = sin(time * 0.42) * 0.035
      group.position.y = 1.38 + (1 - visAlpha) * -0.45 + sin(time * 0.72) * 0.055
      frontMat.opacity = visAlpha
      frontMat.transparent = visAlpha < 0.99
      backMat.opacity = visAlpha
      backMat.transparent = visAlpha < 0.99
      brassMat.opacity = visAlpha
      brassMat.transparent = visAlpha < 0.99
    },
    dispose: () => {
      frontTex.dispose()
      backTex.dispose()
      group.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
    }
  }
}

export const getInitialPaintDefaults = (seal: SealTheme, palette: PaperPalette): KeepsakePaintInput => ({
  quote: 'Gom từng điều bình dị nhỏ bé thành ánh sáng nâng cả ngày dài.',
  moodLabel: 'Vui vẻ',
  seal,
  palette,
  starCount: 5,
  dateLabel: '30/12/2026'
})
