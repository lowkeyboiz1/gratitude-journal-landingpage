import * as T from 'three'
import { type Screen } from '../content'
import { softLight } from '../finish'
import { group, models } from '../models'
import { cloudPedestal, gardenAtmosphere, gardenButterflies } from './atmosphere'
import { FAQ_SECTION_ID, MAX_CHAPTER_INDEX, STAGE_STATUS, type GardenSpecies, type RibbonTheme } from './constants'
import { gardenCloudTower } from './gardenStage'
import { appPhone, gratitudeBasket, keepsakeCard, memoryCarousel, nightMoon } from './props'

const { PI, sin, cos } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

export type HeliumSceneState = {
  mood: number
  moodLabel: string
  note: string
  memoryQuote: string
  memoryTag: string
  prayerScreen: Screen
  ribbonTheme: RibbonTheme
  cardFlipped: boolean
  gardenTier: number
  gardenSpecies: GardenSpecies
  gardenWaterToken: number
  dropToken: number
  prayerToken: number
  drawToken: number
  paused: boolean
  dialogOpen: boolean
  draftLength: number
  showScreen: (screen: Screen) => void
  cycleMemory: () => void
  flipCard: () => void
  focusDraft: () => void
  onWaterGarden: () => void
  onTapChime: () => void
  onStopChange: (stop: number) => void
}

interface CameraPreset {
  readonly focusSign: number
  readonly distDelta: number
  readonly yaw: number
  readonly elev: number
  readonly targetY: number
}

// 6 art-directed cinema framing presets (generous breathing room between 3D props & UI panels)
const CAMERA_PRESETS: readonly CameraPreset[] = [
  { focusSign: 1, distDelta: 0.0, yaw: -0.05, elev: 0.08, targetY: -0.08 }, // 01 Hero (text left)
  { focusSign: -1, distDelta: 0.56, yaw: 0.08, elev: 0.11, targetY: 0.06 }, // 02 Gratitude (text right)
  { focusSign: 1, distDelta: 0.48, yaw: -0.07, elev: 0.13, targetY: 0.1 }, // 03 Memories (text left)
  { focusSign: -1, distDelta: 0.44, yaw: 0.06, elev: 0.24, targetY: 0.2 }, // 04 Garden (text right)
  { focusSign: 1, distDelta: 0.46, yaw: -0.07, elev: 0.05, targetY: 0.14 }, // 05 Prayer Night (text left)
  { focusSign: -1, distDelta: 0.58, yaw: 0.08, elev: 0.08, targetY: 0.12 } // 06 Keepsake (text right)
] as const

function sampleCamera(p: number) {
  const clamped = clamp(p, 0, MAX_CHAPTER_INDEX)
  const i0 = Math.min(MAX_CHAPTER_INDEX - 1, Math.floor(clamped))
  const i1 = i0 + 1
  const u = clamped - i0
  const s = ease(u, 0, 1)
  const a = CAMERA_PRESETS[i0]
  const b = CAMERA_PRESETS[i1]
  return {
    focusSign: a.focusSign + (b.focusSign - a.focusSign) * s,
    distDelta: a.distDelta + (b.distDelta - a.distDelta) * s,
    yaw: a.yaw + (b.yaw - a.yaw) * s,
    elev: a.elev + (b.elev - a.elev) * s,
    targetY: a.targetY + (b.targetY - a.targetY) * s
  }
}

export function launchHeliumScene(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => HeliumSceneState
) {
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  })
  if (!context) return

  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    powerPreference: 'high-performance'
  })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 86)
  scene.add(camera)

  const keyLight = new T.DirectionalLight('#fff3df', 2.25)
  keyLight.position.set(-4.5, 7.5, 5.2)
  const rimLight = new T.DirectionalLight('#ffd7a1', 1.8)
  rimLight.position.set(5, 3, -4)
  const ambientLight = new T.HemisphereLight('#fffbf5', '#e5c9a8', 1.78)
  scene.add(keyLight, rimLight, ambientLight)

  const kit = models()
  const glow = softLight()
  const stage = group(scene)
  const drawAtmosphere = gardenAtmosphere(scene, camera, glow)
  const pedestal = cloudPedestal(stage, kit, glow)
  const basketModel = gratitudeBasket(stage, kit, glow)
  const carousel = memoryCarousel(stage, kit)
  const cardModel = keepsakeCard(stage, kit)
  const gardenTower = gardenCloudTower(stage, kit, glow)
  const updateMoon = nightMoon(stage, glow)
  const updateButterflies = gardenButterflies(stage)

  let dirty = true
  const phoneModel = appPhone(stage, kit, glow, () => {
    dirty = true
  })

  const companion = group(stage)
  const poseLamb = kit.lamb(companion)

  const starSpriteMat = new T.SpriteMaterial({
    map: glow,
    color: '#ffd166',
    opacity: 0.34,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const floatStars = Array.from({ length: 4 }, (_, i) => {
    const pivot = group(stage)
    const size = [0.17, 0.12, 0.15, 0.11][i]
    const mesh = kit.star(pivot, 0, 0, 0, size)
    const sprite = new T.Sprite(starSpriteMat)
    sprite.scale.setScalar(size * 4.8)
    pivot.add(sprite)
    return { pivot, mesh }
  })

  const story = root.querySelector<HTMLElement>('.dh-story')!
  const faqEl = root.querySelector<HTMLElement>(`#${FAQ_SECTION_ID}`)
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dh-track a, header nav a'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 820px)')

  const raycaster = new T.Raycaster()
  const ndcVec = new T.Vector2()

  let width = 0
  let height = 0
  let viewport = 0
  let mobile = false
  let stops: number[] = []
  let faqTop = 0

  function measure() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    viewport = root.clientHeight
    if (!width || !height) return
    mobile = mobileQuery.matches
    // Crisp Retina quality with GPU-friendly pixel budget for locked 60-120fps scrolling
    const dpr = Math.min(devicePixelRatio, mobile ? 1.5 : 1.35, Math.sqrt(1650000 / (width * height)))
    const targetW = Math.floor(width * dpr)
    const targetH = Math.floor(height * dpr)
    if (canvas.width !== targetW || canvas.height !== targetH) {
      renderer.setDrawingBufferSize(width, height, dpr)
    }
    const rootTop = root.getBoundingClientRect().top
    stops = sections.map((s) => s.getBoundingClientRect().top - rootTop + root.scrollTop - (mobile ? height : 0))
    stops[0] = 0
    faqTop = faqEl ? faqEl.getBoundingClientRect().top - rootTop + root.scrollTop : stops[stops.length - 1] + viewport
    dirty = true
  }

  const resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(root)
  resizeObserver.observe(canvas)
  sections.forEach((s) => resizeObserver.observe(s))
  if (faqEl) resizeObserver.observe(faqEl)
  measure()

  let pointerX = 0
  let pointerY = 0
  let lookX = 0
  let lookY = 0
  let dragSpin = 0
  let angle = 0
  let hasDragged = false
  let down: { x: number; y: number } | undefined

  let lastHoverCheck = 0
  let lastCursor = 'grab'

  function hitInteractiveProp(clientX: number, clientY: number): boolean {
    const rect = canvas.getBoundingClientRect()
    ndcVec.set(
      ((clientX - rect.left) / Math.max(1, width)) * 2 - 1,
      1 - ((clientY - rect.top) / Math.max(1, height)) * 2
    )
    raycaster.setFromCamera(ndcVec, camera)
    if (phoneModel.phone.visible && raycaster.intersectObject(phoneModel.face).length) return true
    if (gardenTower.root.visible && raycaster.intersectObject(gardenTower.island, true).length) return true
    if (cardModel.holder.visible && raycaster.intersectObject(cardModel.card, true).length) return true
    if (
      carousel.holder.visible &&
      (raycaster.intersectObject(carousel.envelope, true).length ||
        raycaster.intersectObject(carousel.orbitGroup, true).length)
    ) {
      return true
    }
    if (basketModel.root.visible && raycaster.intersectObject(basketModel.basket, true).length) return true
    if (companion.visible && raycaster.intersectObject(companion, true).length) return true
    return false
  }

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    down = { x: e.clientX, y: e.clientY }
    lastCursor = 'grabbing'
    canvas.style.cursor = 'grabbing'
    canvas.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent) {
    if (!e.isPrimary || readState().paused || reduceMotion.matches) return
    if (down) {
      const dx = e.clientX - down.x
      dragSpin = Math.tanh(dx * (mobile ? 0.0085 : 0.0048)) * 1.05
      if (!hasDragged && Math.abs(dx) > 16) {
        hasDragged = true
        root.dataset.dragged = 'true'
      }
      return
    }
    if (e.pointerType === 'mouse') {
      pointerX = e.clientX / Math.max(1, width) - 0.5
      pointerY = clamp(e.clientY / Math.max(1, height) - 0.5, -0.5, 0.5)
      const nowMs = performance.now()
      if (nowMs - lastHoverCheck > 75 && width > 0 && height > 0) {
        lastHoverCheck = nowMs
        const nextCursor = hitInteractiveProp(e.clientX, e.clientY) ? 'pointer' : 'grab'
        if (nextCursor !== lastCursor) {
          lastCursor = nextCursor
          canvas.style.cursor = nextCursor
        }
      }
    }
  }

  function onPointerRelease() {
    down = undefined
    dragSpin = 0
    lastCursor = 'grab'
    canvas.style.cursor = 'grab'
  }

  function onPointerLeave() {
    pointerX = 0
    pointerY = 0
  }

  let frame = 0
  let last = performance.now()
  let time = 0
  let activeUntil = 0
  let basketTappedAt = -10
  let lambTappedAt = -10
  let droppedAt = -10
  let prayerBurstAt = -10
  let drewAt = -10
  let wateredAt = -10
  let seenDropToken = 0
  let seenPrayerToken = 0
  let seenDrawToken = 0
  let seenWaterToken = 0
  let orbitSpinTarget = 0
  let orbitSpin = 0
  let current = -1
  let inFaqBefore = false
  let previousNightFlag = false
  let visible = true
  let lost = false
  let progress: number | undefined
  let velocity = 0
  let moodBefore = -1
  let draftEnergy = 0
  let flipAngle = 0

  let prevScrollKey = -1
  let prevStillKey = false
  let prevMoodKey = -1
  let prevNoteKey = ''
  let prevQuoteKey = ''
  let prevPrayerKey: Screen | '' = ''
  let prevRibbonKey: RibbonTheme | '' = ''
  let prevFlippedKey = false
  let prevDraftLenKey = -1
  let prevGardenTierKey = -1
  let prevGardenSpeciesKey: GardenSpecies | '' = ''

  function onPointerUp(e: PointerEvent) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
    const rect = canvas.getBoundingClientRect()
    ndcVec.set(
      ((e.clientX - rect.left) / Math.max(1, width)) * 2 - 1,
      1 - ((e.clientY - rect.top) / Math.max(1, height)) * 2
    )
    raycaster.setFromCamera(ndcVec, camera)
    const state = readState()

    if (phoneModel.phone.visible && raycaster.intersectObject(phoneModel.face).length) {
      const screenId = phoneModel.phone.userData.screen as Screen | undefined
      if (screenId) state.showScreen(screenId)
      return
    }
    if (gardenTower.root.visible && raycaster.intersectObject(gardenTower.island, true).length) {
      wateredAt = time
      state.onWaterGarden()
      activeUntil = performance.now() + 1850
      return
    }
    if (cardModel.holder.visible && raycaster.intersectObject(cardModel.card, true).length) {
      state.flipCard()
      state.onTapChime()
      activeUntil = performance.now() + 950
      return
    }
    if (
      carousel.holder.visible &&
      (raycaster.intersectObject(carousel.envelope, true).length ||
        raycaster.intersectObject(carousel.orbitGroup, true).length)
    ) {
      state.cycleMemory()
      state.onTapChime()
      activeUntil = performance.now() + 1200
      return
    }
    if (basketModel.root.visible && raycaster.intersectObject(basketModel.basket, true).length) {
      basketTappedAt = time
      state.onTapChime()
      if (current === 1) state.focusDraft()
      else if (current === 2) state.cycleMemory()
      activeUntil = performance.now() + 1150
      return
    }
    if (companion.visible && raycaster.intersectObject(companion, true).length) {
      lambTappedAt = time
      state.onTapChime()
      activeUntil = performance.now() + 1050
      return
    }
    basketTappedAt = time
    activeUntil = performance.now() + 850
  }

  // Dirty-checked DOM style cache to eliminate redundant per-frame style recalc
  let lastProgressVal = -1
  let lastDockVal = -1
  let lastHorizonVal = -1
  let lastFaqFlag = ''
  const prevSecOpacity = sections.map(() => -1)
  const prevSecShift = sections.map(() => 9999)
  const prevSecEnter = sections.map(() => -1)
  const prevSecEvents = sections.map(() => '')

  function updateDomSync(p: number, scroll: number, still: boolean) {
    // Seamless dock fade & bottom horizon silk blend when transitioning from #luu-giu into #dh-faq
    const faqThreshold = Math.max(1, faqTop - viewport * 0.92)
    const faqProgress = clamp((scroll - faqThreshold) / Math.max(1, viewport * 0.58), 0, 1)
    const dockVal = 1 - ease(faqProgress, 0.02, 0.65)
    const horizonVal = ease(faqProgress, 0, 0.85)
    const faqFlag = faqProgress > 0.42 ? 'true' : 'false'

    if (Math.abs(dockVal - lastDockVal) > 0.003) {
      lastDockVal = dockVal
      root.style.setProperty('--dock-opacity', dockVal.toFixed(3))
    }
    if (Math.abs(horizonVal - lastHorizonVal) > 0.003) {
      lastHorizonVal = horizonVal
      root.style.setProperty('--horizon-fade', horizonVal.toFixed(3))
    }
    if (faqFlag !== lastFaqFlag) {
      lastFaqFlag = faqFlag
      root.dataset.faq = faqFlag
    }

    const inFaq = faqProgress > 0.42
    const rounded = clamp(Math.round(p), 0, sections.length - 1)
    if (rounded !== current || inFaq !== inFaqBefore) {
      current = rounded
      inFaqBefore = inFaq
      root.dataset.stop = String(current)
      for (const a of anchors) {
        const isFaqAnchor = a.hash === `#${FAQ_SECTION_ID}`
        const isChapterAnchor = a.hash === `#${sections[current].id}`
        a.setAttribute('aria-current', inFaq ? (isFaqAnchor ? 'step' : 'false') : isChapterAnchor ? 'step' : 'false')
      }
      readState().onStopChange(current)
    }

    if (mobile) {
      sections.forEach((section, i) => {
        if (prevSecOpacity[i] !== 1) {
          prevSecOpacity[i] = 1
          prevSecShift[i] = 0
          prevSecEnter[i] = 1
          prevSecEvents[i] = 'auto'
          section.style.setProperty('--sec-opacity', '1')
          section.style.setProperty('--sec-shift', '0px')
          section.style.setProperty('--sec-enter', '1')
          section.style.setProperty('--events', 'auto')
        }
      })
      return
    }

    // Unified staggered reveal driven directly by the EXACT same damped clock p as Three.js!
    sections.forEach((section, i) => {
      const delta = p - i
      const absD = Math.abs(delta)
      const isLast = i === sections.length - 1
      const faqFade = isLast ? 1 - ease(faqProgress, 0.0, 0.42) : 1
      const opacity = (1 - ease(absD, 0.16, 0.44)) * faqFade
      const enter = clamp(1 - absD * 2.25, 0, 1)
      const shiftPx = still ? 0 : clamp(-delta, -1, 1) * 20
      const events = absD > 0.44 || faqFade < 0.15 ? 'none' : 'auto'

      if (Math.abs(opacity - prevSecOpacity[i]) > 0.003 || (opacity === 0 && prevSecOpacity[i] !== 0)) {
        prevSecOpacity[i] = opacity
        section.style.setProperty('--sec-opacity', opacity.toFixed(3))
      }
      if (Math.abs(shiftPx - prevSecShift[i]) > 0.25) {
        prevSecShift[i] = shiftPx
        section.style.setProperty('--sec-shift', `${shiftPx.toFixed(1)}px`)
      }
      if (Math.abs(enter - prevSecEnter[i]) > 0.003) {
        prevSecEnter[i] = enter
        section.style.setProperty('--sec-enter', enter.toFixed(3))
      }
      if (events !== prevSecEvents[i]) {
        prevSecEvents[i] = events
        section.style.setProperty('--events', events)
        section.style.willChange = events === 'auto' ? 'transform, opacity' : 'auto'
      }
    })
  }

  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    const state = readState()
    if (lost || !visible || document.hidden || state.dialogOpen || !width || !height) return

    const still = state.paused || reduceMotion.matches
    const scroll = root.scrollTop
    // Tight 33ms frame cap eliminates jumps after GC pauses or tab restores
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000))

    if (state.dropToken !== seenDropToken) {
      seenDropToken = state.dropToken
      droppedAt = time
      basketTappedAt = time + 0.65
      activeUntil = now + 2200
    }
    if (state.prayerToken !== seenPrayerToken) {
      seenPrayerToken = state.prayerToken
      prayerBurstAt = time
      basketTappedAt = time
      activeUntil = now + 2000
    }
    if (state.drawToken !== seenDrawToken) {
      seenDrawToken = state.drawToken
      drewAt = time
      orbitSpinTarget += (PI * 2) / 6
      activeUntil = now + 1350
    }
    if (state.gardenWaterToken !== seenWaterToken) {
      seenWaterToken = state.gardenWaterToken
      wateredAt = time
      activeUntil = now + 1750
    }

    // Pure linear scroll-to-chapter mapping eliminates rubber-band hesitation on trackpad/mousewheel!
    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const span = Math.max(1, stops[i + 1] - stops[i])
      target += clamp((scroll - stops[i]) / span, 0, 1)
    }

    const stateChanged =
      scroll !== prevScrollKey ||
      still !== prevStillKey ||
      state.mood !== prevMoodKey ||
      state.note !== prevNoteKey ||
      state.memoryQuote !== prevQuoteKey ||
      state.prayerScreen !== prevPrayerKey ||
      state.ribbonTheme !== prevRibbonKey ||
      state.cardFlipped !== prevFlippedKey ||
      state.draftLength !== prevDraftLenKey ||
      state.gardenTier !== prevGardenTierKey ||
      state.gardenSpecies !== prevGardenSpeciesKey

    const settling = progress === undefined || Math.abs(progress - target) > 0.0008
    if (stateChanged || dirty || down || settling) {
      activeUntil = Math.max(activeUntil, now + 850)
      prevScrollKey = scroll
      prevStillKey = still
      prevMoodKey = state.mood
      prevNoteKey = state.note
      prevQuoteKey = state.memoryQuote
      prevPrayerKey = state.prayerScreen
      prevRibbonKey = state.ribbonTheme
      prevFlippedKey = state.cardFlipped
      prevDraftLenKey = state.draftLength
      prevGardenTierKey = state.gardenTier
      prevGardenSpeciesKey = state.gardenSpecies
    } else if (
      still ||
      (now > activeUntil && dt < 0.032 && Math.abs(pointerX - lookX) < 0.002 && Math.abs(pointerY - lookY) < 0.002)
    ) {
      return
    }

    last = now

    const prevProgress = progress ?? target
    if (still) {
      progress = reduceMotion.matches ? Math.round(target) : target
      flipAngle = state.cardFlipped ? 1 : 0
      orbitSpin = orbitSpinTarget
      velocity = 0
    } else {
      time += Math.min(dt, 0.05)
      lookX = damp(lookX, pointerX, 8, dt)
      lookY = damp(lookY, pointerY, 8, dt)
      angle = damp(angle, dragSpin, down ? 18 : 7, dt)
      // Smooth critically-damped follow with ZERO artificial lag clamp so fast scrolls sync instantly!
      progress = damp(progress ?? target, target, 14.0, dt)
      if (Math.abs(progress - target) < 0.0005) progress = target
      velocity = damp(velocity, clamp((progress - prevProgress) / dt, -2.5, 2.5), 10, dt)
      flipAngle = damp(flipAngle, state.cardFlipped ? 1 : 0, 9.5, dt)
      orbitSpin = damp(orbitSpin, orbitSpinTarget, 7.2, dt)
    }

    dirty = false
    const p = clamp(progress ?? 0, 0, MAX_CHAPTER_INDEX)
    const progVal = p / MAX_CHAPTER_INDEX
    if (Math.abs(progVal - lastProgressVal) > 0.0008) {
      lastProgressVal = progVal
      root.style.setProperty('--progress', progVal.toFixed(4))
    }

    // Synchronize DOM section transitions & nav state from the EXACT same clock p
    updateDomSync(p, scroll, still)

    if (moodBefore !== state.mood) {
      if (moodBefore !== -1) lambTappedAt = time
      moodBefore = state.mood
    }

    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    draftEnergy += (Math.min(1, state.draftLength / 48) - draftEnergy) * blend

    // Continuous smooth 6-chapter weights for props & lighting
    const wHero = 1 - ease(p, 0.25, 0.85)
    const wGrat = ease(p, 0.25, 0.85) * (1 - ease(p, 1.25, 1.85))
    const wMem = ease(p, 1.25, 1.85) * (1 - ease(p, 2.2, 2.75))
    const wGarden = ease(p, 2.25, 2.8) * (1 - ease(p, 3.25, 3.78))
    const wPray = ease(p, 3.25, 3.8) * (1 - ease(p, 4.25, 4.8))
    const wKeep = ease(p, 4.25, 4.8)

    // Smooth camera choreography interpolating 6 curated cinema presets
    const cam = sampleCamera(p)
    const frac = p - Math.floor(p)
    const transitArc = sin(PI * frac) * (p < MAX_CHAPTER_INDEX ? 1 : 0)
    const focusShift = mobile ? 0 : Math.min(0.232, 345 / width)
    const focus = 0.5 + focusShift * cam.focusSign
    const field = mobile ? Math.max(8.2, (8.0 * height) / width) : Math.max(8.35, (14.2 * height) / width)

    const distance = field / (2 * Math.tan((17 * PI) / 180)) + cam.distDelta - 0.52 * transitArc * transitArc
    const yaw = cam.yaw + 0.14 * transitArc * (Math.floor(p) % 2 === 0 ? 1 : -1) + angle + lookX * 0.14
    const elevation = cam.elev + 0.08 * transitArc + lookY * 0.07

    camera.position
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, cam.targetY, 0)
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -16 : -height * 0.008, width, height)

    stage.rotation.z = transitArc * 0.015 * (Math.floor(p) % 2 === 0 ? 1 : -1) + velocity * 0.006

    // Atmosphere & continuous --night CSS variable (zero white-on-white header flash!)
    drawAtmosphere(
      p,
      time,
      lookX,
      focus,
      width / height,
      state.mood,
      state.gardenTier,
      state.ribbonTheme,
      mobile,
      still ? 1 : dt,
      still
    )

    const nightMix = ease(p, 3.18, 3.72) * (1 - ease(p, 4.24, 4.78))
    story.style.setProperty('--night', nightMix.toFixed(4))
    const isDark = nightMix > 0.45
    if (isDark !== previousNightFlag) {
      previousNightFlag = isDark
      story.dataset.night = isDark ? 'true' : 'false'
    }

    // Mutually exclusive prop windows so Garden & Basket NEVER collide inside mist bridges (p≈2.5 & p≈3.5)
    const gardenHide = ease(p, 2.16, 2.48) * (1 - ease(p, 3.52, 3.88))
    updateMoon(nightMix, time)
    updateButterflies(p, time, nightMix, gardenHide)

    keyLight.intensity = 2.32 - nightMix * 0.62 + wGarden * 0.28 + (still ? 0 : sin(time * 0.52) * 0.05)
    rimLight.color.setRGB(1, 0.85 - 0.07 * nightMix, 0.64 + 0.22 * nightMix + wGarden * 0.14)
    ambientLight.intensity = 1.84 - nightMix * 0.58 + wGarden * 0.28

    const basketPulse = still ? 0 : sin(PI * clamp((time - basketTappedAt) * 1.45, 0, 1))
    const lambPulse = still ? 0 : sin(PI * clamp((time - lambTappedAt) * 1.25, 0, 1))
    const dropAge = still ? -1 : time - droppedAt
    const prayerBurstAge = still ? -1 : time - prayerBurstAt
    const drawAge = still ? -1 : time - drewAt
    const waterAge = still ? -1 : time - wateredAt

    const sanctuaryKeep = 1 - gardenHide
    basketModel.root.visible = sanctuaryKeep > 0.02
    companion.visible = sanctuaryKeep > 0.02

    // Normalize weights across sanctuary chapters so basket & lamb hold full size while descending for #vuon
    const nonGardenSum = Math.max(0.0001, wHero + wGrat + wMem + wPray + wKeep)
    const nHero = wHero / nonGardenSum
    const nGrat = wGrat / nonGardenSum
    const nMem = wMem / nonGardenSum
    const nPray = wPray / nonGardenSum
    const nKeep = wKeep / nonGardenSum

    // Exact per-chapter non-overlapping prop layout inside safe focal zones
    const basketX = nHero * -0.56 + nGrat * -0.14 + nMem * -0.78 + nPray * 0.34 + nKeep * 0.32
    const basketY = -0.26 - nGrat * 0.06 - nMem * 0.06 - nKeep * 0.06 - gardenHide * 1.48
    const basketZ = nHero * 0.02 + nGrat * -0.06 + nMem * -0.16 + nPray * -0.04 + nKeep * -0.08
    const basketScale =
      (nHero * 0.91 + nGrat * 0.74 + nMem * 0.7 + nPray * 0.8 + nKeep * 0.72) * (0.52 + 0.48 * sanctuaryKeep)

    if (basketModel.root.visible) {
      basketModel.root.position.set(basketX, basketY, basketZ)
      basketModel.root.rotation.y =
        -0.14 + 0.16 * nMem - 0.12 * nPray - 0.14 * nKeep + 0.045 * sin(time * 0.48)
      basketModel.root.scale.setScalar(basketScale)
      basketModel.update(p, time, basketPulse, nightMix, draftEnergy, state.ribbonTheme, dropAge, prayerBurstAge)
    }

    const compX = nHero * 1.48 + nGrat * 1.18 + nMem * -1.78 + nPray * 1.72 + nKeep * 1.44
    const hopCycle = still ? 0 : time % 2.8
    const idleHop =
      !still && hopCycle < 0.7
        ? Math.abs(sin((hopCycle / 0.7) * PI * 2)) * 0.125 * (1 - hopCycle * 0.25)
        : 0
    const hopTilt = !still && hopCycle < 0.7 ? sin((hopCycle / 0.7) * PI * 2) * 0.08 : 0
    const compY =
      -0.22 -
      nGrat * 0.05 -
      nMem * 0.04 -
      nPray * 0.04 -
      nKeep * 0.05 -
      gardenHide * 1.4 +
      Math.abs(lambPulse) * 0.18 +
      idleHop +
      0.016 * sin(time * 1.35)
    const compZ = 0.42 + nGrat * 0.06 + nMem * 0.12 + nPray * 0.06 + nKeep * 0.08
    const compScale =
      (nHero * 0.45 + nGrat * 0.37 + nMem * 0.36 + nPray * 0.39 + nKeep * 0.36) * (0.52 + 0.48 * sanctuaryKeep)

    if (companion.visible) {
      companion.position.set(compX, compY, compZ)
      companion.scale.setScalar(compScale)
      companion.rotation.y = -0.32 + nMem * 0.58 + lookX * 0.18
      companion.rotation.z = hopTilt
      const activeMood = nPray > 0.5 ? 1 : nKeep > 0.5 ? 0 : state.mood
      poseLamb(time, activeMood, blend, lookX, lookY, Math.max(lambPulse, idleHop * 3.8))
    }

    pedestal.update(time, nightMix, gardenHide, basketX, basketZ, compX, compZ)

    const activeScreen: Screen = p < 2.2 ? 'gratitude' : state.prayerScreen
    phoneModel.update(p, time, activeScreen, still ? 1 : dt, still, nightMix)
    carousel.update(p, time, state.memoryQuote, state.moodLabel, state.memoryTag, drawAge, orbitSpin)
    cardModel.update(p, time, state.note, state.moodLabel, state.ribbonTheme, flipAngle)
    gardenTower.update(p, time, still ? 1 : dt, still, state.gardenTier, state.gardenSpecies, waterAge)

    // Wide rear golden stars kept cleanly away from the crescent moon silhouette
    starSpriteMat.opacity = 0.2 + nightMix * 0.38
    floatStars.forEach(({ pivot, mesh }, i) => {
      const a = time * 0.14 + (i * PI * 2) / floatStars.length + p * 0.28
      const rawX = cos(a) * (2.85 + 0.16 * sin(i + time))
      const rawY = 1.15 + sin(a * 1.2 + i) * 0.62
      // Softly steer away from upper-right moon during Night Garden
      const nearMoon = nightMix > 0.2 && rawX > 0.7 && rawY > 1.05
      pivot.position.set(nearMoon ? rawX - 1.35 : rawX, nearMoon ? rawY - 0.35 : rawY, sin(a) * 0.65 - 2.35)
      mesh.rotation.set(0.2 * sin(time + i), time * 0.5 + i, 0.16 * cos(time + i))
    })

    renderer.render(scene, camera)
    if (root.dataset.helium !== STAGE_STATUS.LIVE) {
      root.dataset.helium = STAGE_STATUS.LIVE
    }
  }

  function onContextLost() {
    lost = true
    root.dataset.helium = STAGE_STATUS.STATIC
  }

  function onContextRestored() {
    lost = false
    root.dataset.helium = STAGE_STATUS.LIVE
    measure()
  }

  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      dirty = true
    },
    { root }
  )
  intersectionObserver.observe(canvas)

  root.addEventListener('pointermove', onPointerMove)
  root.addEventListener('pointerleave', onPointerLeave)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('lostpointercapture', onPointerRelease)
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  frame = requestAnimationFrame(draw)

  return () => {
    cancelAnimationFrame(frame)
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    root.removeEventListener('pointermove', onPointerMove)
    root.removeEventListener('pointerleave', onPointerLeave)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('lostpointercapture', onPointerRelease)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('webglcontextrestored', onContextRestored)

    const resources = new Set<T.BufferGeometry | T.Material>()
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Sprite || obj instanceof T.Points || obj instanceof T.Line) {
        resources.add(obj.geometry)
        resources.add(obj.material)
      }
    })
    resources.forEach((r) => r.dispose())
    gardenTower.dispose()
    basketModel.dispose()
    carousel.dispose()
    cardModel.dispose()
    phoneModel.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
