import * as T from 'three'
import { type Screen } from '../content'
import { softLight } from '../finish'
import { models } from '../models'
import {
  FAQ_ID,
  MAX_REALM_INDEX,
  STAGE_STATUS,
  TIER_WORLD_Y,
  type GardenSpecies,
  type RibbonTheme
} from './constants'
import { buildArchipelagoRealms } from './realms'
import { buildWorldEnvironment } from './worldEnvironment'

const { clamp, damp, smoothstep: ease } = T.MathUtils

export interface HeliumWorldState {
  readonly mood: number
  readonly moodLabel: string
  readonly note: string
  readonly memoryQuote: string
  readonly memoryTag: string
  readonly prayerScreen: Screen
  readonly ribbonTheme: RibbonTheme
  readonly cardFlipped: boolean
  readonly gardenTier: number
  readonly gardenSpecies: GardenSpecies
  readonly starToken: number
  readonly waterToken: number
  readonly lanternToken: number
  readonly drawToken: number
  readonly paused: boolean
  readonly dialogOpen: boolean
  readonly showScreen: (screen: Screen) => void
  readonly cycleMemory: () => void
  readonly flipCard: () => void
  readonly onWaterGarden: () => void
  readonly onReleaseLantern: () => void
  readonly onTapChime: () => void
  readonly onRealmChange: (stop: number) => void
}

// 6 generous, pulled-back 3D orbital camera waypoints centered on the 76u-spaced spherical planets!
const CAM_WAYPOINTS: readonly T.Vector3[] = [
  new T.Vector3(-0.6, 2.25, 16.6), // 0: Hành tinh mây
  new T.Vector3(75.0, 3.6, 1.4), // 1: Hành tinh nhà kính
  new T.Vector3(151.2, 4.4, 22.8), // 2: Hành tinh thư gió
  new T.Vector3(228.0, 2.8, 5.2), // 3: Hành tinh vườn hoa (all 3 flower moons inside frame!)
  new T.Vector3(303.2, 3.8, 25.4), // 4: Hành tinh đêm sao
  new T.Vector3(379.2, 3.2, 7.2) // 5: Hành tinh lưu giữ
] as const

const LOOK_WAYPOINTS: readonly T.Vector3[] = [
  new T.Vector3(0.0, 0.35, 0), // 0: Hành tinh mây
  new T.Vector3(76.6, 1.95, -16.0), // 1: Hành tinh nhà kính
  new T.Vector3(152.0, 2.95, 6.0), // 2: Hành tinh thư gió
  new T.Vector3(228.0, 1.45, -12.0), // 3: Hành tinh vườn hoa
  new T.Vector3(303.8, 2.45, 8.0), // 4: Hành tinh đêm sao
  new T.Vector3(380.0, 1.85, -10.0) // 5: Hành tinh lưu giữ
] as const

const FOCUS_SIGNS: readonly number[] = [1, -1, 1, -1, 1, -1] as const

export function launchHeliumWorld(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => HeliumWorldState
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
  const camera = new T.PerspectiveCamera(36, 1, 0.2, 180)
  scene.add(camera)

  // Luminous atmospheric 3-point lighting rig
  const keyLight = new T.DirectionalLight('#fff2da', 2.35)
  keyLight.position.set(-18, 28, 22)
  const rimLight = new T.DirectionalLight('#ffd394', 1.65)
  rimLight.position.set(24, 14, -18)
  const hemiLight = new T.HemisphereLight('#fffdf8', '#c8b8a4', 1.75)
  scene.add(keyLight, rimLight, hemiLight)

  const glow = softLight()
  const kit = models()
  let dirty = true

  const env = buildWorldEnvironment(scene, glow)
  const realms = buildArchipelagoRealms(scene, kit, glow, () => {
    dirty = true
  })

  // Smooth centripetal 3D flight rails (zero overshoot loops!)
  const camCurve = new T.CatmullRomCurve3([...CAM_WAYPOINTS], false, 'centripetal', 0.5)
  const lookCurve = new T.CatmullRomCurve3([...LOOK_WAYPOINTS], false, 'centripetal', 0.5)

  const story = root.querySelector<HTMLElement>('.dh1-story')!
  const faqEl = root.querySelector<HTMLElement>(`#${FAQ_ID}`)
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dh1-track a, header nav a'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 820px)')

  const raycaster = new T.Raycaster()
  const ndc = new T.Vector2()
  const camPos = new T.Vector3()
  const lookTarget = new T.Vector3()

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
    const dpr = Math.min(devicePixelRatio, mobile ? 1.5 : 1.35, Math.sqrt(1650000 / (width * height)))
    const tw = Math.floor(width * dpr)
    const th = Math.floor(height * dpr)
    if (canvas.width !== tw || canvas.height !== th) renderer.setDrawingBufferSize(width, height, dpr)

    const rootTop = root.getBoundingClientRect().top
    stops = sections.map((s) => s.getBoundingClientRect().top - rootTop + root.scrollTop - (mobile ? height : 0))
    stops[0] = 0
    faqTop = faqEl ? faqEl.getBoundingClientRect().top - rootTop + root.scrollTop : stops[stops.length - 1] + viewport
    dirty = true
  }

  const ro = new ResizeObserver(measure)
  ro.observe(root)
  ro.observe(canvas)
  sections.forEach((s) => ro.observe(s))
  if (faqEl) ro.observe(faqEl)
  measure()

  let pointerX = 0
  let pointerY = 0
  let lookX = 0
  let lookY = 0
  let dragYaw = 0
  let orbitAngle = 0
  let hasDragged = false
  let down: { x: number; y: number } | undefined
  let lastHoverCheck = 0
  let lastCursor = 'grab'

  function hitTestInteractive(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect()
    ndc.set(((clientX - rect.left) / Math.max(1, width)) * 2 - 1, 1 - ((clientY - rect.top) / Math.max(1, height)) * 2)
    raycaster.setFromCamera(ndc, camera)
    const ir = realms.interactiveRoots
    if (raycaster.intersectObject(ir.phoneGrat).length) return 'phoneGrat'
    if (raycaster.intersectObject(ir.phonePray).length) return 'phonePray'
    if (raycaster.intersectObject(ir.keepsake, true).length) return 'keepsake'
    if (raycaster.intersectObject(ir.memory, true).length) return 'memory'
    if (raycaster.intersectObject(ir.garden, true).length) return 'garden'
    if (raycaster.intersectObject(ir.basket, true).length) return 'basket'
    if (raycaster.intersectObject(ir.lambHero, true).length || raycaster.intersectObject(ir.lambNight, true).length) {
      return 'lamb'
    }
    return null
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
      dragYaw = Math.tanh(dx * (mobile ? 0.0095 : 0.0058)) * 2.1
      if (!hasDragged && Math.abs(dx) > 14) {
        hasDragged = true
        root.dataset.dragged = 'true'
      }
      return
    }
    if (e.pointerType === 'mouse') {
      pointerX = e.clientX / Math.max(1, width) - 0.5
      pointerY = clamp(e.clientY / Math.max(1, height) - 0.5, -0.5, 0.5)
      const now = performance.now()
      if (now - lastHoverCheck > 80 && width > 0 && height > 0) {
        lastHoverCheck = now
        const next = hitTestInteractive(e.clientX, e.clientY) ? 'pointer' : 'grab'
        if (next !== lastCursor) {
          lastCursor = next
          canvas.style.cursor = next
        }
      }
    }
  }

  function onPointerRelease() {
    down = undefined
    dragYaw = 0
    lastCursor = 'grab'
    canvas.style.cursor = 'grab'
  }

  function onPointerLeave() {
    pointerX = 0
    pointerY = 0
  }

  function onPointerUp(e: PointerEvent) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
    const hit = hitTestInteractive(e.clientX, e.clientY)
    const state = readState()
    if (hit === 'phoneGrat') state.showScreen('gratitude')
    else if (hit === 'phonePray') state.showScreen(state.prayerScreen)
    else if (hit === 'keepsake') {
      state.flipCard()
      state.onTapChime()
    } else if (hit === 'memory') {
      state.cycleMemory()
      state.onTapChime()
    } else if (hit === 'garden') {
      wateredAt = time
      state.onWaterGarden()
    } else if (hit === 'lamb' || hit === 'basket') {
      if (current === 4) {
        lanternAt = time
        state.onReleaseLantern()
      } else {
        state.onTapChime()
      }
    }
    activeUntil = performance.now() + 1800
  }

  let frame = 0
  let last = performance.now()
  let time = 0
  let activeUntil = 0
  let starAt = -10
  let wateredAt = -10
  let lanternAt = -10
  let seenStar = 0
  let seenWater = 0
  let seenLantern = 0
  let seenDraw = 0
  let spinTarget = 0
  let spinVal = 0
  let tierElev = 0.35
  let flipAngle = 0
  let progress: number | undefined
  let velocity = 0
  let current = -1
  let inFaqBefore = false
  let prevNightFlag = false
  let visible = true
  let lost = false

  // Dirty-checked DOM style cache
  let lastProgVal = -1
  let lastDockVal = -1
  let lastHorizonVal = -1
  let lastFaqFlag = ''
  const prevSecOpacity = sections.map(() => -1)
  const prevSecShift = sections.map(() => 9999)
  const prevSecEnter = sections.map(() => -1)
  const prevSecEvents = sections.map(() => '')

  function updateDomSync(p: number, scroll: number, still: boolean) {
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
        const isFaqA = a.hash === `#${FAQ_ID}`
        const isRealmA = a.hash === `#${sections[current].id}`
        a.setAttribute('aria-current', inFaq ? (isFaqA ? 'step' : 'false') : isRealmA ? 'step' : 'false')
      }
      readState().onRealmChange(current)
    }

    if (mobile) {
      sections.forEach((sec, i) => {
        if (prevSecOpacity[i] !== 1) {
          prevSecOpacity[i] = 1
          sec.style.setProperty('--sec-opacity', '1')
          sec.style.setProperty('--sec-shift', '0px')
          sec.style.setProperty('--sec-enter', '1')
          sec.style.setProperty('--events', 'auto')
        }
      })
      return
    }

    sections.forEach((sec, i) => {
      const delta = p - i
      const absD = Math.abs(delta)
      const faqFade = i === sections.length - 1 ? 1 - ease(faqProgress, 0, 0.42) : 1
      const opacity = (1 - ease(absD, 0.16, 0.44)) * faqFade
      const enter = clamp(1 - absD * 2.25, 0, 1)
      const shiftPx = still ? 0 : clamp(-delta, -1, 1) * 20
      const events = absD > 0.44 || faqFade < 0.15 ? 'none' : 'auto'

      if (Math.abs(opacity - prevSecOpacity[i]) > 0.003 || (opacity === 0 && prevSecOpacity[i] !== 0)) {
        prevSecOpacity[i] = opacity
        sec.style.setProperty('--sec-opacity', opacity.toFixed(3))
      }
      if (Math.abs(shiftPx - prevSecShift[i]) > 0.25) {
        prevSecShift[i] = shiftPx
        sec.style.setProperty('--sec-shift', `${shiftPx.toFixed(1)}px`)
      }
      if (Math.abs(enter - prevSecEnter[i]) > 0.003) {
        prevSecEnter[i] = enter
        sec.style.setProperty('--sec-enter', enter.toFixed(3))
      }
      if (events !== prevSecEvents[i]) {
        prevSecEvents[i] = events
        sec.style.setProperty('--events', events)
        sec.style.willChange = events === 'auto' ? 'transform, opacity' : 'auto'
      }
    })
  }

  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    const state = readState()
    if (lost || !visible || document.hidden || state.dialogOpen || !width || !height) return

    const still = state.paused || reduceMotion.matches
    const scroll = root.scrollTop
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000))
    last = now

    if (state.starToken !== seenStar) {
      seenStar = state.starToken
      starAt = time
      activeUntil = now + 2000
    }
    if (state.waterToken !== seenWater) {
      seenWater = state.waterToken
      wateredAt = time
      activeUntil = now + 1900
    }
    if (state.lanternToken !== seenLantern) {
      seenLantern = state.lanternToken
      lanternAt = time
      activeUntil = now + 3100
    }
    if (state.drawToken !== seenDraw) {
      seenDraw = state.drawToken
      spinTarget += (Math.PI * 2) / 5
      activeUntil = now + 1500
    }

    // Pure linear scroll-to-flight mapping (zero rubber-banding!)
    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const span = Math.max(1, stops[i + 1] - stops[i])
      target += clamp((scroll - stops[i]) / span, 0, 1)
    }

    const prevP = progress ?? target
    if (still) {
      progress = reduceMotion.matches ? Math.round(target) : target
      flipAngle = state.cardFlipped ? 1 : 0
      spinVal = spinTarget
      tierElev = TIER_WORLD_Y[state.gardenTier] ?? TIER_WORLD_Y[1]
      velocity = 0
    } else {
      time += dt
      lookX = damp(lookX, pointerX, 7.5, dt)
      lookY = damp(lookY, pointerY, 7.5, dt)
      orbitAngle = damp(orbitAngle, dragYaw, down ? 14 : 6.5, dt)
      progress = damp(progress ?? target, target, 10.5, dt)
      if (Math.abs(progress - target) < 0.0004) progress = target
      velocity = damp(velocity, clamp((progress - prevP) / dt, -2.5, 2.5), 9, dt)
      flipAngle = damp(flipAngle, state.cardFlipped ? 1 : 0, 8.5, dt)
      spinVal = damp(spinVal, spinTarget, 6.2, dt)
      tierElev = damp(tierElev, TIER_WORLD_Y[state.gardenTier] ?? TIER_WORLD_Y[1], 5.5, dt)
    }

    dirty = false
    const p = clamp(progress ?? 0, 0, MAX_REALM_INDEX)
    const u = p / MAX_REALM_INDEX
    if (Math.abs(u - lastProgVal) > 0.0008) {
      lastProgVal = u
      root.style.setProperty('--progress', u.toFixed(4))
    }

    updateDomSync(p, scroll, still)

    // Sample sweeping 6-DOF spline flight rail!
    camCurve.getPoint(u, camPos)
    lookCurve.getPoint(u, lookTarget)

    // Inside Planet 4 (Flower Moons), subtly lift/dip framing toward the chosen moon while keeping all 3 visible
    const gardenWeight = ease(p, 2.5, 2.9) * (1 - ease(p, 3.25, 3.65))
    camPos.y += gardenWeight * (tierElev - 0.2) * 0.28
    lookTarget.y += gardenWeight * (tierElev - 0.2) * 0.22

    // Gentle orbit look-around & drag offset around lookTarget
    const dx = camPos.x - lookTarget.x
    const dz = camPos.z - lookTarget.z
    const orbitTot = orbitAngle + lookX * 0.16
    const cosO = Math.cos(orbitTot)
    const sinO = Math.sin(orbitTot)
    camera.position.set(
      lookTarget.x + dx * cosO - dz * sinO,
      camPos.y + lookY * -0.85,
      lookTarget.z + dx * sinO + dz * cosO
    )
    camera.lookAt(lookTarget)
    // Subtle graceful drone bank tilt during fast sweeping turns
    camera.rotation.z += clamp(velocity * -0.018, -0.035, 0.035)

    // Smooth horizontal view offset keeping each island majestically centered on the open side
    const i0 = Math.min(MAX_REALM_INDEX - 1, Math.floor(p))
    const signMix = FOCUS_SIGNS[i0] + (FOCUS_SIGNS[i0 + 1] - FOCUS_SIGNS[i0]) * ease(p - i0, 0, 1)
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.21, 300 / Math.max(1, width)) * signMix
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -18 : -height * 0.01, width, height)

    const envRes = env.update(p, time, camera.position, state.mood / 4, state.gardenTier, state.ribbonTheme, dt, still)
    const nightMix = envRes.nightMix

    // Safe HMR-resilient dark sapphire theme toggle
    const isDark = nightMix > 0.44
    if (isDark !== prevNightFlag) {
      prevNightFlag = isDark
      story.dataset.night = isDark ? 'true' : 'false'
    }

    keyLight.intensity = 2.4 - nightMix * 0.72 + envRes.gardenMix * 0.25
    rimLight.color.setRGB(1, 0.84 - nightMix * 0.1, 0.6 + nightMix * 0.28)
    hemiLight.intensity = 1.8 - nightMix * 0.62 + envRes.gardenMix * 0.22

    realms.update(
      p,
      time,
      dt,
      still,
      state.mood,
      state.moodLabel,
      state.note,
      state.memoryQuote,
      state.memoryTag,
      state.prayerScreen,
      state.ribbonTheme,
      flipAngle,
      state.gardenTier,
      state.gardenSpecies,
      still ? -1 : time - starAt,
      still ? -1 : time - wateredAt,
      still ? -1 : time - lanternAt,
      spinVal,
      nightMix,
      lookX,
      lookY
    )

    renderer.render(scene, camera)
    if (root.dataset.helium !== STAGE_STATUS.LIVE) {
      root.dataset.helium = STAGE_STATUS.LIVE
    }
    if (dirty || activeUntil > now) {
      // Keep rendering while interactive bursts play out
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

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    dirty = true
  }, { root })
  io.observe(canvas)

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
    ro.disconnect()
    io.disconnect()
    root.removeEventListener('pointermove', onPointerMove)
    root.removeEventListener('pointerleave', onPointerLeave)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('lostpointercapture', onPointerRelease)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('webglcontextrestored', onContextRestored)
    env.dispose()
    realms.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
