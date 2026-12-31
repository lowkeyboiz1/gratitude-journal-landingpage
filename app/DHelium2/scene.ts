import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import {
  ATMOSPHERE_MAP,
  FAQ_SECTION_ID,
  MAX_ACT_INDEX,
  STAGE_STATUS,
  type AtmosphereMode,
  type GardenSpecies,
  type RibbonTheme
} from '@landingpage/app/DHelium2/constants'
import { buildObservatoryEnvironment } from '@landingpage/app/DHelium2/environment'
import { buildCelestialSculpture, WORLD_ANCHORS, type HitTarget } from '@landingpage/app/DHelium2/sculpture'
import { createSoftGlowTexture } from '@landingpage/app/DHelium2/textures'

const { clamp, damp, smoothstep } = T.MathUtils

export interface ObservatorySceneState {
  readonly atmosphere: AtmosphereMode
  readonly exploreMode: boolean
  readonly mood: number
  readonly moodLabel: string
  readonly note: string
  readonly memoryIndex: number
  readonly gardenTier: number
  readonly gardenSpecies: GardenSpecies
  readonly prayerStep: number
  readonly ribbonTheme: RibbonTheme
  readonly cardFlipped: boolean
  readonly starToken: number
  readonly waterToken: number
  readonly lanternToken: number
  readonly paused: boolean
  readonly dialogOpen: boolean
  readonly onActChange: (act: number) => void
  readonly onLaunchStar: () => void
  readonly onSelectMemory: (index: number) => void
  readonly onWaterGarden: () => void
  readonly onReleaseLantern: () => void
  readonly onFlipCard: () => void
  readonly onTapChime: () => void
}

interface CameraStop {
  readonly pos: T.Vector3
  readonly look: T.Vector3
  // +1 shifts look LEFT (putting hero in RIGHT open area for left-side text)
  // -1 shifts look RIGHT (putting hero in LEFT open area for right-side text)
  //  0 keeps hero dead-center
  readonly sideOffset: number
}

const CAMERA_STOPS: readonly CameraStop[] = [
  // 0: Hero Grand Orrery framed cleanly RIGHT with full crown breathing room!
  { pos: new T.Vector3(1.5, 3.05, 19.8), look: new T.Vector3(0, 1.45, -0.5), sideOffset: 2.55 },
  // 1: Emotion Prism close-up (text left -> Prism right)
  { pos: new T.Vector3(-4.5, 2.05, 10.6), look: WORLD_ANCHORS.PRISM.clone(), sideOffset: 1.55 },
  // 2: Spiral Memory Gallery facing active monolith (text right -> Gallery left)
  { pos: new T.Vector3(16.9, 2.65, 3.65), look: new T.Vector3(8.6, 1.35, -1.6), sideOffset: -2.25 },
  // 3: 3-Tier Hanging Botanical Terrarium & Waterfalls (text left -> Terrarium right)
  { pos: new T.Vector3(4.5, 2.75, -1.4), look: new T.Vector3(0.4, 1.25, -9.8), sideOffset: 2.0 },
  // 4: Midnight Celestial Prayer Bridge & Cratered Moon Harbor (text right -> Moon+Lanterns left)
  { pos: new T.Vector3(-3.6, 1.5, -4.2), look: new T.Vector3(-8.8, 1.05, -16.8), sideOffset: -2.55 },
  // 5: Luxury Keepsake Pedestal macro turn (text left -> Card right)
  { pos: new T.Vector3(8.5, 1.5, 14.0), look: new T.Vector3(7.4, 1.15, 7.2), sideOffset: 1.6 }
] as const

export function launchObservatoryScene(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => ObservatorySceneState
): (() => void) | undefined {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  })
  if (!gl) return undefined

  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    powerPreference: 'high-performance'
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = ATMOSPHERE_MAP.amber_dusk.exposure
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap

  const scene = new T.Scene()
  scene.fog = new T.FogExp2(ATMOSPHERE_MAP.amber_dusk.fogColor, ATMOSPHERE_MAP.amber_dusk.fogDensity)

  const camera = new T.PerspectiveCamera(38, 1, 0.2, 240)
  camera.position.copy(CAMERA_STOPS[0].pos)

  // PMREM Studio Environment Map so brushed brass, glass & porcelain gleam realistically!
  const pmrem = new T.PMREMGenerator(renderer)
  const roomEnv = new RoomEnvironment()
  const envTarget = pmrem.fromScene(roomEnv, 0.04)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.36
  roomEnv.dispose()

  // Dramatic 3-Point Architectural Lighting Rig with real crisp shadows
  const keyLight = new T.DirectionalLight(ATMOSPHERE_MAP.amber_dusk.keyColor, ATMOSPHERE_MAP.amber_dusk.keyIntensity)
  keyLight.position.set(...ATMOSPHERE_MAP.amber_dusk.keyPos)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.near = 2
  keyLight.shadow.camera.far = 48
  keyLight.shadow.camera.left = -16
  keyLight.shadow.camera.right = 16
  keyLight.shadow.camera.top = 14
  keyLight.shadow.camera.bottom = -10
  keyLight.shadow.bias = -0.0005

  const rimLight = new T.DirectionalLight(ATMOSPHERE_MAP.amber_dusk.rimColor, ATMOSPHERE_MAP.amber_dusk.rimIntensity)
  rimLight.position.set(18, 11, -16)

  const hemiLight = new T.HemisphereLight(
    ATMOSPHERE_MAP.amber_dusk.hemiSky,
    ATMOSPHERE_MAP.amber_dusk.hemiGround,
    ATMOSPHERE_MAP.amber_dusk.hemiIntensity
  )
  scene.add(keyLight, rimLight, hemiLight)

  // Post-processing optical Bloom pipeline (safe graceful fallback if composer fails)
  let composer: EffectComposer | null = null
  let bloomPass: UnrealBloomPass | null = null
  try {
    composer = new EffectComposer(renderer)
    const renderPass = new RenderPass(scene, camera)
    bloomPass = new UnrealBloomPass(new T.Vector2(1, 1), ATMOSPHERE_MAP.amber_dusk.bloomStrength, 0.34, 1.12)
    const outputPass = new OutputPass()
    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(outputPass)
  } catch {
    composer = null
    bloomPass = null
  }

  // Real 360° Free-Explore OrbitControls (active ONLY when user enters 360° mode)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.enabled = false
  controls.minDistance = 5.5
  controls.maxDistance = 32
  controls.maxPolarAngle = Math.PI * 0.485
  controls.minPolarAngle = 0.14
  controls.target.set(0, 1.35, -1.2)

  // Build world modules
  const glowTex = createSoftGlowTexture()
  const environment = buildObservatoryEnvironment(scene, glowTex)
  const sculpture = buildCelestialSculpture(scene, glowTex, environment.spawnRipple)

  // Precomputed smooth centripetal 3D flight splines
  const posCurve = new T.CatmullRomCurve3(
    CAMERA_STOPS.map((s) => s.pos),
    false,
    'centripetal',
    0.5
  )
  const lookCurve = new T.CatmullRomCurve3(
    CAMERA_STOPS.map((s) => s.look),
    false,
    'centripetal',
    0.5
  )

  const sections = Array.from(root.querySelectorAll<HTMLElement>('.dh2-act'))
  const faqEl = root.querySelector<HTMLElement>(`#${FAQ_SECTION_ID}`)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 860px)')

  let width = 0
  let height = 0
  let maxScroll = 1
  let actAnchors: number[] = []
  let rafId = 0
  let disposed = false
  let lastTime = performance.now()
  let elapsed = 0
  let lastAct = 0
  let lastExplore = false

  // Camera tracking state
  let scrollProgress = 0
  let smoothProgress = 0
  let parallaxX = 0
  let parallaxY = 0
  let dragYaw = 0
  let dragPitch = 0
  let pointerDragging = false
  let dragMoved = false
  let dragStartX = 0
  let dragStartY = 0
  let lastPointerX = 0
  let lastPointerY = 0

  const raycaster = new T.Raycaster()
  const ndc = new T.Vector2()
  const targetPos = new T.Vector3()
  const targetLook = new T.Vector3()
  const forwardVec = new T.Vector3()
  const rightVec = new T.Vector3()
  const upVec = new T.Vector3(0, 1, 0)
  const offsetVec = new T.Vector3()
  const keyColorTarget = new T.Color()
  const rimColorTarget = new T.Color()
  const hemiSkyTarget = new T.Color()
  const hemiGroundTarget = new T.Color()
  const keyPosTarget = new T.Vector3()

  const measureLayout = () => {
    const r = root.getBoundingClientRect()
    width = Math.max(1, r.width)
    height = Math.max(1, r.height)
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    if (composer) {
      composer.setPixelRatio(dpr)
      composer.setSize(width, height)
    }
    if (bloomPass) {
      bloomPass.resolution.set(width, height)
    }
    camera.aspect = width / height
    camera.updateProjectionMatrix()

    maxScroll = Math.max(1, root.scrollHeight - root.clientHeight)
    const baseTop = root.scrollTop - root.getBoundingClientRect().top
    actAnchors = sections.map((sec, idx) => {
      if (idx === 0) return 0
      return Math.max(0, sec.getBoundingClientRect().top + baseTop - height * 0.05)
    })
  }

  const updateScroll = () => {
    if (actAnchors.length < 2) {
      scrollProgress = 0
      return
    }
    const y = root.scrollTop
    const totalPct = clamp(y / maxScroll, 0, 1)
    root.style.setProperty('--scroll-pct', totalPct.toFixed(4))

    if (faqEl) {
      const faqRect = faqEl.getBoundingClientRect()
      const rootRect = root.getBoundingClientRect()
      const fade = smoothstep(rootRect.bottom - faqRect.top, -80, height * 0.45)
      root.style.setProperty('--faq-dim', fade.toFixed(3))
    }

    let p = 0
    if (y <= actAnchors[0]) p = 0
    else if (y >= actAnchors[actAnchors.length - 1]) p = MAX_ACT_INDEX
    else {
      for (let i = 0; i < actAnchors.length - 1; i++) {
        if (y >= actAnchors[i] && y <= actAnchors[i + 1]) {
          const span = Math.max(1, actAnchors[i + 1] - actAnchors[i])
          p = i + (y - actAnchors[i]) / span
          break
        }
      }
    }
    scrollProgress = clamp(p, 0, MAX_ACT_INDEX)
    const actIdx = clamp(Math.round(scrollProgress), 0, MAX_ACT_INDEX)
    if (actIdx !== lastAct) {
      lastAct = actIdx
      readState().onActChange(actIdx)
    }
  }

  const onPointerMoveWindow = (e: PointerEvent) => {
    if (readState().exploreMode) return
    const rect = canvas.getBoundingClientRect()
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1
    parallaxX = clamp(nx, -1, 1)
    parallaxY = clamp(ny, -1, 1)

    if (pointerDragging) {
      const dx = e.clientX - lastPointerX
      const dy = e.clientY - lastPointerY
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 6) dragMoved = true
      dragYaw = clamp(dragYaw - dx * 0.0045, -0.58, 0.58)
      dragPitch = clamp(dragPitch - dy * 0.0032, -0.26, 0.34)
      lastPointerX = e.clientX
      lastPointerY = e.clientY
    } else {
      // Hover cursor affordance over interactive 3D landmarks
      ndc.set(nx, -ny)
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObjects(sculpture.hitObjects, false)
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab'
    }
  }

  const onPointerDown = (e: PointerEvent) => {
    if (readState().exploreMode) return
    pointerDragging = true
    dragMoved = false
    dragStartX = lastPointerX = e.clientX
    dragStartY = lastPointerY = e.clientY
    canvas.style.cursor = 'grabbing'
  }

  const onPointerUp = (e: PointerEvent) => {
    if (readState().exploreMode) return
    const wasMoved = dragMoved
    pointerDragging = false
    canvas.style.cursor = 'grab'
    if (wasMoved) return

    // Direct 3D raycast interaction!
    const rect = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(sculpture.hitObjects, false)
    const st = readState()
    if (hits.length > 0) {
      const hit = hits[0].object.userData.hit as HitTarget | undefined
      if (!hit) return
      if (hit.kind === 'dome' || hit.kind === 'prism') {
        st.onLaunchStar()
      } else if (hit.kind === 'memory' && typeof hit.index === 'number') {
        st.onSelectMemory(hit.index)
      } else if (hit.kind === 'terrace') {
        st.onWaterGarden()
      } else if (hit.kind === 'lantern') {
        st.onReleaseLantern()
      } else if (hit.kind === 'keepsake') {
        st.onFlipCard()
      }
    } else {
      // Gentle water ripple anywhere you click the open night sky/lake!
      environment.spawnRipple((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 0.85)
      st.onTapChime()
    }
  }

  const onResize = () => {
    measureLayout()
    updateScroll()
  }

  root.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onPointerMoveWindow, { passive: true })
  canvas.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointerup', onPointerUp)

  measureLayout()
  updateScroll()
  root.dataset.helium = STAGE_STATUS.LIVE

  const tick = (now: number) => {
    if (disposed) return
    rafId = requestAnimationFrame(tick)

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
    lastTime = now

    const state = readState()
    const still = reduceMotion.matches || state.paused || state.dialogOpen
    if (!still) elapsed += dt

    // Switch seamlessly between Choreographed Scroll Flight & Free 360° Orbit Mode
    if (state.exploreMode !== lastExplore) {
      lastExplore = state.exploreMode
      controls.enabled = state.exploreMode
      canvas.style.cursor = state.exploreMode ? 'grab' : 'default'
      if (state.exploreMode) {
        controls.target.set(0, 1.35, -1.6)
        controls.update()
      }
    }

    // Smooth camera interpolation along 6-act 3D spline
    if (state.exploreMode) {
      controls.update()
    } else {
      smoothProgress = still ? scrollProgress : damp(smoothProgress, scrollProgress, 4.2, dt)
      const u = clamp(smoothProgress / MAX_ACT_INDEX, 0, 1)
      posCurve.getPoint(u, targetPos)
      lookCurve.getPoint(u, targetLook)

      // Smoothly interpolate architectural framing offset so hero stays clear of text panel
      const i0 = Math.floor(smoothProgress)
      const i1 = Math.min(MAX_ACT_INDEX, i0 + 1)
      const frac = smoothProgress - i0
      const sideMix = mobileQuery.matches ? 0 : T.MathUtils.lerp(CAMERA_STOPS[i0].sideOffset, CAMERA_STOPS[i1].sideOffset, frac)
      if (Math.abs(sideMix) > 0.001) {
        forwardVec.subVectors(targetLook, targetPos).normalize()
        rightVec.crossVectors(forwardVec, upVec).normalize()
        targetLook.addScaledVector(rightVec, -sideMix)
      }

      // Gently decay manual drag orbit when pointer released
      if (!pointerDragging && !still) {
        dragYaw = damp(dragYaw, 0, 1.8, dt)
        dragPitch = damp(dragPitch, 0, 1.8, dt)
      }

      // Apply subtle parallax + manual orbit tilt around look target
      offsetVec.subVectors(targetPos, targetLook)
      const radius = offsetVec.length()
      const baseYaw = Math.atan2(offsetVec.x, offsetVec.z)
      const basePitch = Math.asin(clamp(offsetVec.y / Math.max(0.01, radius), -0.95, 0.95))
      const finalYaw = baseYaw + dragYaw + parallaxX * 0.075
      const finalPitch = clamp(basePitch + dragPitch + parallaxY * 0.045, 0.06, 1.15)
      targetPos.set(
        targetLook.x + Math.sin(finalYaw) * Math.cos(finalPitch) * radius,
        targetLook.y + Math.sin(finalPitch) * radius,
        targetLook.z + Math.cos(finalYaw) * Math.cos(finalPitch) * radius
      )

      const camLerp = still ? 1 : clamp(dt * 5.2, 0, 1)
      camera.position.lerp(targetPos, camLerp)
      camera.lookAt(targetLook)
    }

    // Dynamic Atmosphere Lighting Crossfade (with Midnight boost on Act 4!)
    const preset = ATMOSPHERE_MAP[state.atmosphere]
    const nightActMix = smoothstep(smoothProgress, 3.15, 3.85) * (1 - smoothstep(smoothProgress, 4.25, 4.88))
    const lLerp = still ? 1 : clamp(dt * 3.0, 0, 1)

    keyColorTarget.set(preset.keyColor)
    rimColorTarget.set(preset.rimColor)
    hemiSkyTarget.set(preset.hemiSky)
    hemiGroundTarget.set(preset.hemiGround)
    keyPosTarget.set(...preset.keyPos)

    keyLight.color.lerp(keyColorTarget, lLerp)
    keyLight.intensity = T.MathUtils.lerp(keyLight.intensity, preset.keyIntensity * (1 - nightActMix * 0.35), lLerp)
    keyLight.position.lerp(keyPosTarget, lLerp)
    rimLight.color.lerp(rimColorTarget, lLerp)
    rimLight.intensity = T.MathUtils.lerp(rimLight.intensity, preset.rimIntensity + nightActMix * 0.55, lLerp)
    hemiLight.color.lerp(hemiSkyTarget, lLerp)
    hemiLight.groundColor.lerp(hemiGroundTarget, lLerp)
    hemiLight.intensity = T.MathUtils.lerp(hemiLight.intensity, preset.hemiIntensity * (1 - nightActMix * 0.25), lLerp)
    renderer.toneMappingExposure = T.MathUtils.lerp(renderer.toneMappingExposure, preset.exposure, lLerp)
    if (bloomPass) {
      bloomPass.strength = T.MathUtils.lerp(
        bloomPass.strength,
        preset.bloomStrength + nightActMix * 0.05,
        lLerp
      )
    }

    // Update sky dome, aurora, mirror lake ripples, god-rays & 3D sanctuary sculpture!
    environment.update(elapsed, dt, camera.position, state.atmosphere, nightActMix, still)
    sculpture.update(
      elapsed,
      dt,
      {
        mood: state.mood,
        moodLabel: state.moodLabel,
        note: state.note,
        memoryIndex: state.memoryIndex,
        gardenTier: state.gardenTier,
        gardenSpecies: state.gardenSpecies,
        prayerStep: state.prayerStep,
        ribbonTheme: state.ribbonTheme,
        cardFlipped: state.cardFlipped,
        starToken: state.starToken,
        waterToken: state.waterToken,
        lanternToken: state.lanternToken
      },
      still
    )

    if (composer) {
      composer.render()
    } else {
      renderer.render(scene, camera)
    }
  }

  rafId = requestAnimationFrame(tick)

  return () => {
    disposed = true
    cancelAnimationFrame(rafId)
    root.removeEventListener('scroll', updateScroll)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('pointermove', onPointerMoveWindow)
    canvas.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointerup', onPointerUp)
    controls.dispose()
    sculpture.dispose()
    environment.dispose()
    glowTex.dispose()
    envTarget.dispose()
    pmrem.dispose()
    if (composer) composer.dispose()
    renderer.dispose()
  }
}
