import * as T from 'three'
import type { Screen } from '../content'
import { softLight } from '../finish'
import { group, models } from '../models'
import { createFloatingCloudIsland, createSanctuaryButterflies, createSanctuarySky } from './atmosphere'
import { createGratitudeBasket, createNightGardenRing } from './basketProp'
import { STAGE_STATUS, type CardPaperTone, type SealThemeId } from './storyConstants'
import { createKeepsakeStudioCard, createMemorySpiral, createWritingNook } from './stationeryProps'

const { PI, sin, cos } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

export type BasketStageState = {
  mood: number
  moodLabel: string
  note: string
  draftLength: number
  memoryIndex: number
  memoryScreen: Screen
  prayerStep: number
  prayerScreen: Screen
  wishCount: number
  dropStarTick: number
  wishLaunchTick: number
  seal: SealThemeId
  paperTone: CardPaperTone
  flipped: boolean
  paused: boolean
  dialogOpen: boolean
  showScreen: (screen: Screen) => void
  cycleMemory: () => void
  focusDraft: () => void
  toggleFlip: () => void
  onBasketTap: (isPrayerNight: boolean) => void
}

export function launchBasketStage(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => BasketStageState
) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 80)
  scene.add(camera)

  const keyLight = new T.DirectionalLight('#fff3df', 2.05)
  keyLight.position.set(-4, 7.5, 5.5)
  const rimLight = new T.DirectionalLight('#ffdba8', 1.65)
  rimLight.position.set(5.5, 3.2, -4)
  const hemiLight = new T.HemisphereLight('#fffbf5', '#e4c7a4', 1.72)
  scene.add(keyLight, rimLight, hemiLight)

  const kit = models()
  const glow = softLight()
  const stage = group(scene)

  const drawSky = createSanctuarySky(scene, kit.fibers, glow)
  const islandModel = createFloatingCloudIsland(stage, kit, glow)
  const basketModel = createGratitudeBasket(stage, kit, glow)
  const nightGarden = createNightGardenRing(stage, kit, glow)
  const drawButterflies = createSanctuaryButterflies(stage)
  const writingNook = createWritingNook(stage, kit, glow)

  let dirty = true
  let fontTick = 0
  let disposed = false

  document.fonts.ready.then(() => {
    if (disposed) return
    fontTick += 1
    dirty = true
  })

  const memorySpiral = createMemorySpiral(stage, kit, () => {
    dirty = true
  })
  const keepsakeCard = createKeepsakeStudioCard(stage, kit)

  // Plush lamb companion + soft protective golden aura during Rain mood ("Buồn")
  const companion = group(stage)
  const poseLamb = kit.lamb(companion)
  const lambComfortHalo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd784',
      opacity: 0,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  lambComfortHalo.scale.setScalar(4.4)
  lambComfortHalo.position.set(0, 0.7, -0.5)
  companion.add(lambComfortHalo)

  // Ambient subtle golden stars high in stage space
  const orbitStars = Array.from({ length: 5 }, (_, i) => {
    const pivot = group(stage)
    const size = [0.17, 0.115, 0.155, 0.105, 0.135][i]
    const mesh = kit.star(pivot, 0, 0, 0, size)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd265',
        opacity: 0.34,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    halo.scale.setScalar(size * 5.6)
    pivot.add(halo)
    return { pivot, mesh, halo }
  })

  const story = root.querySelector<HTMLElement>('.dd-story')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const navLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dd-track a, header nav a'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 820px)')

  let width = 0
  let height = 0
  let viewport = 0
  let dpr = 1
  let mobile = false
  let stops: number[] = []
  let heights: number[] = []

  function measure() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    viewport = root.clientHeight
    if (!width || !height) return
    mobile = mobileQuery.matches
    dpr = Math.min(devicePixelRatio, mobile ? 1.8 : 1.5, Math.sqrt(1850000 / (width * height)))
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      renderer.setDrawingBufferSize(width, height, dpr)
    }
    const rootTop = root.getBoundingClientRect().top
    heights = sections.map((section) => section.offsetHeight)
    stops = sections.map((section) => section.getBoundingClientRect().top - rootTop + root.scrollTop - (mobile ? height : 0))
    stops[0] = 0
    dirty = true
  }

  const resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(root)
  resizeObserver.observe(canvas)
  sections.forEach((section) => resizeObserver.observe(section))
  measure()

  let pointerX = 0
  let pointerY = 0
  let lookX = 0
  let lookY = 0
  let dragTarget = 0
  let dragAngle = 0
  let flipTurn = 0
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
      dragTarget = Math.tanh((e.clientX - down.x) * (mobile ? 0.0085 : 0.0044)) * 1.24
    }
    if (e.pointerType === 'mouse') {
      pointerX = e.clientX / Math.max(1, width) - 0.5
      pointerY = clamp(e.clientY / Math.max(1, height) - 0.5, -0.5, 0.5)
    }
  }

  function onPointerRelease() {
    down = undefined
    dragTarget = 0
  }

  function onPointerLeave() {
    pointerX = 0
    pointerY = 0
  }

  let frame = 0
  let last = 0
  let time = 0
  let activeUntil = 0
  let basketTapAt = -10
  let lambTapAt = -10
  let slipPopAt = -10
  let current = -1
  let previousKey = ''
  let lastScroll = -1
  let previousStill = false
  let previousNight = false
  let visible = true
  let lost = false
  let progress: number | undefined
  let moodBefore = -1
  let memoryBefore = -1
  let dropTickBefore = 0
  let wishTickBefore = 0

  function onPointerUp(e: PointerEvent) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
    const rect = canvas.getBoundingClientRect()
    const ndc = new T.Vector2(
      ((e.clientX - rect.left) / Math.max(1, width)) * 2 - 1,
      1 - ((e.clientY - rect.top) / Math.max(1, height)) * 2
    )
    raycaster.setFromCamera(ndc, camera)
    const state = readState()

    if (keepsakeCard.holder.visible && raycaster.intersectObject(keepsakeCard.card, true).length) {
      state.toggleFlip()
      activeUntil = performance.now() + 1200
      return
    }
    if (memorySpiral.root.visible && memorySpiral.phone.visible && raycaster.intersectObject(memorySpiral.phoneFace).length) {
      const screenId = memorySpiral.phone.userData.screen as Screen | undefined
      if (screenId) state.showScreen(screenId)
      return
    }
    if (memorySpiral.root.visible && raycaster.intersectObject(memorySpiral.carousel, true).length) {
      state.cycleMemory()
      slipPopAt = time
      activeUntil = performance.now() + 1200
      return
    }
    if (writingNook.holder.visible && raycaster.intersectObject(writingNook.frontCard, true).length) {
      state.focusDraft()
      return
    }
    if (basketModel.root.visible && raycaster.intersectObject(basketModel.basket, true).length) {
      const isNightPrayer = current === 3
      basketTapAt = time
      basketModel.launchStarBurst(time, isNightPrayer ? 'wish' : 'drop')
      state.onBasketTap(isNightPrayer)
      activeUntil = performance.now() + 1650
      return
    }
    if (companion.visible && raycaster.intersectObject(companion, true).length) {
      lambTapAt = time
      activeUntil = performance.now() + 1100
      return
    }
    if (current === 0 || current === 3) {
      const isNightPrayer = current === 3
      basketTapAt = time
      basketModel.launchStarBurst(time, isNightPrayer ? 'wish' : 'drop')
      state.onBasketTap(isNightPrayer)
      activeUntil = performance.now() + 1650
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
      state.mood,
      state.note,
      state.draftLength,
      state.memoryIndex,
      state.prayerStep,
      state.wishCount,
      state.dropStarTick,
      state.wishLaunchTick,
      state.seal,
      state.paperTone,
      state.flipped,
      fontTick
    ].join('|')
    const dt = Math.min(0.068, (now - last) / 1000)

    if (key !== previousKey || dirty || down) {
      activeUntil = now + 1150
    } else if (
      still ||
      (now > activeUntil &&
        dt < 0.031 &&
        Math.abs(pointerX - lookX) < 0.002 &&
        Math.abs(pointerY - lookY) < 0.002 &&
        Math.abs(Number(state.flipped) - flipTurn) < 0.002)
    ) {
      return
    }

    previousKey = key
    last = now

    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const span = Math.max(1, stops[i + 1] - stops[i])
      const u = clamp((scroll - stops[i]) / span, 0, 1)
      target += u * 0.56 + ease(u, 0.05, 0.95) * 0.44
    }

    if (scroll !== lastScroll || dirty || previousStill !== still) {
      previousStill = still
      if (!mobile) {
        sections.forEach((section, i) => {
          const upcoming = stops[i] - scroll
          const dist = upcoming > 0 ? upcoming : Math.min(0, upcoming + heights[i] - viewport)
          const k = clamp(dist / Math.max(1, viewport), -1, 1)
          section.style.setProperty('--opacity', String(1 - ease(Math.abs(k), 0.16, 0.48)))
          section.style.setProperty('--shift', still ? '0px' : `${-k * 0.34 * viewport}px`)
          section.style.setProperty('--events', Math.abs(k) > 0.46 ? 'none' : 'auto')
        })
      }
    }

    if (still) {
      if (lastScroll !== scroll || progress === undefined || reduceMotion.matches) {
        progress = Math.round(target)
      }
      flipTurn = Number(state.flipped)
    } else {
      time += Math.min(dt, 0.05)
      lookX = damp(lookX, pointerX, 8, dt)
      lookY = damp(lookY, pointerY, 8, dt)
      dragAngle = damp(dragAngle, dragTarget, down ? 18 : 7, dt)
      flipTurn = damp(flipTurn, Number(state.flipped), 8.5, dt)
      progress = damp(clamp(progress ?? target, target - 0.24, target + 0.24), target, 16, dt)
    }

    dirty = false
    lastScroll = scroll

    const p = progress ?? 0
    root.style.setProperty('--scroll-progress', clamp(p / 4, 0, 1).toFixed(4))

    const rounded = clamp(Math.round(p), 0, sections.length - 1)
    if (rounded !== current) {
      current = rounded
      root.dataset.stop = String(current)
      for (const a of navLinks) {
        a.setAttribute('aria-current', a.hash === `#${sections[current].id}` ? 'step' : 'false')
      }
    }

    if (moodBefore !== state.mood) {
      lambTapAt = time
      moodBefore = state.mood
    }
    if (memoryBefore !== state.memoryIndex) {
      slipPopAt = time
      memoryBefore = state.memoryIndex
    }
    if (dropTickBefore !== state.dropStarTick) {
      dropTickBefore = state.dropStarTick
      basketTapAt = time
      basketModel.launchStarBurst(time, 'drop')
      activeUntil = now + 1500
    }
    if (wishTickBefore !== state.wishLaunchTick) {
      wishTickBefore = state.wishLaunchTick
      basketTapAt = time
      basketModel.launchStarBurst(time, 'wish')
      activeUntil = now + 1850
    }

    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    const night = ease(p, 2.34, 2.86) * (1 - ease(p, 3.26, 3.82))
    const isNightUi = night > 0.52
    if (isNightUi !== previousNight) {
      previousNight = isNightUi
      story.dataset.night = isNightUi ? 'true' : 'false'
    }

    // Cinematic camera spline across the 5 stops
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.215, 366 / width) * cos(PI * p)
    const field = mobile ? Math.max(7.6, (7.3 * height) / width) : Math.max(7.9, (13.6 * height) / width)
    const travel = sin(PI * p)
    const cranePush = ease(p, 0.55, 1.0) * (1 - ease(p, 1.25, 1.75)) * 0.45
    const nightCrane = night * 0.35
    const distance = field / (2 * Math.tan((17 * PI) / 180)) - 0.56 * travel * travel - cranePush + nightCrane
    const yaw = 0.24 * travel + dragAngle + lookX * 0.16
    const elevation = 0.13 + 0.1 * sin(p * PI * 0.5) - night * 0.04 + lookY * 0.085

    camera.position
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, -0.08 + night * 0.12, 0)
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -14 : -height * 0.008, width, height)

    stage.rotation.z = travel * 0.042
    const { smoothDusk, smoothRain } = drawSky(p, time, focus, width / height, night, state.mood, dpr, still ? 1 : dt)

    // Lighting shifts smoothly across morning sunbeams -> mood weather -> moonlit prayer gold -> dawn
    const answeredWarmth = night * (state.prayerStep === 3 ? 0.28 : 0)
    keyLight.intensity = 2.05 - night * 0.78 - smoothRain * 0.42 - smoothDusk * 0.28 + answeredWarmth
    rimLight.color.setRGB(1, 0.86 - 0.06 * night - 0.08 * smoothDusk, 0.66 + 0.22 * night)
    hemiLight.intensity = 1.72 - night * 0.68 - smoothRain * 0.22 + answeredWarmth * 0.4

    const tapProgress = still ? 0 : clamp((time - basketTapAt) * 1.25, 0, 1)
    const lambPulse = still ? 0 : sin(PI * clamp((time - lambTapAt) * 1.3, 0, 1))
    const slipPop = still ? 0 : clamp((time - slipPopAt) * 1.8, 0, 1)

    // ── Hero Staging Choreography ──
    const introPresence = 1 - ease(p, 0.1, 0.78)
    const paperPresence = ease(p, 0.34, 0.92) * (1 - ease(p, 1.18, 1.72))
    const prayPresence = ease(p, 2.34, 2.9) * (1 - ease(p, 3.24, 3.8))
    const keepPresence = ease(p, 3.26, 3.86)

    // Floating Cloud Sanctuary Island (hero in Stop 0 & Stop 3, subtle horizon anchor!)
    const islandVis = Math.max(introPresence, prayPresence)
    islandModel.island.visible = islandVis > 0.01
    if (islandModel.island.visible) {
      islandModel.island.position.set(
        0.08 * introPresence,
        -1.52 - (1 - islandVis) * 3.8 + 0.036 * sin(time * 0.9),
        -0.12
      )
      islandModel.island.rotation.y = -0.06 + 0.14 * travel
      islandModel.update(time, night, smoothDusk)
    }

    // 3D Gratitude / Prayer Basket: Hero in Stop 0 & Stop 3
    const basketVis = Math.max(introPresence, prayPresence)
    basketModel.root.visible = basketVis > 0.01
    if (basketModel.root.visible) {
      const isPrayerMode = prayPresence > introPresence
      basketModel.root.position.set(
        isPrayerMode ? 0.04 : -0.32,
        -0.44 - (1 - basketVis) * 4.4,
        0.24
      )
      basketModel.root.rotation.y = (isPrayerMode ? -0.14 : -0.22) + 0.08 * sin(time * 0.55)
      basketModel.root.scale.setScalar((isPrayerMode ? 1.02 : 1.08) * (0.45 + 0.55 * basketVis))
      basketModel.update(time, tapProgress, night, state.prayerStep)
    }

    // Midnight botanical chamomile arch + crescent moon + living Prayer Constellation (Stop 3)
    nightGarden.update(time, night, state.prayerStep, state.wishCount)

    // Golden butterflies (Stop 0 morning & Stop 3 midnight garden)
    drawButterflies(p, time, night)

    // Stop 1: Morning Writing Nook (Star-clipped Stationery + Fountain Pen + Steaming Teacup)
    writingNook.update(p, time, state.note, state.moodLabel, state.draftLength, blend, fontTick, still ? 0 : dt)

    // Stop 2: Rotating 3D Envelope Carousel + Champagne-Gold App Phone
    memorySpiral.update(
      p,
      time,
      state.memoryScreen,
      state.memoryIndex,
      slipPop,
      still ? 1 : dt,
      still,
      fontTick
    )

    // Stop 4: Metallic Gold-Foil Flippable 3D Keepsake Card
    keepsakeCard.update(
      p,
      time,
      state.note,
      state.moodLabel,
      state.seal,
      state.paperTone,
      flipTurn,
      lookX,
      lookY,
      fontTick
    )

    // Plush Lamb Companion: Basket (Stop 0), Writing Nook (Stop 1), Keepsake Farewell (Stop 4)
    const lambVis = Math.max(introPresence, paperPresence, keepPresence * 0.92)
    companion.visible = lambVis > 0.02
    if (companion.visible) {
      let lx = 1.56
      let ly = -0.48
      let lz = 0.54
      let ls = 0.62
      let lRotY = -0.34

      if (paperPresence >= introPresence && paperPresence >= keepPresence) {
        lx = 1.88
        ly = -0.96
        lz = 0.78
        ls = 0.5
        lRotY = -0.38
      } else if (keepPresence > introPresence) {
        lx = 2.34
        ly = -1.5
        lz = 0.62
        ls = 0.39
        lRotY = -0.44
      }

      companion.position.set(
        lx,
        ly - (1 - lambVis) * 3.6 + Math.abs(lambPulse) * 0.18 + 0.032 * sin(time * 1.4),
        lz
      )
      companion.scale.setScalar(ls * (0.4 + 0.6 * lambVis))
      companion.rotation.y = lRotY + lookX * 0.24
      lambComfortHalo.material.opacity = smoothRain * 0.58
      const activeMood = keepPresence > 0.5 ? 0 : state.mood
      poseLamb(time, activeMood, blend, lookX, lookY, lambPulse)
    }

    // Subtle high ambient golden stars
    orbitStars.forEach(({ pivot, mesh, halo }, i) => {
      const a = time * 0.16 + (i * PI * 2) / orbitStars.length + p * 0.35
      pivot.position.set(cos(a) * (2.5 + 0.2 * sin(i + time)), 1.32 + sin(a * 1.3 + i) * 0.8, sin(a) * 0.85 - 1.35)
      mesh.rotation.set(0.24 * sin(time + i), time * 0.65 + i, 0.2 * cos(time + i))
      halo.material.opacity = 0.18 + night * 0.48 + 0.08 * sin(time * 1.9 + i)
    })

    renderer.render(scene, camera)
    if (root.dataset.stage !== STAGE_STATUS.LIVE) {
      root.dataset.stage = STAGE_STATUS.LIVE
    }
  }

  function onContextLost() {
    lost = true
    root.dataset.stage = STAGE_STATUS.STATIC
  }

  function onContextRestored() {
    lost = false
    root.dataset.stage = STAGE_STATUS.LIVE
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
    disposed = true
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
      if (obj instanceof T.Mesh || obj instanceof T.Sprite || obj instanceof T.Points || obj instanceof T.Line || obj instanceof T.LineSegments) {
        resources.add(obj.geometry)
        resources.add(obj.material)
      }
    })
    resources.forEach((resource) => resource.dispose())
    basketModel.dispose()
    writingNook.dispose()
    memorySpiral.dispose()
    keepsakeCard.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
