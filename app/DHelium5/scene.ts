import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { Screen } from '@landingpage/app/content'
import { createGrandBalloonRig } from '@landingpage/app/DHelium5/balloonCraft'
import {
  createKeepsakeCard,
  createMemoryMailCarousel,
  createWritingFolio
} from '@landingpage/app/DHelium5/chapterProps'
import {
  BASKET_DROP_MODE,
  MOOD_SKIES,
  NIGHT_PRAYER_SKY,
  STAGE_STATUS,
  type PaperPalette,
  type SealTheme,
  type SkyAtmosphereConfig,
  type StageStatus
} from '@landingpage/app/DHelium5/constants'
import {
  createBalloonSilkTextures,
  createGlowSpriteTexture,
  createLeatherTexture,
  createPetalTexture,
  createQuiltedLinenTextures,
  createRattanTextures
} from '@landingpage/app/DHelium5/textures'
import {
  createCloudSea,
  createSkyDome,
  createSkyIslands,
  createWeatherAtmosphere,
  createWishLanternPool
} from '@landingpage/app/DHelium5/worldCraft'

const { clamp, lerp } = T.MathUtils

export interface SkyBalloonStageState {
  readonly activeChapter: number
  readonly moodIndex: number
  readonly moodLabel: string
  readonly note: string
  readonly draftLength: number
  readonly starCount: number
  readonly memoryIndex: number
  readonly memoryScreen: Screen
  readonly seal: SealTheme
  readonly palette: PaperPalette
  readonly flipped: boolean
  readonly paused: boolean
  readonly dialogOpen: boolean
  readonly dropTick: number
  readonly wishTick: number
  readonly onBasketTap: (isPrayerNight: boolean) => void
  readonly onLambTap: () => void
  readonly onFocusDraft: () => void
  readonly onCycleMemory: () => void
  readonly onOpenScreen: (screen: Screen) => void
  readonly onToggleFlip: () => void
  readonly onStageStatus: (status: StageStatus) => void
  readonly onActiveChapterScroll: (index: number, progress: number) => void
}

interface CameraShot {
  readonly pos: readonly [number, number, number]
  readonly target: readonly [number, number, number]
  readonly fov: number
}

// Desktop framing leaves generous clean breathing room for the editorial glass panel
const DESKTOP_SHOTS: readonly CameraShot[] = [
  // 0 · Giỏ mây (Panel left -> FULL Hero Balloon + sunburst finial + Basket proud on RIGHT!)
  { pos: [-3.1, 4.15, 22.8], target: [-1.98, 3.68, 0], fov: 36 },
  // 1 · Cảm tạ (Panel right -> Basket, Bé cừu & crisp Writing Folio on LEFT!)
  { pos: [-1.52, 1.38, 7.35], target: [-0.14, 0.72, 0.35], fov: 36 },
  // 2 · Bưu thiếp (Panel left -> Mail Carousel & Phone cleanly separated RIGHT!)
  { pos: [-2.55, 1.92, 11.4], target: [-0.32, 0.96, 0.2], fov: 36 },
  // 3 · Đêm sao (Panel right -> FULL glowing balloon, sunburst finial, basket & aurora LEFT!)
  { pos: [2.15, 2.25, 20.2], target: [1.45, 3.62, -0.2], fov: 38 },
  // 4 · Lưu giữ (Panel left -> Full rounded Keepsake Boarding Pass RIGHT!)
  { pos: [0.35, 1.54, 9.75], target: [0.35, 1.46, 3.4], fov: 35 }
]

const MOBILE_SHOTS: readonly CameraShot[] = [
  { pos: [0.0, 3.2, 22.8], target: [0.0, 3.25, 0], fov: 42 },
  { pos: [-0.6, 1.35, 9.4], target: [-0.55, 0.7, 0.4], fov: 42 },
  { pos: [-0.2, 1.85, 12.2], target: [0.2, 0.85, 0.4], fov: 44 },
  { pos: [0.0, 1.2, 18.8], target: [0.0, 3.3, 0.0], fov: 44 },
  { pos: [1.45, 1.5, 10.6], target: [1.45, 1.44, 3.7], fov: 38 }
]

export const launchSkyBalloonStage = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => SkyBalloonStageState
): (() => void) | undefined => {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
  if (!gl) {
    readState().onStageStatus(STAGE_STATUS.STATIC)
    return undefined
  }

  let disposed = false
  let lost = false

  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap

  const scene = new T.Scene()
  const initialSky = MOOD_SKIES[0]
  const fog = new T.FogExp2(initialSky.fogColor, initialSky.fogDensity)
  scene.fog = fog

  const camera = new T.PerspectiveCamera(36, 1, 0.1, 260)
  camera.position.set(...DESKTOP_SHOTS[0].pos)

  // PMREM studio environment so brass, copper coils, glass chimneys & wax shine photorealistically
  const pmrem = new T.PMREMGenerator(renderer)
  const roomEnv = new RoomEnvironment()
  const envTarget = pmrem.fromScene(roomEnv, 0.04)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.28

  // Three-point warm key + cool rim + atmospheric hemisphere fill
  const keyLight = new T.DirectionalLight(initialSky.keyColor, initialSky.keyIntensity)
  keyLight.position.set(-7.5, 10.5, 8.2)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 32
  keyLight.shadow.camera.left = -5
  keyLight.shadow.camera.right = 5
  keyLight.shadow.camera.top = 9
  keyLight.shadow.camera.bottom = -3
  keyLight.shadow.bias = -0.0005

  const rimLight = new T.DirectionalLight(initialSky.rimColor, initialSky.rimIntensity)
  rimLight.position.set(8.5, 5.0, -7.5)

  const hemiLight = new T.HemisphereLight(initialSky.hemiSky, initialSky.hemiGround, initialSky.hemiIntensity)
  scene.add(keyLight, rimLight, hemiLight)

  // Selective HDR bloom: threshold 1.35 ensures ONLY real glowing flames/stars/lantern cores bloom!
  const composer = new EffectComposer(renderer)
  const renderPass = new RenderPass(scene, camera)
  const bloomPass = new UnrealBloomPass(new T.Vector2(1, 1), 0.12, 0.36, 1.35)
  const outputPass = new OutputPass()
  composer.addPass(renderPass)
  composer.addPass(bloomPass)
  composer.addPass(outputPass)

  // Build procedural PBR texture sets
  const silkTex = createBalloonSilkTextures()
  const rattanTex = createRattanTextures()
  const linenTex = createQuiltedLinenTextures()
  const leatherTex = createLeatherTexture()
  const glowTex = createGlowSpriteTexture()
  const petalTex = createPetalTexture()

  // Assemble living 3D world
  const skyDome = createSkyDome(initialSky)
  const cloudSea = createCloudSea(initialSky)
  const skyIslands = createSkyIslands()
  const wishLanterns = createWishLanternPool(glowTex)
  const weather = createWeatherAtmosphere(glowTex, petalTex)
  const balloon = createGrandBalloonRig(silkTex, rattanTex, linenTex, leatherTex, glowTex)
  const folio = createWritingFolio(glowTex)
  const mailCarousel = createMemoryMailCarousel(() => {})
  const keepsake = createKeepsakeCard()

  scene.add(
    skyDome.mesh,
    cloudSea.group,
    skyIslands.group,
    wishLanterns.group,
    weather.group,
    balloon.root,
    folio.group,
    mailCarousel.group,
    keepsake.group
  )

  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter-section]'))
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobileQuery = matchMedia('(max-width: 900px)')

  let width = 1
  let height = 1
  let mobile = false

  const measure = () => {
    width = Math.max(1, canvas.clientWidth)
    height = Math.max(1, canvas.clientHeight)
    mobile = mobileQuery.matches
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    composer.setPixelRatio(dpr)
    composer.setSize(width, height)
    bloomPass.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const ro = new ResizeObserver(measure)
  ro.observe(root)
  ro.observe(canvas)
  measure()

  // Interaction & Raycasting
  const raycaster = new T.Raycaster()
  let pointerX = 0
  let pointerY = 0
  let smoothPointerX = 0
  let smoothPointerY = 0
  let dragDown: { x: number; y: number } | null = null
  let orbitOffsetTarget = 0
  let orbitOffset = 0
  let hoveredBasket = false
  let lastDropTick = readState().dropTick
  let lastWishTick = readState().wishTick
  let lastChapterReported = -1
  let lastScrollProgress = -1

  const getNdc = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect()
    return new T.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      1 - ((clientY - rect.top) / Math.max(1, rect.height)) * 2
    )
  }

  const onPointerDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return
    dragDown = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!e.isPrimary) return
    if (dragDown && !readState().paused && !reduceMotion.matches) {
      orbitOffsetTarget = clamp((e.clientX - dragDown.x) * (mobile ? -0.006 : -0.0038), -1.35, 1.35)
    }
    if (e.pointerType === 'mouse') {
      pointerX = e.clientX / Math.max(1, width) - 0.5
      pointerY = clamp(e.clientY / Math.max(1, height) - 0.5, -0.5, 0.5)
      if (!dragDown) {
        raycaster.setFromCamera(getNdc(e.clientX, e.clientY), camera)
        const hitsBasket = balloon.root.visible && raycaster.intersectObject(balloon.basketHitGroup, true).length > 0
        const hitsCard = keepsake.group.visible && raycaster.intersectObject(keepsake.cardHitMesh, true).length > 0
        const hitsFolio = folio.group.visible && raycaster.intersectObject(folio.hitCard, true).length > 0
        const hitsMail = mailCarousel.group.visible && (
          raycaster.intersectObject(mailCarousel.carouselHitGroup, true).length > 0 ||
          raycaster.intersectObject(mailCarousel.phoneFace, false).length > 0
        )
        hoveredBasket = hitsBasket
        canvas.style.cursor = hitsBasket || hitsCard || hitsFolio || hitsMail ? 'pointer' : 'grab'
      }
    }
  }

  const onPointerRelease = (e: PointerEvent) => {
    if (!dragDown) return
    const dist = Math.hypot(e.clientX - dragDown.x, e.clientY - dragDown.y)
    const wasClick = dist < 7
    dragDown = null
    orbitOffsetTarget = 0
    canvas.style.cursor = hoveredBasket ? 'pointer' : 'grab'
    if (!wasClick) return

    raycaster.setFromCamera(getNdc(e.clientX, e.clientY), camera)
    const s = readState()

    if (keepsake.group.visible && raycaster.intersectObject(keepsake.cardHitMesh, true).length > 0) {
      s.onToggleFlip()
      return
    }
    if (mailCarousel.group.visible && raycaster.intersectObject(mailCarousel.phoneFace, false).length > 0) {
      s.onOpenScreen(s.memoryScreen)
      return
    }
    if (mailCarousel.group.visible && raycaster.intersectObject(mailCarousel.carouselHitGroup, true).length > 0) {
      s.onCycleMemory()
      return
    }
    if (folio.group.visible && raycaster.intersectObject(folio.hitCard, true).length > 0) {
      s.onFocusDraft()
      return
    }
    if (raycaster.intersectObject(balloon.lambHitGroup, true).length > 0) {
      balloon.triggerLambTap()
      s.onLambTap()
      return
    }
    if (raycaster.intersectObject(balloon.basketHitGroup, true).length > 0) {
      const isNight = s.activeChapter === 3
      balloon.triggerStarBurst(isNight ? BASKET_DROP_MODE.WISH : BASKET_DROP_MODE.DROP, s.starCount)
      if (isNight) wishLanterns.launchOne()
      s.onBasketTap(isNight)
    }
  }

  const onPointerCancel = () => {
    dragDown = null
    orbitOffsetTarget = 0
  }

  const onContextLost = (e: Event) => {
    e.preventDefault()
    lost = true
    readState().onStageStatus(STAGE_STATUS.STATIC)
  }

  const onContextRestored = () => {
    lost = false
    readState().onStageStatus(STAGE_STATUS.LIVE)
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerRelease)
  canvas.addEventListener('pointercancel', onPointerCancel)
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  document.fonts?.ready.then(() => {
    if (disposed) return
    const s = readState()
    const moodSky = MOOD_SKIES[s.moodIndex] ?? MOOD_SKIES[0]
    folio.updateContent(s.note, s.moodLabel, moodSky.weatherLabel, s.starCount)
  })

  // Compute continuous scroll progress mapped cleanly across the 5 chapters
  const readScrollState = (): { progress: number; chapterFloat: number; nearest: number } => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const progress = clamp(scrollTop / maxScroll, 0, 1)

    if (sections.length === 0) return { progress, chapterFloat: 0, nearest: 0 }
    const midY = window.innerHeight * 0.48
    let chapterFloat = 0
    const tops = sections.map((sec) => sec.getBoundingClientRect().top)
    if (tops[0] >= midY) {
      chapterFloat = 0
    } else if (tops[tops.length - 1] <= midY) {
      chapterFloat = tops.length - 1
    } else {
      for (let i = 0; i < tops.length - 1; i++) {
        if (tops[i] <= midY && tops[i + 1] > midY) {
          const span = Math.max(1, tops[i + 1] - tops[i])
          const t = clamp((midY - tops[i]) / span, 0, 1)
          // Smoothstep for serene chapter transitions
          chapterFloat = i + t * t * (3 - 2 * t)
          break
        }
      }
    }
    return { progress, chapterFloat, nearest: Math.round(chapterFloat) }
  }

  readState().onStageStatus(STAGE_STATUS.LIVE)

  const currentCamPos = new T.Vector3(...DESKTOP_SHOTS[0].pos)
  const currentTarget = new T.Vector3(...DESKTOP_SHOTS[0].target)
  const desiredPos = new T.Vector3()
  const desiredTarget = new T.Vector3()
  const tmpColor = new T.Color()

  let raf = 0
  let lastNow = performance.now()
  let simTime = 0
  let currentChapterSmooth = 0

  const renderLoop = (now: number) => {
    if (disposed) return
    raf = requestAnimationFrame(renderLoop)
    if (lost) return

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
    lastNow = now

    const s = readState()
    const freeze = s.paused || reduceMotion.matches
    if (!freeze) simTime += dt

    // Scroll chapter tracking
    const { progress, chapterFloat, nearest } = readScrollState()
    if (nearest !== lastChapterReported || Math.abs(progress - lastScrollProgress) > 0.015) {
      lastChapterReported = nearest
      lastScrollProgress = progress
      s.onActiveChapterScroll(nearest, progress)
    }

    // Detect imperative star drop / wish launch ticks triggered via UI buttons
    if (s.dropTick !== lastDropTick) {
      lastDropTick = s.dropTick
      balloon.triggerStarBurst(BASKET_DROP_MODE.DROP, s.starCount)
    }
    if (s.wishTick !== lastWishTick) {
      lastWishTick = s.wishTick
      balloon.triggerStarBurst(BASKET_DROP_MODE.WISH, s.starCount)
      wishLanterns.launchOne()
    }

    balloon.syncVisibleStars(s.starCount)

    // Choose target sky atmosphere: Prayer chapter smoothly dissolves into velvet aurora night!
    const moodSky = MOOD_SKIES[s.moodIndex] ?? MOOD_SKIES[0]
    const prayerBlend = clamp(1 - Math.abs(chapterFloat - 3) * 1.15, 0, 1)
    const activeSky: SkyAtmosphereConfig = prayerBlend > 0.42 ? NIGHT_PRAYER_SKY : moodSky

    const envK = 1 - Math.exp(-3.0 * dt)
    skyDome.update(simTime, activeSky, dt)
    cloudSea.update(simTime, activeSky, dt)
    skyIslands.update(simTime, prayerBlend)
    wishLanterns.update(simTime, freeze ? 0 : dt, prayerBlend)
    weather.update(simTime, freeze ? 0 : dt, activeSky)

    fog.color.lerp(tmpColor.set(activeSky.fogColor), envK)
    fog.density = lerp(fog.density, activeSky.fogDensity, envK)
    keyLight.color.lerp(tmpColor.set(activeSky.keyColor), envK)
    keyLight.intensity = lerp(keyLight.intensity, activeSky.keyIntensity, envK)
    rimLight.color.lerp(tmpColor.set(activeSky.rimColor), envK)
    rimLight.intensity = lerp(rimLight.intensity, activeSky.rimIntensity, envK)
    hemiLight.color.lerp(tmpColor.set(activeSky.hemiSky), envK)
    hemiLight.groundColor.lerp(tmpColor.set(activeSky.hemiGround), envK)
    hemiLight.intensity = lerp(hemiLight.intensity, activeSky.hemiIntensity, envK)
    renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, activeSky.exposure, envK)
    bloomPass.strength = lerp(bloomPass.strength, activeSky.bloomStrength, envK)

    // Update hero balloon & basket
    const rainComfort = activeSky.rainStrength
    balloon.update(simTime, freeze ? 0 : dt, activeSky.lanternGlow, rainComfort, hoveredBasket)

    // Update chapter props visibility & content
    const folioVis = clamp(1 - Math.abs(chapterFloat - 1) * 1.65, 0, 1)
    const mailVis = clamp(1 - Math.abs(chapterFloat - 2) * 1.65, 0, 1)
    const keepsakeVis = clamp(1 - Math.abs(chapterFloat - 4) * 1.65, 0, 1)

    folio.updateContent(s.note, s.moodLabel, moodSky.weatherLabel, s.starCount)
    folio.update(simTime, freeze ? 0 : dt, folioVis, s.draftLength)

    mailCarousel.updateMemory(s.memoryIndex, s.memoryScreen)
    mailCarousel.update(simTime, freeze ? 0 : dt, mailVis)

    keepsake.updatePaint({
      quote: s.note,
      moodLabel: s.moodLabel,
      seal: s.seal,
      palette: s.palette,
      starCount: s.starCount,
      dateLabel: '30/12/2026'
    })
    keepsake.update(simTime, freeze ? 0 : dt, keepsakeVis, s.flipped)

    // Smooth camera interpolation along the 5 cinematic keyframes
    currentChapterSmooth = lerp(currentChapterSmooth, chapterFloat, 1 - Math.exp(-5.0 * dt))
    const shots = mobile ? MOBILE_SHOTS : DESKTOP_SHOTS
    const idxA = clamp(Math.floor(currentChapterSmooth), 0, shots.length - 1)
    const idxB = clamp(idxA + 1, 0, shots.length - 1)
    const frac = clamp(currentChapterSmooth - idxA, 0, 1)
    const shotA = shots[idxA]
    const shotB = shots[idxB]

    desiredPos.set(
      lerp(shotA.pos[0], shotB.pos[0], frac),
      lerp(shotA.pos[1], shotB.pos[1], frac),
      lerp(shotA.pos[2], shotB.pos[2], frac)
    )
    desiredTarget.set(
      lerp(shotA.target[0], shotB.target[0], frac),
      lerp(shotA.target[1], shotB.target[1], frac),
      lerp(shotA.target[2], shotB.target[2], frac)
    )

    // Subtle pointer parallax + interactive horizontal orbit drag around balloon
    smoothPointerX = lerp(smoothPointerX, freeze ? 0 : pointerX, 1 - Math.exp(-3.5 * dt))
    smoothPointerY = lerp(smoothPointerY, freeze ? 0 : pointerY, 1 - Math.exp(-3.5 * dt))
    orbitOffset = lerp(orbitOffset, freeze ? 0 : orbitOffsetTarget, 1 - Math.exp(-4.5 * dt))

    if (Math.abs(orbitOffset) > 0.001) {
      const dx = desiredPos.x - desiredTarget.x
      const dz = desiredPos.z - desiredTarget.z
      const r = Math.hypot(dx, dz)
      const baseAng = Math.atan2(dx, dz) + orbitOffset
      desiredPos.x = desiredTarget.x + Math.sin(baseAng) * r
      desiredPos.z = desiredTarget.z + Math.cos(baseAng) * r
    }

    desiredPos.x += smoothPointerX * 0.9
    desiredPos.y -= smoothPointerY * 0.42

    currentCamPos.lerp(desiredPos, 1 - Math.exp(-6.0 * dt))
    currentTarget.lerp(desiredTarget, 1 - Math.exp(-6.0 * dt))

    const targetFov = lerp(shotA.fov, shotB.fov, frac)
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = lerp(camera.fov, targetFov, 1 - Math.exp(-5.0 * dt))
      camera.updateProjectionMatrix()
    }

    camera.position.copy(currentCamPos)
    camera.lookAt(currentTarget)

    composer.render()
  }

  raf = requestAnimationFrame(renderLoop)

  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', onPointerRelease)
    canvas.removeEventListener('pointercancel', onPointerCancel)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('webglcontextrestored', onContextRestored)
    silkTex.dispose()
    rattanTex.dispose()
    linenTex.dispose()
    leatherTex.dispose()
    glowTex.dispose()
    petalTex.dispose()
    skyDome.dispose()
    cloudSea.dispose()
    skyIslands.dispose()
    wishLanterns.dispose()
    weather.dispose()
    balloon.dispose()
    folio.dispose()
    mailCarousel.dispose()
    keepsake.dispose()
    roomEnv.dispose()
    envTarget.dispose()
    pmrem.dispose()
    composer.dispose()
    renderer.dispose()
  }
}
