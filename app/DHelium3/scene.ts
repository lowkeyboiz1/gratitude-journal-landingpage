import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { grain } from '@landingpage/app/finish'
import { plushLamb } from '@landingpage/app/plush'
import { starGeometry } from '@landingpage/app/sky'
import { type Screen } from '@landingpage/app/content'
import {
  CARD_SIDE,
  CHAPTER_ID,
  LIGHTING_OVERRIDE,
  MOOD_ATMOSPHERES,
  NIGHT_PRAYER_ATMOSPHERE,
  STAGE_STATUS,
  type CardSide,
  type GardenSpecies,
  type LightingOverride,
  type PaperPalette,
  type SealTheme
} from '@landingpage/app/DHelium3/constants'
import {
  buildBotanicalTerrace,
  buildConservatoryPergola,
  buildCourtyardAndPond,
  buildKeepsakeEasel,
  buildMemoryGallery,
  buildNightLanterns,
  buildWovenGratitudeBasket,
  buildWritingNook,
  createSharedMaterials
} from '@landingpage/app/DHelium3/geometry'
import {
  buildConservatoryEnvironment,
  createCeladonGlazeTexture,
  createLinenMaps,
  createOakWoodMaps,
  createPetalSpriteTexture,
  createRattanMaps,
  createSoftGlowTexture,
  createTravertineMaps,
  paintKeepsakeBack,
  paintKeepsakeFront
} from '@landingpage/app/DHelium3/textures'

const { PI, sin, cos } = Math
const TAU = PI * 2
const { clamp, damp } = T.MathUtils

export interface BasketScreenAnchor {
  readonly x: number
  readonly y: number
  readonly visible: boolean
  readonly hovered: boolean
}

export interface ConservatoryStageState {
  readonly activeChapter: number
  readonly scrollProgress: number
  readonly moodIndex: number
  readonly moodLabel: string
  readonly lightingOverride: LightingOverride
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
  readonly dropNoteTick: number
  readonly mistTick: number
  readonly lanternTick: number
  readonly onBasketTap: (isNightMode: boolean) => void
  readonly onLambTap: () => void
  readonly onMemorySelect: (index: number) => void
  readonly onOpenScreen: (screen: Screen) => void
  readonly onFocusDraft: () => void
  readonly onToggleCardSide: () => void
  readonly onBasketAnchor: (anchor: BasketScreenAnchor) => void
}

interface CameraShot {
  readonly pos: T.Vector3
  readonly look: T.Vector3
}

const DESKTOP_SHOTS: readonly CameraShot[] = [
  { pos: new T.Vector3(0.42, 2.72, 5.95), look: new T.Vector3(-0.35, 0.92, 0.0) },
  { pos: new T.Vector3(-2.65, 2.38, 5.25), look: new T.Vector3(-4.05, 1.26, 1.85) },
  { pos: new T.Vector3(1.55, 2.1, -0.35), look: new T.Vector3(-0.58, 1.56, -4.75) },
  { pos: new T.Vector3(2.35, 2.68, 5.65), look: new T.Vector3(3.85, 1.22, 1.35) },
  { pos: new T.Vector3(0.45, 2.05, 6.25), look: new T.Vector3(-0.35, 1.48, -0.15) },
  { pos: new T.Vector3(-1.35, 1.98, 0.68), look: new T.Vector3(-3.15, 1.58, -3.25) }
]

const MOBILE_SHOTS: readonly CameraShot[] = [
  { pos: new T.Vector3(0.32, 3.05, 7.65), look: new T.Vector3(0.28, -0.35, 0.0) },
  { pos: new T.Vector3(-3.0, 2.65, 6.5), look: new T.Vector3(-4.45, 0.45, 1.85) },
  { pos: new T.Vector3(1.15, 2.18, -0.75), look: new T.Vector3(0.35, 1.15, -4.75) },
  { pos: new T.Vector3(3.0, 3.0, 6.65), look: new T.Vector3(4.45, 0.52, 1.35) },
  { pos: new T.Vector3(0.2, 2.35, 7.75), look: new T.Vector3(0.15, 0.25, -0.15) },
  { pos: new T.Vector3(-1.7, 2.15, 1.55), look: new T.Vector3(-3.85, 0.95, -3.25) }
]

interface FlyingStar {
  readonly group: T.Group
  readonly aura: T.Sprite
  readonly start: T.Vector3
  readonly ctrl: T.Vector3
  readonly end: T.Vector3
  t: number
  active: boolean
}

interface BurstSpark {
  readonly sprite: T.Sprite
  readonly vel: T.Vector3
  life: number
  maxLife: number
}

export function launchConservatoryStage(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  readState: () => ConservatoryStageState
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
  const fog = new T.FogExp2('#ebd9c2', 0.022)
  scene.fog = fog

  const camera = new T.PerspectiveCamera(38, 1, 0.1, 80)
  scene.add(camera)

  // Baked conservatory lightbox environment for real metallic, ceramic & glass reflections
  const envTarget = buildConservatoryEnvironment(renderer)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.36

  // Procedural sky dome with warm vertical gradient, sun/moon glow & night starfield
  const skyUniforms = {
    uZenith: { value: new T.Color('#9bb8cb') },
    uMid: { value: new T.Color('#dfcbb2') },
    uHorizon: { value: new T.Color('#f8e6cc') },
    uSunColor: { value: new T.Color('#fff2d2') },
    uSunDir: { value: new T.Vector3(-0.56, 0.56, -0.58).normalize() },
    uStarOpacity: { value: 0 }
  }
  const skyDome = new T.Mesh(
    new T.SphereGeometry(42, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.34, h));
          col = mix(col, uZenith, smoothstep(0.28, 0.92, h));
          float sunDot = max(dot(normalize(vDir), uSunDir), 0.0);
          col += uSunColor * pow(sunDot, 16.0) * 0.24;
          col += uSunColor * pow(sunDot, 128.0) * 0.52;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  )
  scene.add(skyDome)

  // Starfield dome twinkling overhead through the open conservatory oculus
  const starCountGeo = 420
  const starPos = new Float32Array(starCountGeo * 3)
  const starSeed = new Float32Array(starCountGeo)
  for (let i = 0; i < starCountGeo; i++) {
    const theta = Math.random() * TAU
    const phi = Math.random() * PI * 0.48
    const r = 34 + Math.random() * 4
    starPos[i * 3] = Math.sin(phi) * cos(theta) * r
    starPos[i * 3 + 1] = Math.cos(phi) * r
    starPos[i * 3 + 2] = Math.sin(phi) * sin(theta) * r
    starSeed[i] = Math.random() * 10
  }
  const starFieldGeo = new T.BufferGeometry()
  starFieldGeo.setAttribute('position', new T.BufferAttribute(starPos, 3))
  starFieldGeo.setAttribute('aSeed', new T.BufferAttribute(starSeed, 1))
  const starFieldMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      varying float vTwinkle;
      void main() {
        vTwinkle = 0.55 + 0.45 * sin(uTime * 1.9 + aSeed * 6.28);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (2.1 + mod(aSeed, 2.0) * 1.4) * (30.0 / max(10.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.06, d) * vTwinkle * uOpacity;
        gl_FragColor = vec4(1.0, 0.95, 0.82, a);
      }
    `
  })
  scene.add(new T.Points(starFieldGeo, starFieldMat))

  // Studio-grade three-point conservatory lighting with soft shadows
  const keyLight = new T.DirectionalLight('#ffdca0', 1.68)
  keyLight.position.set(-9.0, 11.2, 6.4)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.camera.near = 2
  keyLight.shadow.camera.far = 32
  const sBounds = 8.5
  keyLight.shadow.camera.left = -sBounds
  keyLight.shadow.camera.right = sBounds
  keyLight.shadow.camera.top = sBounds
  keyLight.shadow.camera.bottom = -sBounds
  keyLight.shadow.bias = -0.0004
  keyLight.shadow.normalBias = 0.03
  scene.add(keyLight)

  const rimLight = new T.DirectionalLight('#ffecc8', 0.42)
  rimLight.position.set(7.5, 6.5, -7.2)
  scene.add(rimLight)

  const hemiLight = new T.HemisphereLight('#d4e6f2', '#6b533b', 0.56)
  scene.add(hemiLight)

  // Procedural PBR maps
  const travertineMaps = createTravertineMaps(2, 2)
  const rattanMaps = createRattanMaps(4, 2)
  const oakMaps = createOakWoodMaps(1, 1)
  const linenMaps = createLinenMaps('#faf2e4', 3, 3)
  const celadonTex = createCeladonGlazeTexture('#6b978d')
  const glowTex = createSoftGlowTexture()
  const petalTex = createPetalSpriteTexture()
  const lambFibers = grain()

  const mats = createSharedMaterials({
    travertine: travertineMaps,
    rattan: rattanMaps,
    oak: oakMaps,
    linen: linenMaps,
    celadonTex
  })

  // World root assemblies
  const courtyard = buildCourtyardAndPond(mats)
  scene.add(courtyard.root)

  const conservatory = buildConservatoryPergola(mats)
  scene.add(conservatory.root)

  const basket = buildWovenGratitudeBasket(mats)
  basket.root.position.set(0.0, 0.28, 0.0)
  scene.add(basket.root)

  // Moss-linen seat cushion pad on central dais for the plush baby lamb
  const cushion = new T.Mesh(
    new T.CylinderGeometry(0.46, 0.5, 0.09, 28),
    new T.MeshStandardMaterial({ color: '#e4eadb', roughness: 0.92 })
  )
  cushion.position.set(1.26, 0.325, 0.58)
  cushion.castShadow = true
  cushion.receiveShadow = true
  scene.add(cushion)

  // Plush baby lamb seated firmly on top of cushion (top = 0.37)
  const lambHolder = new T.Group()
  const lambScale = 0.35
  lambHolder.scale.setScalar(lambScale)
  lambHolder.position.set(1.26, 0.37 + 1.255 * lambScale, 0.58)
  lambHolder.rotation.y = -0.52
  const sharedStarGeo = starGeometry()
  const poseLamb = plushLamb(lambHolder, lambFibers, (p, x, y, z, size) => {
    const m = new T.Mesh(sharedStarGeo, mats.goldStar)
    m.position.set(x, y, z)
    m.scale.setScalar(size)
    m.castShadow = true
    p.add(m)
    return m
  })
  scene.add(lambHolder)

  // Surrounding handcrafted courtyard stations (zero overlap with generous open water channels)
  const writingNook = buildWritingNook(mats)
  writingNook.root.position.set(-4.45, 0.0, 1.85)
  writingNook.root.rotation.y = 0.36
  scene.add(writingNook.root)

  const memoryGallery = buildMemoryGallery(mats)
  memoryGallery.root.position.set(0.0, 0.0, -4.75)
  scene.add(memoryGallery.root)

  const botanicalTerrace = buildBotanicalTerrace(mats)
  botanicalTerrace.root.position.set(4.45, 0.0, 1.35)
  botanicalTerrace.root.rotation.y = -0.35
  scene.add(botanicalTerrace.root)

  const nightLanterns = buildNightLanterns(mats, glowTex)
  scene.add(nightLanterns.root)

  // Live Keepsake Card textures + easel
  const frontCanvas = document.createElement('canvas')
  frontCanvas.width = 768
  frontCanvas.height = 1024
  const backCanvas = document.createElement('canvas')
  backCanvas.width = 768
  backCanvas.height = 1024
  const frontTex = new T.CanvasTexture(frontCanvas)
  frontTex.colorSpace = T.SRGBColorSpace
  frontTex.anisotropy = 4
  const backTex = new T.CanvasTexture(backCanvas)
  backTex.colorSpace = T.SRGBColorSpace
  backTex.anisotropy = 4

  const keepsakeEasel = buildKeepsakeEasel(mats, frontTex, backTex)
  keepsakeEasel.root.position.set(-3.85, 0.0, -3.25)
  keepsakeEasel.root.rotation.y = 0.42
  scene.add(keepsakeEasel.root)

  // Ambient floating golden dust motes & petals
  const moteCount = 90
  const motePos = new Float32Array(moteCount * 3)
  const moteBase = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * TAU
    const r = Math.random() * 6.4
    const x = cos(a) * r
    const y = 0.5 + Math.random() * 5.2
    const z = sin(a) * r
    motePos[i * 3] = moteBase[i * 3] = x
    motePos[i * 3 + 1] = moteBase[i * 3 + 1] = y
    motePos[i * 3 + 2] = moteBase[i * 3 + 2] = z
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
  const moteMat = new T.PointsMaterial({
    map: glowTex,
    size: 0.16,
    color: '#ffe3a0',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  scene.add(new T.Points(moteGeo, moteMat))

  // Drifting botanical petals
  const petalCount = 26
  const petalSprites: { sprite: T.Sprite; x: number; y: number; z: number; speed: number; phase: number }[] = []
  for (let i = 0; i < petalCount; i++) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: petalTex,
        color: i % 3 === 0 ? '#ffe5ad' : '#fffdf4',
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      })
    )
    const x = (Math.random() - 0.5) * 10
    const y = 0.8 + Math.random() * 4.8
    const z = (Math.random() - 0.5) * 10
    s.scale.set(0.11, 0.16, 1)
    s.position.set(x, y, z)
    scene.add(s)
    petalSprites.push({ sprite: s, x, y, z, speed: 0.24 + Math.random() * 0.25, phase: Math.random() * TAU })
  }

  // Flying golden star pool arcing cleanly into the basket mouth
  const flyingStars: FlyingStar[] = Array.from({ length: 6 }, () => {
    const g = new T.Group()
    g.visible = false
    const starMesh = new T.Mesh(sharedStarGeo, mats.goldStar)
    starMesh.scale.setScalar(0.24)
    g.add(starMesh)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffe28e',
        transparent: true,
        opacity: 0.88,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    aura.scale.setScalar(1.2)
    g.add(aura)
    scene.add(g)
    return {
      group: g,
      aura,
      start: new T.Vector3(),
      ctrl: new T.Vector3(),
      end: new T.Vector3(),
      t: 0,
      active: false
    }
  })

  // Celebration spark burst pool
  const sparks: BurstSpark[] = Array.from({ length: 36 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffd670',
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    sprite.scale.setScalar(0.24)
    sprite.visible = false
    scene.add(sprite)
    return { sprite, vel: new T.Vector3(), life: 1, maxLife: 1 }
  })

  let starCursor = 0
  let sparkCursor = 0

  function emitBurst(x: number, y: number, z: number, count: number, colorHex: string) {
    for (let i = 0; i < count; i++) {
      const s = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % sparks.length
      s.sprite.position.set(x, y, z)
      s.sprite.material.color.set(colorHex)
      s.sprite.visible = true
      const a = Math.random() * TAU
      const spd = 0.7 + Math.random() * 1.9
      s.vel.set(cos(a) * spd, 1.3 + Math.random() * 1.9, sin(a) * spd)
      s.life = 0
      s.maxLife = 0.65 + Math.random() * 0.65
    }
  }

  function launchStarIntoBasket(fromWritingDesk: boolean) {
    const slot = flyingStars[starCursor]
    starCursor = (starCursor + 1) % flyingStars.length
    slot.active = true
    slot.t = 0
    if (fromWritingDesk) {
      slot.start.set(-4.35, 1.85, 1.78)
      slot.ctrl.set(-2.1, 3.85, 0.95)
    } else {
      slot.start.set((Math.random() - 0.5) * 1.6, 4.35, 0.9 + Math.random() * 0.9)
      slot.ctrl.set((Math.random() - 0.5) * 1.1, 3.05, 0.45)
    }
    slot.end.set(0.0, 1.04, 0.0)
    slot.group.visible = true
  }

  // Subtle calibrated Post-Processing Bloom (high HDR threshold -> ONLY true emissives glow!)
  let composer: EffectComposer | null = null
  let bloomPass: UnrealBloomPass | null = null
  try {
    composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    bloomPass = new UnrealBloomPass(new T.Vector2(1, 1), 0.14, 0.36, 1.18)
    composer.addPass(bloomPass)
    composer.addPass(new OutputPass())
  } catch {
    composer = null
    bloomPass = null
  }

  // State tracking & interaction variables
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let width = 1
  let height = 1
  let isMobile = false
  let frameId = 0
  let disposed = false
  let lastNow = performance.now()
  let elapsed = 0
  let pointerX = 0
  let pointerY = 0
  let smoothLookX = 0
  let smoothLookY = 0
  let isDragging = false
  let downPos = { x: 0, y: 0 }
  let orbitYaw = 0
  let orbitPitch = 0.06
  let orbitZoom = 0
  let targetYaw = 0
  let targetPitch = 0.06
  let targetZoom = 0
  let basketHovered = false
  let basketBounce = 0
  let lambBounce = 0
  let mistAnimAge = 10
  let cardFlipAngle = 0
  let carouselAngle = 0
  let previousDropStar = -1
  let previousDropNote = -1
  let previousMist = -1
  let previousLantern = -1
  let previousStars = -1
  let previousDraftKey = ''
  let previousKeepsakeKey = ''
  let previousSpecies: GardenSpecies | null = null
  let previousMemoryIndex = -1
  let lastAnchorReport = 0
  let lost = false

  const camPos = new T.Vector3(0.45, 2.38, 6.22)
  const camLook = new T.Vector3(-0.32, 0.98, 0.0)
  const raycaster = new T.Raycaster()
  const ndc = new T.Vector2()
  const tempVec = new T.Vector3()
  const colTmp = new T.Color()

  function resize() {
    const stageEl = canvas.parentElement || root
    width = Math.max(1, stageEl.clientWidth || window.innerWidth)
    height = Math.max(1, stageEl.clientHeight || window.innerHeight)
    isMobile = width < 900
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = isMobile ? 44 : 38
    camera.updateProjectionMatrix()
    if (composer) {
      composer.setPixelRatio(dpr)
      composer.setSize(width, height)
    }
    if (bloomPass) {
      bloomPass.resolution.set(width, height)
    }
  }
  resize()

  function setPointerNdc(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect()
    ndc.set(((clientX - rect.left) / Math.max(1, width)) * 2 - 1, 1 - ((clientY - rect.top) / Math.max(1, height)) * 2)
  }

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    isDragging = true
    downPos = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent) {
    if (!e.isPrimary) return
    const state = readState()
    if (e.pointerType === 'mouse') {
      pointerX = e.clientX / Math.max(1, width) - 0.5
      pointerY = clamp(e.clientY / Math.max(1, height) - 0.5, -0.5, 0.5)
    }

    if (isDragging) {
      const dx = e.clientX - downPos.x
      const dy = e.clientY - downPos.y
      if (state.freeOrbit) {
        targetYaw -= e.movementX * 0.0065
        targetPitch = clamp(targetPitch + e.movementY * 0.0048, -0.22, 0.68)
      } else if (Math.hypot(dx, dy) > 8) {
        targetYaw = Math.tanh(-dx * 0.0032) * 0.55
        targetPitch = Math.tanh(dy * 0.0028) * 0.22
      }
      return
    }

    // Lightweight hover raycast on hero basket for inviting visual feedback
    if (!state.dialogOpen) {
      setPointerNdc(e.clientX, e.clientY)
      raycaster.setFromCamera(ndc, camera)
      const hitBasket = raycaster.intersectObject(basket.hitGroup, true).length > 0
      const hitInteractive =
        hitBasket ||
        raycaster.intersectObject(lambHolder, true).length > 0 ||
        raycaster.intersectObject(keepsakeEasel.cardHit, true).length > 0 ||
        raycaster.intersectObject(memoryGallery.phoneScreenMesh, true).length > 0 ||
        memoryGallery.cardHits.some((h) => raycaster.intersectObject(h, false).length > 0) ||
        raycaster.intersectObject(writingNook.draftCardHit, false).length > 0
      basketHovered = hitBasket
      canvas.style.cursor = hitInteractive ? 'pointer' : state.freeOrbit ? 'grab' : 'default'
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!isDragging) return
    isDragging = false
    const state = readState()
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y)
    if (!state.freeOrbit) {
      targetYaw = 0
      targetPitch = 0
    }
    if (moved > 8 || state.dialogOpen) return

    setPointerNdc(e.clientX, e.clientY)
    raycaster.setFromCamera(ndc, camera)

    // 1. Keepsake card flip
    if (raycaster.intersectObject(keepsakeEasel.cardHit, true).length > 0 && state.activeChapter === 5) {
      state.onToggleCardSide()
      return
    }
    // 2. App Phone screen open lightbox
    if (raycaster.intersectObject(memoryGallery.phoneScreenMesh, false).length > 0) {
      const screen = memoryGallery.phoneGroup.userData.screen as Screen | undefined
      if (screen) state.onOpenScreen(screen)
      return
    }
    // 3. Memory envelopes rotate carousel
    for (const hit of memoryGallery.cardHits) {
      if (raycaster.intersectObject(hit, false).length > 0) {
        const idx = hit.userData.memoryIndex as number
        state.onMemorySelect(idx)
        return
      }
    }
    // 4. Writing desk floating draft card focuses composer
    if (raycaster.intersectObject(writingNook.draftCardHit, false).length > 0) {
      state.onFocusDraft()
      return
    }
    // 5. Hero woven gratitude basket!
    if (raycaster.intersectObject(basket.hitGroup, true).length > 0) {
      const nightChapter = state.activeChapter === 4
      basketBounce = 1.0
      if (nightChapter) {
        nightLanterns.launchSkyLantern(0, 1.15, 0)
        emitBurst(0, 1.25, 0, 16, '#ffd275')
        courtyard.triggerRipple(0, 0)
      } else {
        launchStarIntoBasket(false)
      }
      state.onBasketTap(nightChapter)
      return
    }
    // 6. Plush baby lamb joyful hop!
    if (raycaster.intersectObject(lambHolder, true).length > 0) {
      lambBounce = 1.0
      emitBurst(1.26, 1.12, 0.58, 10, '#ffe39d')
      state.onLambTap()
    }
  }

  function onWheel(e: WheelEvent) {
    if (!readState().freeOrbit) return
    e.preventDefault()
    targetZoom = clamp(targetZoom + e.deltaY * 0.005, -2.5, 4.5)
  }

  function onContextLost(e: Event) {
    e.preventDefault()
    lost = true
  }

  function onContextRestored() {
    lost = false
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas.parentElement || root)
  canvas.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  // Sync first paint state immediately
  const initialState = readState()
  previousDropStar = initialState.dropStarTick
  previousDropNote = initialState.dropNoteTick
  previousMist = initialState.mistTick
  previousLantern = initialState.lanternTick

  function animate(now: number) {
    if (disposed) return
    frameId = requestAnimationFrame(animate)
    const state = readState()
    if (lost || document.hidden || state.dialogOpen) return

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001))
    lastNow = now
    const still = state.paused || reduceMotionQuery.matches

    if (!still) elapsed += dt

    // Detect action triggers from UI buttons
    if (state.dropStarTick !== previousDropStar) {
      previousDropStar = state.dropStarTick
      basketBounce = 1.0
      launchStarIntoBasket(false)
    }
    if (state.dropNoteTick !== previousDropNote) {
      previousDropNote = state.dropNoteTick
      basketBounce = 1.0
      launchStarIntoBasket(true)
    }
    if (state.mistTick !== previousMist) {
      previousMist = state.mistTick
      mistAnimAge = 0
      emitBurst(4.45, 2.25, 1.35, 18, '#a6ede4')
      courtyard.triggerRipple(4.45, 1.35)
    }
    if (state.lanternTick !== previousLantern) {
      previousLantern = state.lanternTick
      basketBounce = 0.85
      nightLanterns.launchSkyLantern(0, 1.18, 0)
      emitBurst(0, 1.28, 0, 18, '#ffd275')
      courtyard.triggerRipple(0, 0)
    }

    // Sync live data textures only when values change
    if (state.starCount !== previousStars) {
      previousStars = state.starCount
      basket.updateStarCount(state.starCount)
    }
    const baseAtmo = MOOD_ATMOSPHERES[state.moodIndex] || MOOD_ATMOSPHERES[0]
    const isPrayerChapter = state.activeChapter === 4
    const targetAtmo =
      state.lightingOverride === LIGHTING_OVERRIDE.NIGHT
        ? NIGHT_PRAYER_ATMOSPHERE
        : state.lightingOverride === LIGHTING_OVERRIDE.DAY
          ? MOOD_ATMOSPHERES[0]
          : isPrayerChapter
            ? NIGHT_PRAYER_ATMOSPHERE
            : baseAtmo

    const draftKey = `${state.draftText}|${state.moodLabel}|${baseAtmo.accentHex}`
    if (draftKey !== previousDraftKey) {
      previousDraftKey = draftKey
      writingNook.updateDraftCard(state.draftText, state.moodLabel, baseAtmo.accentHex)
    }
    if (state.gardenSpecies !== previousSpecies) {
      previousSpecies = state.gardenSpecies
      botanicalTerrace.updateSpecies(state.gardenSpecies)
    }
    if (state.memoryIndex !== previousMemoryIndex) {
      previousMemoryIndex = state.memoryIndex
      const screensByIdx: readonly Screen[] = ['memory', 'past', 'journey', 'memory', 'past', 'journey']
      memoryGallery.setActiveScreen(screensByIdx[state.memoryIndex % screensByIdx.length])
    }
    const keepsakeKey = `${state.keepsakeText}|${state.moodLabel}|${state.starCount}|${state.keepsakeSeal}|${state.keepsakePalette}`
    if (keepsakeKey !== previousKeepsakeKey) {
      previousKeepsakeKey = keepsakeKey
      paintKeepsakeFront(frontCanvas, {
        message: state.keepsakeText,
        moodLabel: state.moodLabel,
        dateLabel: '30 tháng 12, 2026',
        starCount: state.starCount,
        seal: state.keepsakeSeal,
        palette: state.keepsakePalette
      })
      paintKeepsakeBack(backCanvas, state.keepsakePalette)
      frontTex.needsUpdate = true
      backTex.needsUpdate = true
    }

    // Smooth atmospheric color interpolation
    const atmoRate = 3.2
    skyUniforms.uZenith.value.lerp(colTmp.set(targetAtmo.skyZenith), 1 - Math.exp(-atmoRate * dt))
    skyUniforms.uMid.value.lerp(colTmp.set(targetAtmo.skyMid), 1 - Math.exp(-atmoRate * dt))
    skyUniforms.uHorizon.value.lerp(colTmp.set(targetAtmo.skyHorizon), 1 - Math.exp(-atmoRate * dt))
    fog.color.lerp(colTmp.set(targetAtmo.fogColor), 1 - Math.exp(-atmoRate * dt))
    fog.density = damp(fog.density, targetAtmo.fogDensity, atmoRate, dt)
    keyLight.color.lerp(colTmp.set(targetAtmo.keyColor), 1 - Math.exp(-atmoRate * dt))
    keyLight.intensity = damp(keyLight.intensity, targetAtmo.keyIntensity, atmoRate, dt)
    keyLight.position.x = damp(keyLight.position.x, targetAtmo.keyPos[0], atmoRate, dt)
    keyLight.position.y = damp(keyLight.position.y, targetAtmo.keyPos[1], atmoRate, dt)
    keyLight.position.z = damp(keyLight.position.z, targetAtmo.keyPos[2], atmoRate, dt)
    rimLight.color.lerp(colTmp.set(targetAtmo.rimColor), 1 - Math.exp(-atmoRate * dt))
    rimLight.intensity = damp(rimLight.intensity, targetAtmo.rimIntensity, atmoRate, dt)
    hemiLight.color.lerp(colTmp.set(targetAtmo.hemiSky), 1 - Math.exp(-atmoRate * dt))
    hemiLight.groundColor.lerp(colTmp.set(targetAtmo.hemiGround), 1 - Math.exp(-atmoRate * dt))
    hemiLight.intensity = damp(hemiLight.intensity, targetAtmo.hemiIntensity, atmoRate, dt)
    renderer.toneMappingExposure = damp(renderer.toneMappingExposure, targetAtmo.exposure, atmoRate, dt)
    if (bloomPass) {
      bloomPass.strength = damp(bloomPass.strength, targetAtmo.bloomStrength, atmoRate, dt)
    }

    courtyard.waterUniforms.uShallow.value.lerp(colTmp.set(targetAtmo.waterShallow), 1 - Math.exp(-atmoRate * dt))
    courtyard.waterUniforms.uDeep.value.lerp(colTmp.set(targetAtmo.waterDeep), 1 - Math.exp(-atmoRate * dt))
    courtyard.waterUniforms.uSun.value.lerp(colTmp.set(targetAtmo.waterSun), 1 - Math.exp(-atmoRate * dt))
    const groundTarget = targetAtmo.starOpacity > 0.4 ? '#081226' : targetAtmo.id === 'amber' ? '#b09172' : '#c7beb0'
    courtyard.outerGroundMat.color.lerp(colTmp.set(groundTarget), 1 - Math.exp(-atmoRate * dt))
    scene.environmentIntensity = damp(scene.environmentIntensity, targetAtmo.starOpacity > 0.4 ? 0.2 : 0.36, atmoRate, dt)

    starFieldMat.uniforms.uTime.value = elapsed
    starFieldMat.uniforms.uOpacity.value = damp(starFieldMat.uniforms.uOpacity.value, targetAtmo.starOpacity, 2.8, dt)
    conservatory.fairyBulbMat.emissiveIntensity = damp(
      conservatory.fairyBulbMat.emissiveIntensity,
      0.28 + targetAtmo.lanternGlow * 1.45,
      2.8,
      dt
    )
    conservatory.godRayMats.forEach((m) => {
      m.uniforms.uColor.value.lerp(colTmp.set(targetAtmo.godRayColor), 1 - Math.exp(-atmoRate * dt))
      m.uniforms.uOpacity.value = damp(m.uniforms.uOpacity.value, targetAtmo.godRayOpacity, 2.8, dt)
    })

    // Animate water & hanging ivy breeze
    courtyard.updateRipples(dt, elapsed)
    conservatory.ivyPivots.forEach((p, idx) => {
      p.rotation.z = sin(elapsed * 0.85 + idx * 1.4) * 0.025
    })

    // Animate hero basket hover, bounce, breathing, medallion swing & star halo
    basketBounce = Math.max(0, basketBounce - dt * 2.2)
    const squash = Math.sin(basketBounce * PI) * 0.085
    const hoverLift = basketHovered ? 0.05 : 0
    basket.bodyPivot.position.y = damp(basket.bodyPivot.position.y, hoverLift + Math.sin(basketBounce * PI) * 0.08, 10, dt)
    basket.bodyPivot.scale.set(1 + squash * 0.55, 1 - squash * 0.55, 1 + squash * 0.55)
    basket.tagPivot.rotation.z =
      sin(elapsed * 1.65) * 0.055 + (basketHovered ? 0.14 * sin(elapsed * 4.2) : 0) + squash * 1.8
    const haloMat = basket.rimHalo.material as T.MeshBasicMaterial
    haloMat.opacity = damp(haloMat.opacity, basketHovered ? 0.68 : basketBounce > 0.05 ? 0.55 : isPrayerChapter ? 0.34 : 0.1, 8, dt)
    basket.innerGlow.intensity = damp(
      basket.innerGlow.intensity,
      0.5 + targetAtmo.lanternGlow * 1.65 + (basketHovered ? 0.75 : 0) + squash * 2.2,
      6,
      dt
    )

    // Animate plush baby lamb breathing, looking at cursor & happy bounce
    lambBounce = Math.max(0, lambBounce - dt * 2.0)
    const lambHopY = Math.sin(lambBounce * PI) * 0.24
    lambHolder.position.y = 0.37 + 1.255 * lambScale + lambHopY
    poseLamb(elapsed, state.moodIndex, Math.min(1, dt * 7), smoothLookX * 1.4, smoothLookY * 1.4, lambBounce)

    // Animate writing nook soft rising tea steam puffs
    writingNook.steamRibbons.forEach((s, idx) => {
      const cycle = (elapsed * 0.24 + idx * 0.33) % 1
      s.position.y = 1.04 + cycle * 0.36
      s.position.x = 0.6 + sin(elapsed * 1.4 + idx * 2.1) * 0.032
      s.scale.setScalar(0.75 + cycle * 0.85)
      s.lookAt(camera.position)
    })

    // Animate memory gallery carousel rotation
    const targetCarAngle = -(state.memoryIndex * TAU) / 6
    carouselAngle = damp(carouselAngle, targetCarAngle, 5.2, dt)
    memoryGallery.carousel.rotation.y = carouselAngle

    // Animate botanical 3-tier fountain & watering can mist tilt
    mistAnimAge += dt
    const mistActive = mistAnimAge < 1.8
    const bloomTarget = mistActive ? 1.18 : 1.0
    botanicalTerrace.updateGrowth(damp(1, bloomTarget, 4.5, dt), elapsed)
    const canTilt = mistActive ? -0.45 * Math.sin(Math.min(1, mistAnimAge / 1.8) * PI) : 0
    botanicalTerrace.waterCanPivot.rotation.z = damp(botanicalTerrace.waterCanPivot.rotation.z, canTilt, 7, dt)
    botanicalTerrace.waterCanPivot.position.y = damp(botanicalTerrace.waterCanPivot.position.y, mistActive ? 2.18 : 0.6, 5, dt)

    // Animate night lanterns & rising silk sky lanterns
    const nightLevel = clamp(targetAtmo.starOpacity, 0, 1)
    nightLanterns.update(dt, elapsed, state.prayerStep, nightLevel)

    // Animate floating keepsake card & smooth flip
    const targetFlip = state.keepsakeSide === CARD_SIDE.BACK ? PI : 0
    cardFlipAngle = damp(cardFlipAngle, targetFlip, 5.8, dt)
    keepsakeEasel.cardPivot.rotation.y = cardFlipAngle + smoothLookX * 0.32
    keepsakeEasel.cardPivot.rotation.x = -0.06 + smoothLookY * 0.18
    keepsakeEasel.cardPivot.position.y = 1.56 + sin(elapsed * 1.25) * 0.032

    // Update flying golden stars arcing into the basket
    flyingStars.forEach((fs) => {
      if (!fs.active) return
      fs.t += dt * 1.15
      if (fs.t >= 1) {
        fs.active = false
        fs.group.visible = false
        emitBurst(0, 1.08, 0, 14, '#ffda78')
        courtyard.triggerRipple(0, 0)
        basketBounce = 0.85
        return
      }
      const u = 1 - fs.t
      fs.group.position.set(
        u * u * fs.start.x + 2 * u * fs.t * fs.ctrl.x + fs.t * fs.t * fs.end.x,
        u * u * fs.start.y + 2 * u * fs.t * fs.ctrl.y + fs.t * fs.t * fs.end.y,
        u * u * fs.start.z + 2 * u * fs.t * fs.ctrl.z + fs.t * fs.t * fs.end.z
      )
      fs.group.rotation.y = fs.t * TAU * 1.8
      fs.group.rotation.z = sin(fs.t * PI) * 0.5
      fs.group.scale.setScalar(1.0 - fs.t * 0.35)
    })

    // Update burst spark particles
    sparks.forEach((s) => {
      if (s.life >= s.maxLife) {
        s.sprite.visible = false
        return
      }
      s.life += dt
      s.vel.y -= 3.2 * dt
      s.sprite.position.addScaledVector(s.vel, dt)
      const ratio = 1 - s.life / s.maxLife
      s.sprite.material.opacity = ratio * 0.92
      s.sprite.scale.setScalar(0.14 + ratio * 0.24)
    })

    // Update ambient golden motes & botanical petals
    const mp = moteGeo.getAttribute('position') as T.BufferAttribute
    for (let i = 0; i < moteCount; i++) {
      const bx = moteBase[i * 3]
      const by = moteBase[i * 3 + 1]
      const bz = moteBase[i * 3 + 2]
      mp.setXYZ(i, bx + sin(elapsed * 0.35 + i) * 0.22, by + sin(elapsed * 0.45 + i * 0.7) * 0.28, bz + cos(elapsed * 0.3 + i) * 0.22)
    }
    mp.needsUpdate = true
    moteMat.opacity = damp(moteMat.opacity, 0.35 + targetAtmo.lanternGlow * 0.38, 3, dt)

    petalSprites.forEach((p) => {
      p.y -= p.speed * dt
      if (p.y < 0.15) p.y = 5.4
      p.sprite.position.set(p.x + sin(elapsed * 0.7 + p.phase) * 0.55, p.y, p.z + cos(elapsed * 0.6 + p.phase) * 0.45)
      p.sprite.material.opacity = damp(p.sprite.material.opacity, isPrayerChapter ? 0.12 : 0.68, 2.5, dt)
    })

    // Camera rail glide OR full Free Orbit 360°
    smoothLookX = damp(smoothLookX, pointerX, 6, dt)
    smoothLookY = damp(smoothLookY, pointerY, 6, dt)
    orbitYaw = damp(orbitYaw, targetYaw, 6, dt)
    orbitPitch = damp(orbitPitch, targetPitch, 6, dt)
    orbitZoom = damp(orbitZoom, targetZoom, 6, dt)

    if (state.freeOrbit) {
      const radius = clamp(6.2 + orbitZoom * 0.55, 4.4, 7.1)
      const desiredPos = new T.Vector3(
        sin(orbitYaw) * cos(orbitPitch) * radius,
        Math.max(1.25, 2.95 + sin(orbitPitch) * radius * 0.62),
        cos(orbitYaw) * cos(orbitPitch) * radius
      )
      camPos.lerp(desiredPos, 1 - Math.exp(-5 * dt))
      camLook.lerp(new T.Vector3(0, 1.0, 0), 1 - Math.exp(-5 * dt))
    } else {
      const shots = isMobile ? MOBILE_SHOTS : DESKTOP_SHOTS
      const maxIdx = shots.length - 1
      const p = clamp(state.scrollProgress * maxIdx, 0, maxIdx)
      const i0 = Math.floor(p)
      const i1 = Math.min(maxIdx, i0 + 1)
      const localT = p - i0
      const smoothT = localT * localT * (3 - 2 * localT)

      const desiredPos = tempVec.copy(shots[i0].pos).lerp(shots[i1].pos, smoothT)
      desiredPos.x += smoothLookX * 0.52 + orbitYaw * 1.45
      desiredPos.y += -smoothLookY * 0.28 + orbitPitch * 0.85
      const desiredLook = shots[i0].look.clone().lerp(shots[i1].look, smoothT)

      camPos.lerp(desiredPos, 1 - Math.exp(-5.4 * dt))
      camLook.lerp(desiredLook, 1 - Math.exp(-5.4 * dt))
    }

    camera.position.copy(camPos)
    camera.lookAt(camLook)

    // Render frame through bloom composer (or clean direct fallback)
    if (composer) composer.render()
    else renderer.render(scene, camera)

    // Project 3D basket mouth to 2D viewport coordinates (~20Hz) for crisp interactive badge
    if (now - lastAnchorReport > 48) {
      lastAnchorReport = now
      tempVec.set(0, 2.52, 0).project(camera)
      const inView =
        tempVec.z > -1 &&
        tempVec.z < 1 &&
        (state.activeChapter === 0 || state.activeChapter === 4) &&
        !state.freeOrbit &&
        !state.dialogOpen
      const sx = (tempVec.x * 0.5 + 0.5) * width
      const sy = (-tempVec.y * 0.5 + 0.5) * height
      state.onBasketAnchor({
        x: clamp(sx, 86, width - 86),
        y: clamp(sy, isMobile ? 112 : 108, height - 110),
        visible: inView,
        hovered: basketHovered
      })
    }
  }

  root.dataset.stage = STAGE_STATUS.LIVE
  frameId = requestAnimationFrame(animate)

  // Expose tiny chapter identifier cleanly for accessibility diagnostics
  root.dataset.chapterId = CHAPTER_ID.BASKET

  return () => {
    disposed = true
    cancelAnimationFrame(frameId)
    resizeObserver.disconnect()
    canvas.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('wheel', onWheel)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('webglcontextrestored', onContextRestored)

    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
    travertineMaps.dispose()
    rattanMaps.dispose()
    oakMaps.dispose()
    linenMaps.dispose()
    celadonTex.dispose()
    glowTex.dispose()
    petalTex.dispose()
    lambFibers.dispose()
    frontTex.dispose()
    backTex.dispose()
    writingNook.dispose()
    memoryGallery.dispose()
    envTarget.dispose()
    composer?.dispose()
    renderer.dispose()
  }
}
