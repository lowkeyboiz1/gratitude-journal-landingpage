import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { moods, screens, type Screen } from '@landingpage/app/content'
import { grain } from '@landingpage/app/finish'
import { plushLamb } from '@landingpage/app/plush'
import {
  ATMOSPHERE_MODE,
  ATMOSPHERE_VISUALS,
  CARD_SIDE,
  CHAPTER_STOPS,
  INTERACTIVE_TARGET,
  MEMORY_SLIPS,
  MOOD_WEATHER_META,
  STAGE_STATUS,
  type AtmosphereMode,
  type CardSide,
  type GardenSpecies,
  type InteractiveTarget,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium4/constants'
import {
  buildKeepsakeAtelier,
  buildMasterpieceBasket,
  buildMemoryCarousel,
  buildSanctuaryIsland,
  buildStarlightPier,
  buildWaterfallGarden,
  buildWritingPavilion,
  createSanctuaryMaterials
} from '@landingpage/app/DHelium4/geometry'
import {
  createGodRays,
  createJadeLagoonWater,
  createSkyDome,
  createStarfieldAndFireflies,
  createWaterfallMaterial
} from '@landingpage/app/DHelium4/shaders'
import {
  buildSanctuaryEnvironment,
  createPetalSpriteTexture,
  createSoftGlowTexture
} from '@landingpage/app/DHelium4/textures'

const { PI, sin, cos, max, min } = Math
const TAU = PI * 2
const { clamp, damp } = T.MathUtils

export interface BasketScreenAnchor {
  readonly x: number
  readonly y: number
  readonly visible: boolean
  readonly hovered: boolean
}

export interface SanctuaryStageState {
  readonly activeChapter: number
  readonly scrollProgress: number
  readonly atmosphereMode: AtmosphereMode
  readonly moodIndex: number
  readonly draftText: string
  readonly starCount: number
  readonly memoryIndex: number
  readonly gardenSpecies: GardenSpecies
  readonly gardenTier: number
  readonly prayerStep: number
  readonly keepsakeText: string
  readonly keepsakeSeal: SealTheme
  readonly keepsakePalette: PaperPalette
  readonly keepsakeSide: CardSide
  readonly freeOrbit: boolean
  readonly paused: boolean
  readonly dialogOpen: boolean
  readonly dropStarTick: number
  readonly sendNoteTick: number
  readonly mistTick: number
  readonly lanternTick: number
  readonly onBasketTap: (isNight: boolean) => void
  readonly onLambTap: () => void
  readonly onFocusDraft: () => void
  readonly onMemorySelect: (index: number) => void
  readonly onOpenScreen: (screen: Screen) => void
  readonly onWaterfallTap: () => void
  readonly onLanternPierTap: () => void
  readonly onToggleCardSide: () => void
  readonly onBasketAnchor: (anchor: BasketScreenAnchor) => void
}

interface CameraShot {
  readonly pos: T.Vector3
  readonly look: T.Vector3
}

// Precision-verified sightlines: zero occlusion, rich lagoon framing & generous HUD clearance
const DESKTOP_SHOTS: readonly CameraShot[] = [
  // 0: Hero Giỏ Cảm Tạ + Plush Lamb + Turquoise Lagoon (HUD Left -> Hero Right-Center)
  { pos: new T.Vector3(-1.95, 3.72, 7.85), look: new T.Vector3(-1.12, 1.62, -0.25) },
  // 1: Cedar Writing Pavilion + Live Journal + Mood Sculpture + Bridge (HUD Right -> Desk Left-Center)
  { pos: new T.Vector3(-3.15, 2.98, 5.85), look: new T.Vector3(-3.65, 1.62, 1.82) },
  // 2: Music-Box Memory Carousel (Active Card Facing Front!) + 3D Phone (HUD Left -> Right-Center)
  { pos: new T.Vector3(-4.55, 3.05, 1.15), look: new T.Vector3(-5.15, 1.85, -4.15) },
  // 3: Three-Tiered Celadon Waterfall Garden & Cascades (HUD Right -> Full Fountain Left-Center)
  { pos: new T.Vector3(9.65, 3.68, 6.85), look: new T.Vector3(6.2, 1.52, 1.02) },
  // 4: Bioluminescent Starlight Pier + Glowing Prayer Basket + Rising Sky Lanterns (HUD Left -> Right-Center)
  { pos: new T.Vector3(8.75, 2.95, -5.05), look: new T.Vector3(4.15, 2.25, -5.68) },
  // 5: Sunrise Keepsake Atelier (HUD Right -> Crisp Double-Sided 3D Card Left-Center)
  { pos: new T.Vector3(-0.55, 2.55, -10.35), look: new T.Vector3(-1.15, 2.26, -6.2) }
]

const MOBILE_SHOTS: readonly CameraShot[] = [
  { pos: new T.Vector3(0.32, 3.85, 8.85), look: new T.Vector3(0.28, 0.22, 0.0) },
  { pos: new T.Vector3(-3.2, 3.35, 6.75), look: new T.Vector3(-4.75, 0.55, 2.15) },
  { pos: new T.Vector3(-4.2, 3.1, 1.35), look: new T.Vector3(-4.35, 0.85, -4.2) },
  { pos: new T.Vector3(9.85, 3.75, 7.15), look: new T.Vector3(4.9, 0.65, 1.35) },
  { pos: new T.Vector3(9.2, 3.1, -4.65), look: new T.Vector3(4.0, 1.35, -5.9) },
  { pos: new T.Vector3(0.0, 2.85, -11.4), look: new T.Vector3(0.0, 1.25, -6.2) }
]

interface FlyingStar {
  readonly group: T.Group
  readonly aura: T.Sprite
  readonly start: T.Vector3
  readonly ctrl: T.Vector3
  readonly end: T.Vector3
  t: number
  duration: number
  active: boolean
  mode: 'burst' | 'note_arc' | 'wish_spiral'
  sideDir: number
}

interface BurstSpark {
  readonly sprite: T.Sprite
  readonly vel: T.Vector3
  life: number
  maxLife: number
}

export function launchDHelium4Stage(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => SanctuaryStageState
): (() => void) | undefined {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return undefined

  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.outputColorSpace = T.SRGBColorSpace

  const scene = new T.Scene()
  const fog = new T.FogExp2('#cde8e7', 0.012)
  scene.fog = fog

  const camera = new T.PerspectiveCamera(39, 1, 0.1, 110)
  scene.add(camera)

  // PMREM studio lightbox environment for crisp metallic, ceramic & glass reflections
  const envTarget = buildSanctuaryEnvironment(renderer)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.58

  // Shared materials & textures
  const mats = createSanctuaryMaterials()
  const glowTex = createSoftGlowTexture()
  const petalTex = createPetalSpriteTexture()
  const lambFibers = grain()

  // Custom GLSL Sky, Jade Lagoon Water, Waterfalls, God Rays, Starfield & Fireflies
  const skyDome = createSkyDome()
  scene.add(skyDome.mesh)

  const lagoon = createJadeLagoonWater()
  scene.add(lagoon.mesh)

  const waterfallRig = createWaterfallMaterial()
  const godRays = createGodRays()
  scene.add(godRays.group)

  const celestial = createStarfieldAndFireflies()
  scene.add(celestial.stars, celestial.fireflies)

  // Studio 3-point sunlight + rim + hemisphere lighting with razor-clean soft shadows
  const keyLight = new T.DirectionalLight('#fff0cf', 2.35)
  keyLight.position.set(-10, 14, -10)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 42
  const shadowExtent = 12.5
  keyLight.shadow.camera.left = -shadowExtent
  keyLight.shadow.camera.right = shadowExtent
  keyLight.shadow.camera.top = shadowExtent
  keyLight.shadow.camera.bottom = -shadowExtent
  keyLight.shadow.bias = -0.00045
  keyLight.shadow.normalBias = 0.028

  const rimLight = new T.DirectionalLight('#9cf2e9', 1.05)
  rimLight.position.set(11, 7, 10)

  const hemiLight = new T.HemisphereLight('#ddf6ff', '#d8b78e', 1.15)
  scene.add(keyLight, rimLight, hemiLight)

  // Build all 6 cohesive zones on the sculpted floating sanctuary
  const world = new T.Group()
  scene.add(world)

  const island = buildSanctuaryIsland(mats, glowTex, petalTex)
  const heroBasket = buildMasterpieceBasket(mats, glowTex)
  const writingPavilion = buildWritingPavilion(mats, glowTex)
  const memoryCarousel = buildMemoryCarousel(mats, glowTex)
  const waterfallGarden = buildWaterfallGarden(mats, waterfallRig.material, glowTex)
  const starlightPier = buildStarlightPier(mats, glowTex)
  const keepsakeAtelier = buildKeepsakeAtelier(mats, glowTex)

  world.add(
    island.root,
    heroBasket.root,
    writingPavilion.root,
    memoryCarousel.root,
    waterfallGarden.root,
    starlightPier.root,
    keepsakeAtelier.root
  )

  // Sculpted 3D Plush Lamb companion seated on a woven pouf beside the Hero Giỏ Cảm Tạ
  const lambRoot = new T.Group()
  lambRoot.position.set(1.72, 0.6, 1.12)
  lambRoot.rotation.y = -0.48
  const pouf = new T.Mesh(new T.CylinderGeometry(0.54, 0.6, 0.22, 24), mats.celadon)
  pouf.position.y = 0.11
  pouf.castShadow = pouf.receiveShadow = true
  lambRoot.add(pouf)

  const lambBodyPivot = new T.Group()
  lambBodyPivot.position.y = 0.56
  lambBodyPivot.scale.setScalar(0.62)
  const lambStarFactory = (parent: T.Object3D, x: number, y: number, z: number, size: number) => {
    const m = new T.Mesh(mats.starGeo, mats.goldStar)
    m.position.set(x, y, z)
    m.scale.setScalar(size)
    parent.add(m)
    return m
  }
  const poseLamb = plushLamb(lambBodyPivot, lambFibers, lambStarFactory)
  lambRoot.add(lambBodyPivot)

  const lambHalo = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#ffe092',
      opacity: 0.18,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  lambHalo.scale.setScalar(2.4)
  lambHalo.position.set(0, 0.9, -0.15)
  lambRoot.add(lambHalo)

  const lambHitMesh = new T.Mesh(
    new T.SphereGeometry(0.76, 12, 10),
    new T.MeshBasicMaterial({ visible: false })
  )
  lambHitMesh.position.set(0, 0.72, 0)
  lambHitMesh.userData.target = INTERACTIVE_TARGET.LAMB
  lambRoot.add(lambHitMesh)
  world.add(lambRoot)

  // Pool of 8 animated 3D flying golden stars (basket bursts, desk-to-basket arcs, night wish spirals!)
  const flyingStars: FlyingStar[] = Array.from({ length: 8 }, () => {
    const grp = new T.Group()
    const mesh = new T.Mesh(mats.starGeo, mats.goldStar)
    mesh.scale.setScalar(0.24)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffe07d',
        opacity: 0.9,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.55)
    grp.add(mesh, aura)
    grp.visible = false
    scene.add(grp)
    return {
      group: grp,
      aura,
      start: new T.Vector3(),
      ctrl: new T.Vector3(),
      end: new T.Vector3(),
      t: 0,
      duration: 1.2,
      active: false,
      mode: 'burst',
      sideDir: 1
    }
  })
  let starPoolCursor = 0

  // Pool of 40 additive golden stardust burst sparks
  const sparks: BurstSpark[] = Array.from({ length: 40 }, () => {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffe48f',
        opacity: 0,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sp.scale.setScalar(0.26)
    sp.visible = false
    scene.add(sp)
    return { sprite: sp, vel: new T.Vector3(), life: 0, maxLife: 1 }
  })
  let sparkCursor = 0

  function spawnSparkBurst(origin: T.Vector3, count = 18, colorHex = '#ffe285') {
    for (let i = 0; i < count; i++) {
      const slot = sparks[sparkCursor % sparks.length]
      sparkCursor += 1
      slot.sprite.position.copy(origin)
      slot.sprite.material.color.set(colorHex)
      slot.sprite.visible = true
      const a = (i / count) * TAU + Math.random() * 0.4
      const spd = 0.9 + Math.random() * 2.1
      slot.vel.set(cos(a) * spd, 1.4 + Math.random() * 2.4, sin(a) * spd)
      slot.maxLife = 0.65 + Math.random() * 0.55
      slot.life = slot.maxLife
    }
  }

  function launchStar(mode: 'burst' | 'note_arc' | 'wish_spiral', nowTime: number) {
    const slot = flyingStars[starPoolCursor % flyingStars.length]
    starPoolCursor += 1
    slot.active = true
    slot.t = 0
    slot.mode = mode
    slot.sideDir = starPoolCursor % 2 === 0 ? 1 : -1

    if (mode === 'note_arc') {
      // Dramatic glowing star-letter soaring from the Cedar Writing Desk across the bridge into Hero Basket!
      slot.start.copy(writingPavilion.launchOrigin)
      slot.ctrl.set(-2.4, 4.45, 1.1)
      slot.end.set(0, 2.25, 0)
      slot.duration = 1.35
    } else if (mode === 'wish_spiral') {
      slot.start.set(0, 2.15, 0.1)
      slot.ctrl.set(slot.sideDir * 1.4, 4.2, -0.5)
      slot.end.set(slot.sideDir * 0.6, 7.6, -1.2)
      slot.duration = 1.85
    } else {
      slot.start.set(0, 2.1, 0.12)
      slot.ctrl.set(slot.sideDir * 0.95, 4.35, 0.55)
      slot.end.set(slot.sideDir * 0.28, 2.22, 0.08)
      slot.duration = 1.12
    }
    slot.group.visible = true
    slot.group.position.copy(slot.start)
    if (mode !== 'note_arc') {
      spawnSparkBurst(new T.Vector3(0, 2.25, 0.1), 16)
      lagoon.triggerRipple(0, 0, nowTime, 1.0)
    } else {
      spawnSparkBurst(writingPavilion.launchOrigin, 12, '#8ef5eb')
    }
  }

  // Load real Grati Memo app screenshot textures lazily for the 3D Glass Smartphone
  const texLoader = new T.TextureLoader()
  const screenTextureCache = new Map<Screen, T.Texture>()
  let loadedScreenKey: Screen | null = null

  function ensurePhoneScreen(screenKey: Screen) {
    if (loadedScreenKey === screenKey) return
    loadedScreenKey = screenKey
    const cached = screenTextureCache.get(screenKey)
    if (cached) {
      memoryCarousel.phoneScreenMat.map = cached
      memoryCarousel.phoneScreenMat.needsUpdate = true
      return
    }
    const imgSrc = screens[screenKey].image.src
    texLoader.load(imgSrc, (tex) => {
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 4
      screenTextureCache.set(screenKey, tex)
      if (loadedScreenKey === screenKey) {
        memoryCarousel.phoneScreenMat.map = tex
        memoryCarousel.phoneScreenMat.needsUpdate = true
      }
    })
  }
  ensurePhoneScreen(MEMORY_SLIPS[0].screen)

  // Post-processing pipeline with selective high-threshold golden bloom (zero milky washout!)
  const composer = new EffectComposer(renderer)
  const renderPass = new RenderPass(scene, camera)
  const bloomPass = new UnrealBloomPass(new T.Vector2(1, 1), 0.16, 0.45, 0.94)
  const outputPass = new OutputPass()
  composer.addPass(renderPass)
  composer.addPass(bloomPass)
  composer.addPass(outputPass)

  // Collect all interactive raycast meshes once for crisp O(1) hover & click detection
  const interactiveMeshes: T.Object3D[] = [
    heroBasket.hitMesh,
    lambHitMesh,
    writingPavilion.journalHitMesh,
    waterfallGarden.hitMesh,
    starlightPier.hitMesh,
    keepsakeAtelier.cardHitMesh
  ]
  memoryCarousel.root.traverse((obj) => {
    if (obj.userData.target === INTERACTIVE_TARGET.MEMORY_CARD || obj.userData.target === INTERACTIVE_TARGET.PHONE) {
      interactiveMeshes.push(obj)
    }
  })

  // Viewport sizing & DPR control
  const mobileQuery = window.matchMedia('(max-width: 860px)')
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = 1
  let height = 1
  let dpr = 1
  let mobile = mobileQuery.matches

  function resize() {
    width = max(1, canvas.clientWidth)
    height = max(1, canvas.clientHeight)
    mobile = mobileQuery.matches
    dpr = min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    composer.setPixelRatio(dpr)
    composer.setSize(width, height)
    bloomPass.resolution.set(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas)
  resize()

  // Pointer, Drag-Peek, 360° Free Orbit & Raycasting state
  const raycaster = new T.Raycaster()
  const pointerNdc = new T.Vector2(99, 99)
  let hoveredTarget: InteractiveTarget = INTERACTIVE_TARGET.NONE
  let hoveredMemoryIndex = -1
  let pointerX = 0
  let pointerY = 0
  let smoothPointerX = 0
  let smoothPointerY = 0
  let dragOrigin: { x: number; y: number } | null = null
  let dragMoved = 0
  let storyYawOffset = 0
  let storyYawTarget = 0

  // Free 360° Orbit spherical coordinates
  let orbitTheta = -0.25
  let orbitPhi = 0.42
  let orbitRadius = 11.4
  let orbitThetaTarget = orbitTheta
  let orbitPhiTarget = orbitPhi
  let orbitRadiusTarget = orbitRadius

  function updateHoverFromEvent(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointerNdc.set(
      ((e.clientX - rect.left) / max(1, rect.width)) * 2 - 1,
      1 - ((e.clientY - rect.top) / max(1, rect.height)) * 2
    )
    pointerX = clamp((e.clientX - rect.left) / max(1, rect.width) - 0.5, -0.5, 0.5)
    pointerY = clamp((e.clientY - rect.top) / max(1, rect.height) - 0.5, -0.5, 0.5)

    raycaster.setFromCamera(pointerNdc, camera)
    const hits = raycaster.intersectObjects(interactiveMeshes, false)
    if (hits.length > 0) {
      const hitObj = hits[0].object
      hoveredTarget = (hitObj.userData.target as InteractiveTarget) || INTERACTIVE_TARGET.NONE
      hoveredMemoryIndex = typeof hitObj.userData.memoryIndex === 'number' ? hitObj.userData.memoryIndex : -1
      canvas.style.cursor = 'pointer'
    } else {
      hoveredTarget = INTERACTIVE_TARGET.NONE
      hoveredMemoryIndex = -1
      canvas.style.cursor = readState().freeOrbit ? 'grab' : 'default'
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    dragOrigin = { x: e.clientX, y: e.clientY }
    dragMoved = 0
    if (readState().freeOrbit) canvas.style.cursor = 'grabbing'
  }

  function onPointerMove(e: PointerEvent) {
    if (!e.isPrimary) return
    const state = readState()
    if (dragOrigin) {
      const dx = e.clientX - dragOrigin.x
      const dy = e.clientY - dragOrigin.y
      dragMoved += Math.hypot(dx, dy)
      if (state.freeOrbit) {
        orbitThetaTarget -= dx * 0.0068
        orbitPhiTarget = clamp(orbitPhiTarget + dy * 0.0052, 0.14, 1.18)
      } else {
        storyYawTarget = clamp(storyYawTarget + dx * 0.0028, -0.45, 0.45)
      }
      dragOrigin = { x: e.clientX, y: e.clientY }
    } else if (e.pointerType === 'mouse') {
      updateHoverFromEvent(e)
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!e.isPrimary) return
    const wasClick = dragOrigin !== null && dragMoved < 8
    dragOrigin = null
    if (!readState().freeOrbit) storyYawTarget = 0

    if (wasClick) {
      updateHoverFromEvent(e)
      const state = readState()
      const currentNight = isAtmosphereNight(state)
      if (hoveredTarget === INTERACTIVE_TARGET.BASKET) {
        basketTapImpulse = 1.0
        lambTapImpulse = 0.72
        launchStar(currentNight ? 'wish_spiral' : 'burst', elapsedTime)
        state.onBasketTap(currentNight)
      } else if (hoveredTarget === INTERACTIVE_TARGET.LAMB) {
        lambTapImpulse = 1.0
        spawnSparkBurst(new T.Vector3(1.72, 1.45, 1.12), 12, '#ffe59c')
        state.onLambTap()
      } else if (hoveredTarget === INTERACTIVE_TARGET.JOURNAL) {
        state.onFocusDraft()
      } else if (hoveredTarget === INTERACTIVE_TARGET.MEMORY_CARD && hoveredMemoryIndex >= 0) {
        state.onMemorySelect(hoveredMemoryIndex)
      } else if (hoveredTarget === INTERACTIVE_TARGET.PHONE) {
        const slip = MEMORY_SLIPS[state.memoryIndex] ?? MEMORY_SLIPS[0]
        state.onOpenScreen(slip.screen)
      } else if (hoveredTarget === INTERACTIVE_TARGET.WATERFALL) {
        waterfallGarden.triggerMist()
        waterfallBoost = 1.0
        lagoon.triggerRipple(5.75, 1.5, elapsedTime, 0.85)
        state.onWaterfallTap()
      } else if (hoveredTarget === INTERACTIVE_TARGET.LANTERN_PIER) {
        starlightPier.launchLantern()
        lagoon.triggerRipple(4.1, -5.8, elapsedTime, 0.8)
        state.onLanternPierTap()
      } else if (hoveredTarget === INTERACTIVE_TARGET.KEEPSAKE_CARD) {
        state.onToggleCardSide()
      }
    }
    canvas.style.cursor = hoveredTarget !== INTERACTIVE_TARGET.NONE ? 'pointer' : readState().freeOrbit ? 'grab' : 'default'
  }

  function onWheel(e: WheelEvent) {
    if (!readState().freeOrbit) return
    e.preventDefault()
    orbitRadiusTarget = clamp(orbitRadiusTarget + e.deltaY * 0.0085, 5.2, 22.0)
  }

  function onPointerLeave() {
    dragOrigin = null
    storyYawTarget = 0
    pointerX = 0
    pointerY = 0
    hoveredTarget = INTERACTIVE_TARGET.NONE
    canvas.style.cursor = 'default'
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointerleave', onPointerLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })

  let contextLost = false
  const onContextLost = (e: Event) => {
    e.preventDefault()
    contextLost = true
  }
  const onContextRestored = () => {
    contextLost = false
  }
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  // Animation & reactive state tracking
  let rafId = 0
  let lastNow = performance.now()
  let elapsedTime = 0
  let basketTapImpulse = 0
  let lambTapImpulse = 0
  let typingPulse = 0
  let waterfallBoost = 0

  let prevDropTick = 0
  let prevNoteTick = 0
  let prevMistTick = 0
  let prevLanternTick = 0
  let prevJournalSig = ''
  let prevKeepsakeSig = ''
  let fontTick = 0
  let disposed = false

  void document.fonts.ready.then(() => {
    if (!disposed) fontTick += 1
  })

  // Working vectors & colors to avoid per-frame allocations
  const camPos = DESKTOP_SHOTS[0].pos.clone()
  const camLook = DESKTOP_SHOTS[0].look.clone()
  const targetPos = new T.Vector3()
  const targetLook = new T.Vector3()
  const projVec = new T.Vector3()
  const tmpColor = new T.Color()
  const tmpCloudTint = new T.Color('#fff9ef')
  const tmpSunDir = new T.Vector3()

  let smoothNight = 0
  let lastAnchorReport = 0

  function resolveAtmosphereKey(state: SanctuaryStageState): Exclude<AtmosphereMode, typeof ATMOSPHERE_MODE.AUTO> {
    if (state.atmosphereMode !== ATMOSPHERE_MODE.AUTO) return state.atmosphereMode
    const stop = CHAPTER_STOPS[clamp(state.activeChapter, 0, CHAPTER_STOPS.length - 1)]
    return stop.defaultAtmosphere
  }

  function isAtmosphereNight(state: SanctuaryStageState): boolean {
    return resolveAtmosphereKey(state) === ATMOSPHERE_MODE.STARLIGHT_LAGOON
  }

  root.dataset.stage = STAGE_STATUS.LIVE

  function tick(now: number) {
    rafId = requestAnimationFrame(tick)
    const state = readState()
    if (contextLost || document.hidden || state.dialogOpen) {
      lastNow = now
      return
    }

    const dt = min(0.05, max(0.001, (now - lastNow) / 1000))
    lastNow = now
    const still = state.paused || reducedMotionQuery.matches
    if (!still) elapsedTime += dt

    // Respond to React UI action ticks
    if (state.dropStarTick !== prevDropTick) {
      prevDropTick = state.dropStarTick
      basketTapImpulse = 1.0
      lambTapImpulse = 0.72
      launchStar(isAtmosphereNight(state) ? 'wish_spiral' : 'burst', elapsedTime)
    }
    if (state.sendNoteTick !== prevNoteTick) {
      prevNoteTick = state.sendNoteTick
      launchStar('note_arc', elapsedTime)
    }
    if (state.mistTick !== prevMistTick) {
      prevMistTick = state.mistTick
      waterfallGarden.triggerMist()
      waterfallBoost = 1.0
      lagoon.triggerRipple(5.75, 1.5, elapsedTime, 0.85)
    }
    if (state.lanternTick !== prevLanternTick) {
      prevLanternTick = state.lanternTick
      starlightPier.launchLantern()
      lagoon.triggerRipple(4.1, -5.8, elapsedTime, 0.8)
    }

    // Repaint live open 3D Journal whenever user types or switches mood
    const activeMood = moods[state.moodIndex] ?? moods[0]
    const journalSig = `${state.draftText}|${state.moodIndex}|${fontTick}`
    if (journalSig !== prevJournalSig) {
      prevJournalSig = journalSig
      typingPulse = 1.0
      writingPavilion.updateJournalText(
        state.draftText.trim() || activeMood.note,
        activeMood.name,
        activeMood.prompt
      )
    }

    // Repaint double-sided 3D Keepsake Card when customized
    const keepsakeSig = `${state.keepsakeText}|${state.moodIndex}|${state.keepsakeSeal}|${state.keepsakePalette}|${fontTick}`
    if (keepsakeSig !== prevKeepsakeSig) {
      prevKeepsakeSig = keepsakeSig
      keepsakeAtelier.repaint(
        state.keepsakeText,
        activeMood.name,
        state.keepsakeSeal,
        state.keepsakePalette
      )
    }

    // Update 3D smartphone screen texture when memory index changes
    const activeSlip = MEMORY_SLIPS[state.memoryIndex] ?? MEMORY_SLIPS[0]
    ensurePhoneScreen(activeSlip.screen)

    // Decay transient impulses smoothly
    if (!still) {
      basketTapImpulse = max(0, basketTapImpulse - dt * 1.15)
      lambTapImpulse = max(0, lambTapImpulse - dt * 1.25)
      typingPulse = max(0, typingPulse - dt * 1.8)
      waterfallBoost = max(0, waterfallBoost - dt * 0.85)
    }

    // Smooth Atmosphere Interpolation (Sunlit Jade <-> Coral Dusk <-> Bioluminescent Starlight)
    const atmKey = resolveAtmosphereKey(state)
    const atm = ATMOSPHERE_VISUALS[atmKey]
    const targetNight = atmKey === ATMOSPHERE_MODE.STARLIGHT_LAGOON ? 1 : 0
    const lerpRate = still ? 1 : 1 - Math.exp(-3.6 * dt)
    smoothNight = damp(smoothNight, targetNight, 3.6, dt)

    skyDome.uniforms.uZenith.value.lerp(tmpColor.set(atm.skyZenith), lerpRate)
    skyDome.uniforms.uMid.value.lerp(tmpColor.set(atm.skyMid), lerpRate)
    skyDome.uniforms.uHorizon.value.lerp(tmpColor.set(atm.skyHorizon), lerpRate)
    skyDome.uniforms.uNadir.value.lerp(tmpColor.set(atm.skyNadir), lerpRate)
    skyDome.uniforms.uSunColor.value.lerp(tmpColor.set(atm.sunColor), lerpRate)
    tmpSunDir.set(atm.sunDir[0], atm.sunDir[1], atm.sunDir[2]).normalize()
    skyDome.uniforms.uSunDir.value.lerp(tmpSunDir, lerpRate).normalize()
    skyDome.uniforms.uStarOpacity.value = damp(skyDome.uniforms.uStarOpacity.value, atm.starOpacity, 3.6, dt)
    skyDome.uniforms.uTime.value = elapsedTime

    fog.color.lerp(tmpColor.set(atm.fogColor), lerpRate)
    fog.density = damp(fog.density, atm.fogDensity, 3.6, dt)

    lagoon.uniforms.uTime.value = elapsedTime
    lagoon.uniforms.uShallow.value.lerp(tmpColor.set(atm.waterShallow), lerpRate)
    lagoon.uniforms.uDeep.value.lerp(tmpColor.set(atm.waterDeep), lerpRate)
    lagoon.uniforms.uSpecular.value.lerp(tmpColor.set(atm.waterSpecular), lerpRate)
    lagoon.uniforms.uFogColor.value.copy(fog.color)
    lagoon.uniforms.uSunDir.value.copy(skyDome.uniforms.uSunDir.value)
    lagoon.uniforms.uNightMix.value = smoothNight

    keyLight.color.lerp(tmpColor.set(atm.keyColor), lerpRate)
    keyLight.intensity = damp(keyLight.intensity, atm.keyIntensity, 3.6, dt)
    keyLight.position.copy(skyDome.uniforms.uSunDir.value).multiplyScalar(18)
    rimLight.color.lerp(tmpColor.set(atm.rimColor), lerpRate)
    rimLight.intensity = damp(rimLight.intensity, atm.rimIntensity, 3.6, dt)
    hemiLight.color.lerp(tmpColor.set(atm.hemiSky), lerpRate)
    hemiLight.groundColor.lerp(tmpColor.set(atm.hemiGround), lerpRate)
    hemiLight.intensity = damp(hemiLight.intensity, atm.hemiIntensity, 3.6, dt)
    scene.environmentIntensity = damp(scene.environmentIntensity, atm.envIntensity, 3.6, dt)
    bloomPass.strength = damp(bloomPass.strength, atm.bloomStrength, 3.6, dt)
    renderer.toneMappingExposure = damp(renderer.toneMappingExposure, atm.exposure, 3.6, dt)

    tmpCloudTint.set(atm.cloudTint)
    godRays.setOpacity(
      damp(godRays.group.visible ? atm.godRayOpacity : 0, atm.godRayOpacity, 3.2, dt),
      keyLight.color
    )

    waterfallRig.uniforms.uTime.value = elapsedTime
    waterfallRig.uniforms.uNightMix.value = smoothNight
    waterfallRig.uniforms.uBoost.value = waterfallBoost

    celestial.update(elapsedTime, skyDome.uniforms.uStarOpacity.value, atm.fireflyOpacity, dpr)

    // Update all 6 living 3D sanctuary zones
    const moodMeta = MOOD_WEATHER_META[state.moodIndex] ?? MOOD_WEATHER_META[0]
    island.update(elapsedTime, smoothNight, tmpCloudTint)
    heroBasket.update(
      elapsedTime,
      state.starCount,
      basketTapImpulse,
      hoveredTarget === INTERACTIVE_TARGET.BASKET,
      smoothNight
    )
    writingPavilion.update(elapsedTime, state.moodIndex, moodMeta.prismColor, typingPulse)
    memoryCarousel.update(elapsedTime, state.memoryIndex, smoothNight)
    waterfallGarden.update(elapsedTime, state.gardenSpecies, state.gardenTier, smoothNight)
    starlightPier.update(elapsedTime, smoothNight, state.prayerStep)
    keepsakeAtelier.update(elapsedTime, state.keepsakeSide === CARD_SIDE.BACK)

    // Animate Plush Lamb companion beside the Hero Basket
    const lambHop = sin(lambTapImpulse * PI)
    lambBodyPivot.position.y = 0.56 + lambHop * 0.24
    lambHalo.material.opacity = 0.16 + smoothNight * 0.34 + lambHop * 0.38 + (state.moodIndex === 4 ? 0.36 : 0)
    const lambBlend = still ? 1 : 1 - Math.exp(-8 * dt)
    poseLamb(elapsedTime, state.moodIndex, lambBlend, smoothPointerX * 0.55, -smoothPointerY * 0.35, lambHop)

    // Update flying 3D golden stars (quadratic Bezier paths & night wish spirals!)
    for (const fs of flyingStars) {
      if (!fs.active) continue
      fs.t += dt / fs.duration
      if (fs.t >= 1) {
        fs.active = false
        fs.group.visible = false
        if (fs.mode === 'note_arc') {
          // Star-letter lands cleanly into the Hero Giỏ Cảm Tạ!
          basketTapImpulse = 1.0
          lambTapImpulse = 0.8
          spawnSparkBurst(new T.Vector3(0, 2.28, 0), 22, '#ffd866')
          lagoon.triggerRipple(0, 0, elapsedTime, 1.15)
        }
        continue
      }
      const u = fs.t
      const inv = 1 - u
      if (fs.mode === 'wish_spiral') {
        const angle = u * PI * 2.6 * fs.sideDir
        const rad = 0.3 + u * 1.4
        fs.group.position.set(
          cos(angle) * rad,
          2.1 + u * 5.2,
          sin(angle) * rad * 0.65
        )
      } else {
        fs.group.position.set(
          inv * inv * fs.start.x + 2 * inv * u * fs.ctrl.x + u * u * fs.end.x,
          inv * inv * fs.start.y + 2 * inv * u * fs.ctrl.y + u * u * fs.end.y,
          inv * inv * fs.start.z + 2 * inv * u * fs.ctrl.z + u * u * fs.end.z
        )
      }
      const pop = sin(u * PI)
      fs.group.scale.setScalar(0.55 + pop * 0.85)
      fs.group.rotation.y = u * TAU * 2.1
      fs.group.rotation.z = u * PI * 0.8
      fs.aura.material.opacity = pop * 0.95
    }

    // Update golden stardust burst sparks
    for (const sp of sparks) {
      if (sp.life <= 0) continue
      sp.life -= dt
      if (sp.life <= 0) {
        sp.sprite.visible = false
        continue
      }
      sp.vel.y -= 3.6 * dt
      sp.sprite.position.addScaledVector(sp.vel, dt)
      const ratio = sp.life / sp.maxLife
      sp.sprite.material.opacity = ratio * 0.95
      sp.sprite.scale.setScalar(0.14 + ratio * 0.2)
    }

    // Cinematic Camera Choreography (Smooth Scroll Spline vs 360° Free Explore Orbit)
    smoothPointerX = damp(smoothPointerX, pointerX, 5.5, dt)
    smoothPointerY = damp(smoothPointerY, pointerY, 5.5, dt)
    storyYawOffset = damp(storyYawOffset, storyYawTarget, 7, dt)

    if (state.freeOrbit) {
      orbitTheta = damp(orbitTheta, orbitThetaTarget, 7.5, dt)
      orbitPhi = damp(orbitPhi, orbitPhiTarget, 7.5, dt)
      orbitRadius = damp(orbitRadius, orbitRadiusTarget, 7.5, dt)
      targetLook.set(0, 1.45, -0.5)
      targetPos.set(
        targetLook.x + sin(orbitTheta) * cos(orbitPhi) * orbitRadius,
        targetLook.y + sin(orbitPhi) * orbitRadius,
        targetLook.z + cos(orbitTheta) * cos(orbitPhi) * orbitRadius
      )
    } else {
      const shots = mobile ? MOBILE_SHOTS : DESKTOP_SHOTS
      const maxIdx = shots.length - 1
      const continuous = clamp(state.scrollProgress * maxIdx, 0, maxIdx)
      const i0 = Math.floor(continuous)
      const i1 = min(maxIdx, i0 + 1)
      const frac = continuous - i0
      // Smooth cubic ease without overshooting
      const smoothFrac = frac * frac * (3 - 2 * frac)

      targetPos.lerpVectors(shots[i0].pos, shots[i1].pos, smoothFrac)
      targetLook.lerpVectors(shots[i0].look, shots[i1].look, smoothFrac)

      // Gentle pointer parallax + drag-peek sway
      const parallax = still ? 0 : 1
      targetPos.x += (smoothPointerX * 0.55 + storyYawOffset * 1.45) * parallax
      targetPos.y += -smoothPointerY * 0.28 * parallax
    }

    const camDamp = still ? 24 : 5.4
    camPos.x = damp(camPos.x, targetPos.x, camDamp, dt)
    camPos.y = damp(camPos.y, targetPos.y, camDamp, dt)
    camPos.z = damp(camPos.z, targetPos.z, camDamp, dt)
    camLook.x = damp(camLook.x, targetLook.x, camDamp, dt)
    camLook.y = damp(camLook.y, targetLook.y, camDamp, dt)
    camLook.z = damp(camLook.z, targetLook.z, camDamp, dt)

    camera.position.copy(camPos)
    camera.lookAt(camLook)

    // Project Hero Giỏ Cảm Tạ 3D crown position to 2D viewport for the floating Spatial Beacon
    if (now - lastAnchorReport > 32) {
      lastAnchorReport = now
      projVec.copy(heroBasket.anchorPoint).project(camera)
      const inFront = projVec.z > -1 && projVec.z < 1
      const sx = (projVec.x * 0.5 + 0.5) * width
      const sy = (-projVec.y * 0.5 + 0.5) * height
      const inBounds = inFront && sx > 72 && sx < width - 72 && sy > 76 && sy < height - 110
      const showChapter = state.freeOrbit || state.activeChapter === 0 || state.activeChapter === 1
      state.onBasketAnchor({
        x: Math.round(sx),
        y: Math.round(sy),
        visible: inBounds && showChapter && !state.dialogOpen,
        hovered: hoveredTarget === INTERACTIVE_TARGET.BASKET
      })
    }

    composer.render()
  }

  rafId = requestAnimationFrame(tick)

  return () => {
    disposed = true
    cancelAnimationFrame(rafId)
    resizeObserver.disconnect()
    canvas.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointerleave', onPointerLeave)
    canvas.removeEventListener('wheel', onWheel)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('webglcontextrestored', onContextRestored)

    screenTextureCache.forEach((tex) => tex.dispose())
    mats.dispose()
    glowTex.dispose()
    petalTex.dispose()
    lambFibers.dispose()
    envTarget.dispose()
    composer.dispose()
    renderer.dispose()
  }
}
