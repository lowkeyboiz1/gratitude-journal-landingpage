import * as T from 'three'
import { softLight } from '../finish'
import { group, models } from '../models'
import { type Screen } from '../content'
import { appPhone, gratitudeBasket, gratitudeEnvelope, openJournalDesk } from './basket'
import { STAGE_STATUS, type KeepsakeTheme } from './constants'
import { cloudPedestal, gardenAtmosphere, gardenButterflies } from './meadow'

const { PI, sin, cos } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

export type GardenSceneState = {
  mood: number
  moodLabel: string
  note: string
  memoryQuote: string
  memoryTag: string
  prayerScreen: Screen
  keepsakeTheme: KeepsakeTheme
  paused: boolean
  dialogOpen: boolean
  draftLength: number
  starDropTick: number
  shuffleTick: number
  showScreen: (screen: Screen) => void
  onBasketTap: () => void
  cycleMemory: () => void
  focusDraft: () => void
}

export function launchGardenScene(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => GardenSceneState
) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 75)
  scene.add(camera)

  const keyLight = new T.DirectionalLight('#fff2df', 2.08)
  keyLight.position.set(-4, 7, 5)
  const rimLight = new T.DirectionalLight('#ffe4bc', 1.68)
  rimLight.position.set(5, 3, -4)
  const ambientLight = new T.HemisphereLight('#fffbf5', '#e4c7a4', 1.78)
  scene.add(keyLight, rimLight, ambientLight)

  const kit = models()
  const glow = softLight()
  const stage = group(scene)
  const drawAtmosphere = gardenAtmosphere(scene, camera, glow)
  const pedestalModel = cloudPedestal(stage, kit, glow)
  const basketModel = gratitudeBasket(stage, kit, glow)
  const journalDesk = openJournalDesk(stage, kit)
  const envelopeModel = gratitudeEnvelope(stage, kit)
  const drawButterflies = gardenButterflies(stage)

  let dirty = true
  const phoneModel = appPhone(stage, kit, () => {
    dirty = true
  })

  const companion = group(stage)
  const poseLamb = kit.lamb(companion)

  const floatStars = Array.from({ length: 5 }, (_, i) => {
    const pivot = group(stage)
    const size = [0.22, 0.14, 0.18, 0.12, 0.16][i]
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

  const story = root.querySelector<HTMLElement>('.cc-story')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.cc-track a, header nav a'))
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
      dragSpin = Math.tanh((e.clientX - down.x) * (mobile ? 0.0085 : 0.0045)) * 1.18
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
  let dropStartedAt = -10
  let shuffleStartedAt = -10
  let current = -1
  let previousKey = ''
  let lastScroll = -1
  let previousStill = false
  let previousNight = false
  let visible = true
  let lost = false
  let progress: number | undefined
  let moodBefore = -1
  let dropTickBefore = 0
  let shuffleTickBefore = 0
  let draftEnergy = 0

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
    if (journalDesk.desk.visible && raycaster.intersectObject(journalDesk.book, true).length) {
      state.focusDraft()
      activeUntil = performance.now() + 900
      return
    }
    if (envelopeModel.holder.visible && raycaster.intersectObject(envelopeModel.envelope, true).length) {
      if (current === 2) {
        shuffleStartedAt = time
        state.cycleMemory()
      } else {
        basketTappedAt = time
      }
      activeUntil = performance.now() + 1200
      return
    }
    if (basketModel.root.visible && raycaster.intersectObject(basketModel.basket, true).length) {
      basketTappedAt = time
      dropStartedAt = time
      state.onBasketTap()
      if (current === 2) {
        shuffleStartedAt = time
        state.cycleMemory()
      }
      activeUntil = performance.now() + 1400
      return
    }
    if (companion.visible && raycaster.intersectObject(companion, true).length) {
      lambTappedAt = time
      activeUntil = performance.now() + 1100
      return
    }
    basketTappedAt = time
    activeUntil = performance.now() + 1000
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
      state.keepsakeTheme,
      state.draftLength,
      state.starDropTick,
      state.shuffleTick
    ].join('|')
    const dt = Math.min(0.07, (now - last) / 1000)

    if (key !== previousKey || dirty || down) {
      activeUntil = now + 1100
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
      target += u * 0.62 + ease(u, 0.05, 0.95) * 0.38
    }

    if (scroll !== lastScroll || dirty || previousStill !== still) {
      previousStill = still
      if (!mobile) {
        sections.forEach((section, i) => {
          const upcoming = stops[i] - scroll
          const dist = upcoming > 0 ? upcoming : Math.min(0, upcoming + heights[i] - viewport)
          const k = clamp(dist / Math.max(1, viewport), -1, 1)
          section.style.setProperty('--opacity', String(1 - ease(Math.abs(k), 0.14, 0.48)))
          section.style.setProperty('--shift', still ? '0px' : `${-k * 0.45 * viewport}px`)
          section.style.setProperty('--events', Math.abs(k) > 0.46 ? 'none' : 'auto')
        })
      }
    }

    if (still) {
      if (lastScroll !== scroll || progress === undefined || reduceMotion.matches) {
        progress = Math.round(target)
      }
    } else {
      time += Math.min(dt, 0.05)
      lookX = damp(lookX, pointerX, 8, dt)
      lookY = damp(lookY, pointerY, 8, dt)
      angle = damp(angle, dragSpin, down ? 18 : 7, dt)
      progress = damp(clamp(progress ?? target, target - 0.24, target + 0.24), target, 16, dt)
    }

    dirty = false
    lastScroll = scroll

    const p = progress ?? 0
    const rounded = clamp(Math.round(p), 0, sections.length - 1)
    if (rounded !== current) {
      current = rounded
      root.dataset.stop = String(current)
      for (const a of anchors) {
        a.setAttribute('aria-current', a.hash === `#${sections[current].id}` ? 'step' : 'false')
      }
    }

    if (moodBefore !== state.mood) {
      lambTappedAt = time
      moodBefore = state.mood
    }
    if (dropTickBefore !== state.starDropTick) {
      dropTickBefore = state.starDropTick
      if (state.starDropTick > 0) {
        dropStartedAt = time
        basketTappedAt = time + 0.35
      }
    }
    if (shuffleTickBefore !== state.shuffleTick) {
      shuffleTickBefore = state.shuffleTick
      if (state.shuffleTick > 0) {
        shuffleStartedAt = time
        basketTappedAt = time
      }
    }

    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    draftEnergy += (Math.min(1, state.draftLength / 48) - draftEnergy) * blend

    const night = ease(p, 2.38, 2.86) * (1 - ease(p, 3.38, 3.84))
    const isDark = night > 0.54
    if (isDark !== previousNight) {
      previousNight = isDark
      story.dataset.night = isDark ? 'true' : 'false'
    }

    // Chapter weights
    const ch0 = 1 - ease(p, 0.35, 0.88)
    const ch1 = ease(p, 0.55, 1.0) * (1 - ease(p, 1.35, 1.78))
    const ch2 = ease(p, 1.45, 1.92) * (1 - ease(p, 2.24, 2.68))
    const ch3 = ease(p, 2.42, 2.9) * (1 - ease(p, 3.32, 3.76))
    const ch4 = ease(p, 3.35, 3.84)

    // True 3D camera flight spline: dives gently down onto the journal desk in Ch1, orbits in Ch2, ascends in Ch4
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.218, 368 / width) * cos(PI * p)
    const field = mobile ? Math.max(7.8, (7.5 * height) / width) : Math.max(8.1, (14.2 * height) / width)
    const travel = sin(PI * p)
    const distance =
      field / (2 * Math.tan((17 * PI) / 180)) - 0.55 * travel * travel - 0.72 * ch1 - 0.35 * ch2
    const yaw = 0.22 * travel - 0.14 * ch1 + 0.18 * ch2 + angle + lookX * 0.15
    const elevation = 0.13 + 0.15 * ch1 + 0.06 * ch2 + lookY * 0.085

    camera.position
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, -0.1, 0)
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -14 : -height * 0.008, width, height)

    stage.rotation.z = travel * 0.036
    drawAtmosphere(p, time, lookX, night, focus, width / height, state.mood)
    drawButterflies(p, time)

    keyLight.intensity = 2.08 - night * 0.72
    rimLight.color.setRGB(1, 0.89 - 0.14 * night, 0.74 + 0.18 * night)
    ambientLight.intensity = 1.78 - night * 0.68

    const basketPulse = still ? 0 : sin(PI * clamp((time - basketTappedAt) * 1.45, 0, 1))
    const lambPulse = still ? 0 : sin(PI * clamp((time - lambTappedAt) * 1.25, 0, 1))
    const dropProgress = still ? 0 : clamp((time - dropStartedAt) * 1.35, 0, 1)
    const shufflePulse = still ? 0 : sin(PI * clamp((time - shuffleStartedAt) * 1.5, 0, 1))

    // Cloud pedestal + Sanctuary Arch
    const pedX = ch0 * 0.16 + ch1 * 1.18 + ch2 * 0.0 + ch3 * 1.18 + ch4 * 1.52
    const pedY = ch0 * -1.42 + ch1 * -1.48 + ch2 * -1.86 + ch3 * -1.48 + ch4 * -1.5
    const pedScale = ch0 * 1.0 + ch1 * 0.68 + ch2 * 0.76 + ch3 * 0.76 + ch4 * 0.66
    pedestalModel.pedestal.position.set(pedX, pedY + 0.03 * sin(time * 0.9), -0.1)
    pedestalModel.pedestal.scale.setScalar(Math.max(0.01, pedScale))
    pedestalModel.pedestal.rotation.y = -0.06 + 0.12 * travel
    pedestalModel.update(p, time, night)

    // Basket visible in Ch0, Ch2, and Ch3
    const basketVis = Math.max(ch0, ch2, ch3)
    basketModel.root.visible = basketVis > 0.01
    if (basketModel.root.visible) {
      const bx = ch0 * -0.34 + ch2 * 0.0 + ch3 * 1.18
      const by = ch0 * -0.62 + ch2 * -1.16 + ch3 * -0.64 - (1 - basketVis) * 3.6
      const bz = ch0 * 0.24 + ch2 * -0.12 + ch3 * 0.36
      const bs = (ch0 * 1.04 + ch2 * 0.76 + ch3 * 0.88) * (0.45 + 0.55 * basketVis)
      basketModel.root.position.set(bx, by, bz)
      basketModel.root.rotation.y = -0.18 + ch2 * 0.18 - ch3 * 0.18 + 0.06 * sin(time * 0.5)
      basketModel.root.scale.setScalar(bs)
      basketModel.update(p, time, basketPulse, dropProgress < 1 && dropProgress > 0 ? dropProgress : 0, night, draftEnergy)
    }

    // Open Hardcover Journal Desk & Tea Mug in Ch1 (live typing reflected on the 3D page!)
    journalDesk.update(p, time, state.note, state.moodLabel)

    // Lamb visible cleanly in Ch0, Ch1, Ch4
    const lambVis = Math.max(ch0, ch1, ch4)
    companion.visible = lambVis > 0.01
    if (companion.visible) {
      const lx = ch0 * 1.62 + ch1 * 1.18 + ch4 * 1.54
      const ly = ch0 * -0.62 + ch1 * -0.58 + ch4 * -0.6 - (1 - lambVis) * 3.8 + Math.abs(lambPulse) * 0.18 + 0.03 * sin(time * 1.4)
      const lz = ch0 * 0.48 + ch1 * 0.54 + ch4 * 0.48
      const ls = (ch0 * 0.62 + ch1 * 0.72 + ch4 * 0.66) * (0.45 + 0.55 * lambVis)
      companion.position.set(lx, ly, lz)
      companion.scale.setScalar(ls)
      companion.rotation.y = -0.3 + lookX * 0.22
      const activeMood = ch4 > 0.45 ? 0 : state.mood
      poseLamb(time, activeMood, blend, lookX, lookY, lambPulse)
    }

    // Phone visible in Ch3 (Night Garden)
    phoneModel.update(p, time, state.prayerScreen, still ? 1 : dt, still)

    // Envelope Swarm + Hero Parchment Letter in Ch2 (Memories) & Ch4 (Keep with live Theme!)
    const showKeep = ch4 > ch2
    const letterText = showKeep ? state.note : state.memoryQuote
    const letterTag = showKeep ? 'GIỎ CẢM TẠ · GỬI MAI SAU' : state.memoryTag
    const letterTheme: KeepsakeTheme = showKeep ? state.keepsakeTheme : 'paper-ink'
    envelopeModel.update(
      p,
      time,
      letterText,
      state.moodLabel,
      letterTag,
      letterTheme,
      shufflePulse < 0.01 ? 0 : shufflePulse
    )

    floatStars.forEach(({ pivot, mesh, sprite }, i) => {
      const a = time * 0.17 + (i * PI * 2) / floatStars.length + p * 0.36
      pivot.position.set(
        cos(a) * (2.35 + 0.2 * sin(i + time)),
        1.15 + sin(a * 1.4 + i) * 0.75,
        sin(a) * 0.9 - 1.25
      )
      mesh.rotation.set(0.24 * sin(time + i), time * 0.7 + i, 0.2 * cos(time + i))
      sprite.material.opacity = 0.24 + night * 0.48 + 0.1 * sin(time * 2 + i)
    })

    renderer.render(scene, camera)
    if (root.dataset.garden !== STAGE_STATUS.LIVE) {
      root.dataset.garden = STAGE_STATUS.LIVE
    }
  }

  function onContextLost() {
    lost = true
    root.dataset.garden = STAGE_STATUS.STATIC
  }

  function onContextRestored() {
    lost = false
    root.dataset.garden = STAGE_STATUS.LIVE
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
    journalDesk.dispose()
    envelopeModel.dispose()
    phoneModel.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
