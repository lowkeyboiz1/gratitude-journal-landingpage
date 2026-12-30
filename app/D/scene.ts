import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { softLight } from '../finish'
import { group, models } from '../models'
import { type Screen } from '../content'
import { appPhone, gratitudeBasket, gratitudeEnvelope } from '../C/basket'
import { cloudPedestal, gardenAtmosphere, gardenButterflies } from '../C/meadow'
import { STAGE_STATUS } from './constants'

const { PI, sin, cos } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

export type GardenJourneyState = {
  mood: number
  moodLabel: string
  note: string
  memoryQuote: string
  memoryTag: string
  memoryScreen: Screen
  prayerScreen: Screen
  paused: boolean
  dialogOpen: boolean
  draftLength: number
  dropSignal: number
  showScreen: (screen: Screen) => void
  cycleMemory: () => void
  focusDraft: () => void
  onStarLanded: () => void
}

type FlyingStar = {
  mesh: T.Group
  aura: T.Sprite
  t: number
  start: T.Vector3
  ctrl: T.Vector3
  end: T.Vector3
  active: boolean
}

type Spark = {
  sprite: T.Sprite
  vel: T.Vector3
  life: number
  maxLife: number
}

export function launchGardenJourney(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => GardenJourneyState
) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return

  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 70)
  scene.add(camera)

  const keyLight = new T.DirectionalLight('#fff2dd', 2.2)
  keyLight.position.set(-4.2, 7.2, 5.2)
  const rimLight = new T.DirectionalLight('#ffd8a2', 1.85)
  rimLight.position.set(5.2, 3.2, -3.8)
  const fillLight = new T.HemisphereLight('#fffbf5', '#e4c7a4', 1.85)
  scene.add(keyLight, rimLight, fillLight)

  const kit = models()
  const glow = softLight()
  const stage = group(scene)
  const drawAtmosphere = gardenAtmosphere(scene, camera, glow)
  const pedestalModel = cloudPedestal(stage, kit, glow)
  const drawButterflies = gardenButterflies(stage)
  const basketModel = gratitudeBasket(stage, kit, glow)
  const envelopeModel = gratitudeEnvelope(stage, kit)

  let dirty = true
  const phoneModel = appPhone(stage, kit, () => {
    dirty = true
  })

  // Fluffy Grati Memo sheep companion resting beside the basket
  const companion = group(stage)
  const poseLamb = kit.lamb(companion)

  // Floating decorative orbiting mini golden stars
  const orbitStars = Array.from({ length: 6 }, (_, i) => {
    const pivot = group(stage)
    const size = [0.21, 0.14, 0.18, 0.13, 0.16, 0.11][i]
    const mesh = kit.star(pivot, 0, 0, 0, size)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd166',
        opacity: 0.42,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(size * 6.2)
    pivot.add(aura)
    return { pivot, mesh, aura }
  })

  // Soft curved fan of miniature keepsake cards visible in Chapter 2 (Memories)
  const fanGroup = group(stage)
  const fanCards = [-1, 0, 1].map((idx) => {
    const card = group(fanGroup)
    const plate = new T.Mesh(
      new RoundedBoxGeometry(1.18, 1.48, 0.04, 3, 0.06),
      new T.MeshStandardMaterial({
        color: idx === 0 ? '#fffdf7' : idx < 0 ? '#fbf0d8' : '#edf6f0',
        roughness: 0.72
      })
    )
    card.add(plate)
    const lineMat = new T.MeshBasicMaterial({ color: '#e2cfb0' })
    for (let l = 0; l < 4; l++) {
      const rule = new T.Mesh(new T.PlaneGeometry(0.76, 0.025), lineMat)
      rule.position.set(0, 0.18 - l * 0.2, 0.026)
      card.add(rule)
    }
    const accent = kit.star(card, 0, 0.46, 0.036, 0.11)
    accent.scale.z = 0.22
    return card
  })

  // Soft golden sanctuary ring glowing gently behind the basket in Night Garden (Prayer)
  const haloRingGeo = new T.TorusGeometry(2.15, 0.028, 14, 72)
  const haloRingMat = new T.MeshBasicMaterial({
    color: '#ffd678',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  const haloRing = new T.Mesh(haloRingGeo, haloRingMat)
  haloRing.position.set(0, 0.42, -0.82)
  stage.add(haloRing)

  // Soft ripple ring emitted on basket rim when a star drops in
  const rippleGeo = new T.TorusGeometry(1.12, 0.035, 10, 48)
  const rippleMat = new T.MeshBasicMaterial({
    color: '#ffd166',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  const ripple = new T.Mesh(rippleGeo, rippleMat)
  ripple.rotation.x = PI / 2
  stage.add(ripple)
  let rippleAge = 10

  // Flying golden star pool (arc drop into the woven basket)
  const flyingStars: FlyingStar[] = Array.from({ length: 4 }, () => {
    const g = group(stage)
    g.visible = false
    kit.star(g, 0, 0, 0, 0.24)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffdf85',
        opacity: 0.72,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.65)
    g.add(aura)
    return {
      mesh: g,
      aura,
      t: 0,
      start: new T.Vector3(),
      ctrl: new T.Vector3(),
      end: new T.Vector3(),
      active: false
    }
  })

  // Celebration firefly sparks when a star lands inside the basket
  const sparks: Spark[] = Array.from({ length: 24 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd670',
        opacity: 0,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sprite.scale.setScalar(0.32)
    sprite.visible = false
    stage.add(sprite)
    return { sprite, vel: new T.Vector3(), life: 1, maxLife: 1 }
  })

  const story = root.querySelector<HTMLElement>('.dd-story')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.dd-rail a, header nav a'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 860px)')

  let width = 0
  let height = 0
  let viewport = 0
  let mobile = false
  let stops: number[] = []
  let heights: number[] = []
  let maxScroll = 1

  function measure() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    viewport = root.clientHeight
    if (!width || !height) return
    mobile = mobileQuery.matches
    const dpr = Math.min(devicePixelRatio, mobile ? 1.8 : 1.5, Math.sqrt(1900000 / (width * height)))
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      renderer.setDrawingBufferSize(width, height, dpr)
    }
    const rootTop = root.getBoundingClientRect().top
    heights = sections.map((s) => s.offsetHeight)
    stops = sections.map((s) => s.getBoundingClientRect().top - rootTop + root.scrollTop - (mobile ? height : 0))
    stops[0] = 0
    maxScroll = Math.max(1, root.scrollHeight - viewport)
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

  function triggerSparks(origin: T.Vector3) {
    let spawned = 0
    for (const s of sparks) {
      if (s.life < s.maxLife) continue
      const theta = Math.random() * PI * 2
      const speed = 0.75 + Math.random() * 1.15
      s.sprite.position.copy(origin)
      s.sprite.visible = true
      s.vel.set(cos(theta) * speed, 1.35 + Math.random() * 1.45, sin(theta) * speed * 0.65)
      s.life = 0
      s.maxLife = 0.65 + Math.random() * 0.45
      spawned++
      if (spawned >= 12) break
    }
  }

  function spawnFlyingStar() {
    const slot = flyingStars.find((f) => !f.active) ?? flyingStars[0]
    slot.active = true
    slot.t = 0
    slot.mesh.visible = true
    const bx = basketModel.root.position.x
    const by = basketModel.root.position.y + 0.56
    const bz = basketModel.root.position.z
    slot.start.set(bx - 1.45, by + 1.25, bz + 1.25)
    slot.ctrl.set(bx - 0.55, by + 2.55, bz + 0.55)
    slot.end.set(bx, by, bz)
  }

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    down = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent) {
    if (!e.isPrimary || readState().paused || reduceMotion.matches) return
    if (down) {
      dragSpin = Math.tanh((e.clientX - down.x) * (mobile ? 0.0085 : 0.0046)) * 1.22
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
  let current = -1
  let previousKey = ''
  let lastScroll = -1
  let previousStill = false
  let previousNight = false
  let visible = true
  let lost = false
  let progress: number | undefined
  let moodBefore = -1
  let dropBefore = 0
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
    if (envelopeModel.holder.visible && raycaster.intersectObject(envelopeModel.envelope, true).length) {
      if (current === 1) state.focusDraft()
      else if (current === 2) state.cycleMemory()
      else basketTappedAt = time
      activeUntil = performance.now() + 1300
      return
    }
    if (raycaster.intersectObject(basketModel.basket, true).length) {
      basketTappedAt = time
      rippleAge = 0
      triggerSparks(basketModel.root.position.clone().add(new T.Vector3(0, 0.6, 0)))
      state.onStarLanded()
      if (current === 2) state.cycleMemory()
      activeUntil = performance.now() + 1400
      return
    }
    if (raycaster.intersectObject(companion, true).length) {
      lambTappedAt = time
      activeUntil = performance.now() + 1150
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
    const hasActiveParticles =
      flyingStars.some((f) => f.active) || sparks.some((s) => s.life < s.maxLife) || rippleAge < 1.2

    const key = [
      scroll,
      still,
      state.mood,
      state.note,
      state.memoryQuote,
      state.memoryScreen,
      state.prayerScreen,
      state.draftLength,
      state.dropSignal
    ].join('|')
    const dt = Math.min(0.065, (now - last) / 1000)

    if (key !== previousKey || dirty || down || hasActiveParticles) {
      activeUntil = now + 950
    } else if (
      still ||
      (now > activeUntil && dt < 0.031 && Math.abs(pointerX - lookX) < 0.002 && Math.abs(pointerY - lookY) < 0.002)
    ) {
      return
    }

    previousKey = key
    last = now

    // Update thin top scroll progress ribbon without React re-renders
    const scrollPct = clamp(scroll / maxScroll, 0, 1)
    root.style.setProperty('--scroll-pct', scrollPct.toFixed(4))

    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const span = Math.max(1, stops[i + 1] - stops[i])
      const u = clamp((scroll - stops[i]) / span, 0, 1)
      target += u * 0.54 + ease(u, 0.06, 0.94) * 0.46
    }

    if (scroll !== lastScroll || dirty || previousStill !== still) {
      previousStill = still
      if (!mobile) {
        sections.forEach((section, i) => {
          const upcoming = stops[i] - scroll
          const dist = upcoming > 0 ? upcoming : Math.min(0, upcoming + heights[i] - viewport)
          const k = clamp(dist / Math.max(1, viewport), -1, 1)
          section.style.setProperty('--opacity', String(1 - ease(Math.abs(k), 0.14, 0.46)))
          section.style.setProperty('--shift', still ? '0px' : `${-k * 0.34 * viewport}px`)
          section.style.setProperty('--events', Math.abs(k) > 0.45 ? 'none' : 'auto')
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
      progress = damp(clamp(progress ?? target, target - 0.28, target + 0.28), target, 15, dt)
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

    if (state.dropSignal !== dropBefore) {
      dropBefore = state.dropSignal
      if (!still) spawnFlyingStar()
      basketTappedAt = time
      rippleAge = 0
    }

    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    draftEnergy += (Math.min(1, state.draftLength / 48) - draftEnergy) * blend

    const night = ease(p, 2.36, 2.86) * (1 - ease(p, 3.36, 3.84))
    const isDark = night > 0.54
    if (isDark !== previousNight) {
      previousNight = isDark
      story.dataset.night = isDark ? 'true' : 'false'
    }

    // Dynamic chapter-driven camera orbit
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.222, 372 / width) * cos(PI * p)
    const field = mobile ? Math.max(7.6, (7.4 * height) / width) : Math.max(7.85, (13.4 * height) / width)
    const travel = sin(PI * p)
    const distance = field / (2 * Math.tan((17 * PI) / 180)) - 0.58 * travel * travel
    const chapterYaw = -0.06 * ease(p, 0, 1) + 0.14 * ease(p, 1, 2) - 0.1 * ease(p, 2, 3) + 0.08 * ease(p, 3, 4)
    const yaw = chapterYaw + 0.18 * travel + angle + lookX * 0.18
    const elevation = 0.14 + 0.11 * sin(p * PI * 0.52) + lookY * 0.09

    camera.position
      .set(sin(yaw) * cos(elevation), sin(elevation), cos(yaw) * cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, -0.14, 0)
    camera.setViewOffset(width, height, width * (0.5 - focus), mobile ? -18 : -height * 0.006, width, height)

    stage.rotation.z = travel * 0.036
    drawAtmosphere(p, time, lookX, night, focus, width / height, state.mood)
    drawButterflies(p, time)

    keyLight.intensity = 2.2 - night * 0.72
    rimLight.color.setRGB(1, 0.85 - 0.08 * night, 0.64 + 0.24 * night)
    fillLight.intensity = 1.85 - night * 0.66

    const showPhone = ease(p, 0.62, 1.15) * (1 - ease(p, 3.16, 3.68))
    const memStage = ease(p, 1.38, 1.92) * (1 - ease(p, 2.24, 2.75))
    const prayStage = ease(p, 2.38, 2.86) * (1 - ease(p, 3.38, 3.84))
    const keepStage = ease(p, 3.24, 3.82)
    const gratStage = ease(p, 0.55, 1.02) * (1 - ease(p, 1.38, 1.88))

    const basketPulse = still ? 0 : sin(PI * clamp((time - basketTappedAt) * 1.45, 0, 1))
    const lambPulse = still ? 0 : sin(PI * clamp((time - lambTappedAt) * 1.25, 0, 1))

    // Cloud pedestal (with welcoming floral garden arch & hanging brass lantern)
    pedestalModel.pedestal.position.set(0.18 * (1 - memStage), -1.44 + 0.045 * sin(time * 0.88), -0.14)
    pedestalModel.pedestal.rotation.y = -0.07 + 0.14 * travel
    pedestalModel.update(p, time, night)

    // Woven gratitude basket choreography
    const basketX = -0.22 + showPhone * 1.02 - memStage * 1.88 + prayStage * 0.1 + keepStage * 1.06
    const basketY = -0.62 - showPhone * 0.12 - memStage * 0.06 + prayStage * 0.08 - keepStage * 0.04
    const basketZ = 0.26 - showPhone * 0.04 - memStage * 0.24 + prayStage * 0.12 + keepStage * 0.04
    const basketScale = 1.06 - 0.21 * showPhone + 0.07 * prayStage - 0.08 * keepStage
    basketModel.root.position.set(basketX, basketY, basketZ)
    basketModel.root.rotation.y = -0.18 + 0.26 * memStage - 0.18 * prayStage + 0.075 * sin(time * 0.5)
    basketModel.root.scale.setScalar(basketScale)
    basketModel.update(p, time, basketPulse, 0, night, draftEnergy)

    // Companion plush lamb
    const compX = 1.66 - gratStage * 0.42 - memStage * 1.56 + prayStage * 0.18 + keepStage * 0.12
    const compY =
      -0.56 + gratStage * 0.06 - memStage * 0.22 - prayStage * 0.04 + Math.abs(lambPulse) * 0.18 + 0.036 * sin(time * 1.45)
    const compZ = 0.54 + gratStage * 0.3 + memStage * 0.16 + prayStage * 0.02 + keepStage * 0.06
    const compScale = 0.64 + gratStage * 0.04 - memStage * 0.14 - prayStage * 0.1 - keepStage * 0.06
    companion.position.set(compX, compY, compZ)
    companion.scale.setScalar(compScale)
    companion.rotation.y = -0.34 + lookX * 0.24 - memStage * 0.12
    const activeMood = prayStage > 0.5 ? 1 : keepStage > 0.5 ? 0 : state.mood
    poseLamb(time, activeMood, blend, lookX, lookY, lambPulse)

    // App Phone
    const activeScreen: Screen = p < 1.38 ? 'gratitude' : p < 2.38 ? state.memoryScreen : state.prayerScreen
    phoneModel.update(p, time, activeScreen, still ? 1 : dt, still)

    // Keepsake Envelope & live parchment letter
    const showKeepText = keepStage > memStage
    const letterText = showKeepText ? state.note : state.memoryQuote
    const letterTag = showKeepText ? 'GIỎ CẢM TẠ · GỬI MAI SAU' : state.memoryTag
    envelopeModel.update(p, time, letterText, state.moodLabel, letterTag)

    // Floating memory card fan in Chapter 2 (Memories)
    fanGroup.visible = memStage > 0.02
    if (fanGroup.visible) {
      fanGroup.position.set(0.08, 0.32 + 0.08 * sin(time * 0.9), -0.58)
      fanGroup.scale.setScalar(0.55 + 0.45 * memStage)
      fanCards.forEach((card, i) => {
        const offset = i - 1
        card.position.set(
          offset * (1.36 + 0.12 * sin(time + i)),
          0.14 * (1 - Math.abs(offset)) + 0.08 * sin(time * 1.3 + i * 1.5),
          -Math.abs(offset) * 0.28
        )
        card.rotation.set(-0.08, -offset * 0.22, -offset * 0.14 + 0.025 * sin(time + i))
      })
    }

    // Sanctuary halo ring in Night Garden (Prayer)
    haloRingMat.opacity = prayStage * (0.28 + 0.1 * sin(time * 1.5))
    haloRing.visible = prayStage > 0.02
    if (haloRing.visible) {
      haloRing.position.set(basketX, 0.45 + 0.08 * sin(time * 0.9), -0.82)
      haloRing.scale.setScalar(0.85 + 0.18 * prayStage + 0.03 * sin(time * 1.2))
      haloRing.rotation.z = time * 0.12
    }

    // Basket ripple ring on star drop / tap
    if (rippleAge < 1.15) {
      rippleAge += still ? 1.2 : dt
      const u = clamp(rippleAge / 1.15, 0, 1)
      ripple.visible = true
      ripple.position.set(basketX, basketY + 0.52 + u * 0.35, basketZ)
      ripple.scale.setScalar(0.75 + u * 1.05)
      rippleMat.opacity = (1 - u) * 0.72
    } else {
      ripple.visible = false
    }

    // Update flying star parabolic arcs
    for (const f of flyingStars) {
      if (!f.active) continue
      f.t += dt * 1.38
      if (f.t >= 1) {
        f.active = false
        f.mesh.visible = false
        rippleAge = 0
        basketTappedAt = time
        triggerSparks(f.end)
        state.onStarLanded()
        continue
      }
      const u = f.t
      const inv = 1 - u
      const bx = inv * inv * f.start.x + 2 * inv * u * f.ctrl.x + u * u * f.end.x
      const by = inv * inv * f.start.y + 2 * inv * u * f.ctrl.y + u * u * f.end.y
      const bz = inv * inv * f.start.z + 2 * inv * u * f.ctrl.z + u * u * f.end.z
      f.mesh.position.set(bx, by, bz)
      f.mesh.rotation.set(u * PI * 2, u * PI * 3, u * PI)
      f.mesh.scale.setScalar(0.9 + 0.45 * sin(u * PI))
    }

    // Update spark particles
    for (const s of sparks) {
      if (s.life >= s.maxLife) {
        s.sprite.visible = false
        continue
      }
      s.life += dt
      const u = clamp(s.life / s.maxLife, 0, 1)
      s.sprite.position.addScaledVector(s.vel, dt)
      s.vel.y -= dt * 2.4
      s.sprite.material.opacity = (1 - u) * 0.92
      s.sprite.scale.setScalar(0.28 + (1 - u) * 0.22)
    }

    // Orbiting mini golden stars
    orbitStars.forEach(({ pivot, mesh, aura }, i) => {
      const a = time * 0.17 + (i * PI * 2) / orbitStars.length + p * 0.45
      pivot.position.set(
        cos(a) * (2.35 + 0.22 * sin(i + time)),
        0.95 + sin(a * 1.4 + i) * 0.85,
        sin(a) * 0.88 - 1.15
      )
      mesh.rotation.set(0.25 * sin(time + i), time * 0.65 + i, 0.2 * cos(time + i))
      aura.material.opacity = 0.22 + night * 0.48 + 0.1 * sin(time * 2 + i)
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
    envelopeModel.dispose()
    phoneModel.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
