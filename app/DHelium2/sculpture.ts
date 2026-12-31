import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  GARDEN_SPECIES,
  MEMORY_ENTRIES,
  MOOD_COLORS,
  RIBBON_PALETTE_MAP,
  RIBBON_THEME,
  type GardenSpecies,
  type RibbonTheme
} from '@landingpage/app/DHelium2/constants'
import {
  createBrushedBrassRoughness,
  createCompassDialTexture,
  createLightTravertineTexture,
  createMarblePBR,
  createMoonTexture,
  createRattanTexture,
  paintGinghamCanvas,
  paintKeepsakeBack,
  paintKeepsakeFront,
  paintMemoryMonolith
} from '@landingpage/app/DHelium2/textures'
import { starGeometry } from '@landingpage/app/sky'

const { PI, sin, cos } = Math
const tau = PI * 2
const clamp = T.MathUtils.clamp

export interface HitTarget {
  readonly kind: 'dome' | 'prism' | 'memory' | 'terrace' | 'lantern' | 'keepsake' | 'lake'
  readonly index?: number
}

function createCurvedPetalGeo(length: number, width: number, arch: number, cup: number) {
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(width * 0.72, length * 0.24, width * 0.62, length * 0.76, 0, length)
  shape.bezierCurveTo(-width * 0.62, length * 0.76, -width * 0.72, length * 0.24, 0, 0)
  const geo = new T.ShapeGeometry(shape, 7)
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const t = y / length
    pos.setZ(i, sin(t * PI) * arch - x * x * cup)
  }
  geo.computeVertexNormals()
  return geo
}

function createLathePotGeo(scale = 1) {
  return new T.LatheGeometry(
    [
      new T.Vector2(0.01, 0),
      new T.Vector2(0.2 * scale, 0),
      new T.Vector2(0.26 * scale, 0.08 * scale),
      new T.Vector2(0.35 * scale, 0.29 * scale),
      new T.Vector2(0.33 * scale, 0.44 * scale),
      new T.Vector2(0.27 * scale, 0.51 * scale),
      new T.Vector2(0.34 * scale, 0.57 * scale),
      new T.Vector2(0.32 * scale, 0.62 * scale),
      new T.Vector2(0.24 * scale, 0.62 * scale)
    ],
    28
  )
}

function createArchRibGeo(radiusBase: number, radiusTop: number, height: number, tubeRadius: number) {
  const pts: T.Vector3[] = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const r = radiusBase * cos(t * PI * 0.46) + radiusTop * sin(t * PI * 0.46)
    const y = height * Math.pow(sin(t * PI * 0.5), 0.92)
    pts.push(new T.Vector3(r, y, 0))
  }
  const curve = new T.CatmullRomCurve3(pts)
  return new T.TubeGeometry(curve, 32, tubeRadius, 10, false)
}

export const WORLD_ANCHORS = {
  ORRERY: new T.Vector3(0, 1.35, 0),
  PRISM: new T.Vector3(-6.4, 0.85, 4.2),
  GALLERY: new T.Vector3(8.6, 1.45, -1.6),
  TERRARIUM: new T.Vector3(0.4, 1.35, -9.8),
  HORIZON: new T.Vector3(-7.6, 0.6, -11.4),
  MOON: new T.Vector3(-10.5, 4.8, -26.5),
  ATELIER: new T.Vector3(7.4, 0.95, 7.2)
} as const

export function buildCelestialSculpture(
  scene: T.Scene,
  glowTex: T.Texture,
  onRipple: (x: number, z: number, strength?: number) => void
) {
  const disposables: (T.BufferGeometry | T.Material | T.Texture)[] = []
  const hitObjects: T.Object3D[] = []

  const trackG = <G extends T.BufferGeometry>(g: G): G => (disposables.push(g), g)
  const trackM = <M extends T.Material>(m: M): M => (disposables.push(m), m)
  const trackT = <X extends T.Texture>(t: X): X => (disposables.push(t), t)

  const tagHit = (obj: T.Object3D, hit: HitTarget) => {
    obj.userData.hit = hit
    hitObjects.push(obj)
  }

  // ── Shared High-Craft PBR Textures & Materials ──
  const marblePBR = createMarblePBR()
  trackT(marblePBR.map)
  trackT(marblePBR.bumpMap)
  const travertineTex = trackT(createLightTravertineTexture())
  const brassRoughTex = trackT(createBrushedBrassRoughness())
  const compassTex = trackT(createCompassDialTexture())
  const rattanPBR = createRattanTexture()
  trackT(rattanPBR.map)
  trackT(rattanPBR.bumpMap)
  const ginghamCanvas = document.createElement('canvas')
  paintGinghamCanvas(ginghamCanvas, RIBBON_THEME.HONEY)
  const ginghamTex = trackT(new T.CanvasTexture(ginghamCanvas))
  ginghamTex.wrapS = ginghamTex.wrapT = T.RepeatWrapping
  ginghamTex.colorSpace = T.SRGBColorSpace
  const moonTex = trackT(createMoonTexture())

  const obsidianMarbleMat = trackM(
    new T.MeshStandardMaterial({
      map: marblePBR.map,
      bumpMap: marblePBR.bumpMap,
      bumpScale: 0.025,
      roughness: 0.28,
      metalness: 0.14
    })
  )
  const travertineMat = trackM(
    new T.MeshStandardMaterial({
      map: travertineTex,
      roughness: 0.62,
      metalness: 0.04
    })
  )
  const brassMat = trackM(
    new T.MeshStandardMaterial({
      color: '#ebb864',
      roughness: 0.24,
      roughnessMap: brassRoughTex,
      metalness: 0.88
    })
  )
  const brassWarmGlowMat = trackM(
    new T.MeshStandardMaterial({
      color: '#ffd985',
      emissive: '#f5a623',
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.38
    })
  )
  const walnutMat = trackM(
    new T.MeshStandardMaterial({
      color: '#462a1a',
      roughness: 0.56,
      metalness: 0.06
    })
  )
  const velvetMat = trackM(
    new T.MeshPhysicalMaterial({
      color: '#1b2848',
      roughness: 0.88,
      sheen: 0.85,
      sheenRoughness: 0.6,
      sheenColor: new T.Color('#7ca0e0')
    })
  )
  const woolMat = trackM(
    new T.MeshPhysicalMaterial({
      color: '#fff6e7',
      roughness: 0.82,
      sheen: 1.0,
      sheenRoughness: 0.68,
      sheenColor: new T.Color('#ffe2b0')
    })
  )
  const glassDomeMat = trackM(
    new T.MeshPhysicalMaterial({
      color: '#d9ecff',
      transparent: true,
      opacity: 0.14,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.95,
      depthWrite: false,
      side: T.DoubleSide
    })
  )
  const starGeoShared = trackG(starGeometry())
  const starEmissiveMat = trackM(
    new T.MeshStandardMaterial({
      color: '#ffd878',
      emissive: '#f59e24',
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.55
    })
  )
  const leafBladeGeo = trackG(createCurvedPetalGeo(0.28, 0.15, 0.05, 0.8))
  const sunPetalGeo = trackG(createCurvedPetalGeo(0.26, 0.11, 0.05, 0.7))
  const daisyPetalGeo = trackG(createCurvedPetalGeo(0.23, 0.088, 0.04, 0.5))
  const tulipPetalGeo = trackG(createCurvedPetalGeo(0.3, 0.18, 0.08, 2.0))
  const potGeo = trackG(createLathePotGeo(1))
  const dropletGeo = trackG(new T.OctahedronGeometry(0.055, 1))
  const sphereMed = trackG(new T.SphereGeometry(1, 20, 14))
  const sphereSmall = trackG(new T.SphereGeometry(1, 12, 10))

  // Helper: restrained optical glow halo sprite (pinpoint accents, zero fog washout!)
  const addHalo = (parent: T.Object3D, x: number, y: number, z: number, scale: number, color: string, opacity = 0.24) => {
    const mat = trackM(
      new T.SpriteMaterial({
        map: glowTex,
        color,
        transparent: true,
        opacity: Math.min(opacity, 0.3),
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    const sp = new T.Sprite(mat)
    sp.position.set(x, y, z)
    sp.scale.setScalar(scale)
    parent.add(sp)
    return { sprite: sp, mat }
  }

  // ══════════════════════════════════════════════════════════════════
  // ACT 0: GRAND CELESTIAL ORRERY & SANCTUARY DOME at (0, 0, 0)
  // ══════════════════════════════════════════════════════════════════
  const orreryGroup = new T.Group()
  scene.add(orreryGroup)

  // Multi-tiered carved obsidian marble plinth emerging from the mirror lake
  const lowerStep = new T.Mesh(trackG(new T.CylinderGeometry(4.85, 5.25, 0.84, 48)), obsidianMarbleMat)
  lowerStep.position.y = -1.94
  lowerStep.receiveShadow = lowerStep.castShadow = true
  orreryGroup.add(lowerStep)

  // Underwater warm amber light rim beneath plinth
  const waterRim = new T.Mesh(
    trackG(new T.TorusGeometry(5.15, 0.075, 12, 64)),
    trackM(
      new T.MeshBasicMaterial({
        color: '#ffb94d',
        transparent: true,
        opacity: 0.82
      })
    )
  )
  waterRim.rotation.x = PI / 2
  waterRim.position.y = -2.28
  orreryGroup.add(waterRim)

  const midStep = new T.Mesh(trackG(new T.CylinderGeometry(4.12, 4.32, 0.56, 48)), obsidianMarbleMat)
  midStep.position.y = -1.28
  midStep.receiveShadow = midStep.castShadow = true
  orreryGroup.add(midStep)

  const brassStepRim = new T.Mesh(trackG(new T.TorusGeometry(4.14, 0.055, 12, 64)), brassMat)
  brassStepRim.rotation.x = PI / 2
  brassStepRim.position.y = -1.01
  orreryGroup.add(brassStepRim)

  // Engraved Astronomical Compass Dial inlaid flush onto main platform
  const dialMat = trackM(
    new T.MeshStandardMaterial({
      map: compassTex,
      roughness: 0.34,
      metalness: 0.42
    })
  )
  const dialDisk = new T.Mesh(trackG(new T.CircleGeometry(3.98, 64)), dialMat)
  dialDisk.rotation.x = -PI / 2
  dialDisk.position.y = -0.992
  dialDisk.receiveShadow = true
  orreryGroup.add(dialDisk)

  // Inner raised sanctuary altar pad
  const altarPad = new T.Mesh(trackG(new T.CylinderGeometry(1.96, 2.22, 0.32, 40)), travertineMat)
  altarPad.position.y = -0.86
  altarPad.receiveShadow = altarPad.castShadow = true
  orreryGroup.add(altarPad)

  const altarBrass = new T.Mesh(trackG(new T.TorusGeometry(1.98, 0.042, 12, 48)), brassMat)
  altarBrass.rotation.x = PI / 2
  altarBrass.position.y = -0.71
  orreryGroup.add(altarBrass)

  // 8 Curved Brass Cathedral Ribs rising gracefully to open Oculus Ring (ZERO crossbars!)
  const ribGeo = trackG(createArchRibGeo(3.45, 0.88, 5.55, 0.068))
  const fineRibGeo = trackG(createArchRibGeo(3.45, 0.88, 5.55, 0.025))
  const plinthCapGeo = trackG(new T.CylinderGeometry(0.18, 0.24, 0.44, 16))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau
    const ribWrap = new T.Group()
    ribWrap.position.y = -0.98
    ribWrap.rotation.y = a

    const rib = new T.Mesh(ribGeo, brassMat)
    rib.castShadow = true
    ribWrap.add(rib)

    const innerAccent = new T.Mesh(fineRibGeo, brassWarmGlowMat)
    innerAccent.scale.set(0.955, 0.99, 0.955)
    ribWrap.add(innerAccent)

    // Base pedestal & warm pearl lantern finial on every pier
    const foot = new T.Mesh(plinthCapGeo, obsidianMarbleMat)
    foot.position.set(3.45, 0.2, 0)
    foot.castShadow = true
    ribWrap.add(foot)

    const orb = new T.Mesh(sphereSmall, brassWarmGlowMat)
    orb.scale.setScalar(0.09)
    orb.position.set(3.45, 0.56, 0)
    ribWrap.add(orb)

    orreryGroup.add(ribWrap)
  }

  // Open Oculus Crown Ring + Finial Stars
  const oculusRing = new T.Mesh(trackG(new T.TorusGeometry(0.9, 0.088, 16, 48)), brassMat)
  oculusRing.rotation.x = PI / 2
  oculusRing.position.y = 4.58
  oculusRing.castShadow = true
  orreryGroup.add(oculusRing)

  const oculusGlow = new T.Mesh(trackG(new T.TorusGeometry(0.84, 0.032, 10, 48)), brassWarmGlowMat)
  oculusGlow.rotation.x = PI / 2
  oculusGlow.position.y = 4.56
  orreryGroup.add(oculusGlow)

  // Translucent Physical Glass Canopy Dome (subtle luxury sheen, completely see-through!)
  const canopyPoints: T.Vector2[] = []
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    const r = 3.4 * cos(t * PI * 0.455) + 0.88 * sin(t * PI * 0.455)
    const y = -0.92 + 5.5 * Math.pow(sin(t * PI * 0.5), 0.92)
    canopyPoints.push(new T.Vector2(r, y))
  }
  const glassCanopy = new T.Mesh(trackG(new T.LatheGeometry(canopyPoints, 48)), glassDomeMat)
  tagHit(glassCanopy, { kind: 'dome' })
  orreryGroup.add(glassCanopy)

  // Interior Warm Sanctuary Fill Light (illuminates tree, sheep, basket & marble floor cleanly!)
  const domeCoreLight = new T.PointLight('#ffca74', 5.8, 12, 1.65)
  domeCoreLight.position.set(0, 2.35, 0.35)
  orreryGroup.add(domeCoreLight)
  addHalo(orreryGroup, 0, 2.05, 0, 3.8, '#ffd078', 0.1)

  // ── 3 Giant Counter-Rotating Beveled Astrolabe / Armillary Rings ──
  const astrolabeCenter = new T.Group()
  astrolabeCenter.position.set(0, 1.85, 0)
  orreryGroup.add(astrolabeCenter)

  const buildAstroRing = (radius: number, thickness: number, pearlCount: number) => {
    const rg = new T.Group()
    const mainTorus = new T.Mesh(trackG(new T.TorusGeometry(radius, thickness, 14, 96)), brassMat)
    mainTorus.castShadow = true
    rg.add(mainTorus)
    const innerFilament = new T.Mesh(
      trackG(new T.TorusGeometry(radius - thickness * 1.45, thickness * 0.28, 8, 96)),
      brassWarmGlowMat
    )
    rg.add(innerFilament)

    const notchGeo = trackG(new T.BoxGeometry(thickness * 1.8, thickness * 3.1, thickness * 1.2))
    const gemMat = trackM(
      new T.MeshStandardMaterial({
        color: '#fff6da',
        emissive: '#ffbc52',
        emissiveIntensity: 1.4,
        roughness: 0.1
      })
    )
    for (let i = 0; i < pearlCount; i++) {
      const a = (i / pearlCount) * tau
      const isGem = i % 3 === 0
      const item = isGem ? new T.Mesh(sphereSmall, gemMat) : new T.Mesh(notchGeo, brassMat)
      if (isGem) item.scale.setScalar(thickness * 1.35)
      item.position.set(cos(a) * radius, sin(a) * radius, 0)
      item.rotation.z = a
      rg.add(item)
    }
    return rg
  }

  const ringOuter = buildAstroRing(4.68, 0.068, 18)
  ringOuter.rotation.set(0.38, 0.15, 0.22)
  astrolabeCenter.add(ringOuter)

  const ringMid = buildAstroRing(4.18, 0.052, 12)
  ringMid.rotation.set(-0.56, 0.65, -0.18)
  astrolabeCenter.add(ringMid)

  const ringInner = buildAstroRing(3.74, 0.032, 9)
  ringInner.rotation.set(1.12, -0.25, 0.3)
  astrolabeCenter.add(ringInner)

  // ── Sculpted Golden Gratitude Star-Tree inside the Dome ──
  const treeGroup = new T.Group()
  treeGroup.position.set(-0.1, -0.7, -0.35)
  orreryGroup.add(treeGroup)

  const trunkPts = [
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.18, 0.72, 0.08),
    new T.Vector3(-0.12, 1.52, -0.06),
    new T.Vector3(0.05, 2.38, 0.02),
    new T.Vector3(0.02, 2.95, 0.0)
  ]
  const trunkCurve = new T.CatmullRomCurve3(trunkPts)
  const trunkMesh = new T.Mesh(trackG(new T.TubeGeometry(trunkCurve, 28, 0.16, 12, false)), walnutMat)
  trunkMesh.castShadow = true
  treeGroup.add(trunkMesh)

  // Sculpted graceful flaring branches & golden-bronze roots
  const branchConfigs = [
    [new T.Vector3(0.02, 1.65, 0), new T.Vector3(-0.78, 2.15, 0.32), new T.Vector3(-1.35, 2.52, 0.42)],
    [new T.Vector3(0.0, 1.85, 0), new T.Vector3(0.84, 2.28, 0.25), new T.Vector3(1.42, 2.66, 0.18)],
    [new T.Vector3(-0.04, 2.15, -0.04), new T.Vector3(-0.48, 2.68, -0.68), new T.Vector3(-0.92, 3.04, -0.95)],
    [new T.Vector3(0.04, 2.25, -0.02), new T.Vector3(0.62, 2.75, -0.58), new T.Vector3(1.04, 3.12, -0.82)],
    [new T.Vector3(0.02, 2.42, 0.02), new T.Vector3(0.18, 2.98, 0.56), new T.Vector3(0.32, 3.38, 0.85)],
    // Root tendrils
    [new T.Vector3(0.05, 0.26, 0.05), new T.Vector3(0.55, 0.08, 0.36), new T.Vector3(0.95, 0.0, 0.5)],
    [new T.Vector3(-0.05, 0.24, 0.04), new T.Vector3(-0.56, 0.06, 0.34), new T.Vector3(-0.92, 0.0, 0.44)]
  ]
  const branchTips: T.Vector3[] = [new T.Vector3(0.02, 3.15, 0.0)]
  branchConfigs.forEach((pts, idx) => {
    const bc = new T.CatmullRomCurve3(pts)
    const r = idx >= 5 ? 0.055 : 0.072
    const bm = new T.Mesh(trackG(new T.TubeGeometry(bc, 16, r, 8, false)), idx >= 5 ? brassMat : walnutMat)
    bm.castShadow = true
    treeGroup.add(bm)
    if (idx < 5) branchTips.push(pts[2])
  })

  // 240 Instanced Beveled Crystal & Gold Leaf Blades forming a lush radiant bonsai crown!
  const leafCount = 240
  const leafMat = trackM(
    new T.MeshStandardMaterial({
      color: '#ffdf8e',
      emissive: '#f5a623',
      emissiveIntensity: 0.42,
      roughness: 0.26,
      metalness: 0.58,
      side: T.DoubleSide
    })
  )
  const leafInst = new T.InstancedMesh(leafBladeGeo, leafMat, leafCount)
  const dummy = new T.Object3D()
  const leafColor = new T.Color()
  const leafPalette = ['#ffe79f', '#ffca59', '#fff4d6', '#f2aa36', '#c5e8c8']
  for (let i = 0; i < leafCount; i++) {
    const tip = branchTips[i % branchTips.length]
    const s1 = T.MathUtils.seededRandom(310 + i * 3)
    const s2 = T.MathUtils.seededRandom(310 + i * 3 + 1)
    const s3 = T.MathUtils.seededRandom(310 + i * 3 + 2)
    const ang = s1 * tau
    const rad = 0.14 + Math.pow(s2, 0.65) * 0.92
    const dy = (s3 - 0.38) * 0.62
    dummy.position.set(tip.x + cos(ang) * rad, tip.y + dy, tip.z + sin(ang) * rad)
    dummy.rotation.set(-0.55 + s2 * 0.95, ang, (s3 - 0.5) * 1.1)
    dummy.scale.setScalar(0.65 + s1 * 0.95)
    dummy.updateMatrix()
    leafInst.setMatrixAt(i, dummy.matrix)
    leafColor.set(leafPalette[i % leafPalette.length])
    leafInst.setColorAt(i, leafColor)
  }
  leafInst.instanceMatrix.needsUpdate = true
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true
  treeGroup.add(leafInst)

  // Hanging teardrop glowing star-lantern ornaments beneath branches
  const hangingOrnaments: { pivot: T.Group; phase: number }[] = []
  branchTips.slice(1).forEach((tip, i) => {
    const pivot = new T.Group()
    pivot.position.set(tip.x * 0.85, tip.y - 0.08, tip.z * 0.85)
    const cord = new T.Mesh(trackG(new T.CylinderGeometry(0.008, 0.008, 0.52, 6)), brassMat)
    cord.position.y = -0.26
    pivot.add(cord)
    const star = new T.Mesh(starGeoShared, starEmissiveMat)
    star.scale.setScalar(0.16)
    star.position.y = -0.56
    pivot.add(star)
    addHalo(pivot, 0, -0.56, 0, 0.72, '#ffd670', 0.45)
    treeGroup.add(pivot)
    hangingOrnaments.push({ pivot, phase: i * 1.25 })
  })

  // ── Woven Keepsake Basket on Velvet Cushion Plinth (front-right inside Sanctuary) ──
  const basketStand = new T.Group()
  basketStand.position.set(1.02, -0.7, 1.04)
  basketStand.rotation.y = -0.45
  orreryGroup.add(basketStand)

  const cushion = new T.Mesh(trackG(new T.CylinderGeometry(0.64, 0.72, 0.16, 28)), velvetMat)
  cushion.position.y = 0.08
  cushion.receiveShadow = cushion.castShadow = true
  basketStand.add(cushion)

  const cushionTrim = new T.Mesh(trackG(new T.TorusGeometry(0.66, 0.025, 10, 32)), brassMat)
  cushionTrim.rotation.x = PI / 2
  cushionTrim.position.y = 0.15
  basketStand.add(cushionTrim)

  const basketGroup = new T.Group()
  basketGroup.position.y = 0.48
  basketGroup.scale.setScalar(0.5)
  basketStand.add(basketGroup)

  const basketLathe = new T.Mesh(
    trackG(
      new T.LatheGeometry(
        [
          new T.Vector2(0.01, -0.55),
          new T.Vector2(0.68, -0.55),
          new T.Vector2(0.95, -0.15),
          new T.Vector2(1.12, 0.35),
          new T.Vector2(1.02, 0.39),
          new T.Vector2(0.84, -0.42),
          new T.Vector2(0.01, -0.42)
        ],
        40
      )
    ),
    trackM(
      new T.MeshStandardMaterial({
        map: rattanPBR.map,
        bumpMap: rattanPBR.bumpMap,
        bumpScale: 0.055,
        roughness: 0.68
      })
    )
  )
  basketLathe.castShadow = basketLathe.receiveShadow = true
  basketGroup.add(basketLathe)

  const basketHandlePts: T.Vector3[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const a = t * PI
    basketHandlePts.push(new T.Vector3(cos(a) * 1.06, 0.32 + sin(a) * 1.25, sin(a * 2) * 0.04))
  }
  const handleMesh = new T.Mesh(
    trackG(new T.TubeGeometry(new T.CatmullRomCurve3(basketHandlePts), 36, 0.075, 10, false)),
    trackM(new T.MeshStandardMaterial({ color: '#c47b35', roughness: 0.62 }))
  )
  handleMesh.castShadow = true
  basketGroup.add(handleMesh)

  const clothMat = trackM(
    new T.MeshPhysicalMaterial({
      map: ginghamTex,
      roughness: 0.85,
      sheen: 0.45,
      side: T.DoubleSide
    })
  )
  const clothDrape = new T.Mesh(
    trackG(new RoundedBoxGeometry(0.95, 0.72, 0.05, 2, 0.02)),
    clothMat
  )
  clothDrape.position.set(0.0, 0.14, 1.06)
  clothDrape.rotation.x = -0.22
  basketGroup.add(clothDrape)

  // Glowing golden cushion stars & tiny daisies overflowing from the basket
  const pileStarOffsets = [
    [-0.36, 0.34, 0.12, 0.24],
    [0.34, 0.36, -0.08, 0.25],
    [0.0, 0.48, 0.04, 0.34],
    [-0.14, 0.42, 0.38, 0.2],
    [0.24, 0.42, 0.32, 0.21]
  ]
  pileStarOffsets.forEach(([sx, sy, sz, ss], idx) => {
    const st = new T.Mesh(starGeoShared, starEmissiveMat)
    st.position.set(sx, sy, sz)
    st.scale.setScalar(ss)
    st.rotation.set(0.2 * idx, idx * 0.8, 0.12)
    basketGroup.add(st)
  })
  const daisyWhiteMat = trackM(new T.MeshStandardMaterial({ color: '#fffdf4', roughness: 0.6 }))
  const daisyCoreMat = trackM(new T.MeshStandardMaterial({ color: '#f5b02c', roughness: 0.5 }))
  for (let d = 0; d < 6; d++) {
    const da = (d / 6) * tau + 0.3
    const df = new T.Group()
    df.position.set(cos(da) * 0.68, 0.42, sin(da) * 0.64)
    for (let p = 0; p < 7; p++) {
      const pet = new T.Mesh(daisyPetalGeo, daisyWhiteMat)
      pet.scale.setScalar(0.55)
      pet.rotation.set(-PI / 2.2, 0, (p / 7) * tau)
      df.add(pet)
    }
    const core = new T.Mesh(sphereSmall, daisyCoreMat)
    core.scale.set(0.08, 0.05, 0.08)
    df.add(core)
    basketGroup.add(df)
  }

  // ── Sculpted Plush Felt & Porcelain Sheep Companion (`bé cừu`) ──
  const sheepGroup = new T.Group()
  sheepGroup.position.set(-0.92, -0.7, 1.05)
  sheepGroup.rotation.y = 0.36
  orreryGroup.add(sheepGroup)

  const skinMat = trackM(new T.MeshStandardMaterial({ color: '#e6c2ab', roughness: 0.52 }))
  const hoofMat = trackM(new T.MeshStandardMaterial({ color: '#4d3224', roughness: 0.36 }))
  const eyeMat = trackM(new T.MeshPhysicalMaterial({ color: '#1a1210', roughness: 0.08, clearcoat: 1.0 }))
  const glintMat = trackM(new T.MeshBasicMaterial({ color: '#ffffff' }))
  const cheekMat = trackM(new T.MeshStandardMaterial({ color: '#eba4a4', roughness: 0.85 }))
  const scarfMat = trackM(
    new T.MeshPhysicalMaterial({
      color: '#ebb13e',
      roughness: 0.84,
      sheen: 0.9,
      sheenColor: new T.Color('#fff0bd')
    })
  )

  const sBody = new T.Mesh(sphereMed, woolMat)
  sBody.scale.set(0.36, 0.32, 0.33)
  sBody.position.y = 0.34
  sBody.castShadow = true
  sheepGroup.add(sBody)

  // Fluffy crown & collar puffs
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau
    const puff = new T.Mesh(sphereSmall, woolMat)
    puff.scale.setScalar(0.145)
    puff.position.set(cos(a) * 0.25, 0.36 + sin(a * 2) * 0.06, sin(a) * 0.22)
    sheepGroup.add(puff)
  }
  const sFootL = new T.Mesh(sphereSmall, hoofMat)
  sFootL.scale.set(0.09, 0.07, 0.12)
  sFootL.position.set(-0.14, 0.07, 0.16)
  const sFootR = sFootL.clone()
  sFootR.position.x = 0.14
  sheepGroup.add(sFootL, sFootR)

  const sScarf = new T.Mesh(trackG(new T.TorusGeometry(0.24, 0.058, 12, 24)), scarfMat)
  sScarf.rotation.x = PI / 2 + 0.1
  sScarf.position.set(0, 0.54, 0.02)
  sheepGroup.add(sScarf)

  const sHead = new T.Group()
  sHead.position.set(0, 0.78, 0.04)
  sheepGroup.add(sHead)

  const face = new T.Mesh(sphereMed, skinMat)
  face.scale.set(0.26, 0.23, 0.23)
  face.castShadow = true
  sHead.add(face)

  // Wool hair puffs framing the head
  const hairCoords = [
    [0, 0.22, -0.02, 0.16],
    [-0.17, 0.18, -0.02, 0.135],
    [0.17, 0.18, -0.02, 0.135],
    [-0.24, 0.04, -0.06, 0.115],
    [0.24, 0.04, -0.06, 0.115],
    [0, 0.14, -0.18, 0.18]
  ]
  hairCoords.forEach(([hx, hy, hz, hr]) => {
    const hp = new T.Mesh(sphereSmall, woolMat)
    hp.position.set(hx, hy, hz)
    hp.scale.setScalar(hr)
    sHead.add(hp)
  })
  // Cute floppy ears
  for (const side of [-1, 1]) {
    const ear = new T.Mesh(sphereSmall, skinMat)
    ear.scale.set(0.14, 0.062, 0.07)
    ear.position.set(side * 0.29, 0.02, -0.02)
    ear.rotation.z = side * -0.35
    sHead.add(ear)
  }
  // Glossy eyes + bright specular catchlights
  for (const side of [-1, 1]) {
    const eye = new T.Mesh(sphereSmall, eyeMat)
    eye.scale.setScalar(0.042)
    eye.position.set(side * 0.095, 0.025, 0.21)
    sHead.add(eye)
    const catchLight = new T.Mesh(sphereSmall, glintMat)
    catchLight.scale.setScalar(0.015)
    catchLight.position.set(side * 0.095 + 0.014, 0.039, 0.246)
    sHead.add(catchLight)
    const blush = new T.Mesh(sphereSmall, cheekMat)
    blush.scale.set(0.048, 0.026, 0.02)
    blush.position.set(side * 0.145, -0.035, 0.195)
    sHead.add(blush)
  }
  // Held glowing golden core star!
  const sheepStar = new T.Mesh(starGeoShared, starEmissiveMat)
  sheepStar.scale.setScalar(0.17)
  sheepStar.position.set(0, 0.42, 0.34)
  sheepGroup.add(sheepStar)
  addHalo(sheepGroup, 0, 0.42, 0.38, 0.85, '#ffd778', 0.5)

  // Floating decorative stepping light columns framing the Sanctuary
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + 0.26
    const bx = cos(a) * 5.45
    const bz = sin(a) * 5.45
    const bollard = new T.Group()
    bollard.position.set(bx, -2.35, bz)
    const pCol = new T.Mesh(trackG(new T.CylinderGeometry(0.11, 0.16, 1.35, 16)), obsidianMarbleMat)
    pCol.position.y = 0.68
    bollard.add(pCol)
    const pOrb = new T.Mesh(sphereSmall, brassWarmGlowMat)
    pOrb.scale.setScalar(0.11)
    pOrb.position.y = 1.48
    bollard.add(pOrb)
    addHalo(bollard, 0, 1.48, 0, 0.9, '#ffcf72', 0.45)
    orreryGroup.add(bollard)
  }

  // ══════════════════════════════════════════════════════════════════
  // ACT 1: EMOTION PRISM FOUNTAIN at (-6.4, 0, 4.2)
  // ══════════════════════════════════════════════════════════════════
  const prismGroup = new T.Group()
  prismGroup.position.set(WORLD_ANCHORS.PRISM.x, 0, WORLD_ANCHORS.PRISM.z)
  scene.add(prismGroup)

  const prismBase = new T.Mesh(trackG(new T.CylinderGeometry(1.75, 2.05, 1.65, 36)), obsidianMarbleMat)
  prismBase.position.y = -1.52
  prismBase.receiveShadow = prismBase.castShadow = true
  prismGroup.add(prismBase)

  const prismRim = new T.Mesh(trackG(new T.TorusGeometry(1.72, 0.055, 12, 48)), brassMat)
  prismRim.rotation.x = PI / 2
  prismRim.position.y = -0.7
  prismGroup.add(prismRim)

  const prismCoreUniforms = {
    uColorA: { value: new T.Color(MOOD_COLORS[1].coreHex) },
    uColorB: { value: new T.Color(MOOD_COLORS[1].glowHex) },
    uTime: { value: 0 },
    uPulse: { value: 0 }
  }
  const prismCoreMat = trackM(
    new T.ShaderMaterial({
      uniforms: prismCoreUniforms,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        varying vec3 vPos;
        void main() {
          vPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        varying vec3 vPos;
        uniform vec3 uColorA, uColorB;
        uniform float uTime, uPulse;
        void main() {
          float fres = pow(1.0 - max(0.0, dot(vNormal, vView)), 2.2);
          float swirl = 0.5 + 0.5 * sin(vPos.y * 5.0 - uTime * 2.4 + vPos.x * 3.0);
          vec3 col = mix(uColorB, uColorA, swirl);
          col += vec3(1.0, 0.96, 0.88) * (fres * 0.9 + uPulse * 0.7);
          gl_FragColor = vec4(col * (1.25 + uPulse * 0.65), 1.0);
        }
      `
    })
  )
  const prismPivot = new T.Group()
  prismPivot.position.y = 0.85
  prismGroup.add(prismPivot)

  const innerCrystal = new T.Mesh(trackG(new T.OctahedronGeometry(0.68, 0)), prismCoreMat)
  innerCrystal.scale.set(0.88, 1.38, 0.88)
  tagHit(innerCrystal, { kind: 'prism' })
  prismPivot.add(innerCrystal)

  const outerGlassCage = new T.Mesh(
    trackG(new T.OctahedronGeometry(1.06, 0)),
    trackM(
      new T.MeshPhysicalMaterial({
        color: '#e6f2ff',
        transparent: true,
        opacity: 0.24,
        roughness: 0.05,
        metalness: 0.1,
        clearcoat: 1.0,
        depthWrite: false
      })
    )
  )
  outerGlassCage.scale.set(0.9, 1.4, 0.9)
  prismPivot.add(outerGlassCage)

  const prismGimbal = new T.Mesh(trackG(new T.TorusGeometry(1.38, 0.036, 10, 48)), brassMat)
  prismGimbal.rotation.x = 0.55
  prismPivot.add(prismGimbal)

  const prismOrbitPetals: T.Mesh[] = []
  const petalMoodMat = trackM(
    new T.MeshStandardMaterial({
      color: MOOD_COLORS[1].rimHex,
      emissive: MOOD_COLORS[1].coreHex,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.3
    })
  )
  for (let i = 0; i < 5; i++) {
    const p = new T.Mesh(trackG(new T.OctahedronGeometry(0.14, 0)), petalMoodMat)
    p.scale.set(0.6, 1.5, 0.35)
    prismGroup.add(p)
    prismOrbitPetals.push(p)
  }
  const prismLight = new T.PointLight(MOOD_COLORS[1].coreHex, 4.4, 8, 1.65)
  prismLight.position.set(0, 1.1, 0)
  prismGroup.add(prismLight)
  const prismHalo = addHalo(prismGroup, 0, 0.85, 0, 2.8, MOOD_COLORS[1].coreHex, 0.18)

  // Interactive Shooting Comet Launcher (from Emotion Prism -> over rings -> into Star-Tree!)
  interface ActiveComet {
    mesh: T.Mesh
    trail: T.Mesh[]
    curve: T.CatmullRomCurve3
    progress: number
    color: T.Color
  }
  const activeComets: ActiveComet[] = []
  const sparkBurstCount = 32
  const sparkPositions = new Float32Array(sparkBurstCount * 3)
  const sparkVel: T.Vector3[] = Array.from({ length: sparkBurstCount }, () => new T.Vector3())
  let sparkAge = 99
  const sparkGeo = trackG(new T.BufferGeometry())
  sparkGeo.setAttribute('position', new T.BufferAttribute(sparkPositions, 3))
  const sparkMat = trackM(
    new T.PointsMaterial({
      color: '#ffe290',
      size: 0.28,
      map: glowTex,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  )
  const sparkPoints = new T.Points(sparkGeo, sparkMat)
  scene.add(sparkPoints)

  const launchGratitudeComet = (moodIdx: number) => {
    const mc = MOOD_COLORS[clamp(moodIdx, 0, MOOD_COLORS.length - 1)]
    const col = new T.Color(mc.coreHex)
    const start = WORLD_ANCHORS.PRISM.clone().add(new T.Vector3(0, 0.6, 0))
    const mid = new T.Vector3(-2.6, 5.4, 2.2)
    const end = new T.Vector3(0, 1.85, 0)
    const curve = new T.CatmullRomCurve3([start, mid, end])
    const cometMat = trackM(
      new T.MeshBasicMaterial({
        color: mc.coreHex
      })
    )
    const head = new T.Mesh(starGeoShared, cometMat)
    head.scale.setScalar(0.28)
    scene.add(head)
    const trail = Array.from({ length: 6 }, (_, i) => {
      const m = new T.Mesh(
        sphereSmall,
        trackM(
          new T.MeshBasicMaterial({
            color: mc.coreHex,
            transparent: true,
            opacity: 0.72 - i * 0.1,
            blending: T.AdditiveBlending,
            depthWrite: false
          })
        )
      )
      m.scale.setScalar(0.14 - i * 0.018)
      scene.add(m)
      return m
    })
    activeComets.push({ mesh: head, trail, curve, progress: 0, color: col })
    prismPulse = 1.0
  }

  // ══════════════════════════════════════════════════════════════════
  // ACT 2: SPIRAL MEMORY GALLERY at (8.6, 0, -1.6)
  // ══════════════════════════════════════════════════════════════════
  const galleryGroup = new T.Group()
  galleryGroup.position.set(WORLD_ANCHORS.GALLERY.x, 0, WORLD_ANCHORS.GALLERY.z)
  scene.add(galleryGroup)

  const galBase = new T.Mesh(trackG(new T.CylinderGeometry(2.35, 2.75, 1.65, 36)), obsidianMarbleMat)
  galBase.position.y = -1.52
  galBase.receiveShadow = galBase.castShadow = true
  galleryGroup.add(galBase)

  const galTower = new T.Mesh(trackG(new T.CylinderGeometry(0.12, 0.22, 4.9, 16)), brassMat)
  galTower.position.y = 1.55
  galleryGroup.add(galTower)

  const galTopLantern = new T.Mesh(starGeoShared, starEmissiveMat)
  galTopLantern.position.y = 4.28
  galTopLantern.scale.setScalar(0.32)
  galleryGroup.add(galTopLantern)
  addHalo(galleryGroup, 0, 4.28, 0, 1.85, '#ffd778', 0.52)

  // Glowing golden helix track wire
  const helixPts: T.Vector3[] = []
  for (let i = 0; i <= 64; i++) {
    const t = i / 64
    const a = t * tau * 1.15
    helixPts.push(new T.Vector3(cos(a) * 2.55, 0.25 + t * 2.65, sin(a) * 2.55))
  }
  const helixTrack = new T.Mesh(
    trackG(new T.TubeGeometry(new T.CatmullRomCurve3(helixPts), 96, 0.022, 6, false)),
    brassWarmGlowMat
  )
  galleryGroup.add(helixTrack)

  const helixWheel = new T.Group()
  galleryGroup.add(helixWheel)

  const memoryCardMeshes: {
    group: T.Group
    canvas: HTMLCanvasElement
    tex: T.CanvasTexture
    faceMat: T.MeshStandardMaterial
    baseAngle: number
    baseY: number
    index: number
  }[] = []

  const cardChassisGeo = trackG(new RoundedBoxGeometry(1.38, 1.78, 0.08, 2, 0.03))
  const cardFaceGeo = trackG(new T.PlaneGeometry(1.24, 1.62))

  MEMORY_ENTRIES.forEach((entry, i) => {
    const baseAngle = (i / MEMORY_ENTRIES.length) * tau
    const baseY = 1.0 + sin((i / MEMORY_ENTRIES.length) * tau) * 0.45
    const mg = new T.Group()

    const frame = new T.Mesh(cardChassisGeo, brassMat)
    frame.castShadow = true
    tagHit(frame, { kind: 'memory', index: i })
    mg.add(frame)

    const canvas = document.createElement('canvas')
    paintMemoryMonolith(canvas, entry.dateLabel, entry.moodLabel, entry.quote, entry.accentHex, i === 0)
    const tex = trackT(new T.CanvasTexture(canvas))
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4

    const faceMat = trackM(
      new T.MeshStandardMaterial({
        map: tex,
        roughness: 0.34,
        metalness: 0.08,
        emissive: i === 0 ? new T.Color('#ffdca0') : new T.Color('#0c1222'),
        emissiveIntensity: i === 0 ? 0.2 : 0.08
      })
    )
    const faceFront = new T.Mesh(cardFaceGeo, faceMat)
    faceFront.position.z = 0.044
    tagHit(faceFront, { kind: 'memory', index: i })
    mg.add(faceFront)

    const faceBack = new T.Mesh(cardFaceGeo, obsidianMarbleMat)
    faceBack.rotation.y = PI
    faceBack.position.z = -0.044
    mg.add(faceBack)

    mg.position.set(cos(baseAngle) * 2.55, baseY, sin(baseAngle) * 2.55)
    helixWheel.add(mg)
    memoryCardMeshes.push({ group: mg, canvas, tex, faceMat, baseAngle, baseY, index: i })
  })

  // ══════════════════════════════════════════════════════════════════
  // ACT 3: 3-TIER HANGING BOTANICAL TERRARIUM at (0.4, 0, -9.8)
  // ══════════════════════════════════════════════════════════════════
  const terrariumGroup = new T.Group()
  terrariumGroup.position.set(WORLD_ANCHORS.TERRARIUM.x, 0, WORLD_ANCHORS.TERRARIUM.z)
  scene.add(terrariumGroup)

  const waterfallUniforms = { uTime: { value: 0 }, uGlow: { value: new T.Color('#9ce8ff') } }
  const waterfallMat = trackM(
    new T.ShaderMaterial({
      uniforms: waterfallUniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uGlow;
        void main() {
          float thread1 = 0.5 + 0.5 * sin(vUv.x * 34.0 + sin(vUv.y * 10.0 + uTime * 3.8));
          float thread2 = 0.5 + 0.5 * sin(vUv.x * 19.0 - uTime * 1.1 + vUv.y * 14.0);
          float flow = smoothstep(0.2, 0.9, 0.5 + 0.5 * sin(vUv.y * 22.0 + uTime * 5.6));
          float edge = pow(sin(vUv.x * 3.14159265), 1.8);
          float ends = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
          float alpha = edge * ends * (0.14 + thread1 * flow * 0.28 + thread2 * 0.14);
          vec3 col = mix(uGlow * 0.65, vec3(0.95, 0.98, 1.0), thread1 * flow * 0.55);
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
  )

  const tierPositions = [
    new T.Vector3(-1.35, -0.35, 1.15),
    new T.Vector3(0.45, 1.38, -0.25),
    new T.Vector3(1.95, 3.12, -1.65)
  ]
  const tierGroups: T.Group[] = []
  const flowerGroups: {
    group: T.Group
    sunHead: T.Group
    daisyHead: T.Group
    tulipHead: T.Group
    tierIdx: number
    phase: number
  }[] = []

  const stemMat = trackM(new T.MeshStandardMaterial({ color: '#4c945c', roughness: 0.72 }))
  const soilMat = trackM(new T.MeshStandardMaterial({ color: '#4d321f', roughness: 0.96 }))
  const potMaterials = [
    trackM(new T.MeshStandardMaterial({ color: '#d4944e', roughness: 0.48 })),
    trackM(new T.MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.34, metalness: 0.08 })),
    trackM(new T.MeshStandardMaterial({ color: '#5882b0', roughness: 0.36, metalness: 0.12 }))
  ]
  const sunPetalMat = trackM(new T.MeshStandardMaterial({ color: '#ffc23d', emissive: '#e69412', emissiveIntensity: 0.28, roughness: 0.42, side: T.DoubleSide }))
  const sunCoreMat = trackM(new T.MeshStandardMaterial({ color: '#4c2c12', roughness: 0.8 }))
  const tulipPetalMat = trackM(new T.MeshStandardMaterial({ color: '#f287a4', emissive: '#cc5278', emissiveIntensity: 0.22, roughness: 0.38, side: T.DoubleSide }))

  tierPositions.forEach((pos, tIdx) => {
    const tg = new T.Group()
    tg.position.copy(pos)
    terrariumGroup.add(tg)

    // Floating stepped stone terrace slab with brass edge molding
    const slab = new T.Mesh(trackG(new T.CylinderGeometry(2.05, 1.48, 0.56, 36)), obsidianMarbleMat)
    slab.position.y = -0.28
    slab.receiveShadow = slab.castShadow = true
    tagHit(slab, { kind: 'terrace', index: tIdx })
    tg.add(slab)

    const turf = new T.Mesh(trackG(new T.CylinderGeometry(1.92, 1.98, 0.12, 36)), trackM(new T.MeshStandardMaterial({ color: '#436e4d', roughness: 0.88 })))
    turf.position.y = 0.06
    turf.receiveShadow = true
    tg.add(turf)

    const slabRim = new T.Mesh(trackG(new T.TorusGeometry(2.04, 0.052, 12, 48)), brassMat)
    slabRim.rotation.x = PI / 2
    slabRim.position.y = -0.02
    tg.add(slabRim)

    // Soft underglow ring
    addHalo(tg, 0, -0.55, 0, 3.0, '#ffd480', 0.22)

    // 3 sculpted ceramic pots per terrace with morphing species blooms!
    for (let f = 0; f < 3; f++) {
      const fa = (f / 3) * tau + tIdx * 0.7
      const fx = cos(fa) * 1.05
      const fz = sin(fa) * 0.92
      const pot = new T.Mesh(potGeo, potMaterials[(tIdx + f) % 3])
      pot.position.set(fx, 0.1, fz)
      pot.scale.setScalar(0.82)
      pot.castShadow = true
      tagHit(pot, { kind: 'terrace', index: tIdx })
      tg.add(pot)

      const soil = new T.Mesh(trackG(new T.CircleGeometry(0.24, 16)), soilMat)
      soil.rotation.x = -PI / 2
      soil.position.set(fx, 0.56, fz)
      tg.add(soil)

      const fl = new T.Group()
      fl.position.set(fx, 0.55, fz)
      tg.add(fl)

      const stem = new T.Mesh(trackG(new T.CylinderGeometry(0.024, 0.032, 0.62, 8)), stemMat)
      stem.position.y = 0.31
      fl.add(stem)

      for (const side of [-1, 1]) {
        const leaf = new T.Mesh(leafBladeGeo, stemMat)
        leaf.scale.setScalar(0.75)
        leaf.position.set(0, 0.24, 0)
        leaf.rotation.set(0.95, side > 0 ? 0.8 : -2.3, 0.2 * side)
        fl.add(leaf)
      }

      // Species 1: Sunflower Head
      const sunHead = new T.Group()
      sunHead.position.set(0, 0.64, 0)
      sunHead.rotation.x = -0.35
      for (let p = 0; p < 12; p++) {
        const sp = new T.Mesh(sunPetalGeo, sunPetalMat)
        sp.rotation.z = (p / 12) * tau
        sunHead.add(sp)
      }
      const sCore = new T.Mesh(sphereSmall, sunCoreMat)
      sCore.scale.set(0.14, 0.14, 0.07)
      sunHead.add(sCore)
      fl.add(sunHead)

      // Species 2: Glowing Dew Daisy Head
      const daisyHead = new T.Group()
      daisyHead.position.set(0, 0.64, 0)
      daisyHead.rotation.x = -0.32
      for (let p = 0; p < 10; p++) {
        const dp = new T.Mesh(daisyPetalGeo, daisyWhiteMat)
        dp.rotation.z = (p / 10) * tau
        daisyHead.add(dp)
      }
      const dCore = new T.Mesh(sphereSmall, daisyCoreMat)
      dCore.scale.set(0.11, 0.11, 0.07)
      daisyHead.add(dCore)
      fl.add(daisyHead)

      // Species 3: Sculpted Cup Tulip Head
      const tulipHead = new T.Group()
      tulipHead.position.set(0, 0.54, 0)
      for (let p = 0; p < 6; p++) {
        const tp = new T.Mesh(tulipPetalGeo, tulipPetalMat)
        tp.rotation.y = (p / 6) * tau
        tp.rotation.x = 0.28
        tulipHead.add(tp)
      }
      fl.add(tulipHead)

      flowerGroups.push({ group: fl, sunHead, daisyHead, tulipHead, tierIdx: tIdx, phase: tIdx * 1.4 + f * 0.9 })
    }

    // Little glowing garden lantern post on each terrace edge
    const lPost = new T.Mesh(trackG(new T.CylinderGeometry(0.03, 0.04, 0.72, 10)), brassMat)
    lPost.position.set(-1.35, 0.44, 0.7)
    tg.add(lPost)
    const lBulb = new T.Mesh(sphereSmall, brassWarmGlowMat)
    lBulb.scale.setScalar(0.085)
    lBulb.position.set(-1.35, 0.86, 0.7)
    tg.add(lBulb)
    addHalo(tg, -1.35, 0.86, 0.7, 0.78, '#ffd982', 0.5)

    // Curved silky dual waterfall ribbons pouring gently from each terrace lip!
    const fallHeight = tIdx === 0 ? 2.15 : 1.92
    const fallCurve = new T.CatmullRomCurve3([
      new T.Vector3(-0.55, -0.06, 1.72),
      new T.Vector3(-0.62, -fallHeight * 0.36, 1.98),
      new T.Vector3(-0.66, -fallHeight * 0.98, 2.08)
    ])
    const fallGeo = trackG(new T.TubeGeometry(fallCurve, 18, 0.14, 10, false))
    fallGeo.scale(1.65, 1.0, 0.32)
    const fall = new T.Mesh(fallGeo, waterfallMat)
    tg.add(fall)

    const fallSplash = new T.Mesh(
      trackG(new T.TorusGeometry(0.32, 0.02, 8, 24)),
      trackM(new T.MeshBasicMaterial({ color: '#c4f0ff', transparent: true, opacity: 0.42 }))
    )
    fallSplash.rotation.x = PI / 2
    fallSplash.position.set(-1.08, -fallHeight + 0.04, 0.65)
    tg.add(fallSplash)

    tierGroups.push(tg)
  })

  // Active Terrace Mist-Ring + Falling Droplets Particle System
  const mistRing = new T.Mesh(
    trackG(new T.TorusGeometry(1.55, 0.034, 10, 48)),
    trackM(new T.MeshBasicMaterial({ color: '#9ee8ff', transparent: true, opacity: 0.72 }))
  )
  mistRing.rotation.x = PI / 2
  terrariumGroup.add(mistRing)

  const dropCount = 36
  const droplets = Array.from({ length: dropCount }, (_, i) => {
    const dm = new T.Mesh(
      dropletGeo,
      trackM(new T.MeshBasicMaterial({ color: '#bceeff', transparent: true, opacity: 0.88 }))
    )
    dm.visible = false
    terrariumGroup.add(dm)
    return {
      mesh: dm,
      angle: (i / dropCount) * tau,
      radius: 0.25 + T.MathUtils.seededRandom(910 + i) * 1.25,
      speed: 1.8 + T.MathUtils.seededRandom(960 + i) * 1.2,
      life: 0
    }
  })
  let mistBurstTimer = 0
  let bloomBoost = 0

  // ══════════════════════════════════════════════════════════════════
  // ACT 4: MIDNIGHT CELESTIAL PRAYER BRIDGE & MOON HARBOR
  // ══════════════════════════════════════════════════════════════════
  const harborGroup = new T.Group()
  scene.add(harborGroup)

  // Arched Stone & Brass Moon Bridge crossing the obsidian water toward the Moon!
  const bridgePts: T.Vector3[] = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const x = T.MathUtils.lerp(-3.8, -8.8, t)
    const z = T.MathUtils.lerp(-3.6, -12.6, t)
    const y = -1.65 + sin(t * PI) * 1.38
    bridgePts.push(new T.Vector3(x, y, z))
  }
  const bridgeCurve = new T.CatmullRomCurve3(bridgePts)
  const bridgeDeck = new T.Mesh(trackG(new T.TubeGeometry(bridgeCurve, 32, 0.36, 10, false)), obsidianMarbleMat)
  bridgeDeck.scale.y = 0.28
  bridgeDeck.position.y = -1.18
  harborGroup.add(bridgeDeck)

  // Glowing side handrails along the arched bridge
  for (const offset of [-0.52, 0.52]) {
    const rPts = bridgePts.map((p) => new T.Vector3(p.x + offset, p.y + 0.58, p.z - offset * 0.4))
    const rail = new T.Mesh(trackG(new T.TubeGeometry(new T.CatmullRomCurve3(rPts), 28, 0.028, 8, false)), brassMat)
    harborGroup.add(rail)
  }

  // Colossal Cratered Full Moon & Luminous Corona over the horizon lake
  const moonGroup = new T.Group()
  moonGroup.position.copy(WORLD_ANCHORS.MOON)
  scene.add(moonGroup)

  const moonMesh = new T.Mesh(
    trackG(new T.SphereGeometry(3.45, 48, 36)),
    trackM(
      new T.MeshStandardMaterial({
        map: moonTex,
        color: '#dfd5be',
        emissive: '#d6ba84',
        emissiveIntensity: 0.34,
        roughness: 0.92
      })
    )
  )
  tagHit(moonMesh, { kind: 'lantern' })
  moonGroup.add(moonMesh)

  const moonHaloRing = new T.Mesh(
    trackG(new T.TorusGeometry(4.45, 0.042, 10, 64)),
    trackM(new T.MeshBasicMaterial({ color: '#f2cf8a', transparent: true, opacity: 0.42 }))
  )
  moonGroup.add(moonHaloRing)
  addHalo(moonGroup, 0, 0, -0.5, 13.5, '#f2d394', 0.12)

  // Progressive 4-Step Prayer Harbor Elements
  const lotusGroup = new T.Group()
  lotusGroup.position.set(-7.6, -2.26, -11.4)
  harborGroup.add(lotusGroup)
  for (let p = 0; p < 8; p++) {
    const pet = new T.Mesh(sunPetalGeo, trackM(new T.MeshStandardMaterial({ color: '#fff5e0', emissive: '#ffbc6b', emissiveIntensity: 0.35, side: T.DoubleSide })))
    pet.scale.setScalar(1.45)
    pet.rotation.set(-PI / 2.6, 0, (p / 8) * tau)
    lotusGroup.add(pet)
  }
  const lotusFlame = new T.Mesh(sphereSmall, brassWarmGlowMat)
  lotusFlame.scale.set(0.11, 0.22, 0.11)
  lotusFlame.position.y = 0.22
  lotusGroup.add(lotusFlame)
  const lotusHalo = addHalo(lotusGroup, 0, 0.28, 0, 2.2, '#ffcf70', 0.7)

  // Step 2: Twin lantern guide beacons along the prayer path
  const step2Group = new T.Group()
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1.4 : 1.4
    const t = Math.floor(i / 2)
    const pylon = new T.Mesh(trackG(new T.CylinderGeometry(0.08, 0.11, 0.72, 12)), brassMat)
    pylon.position.set(-7.8 + side - t * 0.55, -2.02, -13.6 - t * 2.4)
    step2Group.add(pylon)
    const glowOrb = new T.Mesh(sphereSmall, brassWarmGlowMat)
    glowOrb.scale.setScalar(0.11)
    glowOrb.position.set(pylon.position.x, -1.58, pylon.position.z)
    step2Group.add(glowOrb)
    addHalo(step2Group, glowOrb.position.x, glowOrb.position.y, glowOrb.position.z, 1.15, '#ffd478', 0.6)
  }
  harborGroup.add(step2Group)

  // Step 3: Spinning Golden Halo Lantern Ring hovering above the harbor
  const step3HaloRing = new T.Group()
  step3HaloRing.position.set(-8.6, 0.65, -14.8)
  const hTorus = new T.Mesh(trackG(new T.TorusGeometry(2.6, 0.038, 10, 64)), brassWarmGlowMat)
  hTorus.rotation.x = PI / 2
  step3HaloRing.add(hTorus)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau
    const starBead = new T.Mesh(starGeoShared, starEmissiveMat)
    starBead.scale.setScalar(0.16)
    starBead.position.set(cos(a) * 2.6, 0, sin(a) * 2.6)
    step3HaloRing.add(starBead)
  }
  harborGroup.add(step3HaloRing)

  // Step 4 & Interactive Sky Lanterns (`đèn trời`) drifting continuously upward!
  const skyLanternGeo = trackG(new T.CylinderGeometry(0.24, 0.18, 0.44, 8))
  const skyLanternMat = trackM(
    new T.MeshStandardMaterial({
      color: '#ffd994',
      emissive: '#f09426',
      emissiveIntensity: 1.05,
      roughness: 0.55
    })
  )
  interface SkyLantern {
    group: T.Group
    baseX: number
    baseZ: number
    y: number
    speed: number
    phase: number
    active: boolean
  }
  const lanterns: SkyLantern[] = Array.from({ length: 18 }, (_, i) => {
    const lg = new T.Group()
    const body = new T.Mesh(skyLanternGeo, skyLanternMat)
    lg.add(body)
    addHalo(lg, 0, 0, 0, 1.55, '#ffc85c', 0.52)
    harborGroup.add(lg)
    const lx = -12 + T.MathUtils.seededRandom(410 + i * 3) * 10
    const lz = -10 - T.MathUtils.seededRandom(410 + i * 3 + 1) * 14
    const ly = -1.6 + T.MathUtils.seededRandom(410 + i * 3 + 2) * 10.5
    lg.position.set(lx, ly, lz)
    return {
      group: lg,
      baseX: lx,
      baseZ: lz,
      y: ly,
      speed: 0.36 + T.MathUtils.seededRandom(470 + i) * 0.32,
      phase: i * 0.85,
      active: i < 8
    }
  })

  const releaseExtraLantern = () => {
    const slot = lanterns.find((l) => !l.active) ?? lanterns[Math.floor(Math.random() * lanterns.length)]
    slot.active = true
    slot.y = -1.65
    slot.baseX = -8.2 + (Math.random() - 0.5) * 4.2
    slot.baseZ = -12.8 - Math.random() * 5.0
    slot.speed = 0.65 + Math.random() * 0.25
    onRipple(slot.baseX, slot.baseZ, 0.9)
  }

  // ══════════════════════════════════════════════════════════════════
  // ACT 5: COLLECTOR'S LUXURY KEEPSAKE PEDESTAL at (7.4, 0, 7.2)
  // ══════════════════════════════════════════════════════════════════
  const atelierGroup = new T.Group()
  atelierGroup.position.set(WORLD_ANCHORS.ATELIER.x, 0, WORLD_ANCHORS.ATELIER.z)
  scene.add(atelierGroup)

  const aBase = new T.Mesh(trackG(new T.CylinderGeometry(2.0, 2.38, 1.52, 40)), obsidianMarbleMat)
  aBase.position.y = -1.58
  aBase.receiveShadow = aBase.castShadow = true
  atelierGroup.add(aBase)

  const aVelvetPad = new T.Mesh(trackG(new T.CylinderGeometry(1.45, 1.62, 0.2, 36)), velvetMat)
  aVelvetPad.position.y = -0.74
  atelierGroup.add(aVelvetPad)

  const aRim = new T.Mesh(trackG(new T.TorusGeometry(1.46, 0.045, 12, 48)), brassMat)
  aRim.rotation.x = PI / 2
  aRim.position.y = -0.64
  atelierGroup.add(aRim)

  const cardBackCanvas = document.createElement('canvas')
  const cardFrontCanvas = document.createElement('canvas')
  paintKeepsakeBack(cardBackCanvas, 'Cả nhà ngồi ăn cùng nhau, chẳng ai phải vội.', 'Bình an', RIBBON_THEME.HONEY)
  paintKeepsakeFront(cardFrontCanvas, RIBBON_THEME.HONEY, 'Bình an')

  const cardBackTex = trackT(new T.CanvasTexture(cardBackCanvas))
  cardBackTex.colorSpace = T.SRGBColorSpace
  cardBackTex.anisotropy = 4
  const cardFrontTex = trackT(new T.CanvasTexture(cardFrontCanvas))
  cardFrontTex.colorSpace = T.SRGBColorSpace
  cardFrontTex.anisotropy = 4

  const keepsakePivot = new T.Group()
  keepsakePivot.position.set(0, 1.15, 0)
  atelierGroup.add(keepsakePivot)

  const cardChassis = new T.Mesh(trackG(new RoundedBoxGeometry(2.14, 2.86, 0.11, 3, 0.05)), brassMat)
  cardChassis.castShadow = true
  tagHit(cardChassis, { kind: 'keepsake' })
  keepsakePivot.add(cardChassis)

  const cardMsgPlane = new T.Mesh(
    trackG(new T.PlaneGeometry(1.96, 2.66)),
    trackM(new T.MeshPhysicalMaterial({ map: cardBackTex, roughness: 0.72, metalness: 0.04, clearcoat: 0.08 }))
  )
  cardMsgPlane.position.z = 0.058
  tagHit(cardMsgPlane, { kind: 'keepsake' })
  keepsakePivot.add(cardMsgPlane)

  const cardCoverPlane = new T.Mesh(
    trackG(new T.PlaneGeometry(1.96, 2.66)),
    trackM(new T.MeshPhysicalMaterial({ map: cardFrontTex, roughness: 0.68, metalness: 0.08, clearcoat: 0.12 }))
  )
  cardCoverPlane.rotation.y = PI
  cardCoverPlane.position.z = -0.058
  tagHit(cardCoverPlane, { kind: 'keepsake' })
  keepsakePivot.add(cardCoverPlane)

  // Corner brass rivets
  for (const sx of [-0.94, 0.94]) {
    for (const sy of [-1.28, 1.28]) {
      const rF = new T.Mesh(sphereSmall, brassWarmGlowMat)
      rF.scale.setScalar(0.036)
      rF.position.set(sx, sy, 0.062)
      keepsakePivot.add(rF)
    }
  }

  // Orbiting keepsake halo ring + mini-stars
  const keepRing = new T.Mesh(trackG(new T.TorusGeometry(2.15, 0.025, 10, 64)), brassWarmGlowMat)
  keepRing.rotation.x = 0.4
  keepRing.position.y = 1.15
  atelierGroup.add(keepRing)

  const keepHalo = addHalo(atelierGroup, 0, 1.15, 0, 3.6, RIBBON_PALETTE_MAP.honey.accentHex, 0.12)
  const atelierLight = new T.PointLight(RIBBON_PALETTE_MAP.honey.accentHex, 2.1, 8, 1.65)
  atelierLight.position.set(0, 1.45, 2.4)
  atelierGroup.add(atelierLight)

  // ── Cached Dynamic State to avoid unnecessary Canvas repaints ──
  let lastMoodIdx = -1
  let lastRibbon: RibbonTheme | null = null
  let lastNoteKey = ''
  let lastFocusMem = -1
  let lastSpecies: GardenSpecies | null = null
  let lastWaterToken = 0
  let lastLanternToken = 0
  let lastStarToken = 0
  let helixAngleCur = 0
  let cardFlipCur = 0
  let prismPulse = 0
  const moodColA = new T.Color()
  const moodColB = new T.Color()
  const moodRimCol = new T.Color()

  return {
    hitObjects,
    update(
      t: number,
      dt: number,
      state: {
        mood: number
        moodLabel: string
        note: string
        memoryIndex: number
        gardenTier: number
        gardenSpecies: GardenSpecies
        prayerStep: number
        ribbonTheme: RibbonTheme
        cardFlipped: boolean
        starToken: number
        waterToken: number
        lanternToken: number
      },
      still: boolean
    ) {
      // Trigger one-shot interaction bursts when tokens advance
      if (state.starToken > lastStarToken) {
        lastStarToken = state.starToken
        launchGratitudeComet(state.mood)
      }
      if (state.waterToken > lastWaterToken) {
        lastWaterToken = state.waterToken
        mistBurstTimer = 2.6
        bloomBoost = 1.0
        const tp = tierPositions[clamp(state.gardenTier, 0, 2)]
        onRipple(WORLD_ANCHORS.TERRARIUM.x + tp.x, WORLD_ANCHORS.TERRARIUM.z + tp.z, 0.95)
      }
      if (state.lanternToken > lastLanternToken) {
        lastLanternToken = state.lanternToken
        releaseExtraLantern()
        releaseExtraLantern()
      }

      // Central Astrolabe smooth counter-rotation
      if (!still) {
        ringOuter.rotation.y += dt * 0.09
        ringOuter.rotation.x = 0.38 + sin(t * 0.25) * 0.08
        ringMid.rotation.y -= dt * 0.14
        ringMid.rotation.z = -0.18 + cos(t * 0.28) * 0.1
        ringInner.rotation.x += dt * 0.18
        hangingOrnaments.forEach(({ pivot, phase }) => {
          pivot.rotation.z = sin(t * 1.15 + phase) * 0.12
        })
        sheepGroup.position.y = -0.7 + sin(t * 1.35) * 0.015
        sheepStar.rotation.y = t * 0.9
        galTopLantern.rotation.y = -t * 0.5
        moonHaloRing.rotation.z = t * 0.06
        keepRing.rotation.z = t * 0.15
        keepRing.rotation.y = t * 0.09
      }

      // Emotion Prism color morph + orbiting petals
      const mc = MOOD_COLORS[clamp(state.mood, 0, MOOD_COLORS.length - 1)]
      moodColA.set(mc.coreHex)
      moodColB.set(mc.glowHex)
      moodRimCol.set(mc.rimHex)
      const step = still ? 1 : clamp(dt * 4.0, 0, 1)
      prismCoreUniforms.uColorA.value.lerp(moodColA, step)
      prismCoreUniforms.uColorB.value.lerp(moodColB, step)
      prismCoreUniforms.uTime.value = t
      prismPulse = Math.max(0, prismPulse - dt * 1.4)
      prismCoreUniforms.uPulse.value = prismPulse
      petalMoodMat.color.lerp(moodRimCol, step)
      petalMoodMat.emissive.lerp(moodColA, step)
      prismLight.color.lerp(moodColA, step)
      prismHalo.mat.color.lerp(moodColA, step)

      prismPivot.position.y = 0.85 + sin(t * 1.2) * 0.12
      if (!still) {
        innerCrystal.rotation.y += dt * 0.55
        outerGlassCage.rotation.y -= dt * 0.28
        prismGimbal.rotation.y += dt * 0.36
        prismGimbal.rotation.z = 0.22 + sin(t * 0.7) * 0.22
      }
      prismOrbitPetals.forEach((p, idx) => {
        const a = t * 0.85 + (idx / 5) * tau
        p.position.set(cos(a) * 1.55, 0.85 + sin(t * 1.6 + idx) * 0.28, sin(a) * 1.55)
        p.rotation.y = -a
      })

      // Update active flying Gratitude Comets
      for (let i = activeComets.length - 1; i >= 0; i--) {
        const c = activeComets[i]
        c.progress += dt * 0.76
        if (c.progress >= 1) {
          scene.remove(c.mesh)
          c.trail.forEach((tr) => scene.remove(tr))
          activeComets.splice(i, 1)
          // Trigger golden star burst inside the Sanctuary Dome + Lake Shockwave!
          sparkAge = 0
          sparkMat.color.copy(c.color)
          const attr = sparkGeo.getAttribute('position') as T.BufferAttribute
          for (let s = 0; s < sparkBurstCount; s++) {
            attr.setXYZ(s, 0, 1.9, 0)
            const phi = Math.acos(2 * Math.random() - 1)
            const theta = Math.random() * tau
            const spd = 1.6 + Math.random() * 2.8
            sparkVel[s].set(
              sin(phi) * cos(theta) * spd,
              cos(phi) * spd * 0.8 + 0.8,
              sin(phi) * sin(theta) * spd
            )
          }
          attr.needsUpdate = true
          onRipple(0, 0, 1.35)
        } else {
          const eased = 1 - Math.pow(1 - c.progress, 2.2)
          c.curve.getPoint(eased, c.mesh.position)
          c.mesh.rotation.y += dt * 5
          c.mesh.rotation.z += dt * 3
          c.trail.forEach((tr, ti) => {
            c.curve.getPoint(Math.max(0, eased - (ti + 1) * 0.045), tr.position)
          })
        }
      }

      // Spark burst physics inside Sanctuary Dome
      if (sparkAge < 2.2) {
        sparkAge += dt
        const attr = sparkGeo.getAttribute('position') as T.BufferAttribute
        for (let s = 0; s < sparkBurstCount; s++) {
          sparkVel[s].y -= dt * 1.4
          attr.setXYZ(
            s,
            attr.getX(s) + sparkVel[s].x * dt,
            attr.getY(s) + sparkVel[s].y * dt,
            attr.getZ(s) + sparkVel[s].z * dt
          )
        }
        attr.needsUpdate = true
        sparkMat.opacity = clamp(1 - sparkAge / 2.2, 0, 1) * 0.95
      } else {
        sparkMat.opacity = 0
      }

      // Spiral Memory Gallery rotation & spotlight card repaint
      const focusIdx = clamp(state.memoryIndex, 0, MEMORY_ENTRIES.length - 1)
      const targetAngle = -memoryCardMeshes[focusIdx].baseAngle + 0.45
      helixAngleCur = still ? targetAngle : T.MathUtils.damp(helixAngleCur, targetAngle, 3.8, dt)
      helixWheel.rotation.y = helixAngleCur

      if (focusIdx !== lastFocusMem) {
        lastFocusMem = focusIdx
        memoryCardMeshes.forEach((mcItem) => {
          const entry = MEMORY_ENTRIES[mcItem.index]
          const isFocus = mcItem.index === focusIdx
          paintMemoryMonolith(mcItem.canvas, entry.dateLabel, entry.moodLabel, entry.quote, entry.accentHex, isFocus)
          mcItem.tex.needsUpdate = true
          mcItem.faceMat.emissive.set(isFocus ? '#d4b47e' : '#080d1a')
          mcItem.faceMat.emissiveIntensity = isFocus ? 0.06 : 0.04
        })
      }

      memoryCardMeshes.forEach((mcItem) => {
        const isFocus = mcItem.index === focusIdx
        const targetR = isFocus ? 2.95 : 2.55
        const targetScale = isFocus ? 1.18 : 0.92
        const yOff = isFocus ? 0.28 + sin(t * 1.3) * 0.06 : sin(t * 0.9 + mcItem.index) * 0.08
        mcItem.group.position.x = T.MathUtils.damp(mcItem.group.position.x, cos(mcItem.baseAngle) * targetR, 4, dt)
        mcItem.group.position.z = T.MathUtils.damp(mcItem.group.position.z, sin(mcItem.baseAngle) * targetR, 4, dt)
        mcItem.group.position.y = T.MathUtils.damp(mcItem.group.position.y, mcItem.baseY + yOff, 4, dt)
        mcItem.group.scale.setScalar(T.MathUtils.damp(mcItem.group.scale.x, targetScale, 4, dt))
        mcItem.group.lookAt(
          WORLD_ANCHORS.GALLERY.x + cos(mcItem.baseAngle + helixAngleCur) * 8,
          mcItem.group.position.y,
          WORLD_ANCHORS.GALLERY.z + sin(mcItem.baseAngle + helixAngleCur) * 8
        )
      })

      // 3-Tier Hanging Botanical Terrarium & Waterfall shimmer
      waterfallUniforms.uTime.value = t
      if (state.gardenSpecies !== lastSpecies) {
        lastSpecies = state.gardenSpecies
        flowerGroups.forEach((fg) => {
          fg.sunHead.visible = state.gardenSpecies === GARDEN_SPECIES.SUNFLOWER
          fg.daisyHead.visible = state.gardenSpecies === GARDEN_SPECIES.DAISY
          fg.tulipHead.visible = state.gardenSpecies === GARDEN_SPECIES.TULIP
        })
      }
      bloomBoost = Math.max(0, bloomBoost - dt * 0.55)
      flowerGroups.forEach((fg) => {
        const isActive = fg.tierIdx === state.gardenTier
        const baseScale = isActive ? 1.15 : 0.96
        fg.group.scale.setScalar(baseScale + (isActive ? bloomBoost * 0.26 : 0))
        fg.group.rotation.z = sin(t * 1.45 + fg.phase) * 0.06
      })

      const targetMistPos = tierPositions[clamp(state.gardenTier, 0, 2)]
      mistRing.position.x = T.MathUtils.damp(mistRing.position.x, targetMistPos.x, 4.5, dt)
      mistRing.position.y = T.MathUtils.damp(mistRing.position.y, targetMistPos.y + 1.85, 4.5, dt)
      mistRing.position.z = T.MathUtils.damp(mistRing.position.z, targetMistPos.z, 4.5, dt)

      if (mistBurstTimer > 0) {
        mistBurstTimer -= dt
        droplets.forEach((d) => {
          d.mesh.visible = true
          d.life = (d.life + dt * d.speed) % 1
          d.mesh.position.set(
            mistRing.position.x + cos(d.angle + t) * d.radius,
            mistRing.position.y - d.life * 1.65,
            mistRing.position.z + sin(d.angle + t) * d.radius
          )
        })
      } else {
        droplets.forEach((d) => {
          d.mesh.visible = false
        })
      }

      // Midnight Prayer Harbor progression
      const pStep = clamp(state.prayerStep, 0, 3)
      lotusGroup.visible = true
      lotusFlame.scale.y = 0.22 + sin(t * 6.5) * 0.03
      lotusHalo.mat.opacity = 0.48 + pStep * 0.1
      step2Group.visible = pStep >= 1
      step3HaloRing.visible = pStep >= 2
      if (!still) step3HaloRing.rotation.y = t * 0.35

      lanterns.forEach((l, i) => {
        const shouldShow = l.active && (i < 6 || pStep >= 2 || i < 12)
        l.group.visible = shouldShow
        if (shouldShow && !still) {
          l.y += dt * l.speed
          if (l.y > 12.5) l.y = -1.75
          l.group.position.set(
            l.baseX + sin(t * 0.65 + l.phase) * 0.45,
            l.y,
            l.baseZ + cos(t * 0.55 + l.phase) * 0.35
          )
          l.group.rotation.y = t * 0.25 + l.phase
        }
      })

      // Keepsake Card Live Theme Repaint & Smooth 180° Flip
      const noteKey = `${state.note}|${state.moodLabel}|${state.ribbonTheme}`
      if (noteKey !== lastNoteKey || state.ribbonTheme !== lastRibbon || state.mood !== lastMoodIdx) {
        lastNoteKey = noteKey
        lastMoodIdx = state.mood
        paintKeepsakeBack(cardBackCanvas, state.note, state.moodLabel, state.ribbonTheme)
        cardBackTex.needsUpdate = true
        paintKeepsakeFront(cardFrontCanvas, state.ribbonTheme, state.moodLabel)
        cardFrontTex.needsUpdate = true
        if (state.ribbonTheme !== lastRibbon) {
          lastRibbon = state.ribbonTheme
          paintGinghamCanvas(ginghamCanvas, state.ribbonTheme)
          ginghamTex.needsUpdate = true
          const rPal = RIBBON_PALETTE_MAP[state.ribbonTheme]
          keepHalo.mat.color.set(rPal.accentHex)
          atelierLight.color.set(rPal.accentHex)
        }
      }

      const targetFlip = state.cardFlipped ? PI : 0
      cardFlipCur = still ? targetFlip : T.MathUtils.damp(cardFlipCur, targetFlip, 5.2, dt)
      keepsakePivot.rotation.y = cardFlipCur + sin(t * 0.65) * 0.14
      keepsakePivot.position.y = 1.15 + sin(t * 1.1) * 0.08
    },
    dispose() {
      disposables.forEach((d) => d.dispose())
    }
  }
}
