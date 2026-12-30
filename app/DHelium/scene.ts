import * as T from 'three'
import { type Screen } from '../content'
import { softLight } from '../finish'
import { group, models } from '../models'
import { cloudPedestal, gardenAtmosphere, gardenButterflies } from './atmosphere'
import { STAGE_STATUS, type RibbonTheme } from './constants'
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
  onTapChime: () => void
  onStopChange: (stop: number) => void
}

export function launchHeliumScene(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => HeliumSceneState
) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 80)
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
  const updateMoon = nightMoon(stage, glow)
  const updateButterflies = gardenButterflies(stage)

  let dirty = true
  const phoneModel = appPhone(stage, kit, glow, () => {
    dirty = true
  })

  // Plush lamb companion sitting beside the basket
  const companion = group(stage)
  const poseLamb = kit.lamb(companion)

  // Floating decorative golden stars gently orbiting in wide 3D rings
  const floatStars = Array.from({ length: 6 }, (_, i) => {
    const pivot = group(stage)
    const size = [0.21, 0.13, 0.18, 0.12, 0.16, 0.14][i]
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
    sprite.scale.setScalar(size * 5.8)
    pivot.add(sprite)
    return { pivot, mesh, sprite }
  })

  const story = root.querySelector<HTMLElement>('.dh-story')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dh-track a, header nav a'))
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
    const dpr = Math.min(devicePixelRatio, mobile ? 1.8 : 1.55, Math.sqrt(1950000 / (width * height)))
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
  let hasDragged = false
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
      const dx = e.clientX - down.x
      dragSpin = Math.tanh(dx * (mobile ? 0.0085 : 0.0048)) * 1.18
      if (!hasDragged && Math.abs(dx) > 16) {
        hasDragged = true
        root.dataset.dragged = 'true'
      }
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
  let basketTappedAt = -10
  let lambTappedAt = -10
  let droppedAt = -10
  let prayerBurstAt = -10
  let drewAt = -10
  let seenDropToken = 0
  let seenPrayerToken = 0
  let seenDrawToken = 0
  let orbitSpinTarget = 0
  let orbitSpin = 0
  let current = -1
  let previousKey = ''
  let lastScroll = -1
  let previousStill = false
  let previousNight = false
  let visible = true
  let lost = false
  let progress: number | undefined
  let velocity = 0
  let moodBefore = -1
  let draftEnergy = 0
  let flipAngle = 0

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
    if (cardModel.holder.visible && raycaster.intersectObject(cardModel.card, true).length) {
      state.flipCard()
      state.onTapChime()
      activeUntil = performance.now() + 1150
      return
    }
    if (
      carousel.holder.visible &&
      (raycaster.intersectObject(carousel.envelope, true).length ||
        raycaster.intersectObject(carousel.orbitGroup, true).length)
    ) {
      state.cycleMemory()
      state.onTapChime()
      activeUntil = performance.now() + 1350
      return
    }
    if (raycaster.intersectObject(basketModel.basket, true).length) {
      basketTappedAt = time
      state.onTapChime()
      if (current === 1) state.focusDraft()
      else if (current === 2) state.cycleMemory()
      activeUntil = performance.now() + 1300
      return
    }
    if (raycaster.intersectObject(companion, true).length) {
      lambTappedAt = time
      state.onTapChime()
      activeUntil = performance.now() + 1150
      return
    }
    basketTappedAt = time
    activeUntil = performance.now() + 950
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
      state.memoryQuote,
      state.prayerScreen,
      state.ribbonTheme,
      state.cardFlipped,
      state.dropToken,
      state.prayerToken,
      state.drawToken,
      state.draftLength
    ].join('|')
    const dt = Math.min(0.07, (now - last) / 1000)

    if (state.dropToken !== seenDropToken) {
      seenDropToken = state.dropToken
      droppedAt = time
      basketTappedAt = time + 0.68
      activeUntil = now + 2400
    }
    if (state.prayerToken !== seenPrayerToken) {
      seenPrayerToken = state.prayerToken
      prayerBurstAt = time
      basketTappedAt = time
      activeUntil = now + 2200
    }
    if (state.drawToken !== seenDrawToken) {
      seenDrawToken = state.drawToken
      drewAt = time
      orbitSpinTarget += (PI * 2) / 7
      activeUntil = now + 1500
    }

    if (key !== previousKey || dirty || down) {
      activeUntil = Math.max(activeUntil, now + 950)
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

    const prevProgress = progress ?? target
    if (still) {
      if (lastScroll !== scroll || progress === undefined || reduceMotion.matches) {
        progress = Math.round(target)
      }
      flipAngle = state.cardFlipped ? 1 : 0
      orbitSpin = orbitSpinTarget
      velocity = 0
    } else {
      time += Math.min(dt, 0.05)
      lookX = damp(lookX, pointerX, 8, dt)
      lookY = damp(lookY, pointerY, 8, dt)
      angle = damp(angle, dragSpin, down ? 18 : 7, dt)
      progress = damp(clamp(progress ?? target, target - 0.25, target + 0.25), target, 15, dt)
      velocity = damp(velocity, clamp((progress - prevProgress) / Math.max(0.016, dt), -2.5, 2.5), 10, dt)
      flipAngle = damp(flipAngle, state.cardFlipped ? 1 : 0, 10, dt)
      orbitSpin = damp(orbitSpin, orbitSpinTarget, 7.5, dt)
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
      state.onStopChange(current)
    }

    if (moodBefore !== state.mood) {
      if (moodBefore !== -1) lambTappedAt = time
      moodBefore = state.mood
    }

    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    draftEnergy += (Math.min(1, state.draftLength / 48) - draftEnergy) * blend

    const night = ease(p, 2.38, 2.86) * (1 - ease(p, 3.38, 3.84))
    const isDark = night > 0.54
    if (isDark !== previousNight) {
      previousNight = isDark
      story.dataset.night = isDark ? 'true' : 'false'
    }

    // Cinematic camera spline sweeping high over the rim between stops, dipping into intimate shots
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.215, 360 / width) * cos(PI * p)
    const field = mobile ? Math.max(7.9, (7.7 * height) / width) : Math.max(8.0, (13.8 * height) / width)
    const travel = sin(PI * p)
    const climbOverRim = sin(PI * (p % 1)) * 0.24 * (1 - ease(p, 3.8, 4.0))
    const distance = field / (2 * Math.tan((17 * PI) / 180)) - 0.85 * travel * travel - 0.42 * climbOverRim
    const yaw = 0.28 * travel + sin(p * 1.15) * 0.08 + angle + lookX * 0.16
    const elevation = 0.11 + 0.22 * climbOverRim + 0.07 * sin(p * PI * 0.5) + lookY * 0.085

    camera.position
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, -0.04 + 0.14 * climbOverRim, 0)
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -16 : -height * 0.008, width, height)

    // Subtle cinema roll banking on fast scroll transitions
    stage.rotation.z = travel * 0.036 + velocity * 0.012
    drawAtmosphere(p, time, lookX, night, focus, width / height, state.mood, mobile)
    updateMoon(night, time)
    updateButterflies(p, time, night)

    // Warm morning key -> golden hour rim -> serene Night Garden moonlight
    keyLight.intensity = 2.25 - night * 0.72
    rimLight.color.setRGB(1, 0.84 - 0.08 * night, 0.63 + 0.24 * night)
    ambientLight.intensity = 1.78 - night * 0.64

    const ch1 = ease(p, 0.56, 1.05) * (1 - ease(p, 1.36, 1.85))
    const ch2 = ease(p, 1.42, 1.9) * (1 - ease(p, 2.28, 2.75))
    const ch3 = ease(p, 2.4, 2.88) * (1 - ease(p, 3.36, 3.84))
    const ch4 = ease(p, 3.38, 3.88)

    const basketPulse = still ? 0 : sin(PI * clamp((time - basketTappedAt) * 1.45, 0, 1))
    const lambPulse = still ? 0 : sin(PI * clamp((time - lambTappedAt) * 1.25, 0, 1))
    const dropAge = still ? -1 : time - droppedAt
    const prayerBurstAge = still ? -1 : time - prayerBurstAt
    const drawAge = still ? -1 : time - drewAt

    const basketX = -0.46 + ch1 * 1.08 - ch2 * 0.68 + ch3 * 1.12 + ch4 * 1.72
    const basketY = -0.26 - ch1 * 0.08 - ch2 * 0.08 - ch4 * 0.06
    const basketZ = 0.0 - ch1 * 0.12 - ch2 * 0.14 - ch3 * 0.04 - ch4 * 0.1
    const basketScale = 0.92 - ch1 * 0.18 - ch2 * 0.2 - ch3 * 0.1 - ch4 * 0.18

    basketModel.root.position.set(basketX, basketY, basketZ)
    basketModel.root.rotation.y = -0.16 + 0.2 * ch2 - 0.12 * ch3 - 0.16 * ch4 + 0.06 * sin(time * 0.48)
    basketModel.root.scale.setScalar(basketScale)
    basketModel.update(p, time, basketPulse, night, draftEnergy, state.ribbonTheme, dropAge, prayerBurstAge)

    const compX = 1.76 + ch1 * 0.42 - ch2 * 3.92 + ch3 * 0.42 + ch4 * 0.54
    const compY =
      -0.2 - ch1 * 0.08 - ch2 * 0.06 - ch3 * 0.04 - ch4 * 0.05 + Math.abs(lambPulse) * 0.15 + 0.025 * sin(time * 1.35)
    const compZ = 0.42 + ch1 * 0.08 + ch2 * 0.14 + ch3 * 0.08 + ch4 * 0.08
    const compScale = 0.47 - ch1 * 0.07 - ch2 * 0.09 - ch3 * 0.06 - ch4 * 0.07
    companion.position.set(compX, compY, compZ)
    companion.scale.setScalar(compScale)
    companion.rotation.y = -0.34 + ch2 * 0.62 + lookX * 0.22
    const activeMood = ch3 > 0.5 ? 1 : ch4 > 0.5 ? 0 : state.mood
    poseLamb(time, activeMood, blend, lookX, lookY, lambPulse)

    pedestal.update(time, night, basketX, basketZ, compX, compZ)

    const activeScreen: Screen = p < 1.5 ? 'gratitude' : state.prayerScreen
    phoneModel.update(p, time, activeScreen, still ? 1 : dt, still, night)

    carousel.update(p, time, state.memoryQuote, state.moodLabel, state.memoryTag, drawAge, orbitSpin)
    cardModel.update(p, time, state.note, state.moodLabel, state.ribbonTheme, flipAngle)

    floatStars.forEach(({ pivot, mesh, sprite }, i) => {
      const a = time * 0.18 + (i * PI * 2) / floatStars.length + p * 0.42
      pivot.position.set(
        cos(a) * (2.6 + 0.2 * sin(i + time)),
        1.15 + sin(a * 1.35 + i) * 0.78,
        sin(a) * 0.9 - 1.35
      )
      mesh.rotation.set(0.24 * sin(time + i), time * 0.65 + i, 0.2 * cos(time + i))
      sprite.material.opacity = 0.22 + night * 0.46 + 0.1 * sin(time * 2 + i)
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
    basketModel.dispose()
    carousel.dispose()
    cardModel.dispose()
    phoneModel.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
