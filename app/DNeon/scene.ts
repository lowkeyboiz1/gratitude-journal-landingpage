import * as T from 'three'
import { type Screen } from '../content'
import { softLight } from '../finish'
import { group, models } from '../models'
import { appPhone, gratitudeBasket, keepsakeCard3D, memoryEnvelope } from './basket'
import { STAGE_STATUS, type KeepsakeThemeId, type SealMotifId } from './constants'
import { gardenBackdrop, gardenButterflies, meadowCloudPedestal } from './meadow'
import { liveGratitudeJournal, memoryCarouselRing, skyLanternPool } from './props'

const { PI, sin, cos } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

export interface DNeonSceneState {
  readonly mood: number
  readonly moodLabel: string
  readonly note: string
  readonly gratitudeScreen: Screen
  readonly memoryQuote: string
  readonly memoryDate: string
  readonly memoryMood: string
  readonly memoryFavorited: boolean
  readonly memoryShuffleTick: number
  readonly prayerScreen: Screen
  readonly prayerPulseTick: number
  readonly basketTapTick: number
  readonly keepsakeTheme: KeepsakeThemeId
  readonly keepsakeSeal: SealMotifId
  readonly keepsakeBack: boolean
  readonly paused: boolean
  readonly dialogOpen: boolean
  readonly draftLength: number
  readonly showScreen: (screen: Screen) => void
  readonly onBasketTapped: () => void
  readonly cycleMemory: () => void
  readonly toggleKeepsakeFlip: () => void
  readonly triggerPrayerPulse: () => void
  readonly focusDraft: () => void
}

export function launchDNeonScene(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => DNeonSceneState
) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' })
  if (!context) return

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 70)
  scene.add(camera)

  const keyLight = new T.DirectionalLight('#fff2df', 2.15)
  keyLight.position.set(-4, 7, 5)
  const rimLight = new T.DirectionalLight('#ffd7a1', 1.8)
  rimLight.position.set(5, 3, -4)
  const ambientLight = new T.HemisphereLight('#fffbf5', '#e5c9a8', 1.82)
  scene.add(keyLight, rimLight, ambientLight)

  const kit = models()
  const glow = softLight()
  const stage = group(scene)

  let dirty = true
  const markDirty = () => {
    dirty = true
  }

  const drawBackdrop = gardenBackdrop(scene, camera, kit, glow)
  const pedestal = meadowCloudPedestal(stage, kit, glow)
  const flutter = gardenButterflies(stage)
  const basketModel = gratitudeBasket(stage, kit, glow)
  const journalModel = liveGratitudeJournal(stage, kit, glow, markDirty)
  const carouselModel = memoryCarouselRing(stage, kit, glow)
  const envelopeModel = memoryEnvelope(stage, kit, markDirty)
  const lanternPool = skyLanternPool(stage, glow)
  const keepsakeModel = keepsakeCard3D(stage, kit, markDirty)
  const phoneModel = appPhone(stage, kit, markDirty)

  const companion = group(stage)
  const poseLamb = kit.lamb(companion)

  const floatStars = Array.from({ length: 5 }, (_, i) => {
    const pivot = group(stage)
    const size = [0.21, 0.14, 0.18, 0.13, 0.16][i]
    const mesh = kit.star(pivot, 0, 0, 0, size)
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd166',
        opacity: 0.42,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sprite.scale.setScalar(size * 6)
    pivot.add(sprite)
    return { pivot, mesh, sprite }
  })

  const story = root.querySelector<HTMLElement>('.dn-story')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dn-track a, header nav a'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 820px)')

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
    const dpr = Math.min(devicePixelRatio, mobile ? 1.8 : 1.5, Math.sqrt(1850000 / (width * height)))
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
      dragSpin = Math.tanh((e.clientX - down.x) * (mobile ? 0.0085 : 0.0045)) * 1.24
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
  let basketPulseAt = -10
  let lambHopAt = -10
  let shuffleAt = -10
  let current = -1
  let previousKey = ''
  let lastScroll = -1
  let previousStill = false
  let previousNight = false
  let visible = true
  let lost = false
  let progress: number | undefined
  let moodBefore = -1
  let shuffleTickBefore = 0
  let prayerTickBefore = 0
  let basketTapTickBefore = 0
  let draftEnergy = 0
  let flipTurn = 0
  let carouselSpinTarget = 0
  let carouselSpin = 0

  function onPointerUp(e: PointerEvent) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
    const rect = canvas.getBoundingClientRect()
    const ndc = new T.Vector2(
      ((e.clientX - rect.left) / Math.max(1, width)) * 2 - 1,
      1 - ((e.clientY - rect.top) / Math.max(1, height)) * 2
    )
    raycaster.setFromCamera(ndc, camera)
    const state = readState()

    if (phoneModel.phone.visible && raycaster.intersectObject(phoneModel.face).length) {
      const screenId = phoneModel.phone.userData.screen as Screen | undefined
      if (screenId) state.showScreen(screenId)
      return
    }
    if (keepsakeModel.holder.visible && raycaster.intersectObject(keepsakeModel.card, true).length) {
      state.toggleKeepsakeFlip()
      activeUntil = performance.now() + 1400
      return
    }
    if (envelopeModel.holder.visible && raycaster.intersectObject(envelopeModel.envelope, true).length) {
      state.cycleMemory()
      activeUntil = performance.now() + 1600
      return
    }
    if (journalModel.holder.visible && raycaster.intersectObject(journalModel.book, true).length) {
      state.focusDraft()
      basketPulseAt = time
      activeUntil = performance.now() + 1200
      return
    }
    if (raycaster.intersectObject(basketModel.basket, true).length) {
      if (current === 0) state.onBasketTapped()
      else if (current === 1) state.focusDraft()
      else if (current === 2) state.cycleMemory()
      else if (current === 3) state.triggerPrayerPulse()
      else state.onBasketTapped()
      basketPulseAt = time
      activeUntil = performance.now() + 1800
      return
    }
    if (raycaster.intersectObject(companion, true).length) {
      lambHopAt = time
      activeUntil = performance.now() + 1250
      return
    }
    state.onBasketTapped()
    basketPulseAt = time
    activeUntil = performance.now() + 1400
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
      state.gratitudeScreen,
      state.memoryQuote,
      state.memoryDate,
      state.memoryFavorited,
      state.memoryShuffleTick,
      state.prayerScreen,
      state.prayerPulseTick,
      state.basketTapTick,
      state.keepsakeTheme,
      state.keepsakeSeal,
      state.keepsakeBack,
      state.draftLength
    ].join('|')
    const dt = Math.min(0.07, (now - last) / 1000)

    if (key !== previousKey || dirty || down) {
      activeUntil = now + 1500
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
      target += u * 0.58 + ease(u, 0.05, 0.95) * 0.42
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
      flipTurn = Number(state.keepsakeBack)
      carouselSpin = carouselSpinTarget
    } else {
      time += Math.min(dt, 0.05)
      lookX = damp(lookX, pointerX, 8, dt)
      lookY = damp(lookY, pointerY, 8, dt)
      angle = damp(angle, dragSpin, down ? 18 : 7, dt)
      flipTurn = damp(flipTurn, Number(state.keepsakeBack), 9, dt)
      carouselSpin = damp(carouselSpin, carouselSpinTarget, 7, dt)
      progress = damp(clamp(progress ?? target, target - 0.24, target + 0.24), target, 16, dt)
    }

    dirty = false
    lastScroll = scroll

    const p = progress ?? 0
    root.style.setProperty('--progress', String(clamp(p / Math.max(1, sections.length - 1), 0, 1)))

    const rounded = clamp(Math.round(p), 0, sections.length - 1)
    if (rounded !== current) {
      current = rounded
      root.dataset.stop = String(current)
      for (const a of anchors) {
        a.setAttribute('aria-current', a.hash === `#${sections[current].id}` ? 'step' : 'false')
      }
    }

    if (moodBefore !== state.mood) {
      if (moodBefore !== -1) lambHopAt = time
      moodBefore = state.mood
    }
    if (shuffleTickBefore !== state.memoryShuffleTick) {
      shuffleAt = time
      basketPulseAt = time
      carouselSpinTarget += PI / 3
      shuffleTickBefore = state.memoryShuffleTick
    }
    if (basketTapTickBefore !== state.basketTapTick) {
      basketPulseAt = time
      lambHopAt = time
      basketTapTickBefore = state.basketTapTick
    }

    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    draftEnergy += (Math.min(1, state.draftLength / 48) - draftEnergy) * blend

    const night = ease(p, 2.38, 2.86) * (1 - ease(p, 3.16, 3.58))
    const isDark = night > 0.62
    if (isDark !== previousNight) {
      previousNight = isDark
      story.dataset.night = isDark ? 'true' : 'false'
    }

    // Chapter phase weights (cleanly partitioned for zero collisions)
    const ch1 = ease(p, 0.55, 1.04) * (1 - ease(p, 1.34, 1.82))
    const ch2 = ease(p, 1.42, 1.92) * (1 - ease(p, 2.24, 2.74))
    const ch3 = ease(p, 2.38, 2.86) * (1 - ease(p, 3.24, 3.72))
    const ch4 = ease(p, 3.28, 3.84)

    // Cinematic 3D camera flight: orbits, tilts, and dollies per chapter
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.218, 368 / width) * cos(PI * p)
    const field = mobile ? Math.max(7.6, (7.4 * height) / width) : Math.max(7.9, (13.6 * height) / width)
    const travel = sin(PI * p)
    const dolly = -0.45 * ch1 - 0.32 * ch2 + 0.34 * ch3 - 0.22 * ch4
    const distance = field / (2 * Math.tan((17 * PI) / 180)) - 0.48 * travel * travel + dolly
    const yaw = 0.26 * travel + 0.1 * sin(p * PI * 0.5) + angle + lookX * 0.16
    const elevation = 0.12 + 0.11 * ch1 + 0.04 * ch2 - 0.04 * ch3 + 0.02 * ch4 + lookY * 0.09

    camera.position
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, -0.08 + 0.14 * ch1 + 0.06 * ch4, 0)
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -16 : -height * 0.008, width, height)

    stage.rotation.z = travel * 0.042
    drawBackdrop(p, time, lookX, night, focus, width / height, state.mood)

    keyLight.intensity = 2.15 - night * 0.72
    rimLight.color.setRGB(1, 0.84 - 0.07 * night, 0.63 + 0.25 * night)
    ambientLight.intensity = 1.82 - night * 0.68

    const basketPulseAge = still ? -1 : (time - basketPulseAt) * 1.15
    const shuffleAge = still ? -1 : (time - shuffleAt) * 1.55
    const lambPulse = still ? 0 : sin(PI * clamp((time - lambHopAt) * 1.25, 0, 1))

    pedestal.island.position.set(0.16 * (1 - ch2), -1.46 + 0.036 * sin(time * 0.88), -0.15)
    pedestal.island.rotation.y = -0.08 + 0.12 * travel
    pedestal.update(time, night)

    flutter(p, time, night)

    // Basket choreography across all 5 acts
    const basketX = -0.26 + ch1 * 1.2 - ch2 * 0.44 + ch3 * 1.18 + ch4 * 1.32
    const basketY = -0.62 - ch1 * 0.34 - ch2 * 0.44 - ch3 * 0.08 - ch4 * 0.46
    const basketZ = 0.22 - ch1 * 0.1 - ch2 * 0.18 + ch3 * 0.02 - ch4 * 0.12
    const basketScale = 1.04 - ch1 * 0.3 - ch2 * 0.26 - ch3 * 0.22 - ch4 * 0.26
    basketModel.root.position.set(basketX, basketY, basketZ)
    basketModel.root.rotation.y = -0.18 + ch2 * 0.26 - ch3 * 0.16 + 0.06 * sin(time * 0.5)
    basketModel.root.scale.setScalar(basketScale)
    basketModel.update(p, time, basketPulseAge, night, draftEnergy)

    // Launch a real 3D golden sky lantern out of the Prayer Basket whenever user clicks "Đã cầu nguyện"!
    if (prayerTickBefore !== state.prayerPulseTick) {
      basketPulseAt = time
      lanternPool.launch(time, basketX, basketY + 0.4, basketZ)
      activeUntil = performance.now() + 4500
      prayerTickBefore = state.prayerPulseTick
    }
    lanternPool.update(time, night)

    // Plush lamb companion choreography
    const compX = 1.66 + ch1 * 0.38 - ch2 * 3.56 + ch3 * 0.26 - ch4 * 3.44
    const compY =
      -0.58 - ch1 * 0.2 - ch2 * 0.28 - ch3 * 0.06 - ch4 * 0.44 + Math.abs(lambPulse) * 0.18 + 0.032 * sin(time * 1.38)
    const compZ = 0.52 + ch1 * 0.1 + ch2 * 0.1 + ch3 * 0.22 + ch4 * 0.06
    const compScale = 0.6 - ch1 * 0.1 - ch2 * 0.11 - ch3 * 0.07 - ch4 * 0.13
    companion.position.set(compX, compY, compZ)
    companion.scale.setScalar(compScale)
    companion.rotation.y = -0.3 + lookX * 0.22 + ch2 * 0.56 + ch4 * 0.54
    const activeMood = ch3 > 0.5 ? 1 : ch4 > 0.5 ? 0 : state.mood
    poseLamb(time, activeMood, blend, lookX, lookY, lambPulse)

    // Act 1: Live Open Gratitude Journal + 5 Mood Orbs
    journalModel.update(p, time, state.note, state.mood, state.moodLabel, draftEnergy)

    // Act 1 & Act 3: Live 3D App Phone
    const activeScreen: Screen = p < 2 ? state.gratitudeScreen : state.prayerScreen
    phoneModel.update(p, time, activeScreen, still ? 1 : dt, still)

    // Act 2: Orbiting Constellation of 6 Memory Envelopes + Hero Memory Envelope
    carouselModel.update(p, time, carouselSpin)
    envelopeModel.update(
      p,
      time,
      state.memoryQuote,
      state.memoryDate,
      state.memoryMood,
      state.memoryFavorited,
      shuffleAge
    )

    // Act 4: Flippable Double-Sided Keepsake Card with interactive mouse tilt
    keepsakeModel.update(
      p,
      time,
      state.note,
      state.moodLabel,
      state.keepsakeTheme,
      state.keepsakeSeal,
      flipTurn,
      lookX,
      lookY
    )

    floatStars.forEach(({ pivot, mesh, sprite }, i) => {
      const a = time * 0.17 + (i * PI * 2) / floatStars.length + p * 0.42
      pivot.position.set(
        cos(a) * (2.3 + 0.2 * sin(i + time)),
        1.0 + sin(a * 1.35 + i) * 0.85,
        sin(a) * 0.88 - 1.15
      )
      mesh.rotation.set(0.24 * sin(time + i), time * 0.68 + i, 0.2 * cos(time + i))
      sprite.material.opacity = 0.22 + night * 0.48 + 0.1 * sin(time * 2 + i)
    })

    renderer.render(scene, camera)
    if (root.dataset.dneon !== STAGE_STATUS.LIVE) {
      root.dataset.dneon = STAGE_STATUS.LIVE
    }
  }

  function onContextLost() {
    lost = true
    root.dataset.dneon = STAGE_STATUS.STATIC
  }

  function onContextRestored() {
    lost = false
    root.dataset.dneon = STAGE_STATUS.LIVE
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
    basketModel.dispose()
    journalModel.dispose()
    envelopeModel.dispose()
    keepsakeModel.dispose()
    phoneModel.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
