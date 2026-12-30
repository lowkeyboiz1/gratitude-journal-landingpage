import * as T from 'three'
import { type Screen } from '@landingpage/app/content'
import { softLight } from '@landingpage/app/finish'
import { group, models } from '@landingpage/app/models'
import {
  createFlippableKeepsakeCard,
  createGratitudeBasket,
  createMemoryEnvelopeStation,
  createOpenJournalStation,
  createStationPhone
} from '@landingpage/app/DCarbon/artifacts'
import {
  DCARBON_STAGE_STATE,
  NIGHT_ATTR,
  type CardSealKind,
  type CardThemeId,
  type JournalPreviewTab
} from '@landingpage/app/DCarbon/constants'
import {
  createAppAtmosphere,
  createCloudIslandPlatform,
  createIslandButterflies,
  createSharedCloudShader,
  createWorldOdysseyRibbon,
  ISLAND_ANCHORS,
  makeGardenLantern,
  makeMemoryTree
} from '@landingpage/app/DCarbon/sanctuary'

const { PI, sin, cos } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

export interface DCarbonSceneState {
  readonly moodIndex: number
  readonly moodLabel: string
  readonly note: string
  readonly draftLength: number
  readonly journalTab: JournalPreviewTab
  readonly memoryQuote: string
  readonly memoryDateBadge: string
  readonly memoryMoodBadge: string
  readonly memoryLiked: boolean
  readonly memoryScreen: Screen
  readonly shuffleTick: number
  readonly prayerStep: number
  readonly prayerScreen: Screen
  readonly sealKind: CardSealKind
  readonly cardTheme: CardThemeId
  readonly cardFlipped: boolean
  readonly dropStarTick: number
  readonly paused: boolean
  readonly dialogOpen: boolean
  readonly onShowScreen: (screen: Screen) => void
  readonly onDropBasketStar: () => void
  readonly onShuffleMemory: () => void
  readonly onFocusDraft: () => void
  readonly onFlipCard: () => void
}

export function launchDCarbonWorld(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => DCarbonSceneState
) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 95)
  scene.add(camera)

  const keyLight = new T.DirectionalLight('#fff2df', 2.12)
  keyLight.position.set(-5, 8, 6)
  const rimLight = new T.DirectionalLight('#ffe3b8', 1.72)
  rimLight.position.set(6, 4, -5)
  const ambientLight = new T.HemisphereLight('#fffcf5', '#e3c59f', 1.8)
  scene.add(keyLight, rimLight, ambientLight)

  const kit = models()
  const glow = softLight()
  const sharedCloudShader = createSharedCloudShader()

  const atmosphere = createAppAtmosphere(scene, camera, glow)
  const odysseyRibbon = createWorldOdysseyRibbon(scene, kit, glow)

  let dirty = true
  const markDirty = () => {
    dirty = true
  }

  // Create all 5 living Cloud Sanctuary Islands along the 3D Spline
  const islandRoots = ISLAND_ANCHORS.map((anchor) => group(scene, anchor.x, anchor.y, anchor.z))
  const cloudPlatforms = islandRoots.map((islandGroup, index) =>
    createCloudIslandPlatform(islandGroup, kit, glow, sharedCloudShader, index)
  )

  // Island 0: Sunlit Gratitude Basket Sanctuary + Butterflies
  const heroBasket = createGratitudeBasket(islandRoots[0], kit, glow, false)
  heroBasket.root.position.set(-0.38, -0.58, 0.24)
  heroBasket.root.rotation.y = -0.18
  heroBasket.root.scale.setScalar(1.04)
  const butterflies0 = createIslandButterflies(islandRoots[0])

  // Island 1: Open Hardcover Gratitude Journal + Writing Fountain Pen + App Phone
  const journalStation = createOpenJournalStation(islandRoots[1], kit)
  journalStation.holder.position.set(0.84, -0.98, 0.26)
  journalStation.holder.scale.setScalar(0.41)

  const writePhone = createStationPhone(islandRoots[1], kit, markDirty)
  writePhone.phone.position.set(-1.24, 0.54, 0.52)
  writePhone.phone.scale.setScalar(0.74)

  // Island 2: Blooming Memory Tree + Memory Basket + Wax-Sealed Envelope
  const memoryTree = makeMemoryTree(islandRoots[2], kit, glow)
  memoryTree.tree.position.set(1.5, -1.16, -0.46)
  memoryTree.tree.scale.setScalar(0.92)

  const memoryBasket = createGratitudeBasket(islandRoots[2], kit, glow, false)
  memoryBasket.root.position.set(1.08, -0.78, 0.36)
  memoryBasket.root.rotation.y = -0.22
  memoryBasket.root.scale.setScalar(0.72)

  const memoryEnvelope = createMemoryEnvelopeStation(islandRoots[2], kit)
  memoryEnvelope.holder.position.set(-0.62, 0.16, 0.64)
  memoryEnvelope.holder.scale.setScalar(0.86)

  // Island 3: Moonlit Night Garden + Amber Lantern Post + Glowing Prayer Basket + Prayer Phone
  const gardenLantern = makeGardenLantern(islandRoots[3], kit, glow)
  gardenLantern.post.position.set(1.86, -1.24, -0.3)
  gardenLantern.post.rotation.y = -0.42
  gardenLantern.post.scale.setScalar(0.94)

  const prayerBasket = createGratitudeBasket(islandRoots[3], kit, glow, true)
  prayerBasket.root.position.set(1.12, -0.62, 0.36)
  prayerBasket.root.rotation.y = -0.24
  prayerBasket.root.scale.setScalar(0.88)

  const prayerPhone = createStationPhone(islandRoots[3], kit, markDirty)
  prayerPhone.phone.position.set(-1.18, 0.54, 0.54)
  prayerPhone.phone.scale.setScalar(0.75)

  // Island 4: Sunrise Summit + 2-Sided Flippable Keepsake Card + Butterflies
  const keepsakeCard = createFlippableKeepsakeCard(islandRoots[4], kit, glow, markDirty)
  keepsakeCard.holder.position.set(-0.56, 0.36, 0.56)
  keepsakeCard.holder.scale.setScalar(0.9)
  const butterflies4 = createIslandButterflies(islandRoots[4])

  // Single velvet-shaded Plush Companion ("cừu nhỏ đồng hành") that accompanies you across the islands
  const companion = group(scene)
  const poseLamb = kit.lamb(companion)

  // Camera focal spline passing cleanly through every island's focal center
  const focusCurve = new T.CatmullRomCurve3(
    ISLAND_ANCHORS.map((a) => new T.Vector3(a.x, a.y - 0.08, a.z)),
    false,
    'catmullrom',
    0.45
  )
  const focusTarget = new T.Vector3()
  const camOffset = new T.Vector3()

  const story = root.querySelector<HTMLElement>('.dc-story')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const navLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dc-track a, header nav a'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 860px)')

  let width = 0
  let height = 0
  let viewport = 0
  let mobile = false
  let stops: number[] = []
  let heights: number[] = []

  function measure() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    viewport = root.clientHeight
    if (!width || !height) return
    mobile = mobileQuery.matches
    const dpr = Math.min(devicePixelRatio, mobile ? 1.8 : 1.55, Math.sqrt(1920000 / (width * height)))
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      renderer.setDrawingBufferSize(width, height, dpr)
    }
    const rootTop = root.getBoundingClientRect().top
    heights = sections.map((s) => s.offsetHeight)
    stops = sections.map((s) => s.getBoundingClientRect().top - rootTop + root.scrollTop - (mobile ? height : 0))
    stops[0] = 0
    dirty = true
  }

  const resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(root)
  resizeObserver.observe(canvas)
  sections.forEach((s) => resizeObserver.observe(s))
  measure()

  let pointerX = 0
  let pointerY = 0
  let lookX = 0
  let lookY = 0
  let dragSpin = 0
  let angle = 0
  let down: { x: number; y: number } | undefined

  const raycaster = new T.Raycaster()

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    down = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent) {
    if (!e.isPrimary || readState().paused || reduceMotion.matches) return
    if (down) {
      dragSpin = Math.tanh((e.clientX - down.x) * (mobile ? 0.0085 : 0.0045)) * 1.16
    }
    if (e.pointerType === 'mouse') {
      pointerX = e.clientX / Math.max(1, width) - 0.5
      pointerY = clamp(e.clientY / Math.max(1, height) - 0.5, -0.5, 0.5)
    }
  }

  function onPointerRelease() {
    down = undefined
    dragSpin = 0
  }

  function onPointerLeave() {
    pointerX = 0
    pointerY = 0
  }

  let frame = 0
  let last = 0
  let time = 0
  let activeUntil = 0
  let current = -1
  let previousKey = ''
  let lastScroll = -1
  let previousStill = false
  let previousNight = false
  let visible = true
  let lost = false
  let progress: number | undefined

  let prevMood = -1
  let prevDraftLen = 0
  let prevDropTick = -1
  let prevShuffleTick = -1

  let lambPulseAt = -10
  let prayerPulseAt = -10
  let dropAnimStart = -10
  let shuffleAnimStart = -10
  let typingImpulse = 0
  let flipSmooth = 0
  let cameraBank = 0

  function onPointerUp(e: PointerEvent) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
    const rect = canvas.getBoundingClientRect()
    const ndc = new T.Vector2(
      ((e.clientX - rect.left) / Math.max(1, width)) * 2 - 1,
      1 - ((e.clientY - rect.top) / Math.max(1, height)) * 2
    )
    raycaster.setFromCamera(ndc, camera)
    const state = readState()

    if (current === 1 && writePhone.phone.visible && raycaster.intersectObject(writePhone.face).length) {
      const screenId = writePhone.phone.userData.screen as Screen | undefined
      if (screenId) state.onShowScreen(screenId)
      return
    }
    if (current === 3 && prayerPhone.phone.visible && raycaster.intersectObject(prayerPhone.face).length) {
      const screenId = prayerPhone.phone.userData.screen as Screen | undefined
      if (screenId) state.onShowScreen(screenId)
      return
    }
    if (current === 4 && raycaster.intersectObject(keepsakeCard.card, true).length) {
      state.onFlipCard()
      activeUntil = performance.now() + 1200
      return
    }
    if (current === 0 && raycaster.intersectObject(heroBasket.basket, true).length) {
      state.onDropBasketStar()
      activeUntil = performance.now() + 1400
      return
    }
    if (
      current === 2 &&
      (raycaster.intersectObject(memoryEnvelope.envelope, true).length ||
        raycaster.intersectObject(memoryBasket.basket, true).length)
    ) {
      state.onShuffleMemory()
      activeUntil = performance.now() + 1300
      return
    }
    if (current === 3 && raycaster.intersectObject(prayerBasket.basket, true).length) {
      prayerPulseAt = time
      activeUntil = performance.now() + 1200
      return
    }
    if (current === 1 && raycaster.intersectObject(journalStation.book, true).length) {
      state.onFocusDraft()
      return
    }
    if (companion.visible && raycaster.intersectObject(companion, true).length) {
      lambPulseAt = time
      activeUntil = performance.now() + 1100
      return
    }
    if (current === 0) {
      state.onDropBasketStar()
      activeUntil = performance.now() + 1300
    }
  }

  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    const state = readState()
    if (lost || !visible || document.hidden || state.dialogOpen || !width || !height) return

    const still = state.paused || reduceMotion.matches
    const scroll = root.scrollTop
    const key = [
      scroll,
      still,
      state.moodIndex,
      state.note,
      state.draftLength,
      state.journalTab,
      state.memoryQuote,
      state.memoryLiked,
      state.shuffleTick,
      state.prayerStep,
      state.prayerScreen,
      state.sealKind,
      state.cardTheme,
      state.cardFlipped,
      state.dropStarTick
    ].join('|')

    const dt = Math.min(0.065, (now - last) / 1000)

    if (key !== previousKey || dirty || down) {
      activeUntil = now + 1150
    } else if (
      still ||
      (now > activeUntil && dt < 0.031 && Math.abs(pointerX - lookX) < 0.002 && Math.abs(pointerY - lookY) < 0.002)
    ) {
      return
    }

    previousKey = key
    last = now

    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const span = Math.max(1, stops[i + 1] - stops[i])
      const u = clamp((scroll - stops[i]) / span, 0, 1)
      target += u * 0.64 + ease(u, 0.04, 0.96) * 0.36
    }

    if (scroll !== lastScroll || dirty || previousStill !== still) {
      previousStill = still
      root.style.setProperty('--scroll-pct', `${(clamp(target / 4, 0, 1) * 100).toFixed(2)}%`)
      if (!mobile) {
        sections.forEach((section, i) => {
          const upcoming = stops[i] - scroll
          const dist = upcoming > 0 ? upcoming : Math.min(0, upcoming + heights[i] - viewport)
          const k = clamp(dist / Math.max(1, viewport), -1, 1)
          section.style.setProperty('--opacity', String(1 - ease(Math.abs(k), 0.14, 0.48)))
          section.style.setProperty('--shift', still ? '0px' : `${-k * 0.42 * viewport}px`)
          section.style.setProperty('--events', Math.abs(k) > 0.46 ? 'none' : 'auto')
        })
      }
    }

    if (prevMood !== state.moodIndex) {
      if (prevMood !== -1) lambPulseAt = time
      prevMood = state.moodIndex
    }
    if (prevDraftLen !== state.draftLength) {
      typingImpulse = 1
      prevDraftLen = state.draftLength
    }
    if (prevDropTick !== state.dropStarTick) {
      if (prevDropTick !== -1) {
        dropAnimStart = time
        lambPulseAt = time
      }
      prevDropTick = state.dropStarTick
    }
    if (prevShuffleTick !== state.shuffleTick) {
      if (prevShuffleTick !== -1) shuffleAnimStart = time
      prevShuffleTick = state.shuffleTick
    }

    if (still) {
      if (lastScroll !== scroll || progress === undefined || reduceMotion.matches) {
        progress = Math.round(target)
      }
      flipSmooth = state.cardFlipped ? 1 : 0
      typingImpulse = 0
      cameraBank = 0
    } else {
      time += Math.min(dt, 0.05)
      lookX = damp(lookX, pointerX, 8, dt)
      lookY = damp(lookY, pointerY, 8, dt)
      angle = damp(angle, dragSpin, down ? 18 : 7, dt)
      const prevP = progress ?? target
      progress = damp(clamp(prevP, target - 0.28, target + 0.28), target, 14, dt)
      const velocity = (progress - prevP) / Math.max(0.008, dt)
      cameraBank = damp(cameraBank, clamp(velocity * 0.018 * cos(PI * progress), -0.045, 0.045), 8, dt)
      flipSmooth = damp(flipSmooth, state.cardFlipped ? 1 : 0, 8.5, dt)
      typingImpulse = damp(typingImpulse, 0, 5.5, dt)
    }

    dirty = false
    lastScroll = scroll

    const p = progress ?? 0
    const rounded = clamp(Math.round(p), 0, sections.length - 1)
    if (rounded !== current) {
      current = rounded
      root.dataset.stop = String(current)
      for (const link of navLinks) {
        link.setAttribute('aria-current', link.hash === `#${sections[current].id}` ? 'step' : 'false')
      }
    }

    // Preload upcoming phone textures smoothly ahead of arrival
    if (p > 0.25 && p < 1.8) writePhone.preload(state.journalTab)
    if (p > 1.8 && p < 3.7) prayerPhone.preload(state.prayerScreen)

    const night = ease(p, 2.36, 2.86) * (1 - ease(p, 3.34, 3.84))
    const isNightUi = night > 0.52
    if (isNightUi !== previousNight) {
      previousNight = isNightUi
      story.dataset.night = isNightUi ? NIGHT_ATTR.TRUE : NIGHT_ATTR.FALSE
    }

    // Compute 3D spline focal center (getPoint(p/4) hits ISLAND_ANCHORS[0..4] exactly at p = 0,1,2,3,4!)
    focusCurve.getPoint(clamp(p / 4, 0, 1), focusTarget)

    const focusX = mobile ? 0.5 : 0.5 + Math.min(0.222, 376 / width) * cos(PI * p)
    const field = mobile ? Math.max(8.0, (7.7 * height) / width) : Math.max(8.3, (14.4 * height) / width)
    const frac = p - Math.floor(p)
    const midFlight = sin(clamp(frac, 0, 1) * PI)
    const baseDist = field / (2 * Math.tan((17 * PI) / 180))
    const distance = baseDist + midFlight * 1.35

    const yaw = 0.18 * sin(PI * p) + angle + lookX * 0.16
    const elevation = 0.14 + 0.09 * midFlight + lookY * 0.085

    camOffset
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.position.copy(focusTarget).add(camOffset)
    camera.up.set(cameraBank, 1, 0).normalize()
    camera.lookAt(focusTarget)
    camera.setViewOffset(width, height, width * (0.5 - focusX), mobile ? -14 : -height * 0.008, width, height)

    keyLight.intensity = 2.12 - night * 0.74
    rimLight.color.setRGB(1, 0.89 - 0.14 * night, 0.74 + 0.18 * night)
    ambientLight.intensity = 1.8 - night * 0.68
    sharedCloudShader.uniforms.sunrise.value = night

    atmosphere.update(p, time, night, focusX, width / height, state.moodIndex, focusTarget)
    odysseyRibbon.update(p, time, night)

    // Cull distant islands cleanly & animate active/neighboring islands
    islandRoots.forEach((islandGroup, idx) => {
      const distStops = Math.abs(p - idx)
      islandGroup.visible = distStops < 1.75
      if (islandGroup.visible) {
        islandGroup.position.y = ISLAND_ANCHORS[idx].y + sin(time * 0.85 + idx * 1.4) * 0.045
        cloudPlatforms[idx].update(time, night)
      }
    })

    const draftGlow = Math.min(1, state.draftLength / 48)

    // Island 0 updates
    if (islandRoots[0].visible) {
      const dropProgress = still ? 0 : clamp((time - dropAnimStart) * 1.08, 0, 1)
      heroBasket.update(time, 0, night, draftGlow * 0.4, dropProgress)
      butterflies0(clamp(1 - p * 0.85, 0, 1) * (1 - night), time)
    }

    // Island 1 updates
    if (islandRoots[1].visible) {
      const openProgress = ease(p, 0.42, 0.96)
      journalStation.update(openProgress, time, typingImpulse)
      writePhone.update(time, state.journalTab, still ? 1 : dt, still)
    }

    // Island 2 updates
    if (islandRoots[2].visible) {
      memoryTree.update(time)
      const shufflePhase = still ? 0 : clamp((time - shuffleAnimStart) * 1.8, 0, 1)
      const shufflePulse = shufflePhase > 0 && shufflePhase < 1 ? sin(shufflePhase * PI) : 0
      memoryBasket.update(time, shufflePulse * 0.75, night, state.memoryLiked ? 0.45 : 0.1, 0)
      const unfold = ease(p, 1.42, 1.94)
      memoryEnvelope.update(
        unfold,
        shufflePulse,
        time,
        state.memoryQuote,
        state.memoryDateBadge,
        state.memoryMoodBadge,
        state.memoryLiked
      )
    }

    // Island 3 updates
    if (islandRoots[3].visible) {
      gardenLantern.update(time, night)
      const tapPulse = still ? 0 : sin(PI * clamp((time - prayerPulseAt) * 1.35, 0, 1))
      const answeredBoost = state.prayerStep === 3 ? 0.85 : state.prayerStep * 0.18
      prayerBasket.update(time, tapPulse, night, answeredBoost, 0)
      prayerPhone.update(time, state.prayerScreen, still ? 1 : dt, still)
    }

    // Island 4 updates
    if (islandRoots[4].visible) {
      keepsakeCard.update(time, state.note, state.moodLabel, state.sealKind, state.cardTheme, flipSmooth)
      butterflies4(ease(p, 3.25, 3.95) * (1 - night), time)
    }

    // Dock our beloved Plush Companion ("cừu nhỏ đồng hành") cleanly onto Islands 0, 1, or 4
    const w0 = 1 - ease(p, 0.36, 0.78)
    const w1 = ease(p, 0.56, 0.96) * (1 - ease(p, 1.34, 1.76))
    const w4 = ease(p, 3.36, 3.84)
    const lambVis = Math.max(w0, w1, w4)
    companion.visible = lambVis > 0.02

    if (companion.visible) {
      const lambBounce = still ? 0 : sin(PI * clamp((time - lambPulseAt) * 1.3, 0, 1))
      let hostIdx = 0
      let localX = 1.56
      let localY = -0.58
      let localZ = 0.46
      let baseScale = 0.63

      if (w1 >= w0 && w1 >= w4) {
        hostIdx = 1
        localX = 1.62
        localY = -0.52
        localZ = -0.14
        baseScale = 0.64
      } else if (w4 > w0 && w4 > w1) {
        hostIdx = 4
        localX = 1.56
        localY = -0.56
        localZ = 0.42
        baseScale = 0.66
      }

      const hostPos = islandRoots[hostIdx].position
      companion.position.set(
        hostPos.x + localX,
        hostPos.y + localY - (1 - lambVis) * 2.1 + lambBounce * 0.18 + 0.026 * sin(time * 1.45),
        hostPos.z + localZ
      )
      companion.scale.setScalar(baseScale * (0.45 + 0.55 * lambVis))
      companion.rotation.y = (hostIdx === 1 ? -0.36 : -0.28) + lookX * 0.22

      const activeMood = hostIdx === 4 ? 0 : state.moodIndex
      const blend = still ? 1 : 1 - Math.exp(-10 * dt)
      poseLamb(time, activeMood, blend, lookX, lookY, lambBounce)
    }

    renderer.render(scene, camera)
    if (root.dataset.stage !== DCARBON_STAGE_STATE.LIVE) {
      root.dataset.stage = DCARBON_STAGE_STATE.LIVE
    }
  }

  function onContextLost() {
    lost = true
    root.dataset.stage = DCARBON_STAGE_STATE.STATIC
  }

  function onContextRestored() {
    lost = false
    root.dataset.stage = DCARBON_STAGE_STATE.LIVE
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

    heroBasket.dispose()
    memoryBasket.dispose()
    prayerBasket.dispose()
    journalStation.dispose()
    memoryEnvelope.dispose()
    keepsakeCard.dispose()
    writePhone.dispose()
    prayerPhone.dispose()
    gardenLantern.dispose()
    odysseyRibbon.dispose()
    sharedCloudShader.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
