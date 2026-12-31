import * as T from 'three'
import { batch } from '../batch'
import { group, type models } from '../models'
import { GARDEN_SPECIES, GARDEN_TIERS, type GardenSpecies } from './constants'

type Kit = ReturnType<typeof models>
const { PI, sin, cos, sqrt } = Math
const { clamp, damp, smoothstep: ease } = T.MathUtils

const DROPLET_COUNT = 24
const WILDFLOWER_COUNT = 26
const GRASS_TUFT_COUNT = 30

const SPECIES_INDEX: Record<GardenSpecies, number> = {
  [GARDEN_SPECIES.SUNFLOWER]: 0,
  [GARDEN_SPECIES.DAISY]: 1,
  [GARDEN_SPECIES.TULIP]: 2
}

interface FlowerSlot {
  readonly pivot: T.Group
  readonly speciesMeshes: readonly T.Group[]
  readonly baseScale: number
  readonly phase: number
  readonly isHero: boolean
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  colorSpace: T.ColorSpace = T.SRGBColorSpace
) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  draw(ctx, size)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = colorSpace
  tex.needsUpdate = true
  return tex
}

/** Fibonacci golden-angle seed disc for realistic cozy sunflower centers */
function sunflowerDiscTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    const cx = s / 2
    const cy = s / 2
    const grad = ctx.createRadialGradient(cx, cy, s * 0.04, cx, cy, s * 0.5)
    grad.addColorStop(0, '#3e210e')
    grad.addColorStop(0.68, '#5a3216')
    grad.addColorStop(0.92, '#7d4718')
    grad.addColorStop(1, '#c98520')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, s, s)

    const goldenAngle = 2.399963229728653
    const n = 160
    for (let i = 0; i < n; i++) {
      const r = sqrt(i / n) * s * 0.43
      const a = i * goldenAngle
      const x = cx + cos(a) * r
      const y = cy + sin(a) * r
      const rad = 2.6 + (i / n) * 2.4
      ctx.fillStyle = i % 3 === 0 ? '#a36526' : '#3a1e0d'
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255, 224, 150, 0.25)'
      ctx.beginPath()
      ctx.arc(x - 1, y - 1, rad * 0.42, 0, PI * 2)
      ctx.fill()
    }
  })
}

/** Soft painted grass radial texture with sunlit center & mossy edge */
function grassTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    const grad = ctx.createRadialGradient(s * 0.46, s * 0.44, s * 0.05, s * 0.5, s * 0.5, s * 0.54)
    grad.addColorStop(0, '#a8d178')
    grad.addColorStop(0.55, '#86ba63')
    grad.addColorStop(0.88, '#6ca351')
    grad.addColorStop(1, '#5d9146')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, s, s)
    for (let i = 0; i < 140; i++) {
      const x = T.MathUtils.seededRandom(90 + i * 2) * s
      const y = T.MathUtils.seededRandom(90 + i * 2 + 1) * s
      const r = 4 + T.MathUtils.seededRandom(290 + i) * 14
      ctx.fillStyle = i % 2 === 0 ? 'rgba(226, 245, 168, 0.14)' : 'rgba(65, 108, 42, 0.09)'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, PI * 2)
      ctx.fill()
    }
  })
}

/** Soft ambient occlusion contact shadow decal */
function contactShadowTexture() {
  return makeCanvasTexture(128, (ctx, s) => {
    const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.06, s / 2, s / 2, s * 0.48)
    grad.addColorStop(0, 'rgba(38, 62, 26, 0.36)')
    grad.addColorStop(0.55, 'rgba(38, 62, 26, 0.14)')
    grad.addColorStop(1, 'rgba(38, 62, 26, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, s, s)
  })
}

/** Hand-painted ceramic pot glaze with soft horizontal band */
function ceramicPotTexture(base: string, stripe: string, rim: string) {
  return makeCanvasTexture(256, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s)
    grad.addColorStop(0, rim)
    grad.addColorStop(0.22, base)
    grad.addColorStop(0.82, base)
    grad.addColorStop(1, 'rgba(72, 42, 22, 0.85)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, s, s)
    ctx.fillStyle = stripe
    ctx.fillRect(0, s * 0.42, s, s * 0.11)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)'
    ctx.fillRect(0, s * 0.39, s, s * 0.025)
    ctx.fillRect(0, s * 0.54, s, s * 0.02)
  })
}

/** Sculpted curved petal geometry from Bezier shape (far prettier than flattened spheres) */
function createCurvedPetalGeo(length: number, width: number, arch: number, cup: number) {
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(width * 0.72, length * 0.22, width * 0.62, length * 0.74, 0, length)
  shape.bezierCurveTo(-width * 0.62, length * 0.74, -width * 0.72, length * 0.22, 0, 0)
  const geo = new T.ShapeGeometry(shape, 7)
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const t = y / length
    const z = sin(t * PI) * arch - (x * x) * cup
    pos.setZ(i, z)
  }
  geo.computeVertexNormals()
  return geo
}

/** Graceful ceramic flower pot built with LatheGeometry (rounded belly, pinched neck, rolled lip) */
function createLathePotGeo(scale = 1) {
  const pts = [
    new T.Vector2(0.01, 0),
    new T.Vector2(0.24 * scale, 0),
    new T.Vector2(0.29 * scale, 0.06 * scale),
    new T.Vector2(0.37 * scale, 0.26 * scale),
    new T.Vector2(0.36 * scale, 0.41 * scale),
    new T.Vector2(0.31 * scale, 0.47 * scale),
    new T.Vector2(0.37 * scale, 0.53 * scale),
    new T.Vector2(0.36 * scale, 0.58 * scale),
    new T.Vector2(0.29 * scale, 0.58 * scale),
    new T.Vector2(0.26 * scale, 0.52 * scale)
  ]
  return new T.LatheGeometry(pts, 28)
}

/**
 * Handcrafted Storybook Cloud-Garden Diorama for Khu vườn cảm tạ.
 * Replaces the stacked balls with a sculpted floating island, white trellis arch,
 * lathe ceramic pots, Fibonacci sunflowers, curved-petal daisies & tulips,
 * cobblestone path, instanced wildflowers, and an animated ceramic watering can.
 */
export function gardenCloudTower(parent: T.Group, kit: Kit, glow: T.Texture) {
  const { ball } = kit
  const root = group(parent)
  root.visible = false

  const geos: T.BufferGeometry[] = []
  const mats: T.Material[] = []
  const texs: T.Texture[] = []

  const trackGeo = <G extends T.BufferGeometry>(g: G): G => (geos.push(g), g)
  const trackMat = <M extends T.Material>(m: M): M => (mats.push(m), m)
  const trackTex = <X extends T.Texture>(t: X): X => (texs.push(t), t)

  // Procedural painted textures
  const discTex = trackTex(sunflowerDiscTexture())
  const grassTex = trackTex(grassTexture())
  const shadowTex = trackTex(contactShadowTexture())
  const honeyPotTex = trackTex(ceramicPotTexture('#f2b94e', '#fff2cf', '#f7cf78'))
  const cloudPotTex = trackTex(ceramicPotTexture('#fcf8ef', '#a6d4f2', '#ffffff'))
  const bluePotTex = trackTex(ceramicPotTexture('#6aa5cf', '#f5d27a', '#8fc0e0'))

  const islandBaseGeo = trackGeo(
    new T.LatheGeometry(
      [
        new T.Vector2(0.01, -1.28),
        new T.Vector2(0.32, -1.16),
        new T.Vector2(0.84, -0.82),
        new T.Vector2(1.42, -0.44),
        new T.Vector2(1.88, -0.16),
        new T.Vector2(2.04, 0.02),
        new T.Vector2(1.85, 0.06)
      ],
      36
    )
  )
  const grassCapGeo = trackGeo(
    new T.LatheGeometry(
      [
        new T.Vector2(0.0, 0.16),
        new T.Vector2(0.95, 0.145),
        new T.Vector2(1.68, 0.095),
        new T.Vector2(2.02, 0.02),
        new T.Vector2(1.98, -0.055),
        new T.Vector2(1.78, -0.09)
      ],
      36
    )
  )
  const shadowPlaneGeo = trackGeo(new T.PlaneGeometry(1, 1))
  const potGeo = trackGeo(createLathePotGeo(1))
  const soilGeo = trackGeo(new T.SphereGeometry(0.28, 16, 10))
  const stoneGeo = trackGeo(new T.CylinderGeometry(0.22, 0.25, 0.055, 16))
  const postGeo = trackGeo(new T.CylinderGeometry(0.042, 0.046, 0.56, 10))
  const finialGeo = trackGeo(new T.SphereGeometry(0.055, 10, 8))
  const stemGeo = trackGeo(new T.CylinderGeometry(0.026, 0.036, 0.72, 8))
  const sunPetalOuterGeo = trackGeo(createCurvedPetalGeo(0.28, 0.13, 0.05, 0.9))
  const sunPetalInnerGeo = trackGeo(createCurvedPetalGeo(0.22, 0.11, 0.06, 0.8))
  const daisyPetalGeo = trackGeo(createCurvedPetalGeo(0.24, 0.092, 0.045, 0.5))
  const tulipPetalGeo = trackGeo(createCurvedPetalGeo(0.32, 0.19, 0.09, 2.2))
  const leafGeo = trackGeo(createCurvedPetalGeo(0.34, 0.17, 0.06, 0.6))
  const discGeo = trackGeo(new T.SphereGeometry(0.22, 22, 14))
  const daisyCenterGeo = trackGeo(new T.SphereGeometry(0.11, 16, 10))
  const dropletGeo = trackGeo(new T.OctahedronGeometry(0.048, 1))
  const grassBladeGeo = trackGeo(createCurvedPetalGeo(0.16, 0.05, 0.04, 0.4))
  const tinyFlowerGeo = trackGeo(new T.SphereGeometry(0.042, 8, 6))

  // Materials
  const soilIslandMat = trackMat(new T.MeshStandardMaterial({ color: '#c48356', roughness: 0.9 }))
  const grassMat = trackMat(new T.MeshStandardMaterial({ map: grassTex, roughness: 0.88 }))
  const shadowMat = trackMat(
    new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9 })
  )
  const woodWhiteMat = trackMat(new T.MeshStandardMaterial({ color: '#fff8ec', roughness: 0.72 }))
  const vineMat = trackMat(new T.MeshStandardMaterial({ color: '#5b8c49', roughness: 0.78 }))
  const blossomPinkMat = trackMat(new T.MeshStandardMaterial({ color: '#f7a6ad', roughness: 0.55 }))
  const blossomCreamMat = trackMat(new T.MeshStandardMaterial({ color: '#fff3d6', roughness: 0.58 }))
  const stoneMat = trackMat(new T.MeshStandardMaterial({ color: '#e8dfd1', roughness: 0.85 }))
  const dirtMat = trackMat(new T.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.95 }))
  const stemMat = trackMat(new T.MeshStandardMaterial({ color: '#568542', roughness: 0.78 }))
  const sunOuterMat = trackMat(
    new T.MeshStandardMaterial({ color: '#ffca28', roughness: 0.46, side: T.DoubleSide })
  )
  const sunInnerMat = trackMat(
    new T.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.48, side: T.DoubleSide })
  )
  const sunDiscMat = trackMat(new T.MeshStandardMaterial({ map: discTex, roughness: 0.84 }))
  const daisyPetalMat = trackMat(
    new T.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.55, side: T.DoubleSide })
  )
  const daisyCenterMat = trackMat(new T.MeshStandardMaterial({ color: '#f7b72a', roughness: 0.52 }))
  const tulipOuterMat = trackMat(
    new T.MeshStandardMaterial({ color: '#f58478', roughness: 0.48, side: T.DoubleSide })
  )
  const tulipInnerMat = trackMat(
    new T.MeshStandardMaterial({ color: '#ffafa3', roughness: 0.45, side: T.DoubleSide })
  )
  const potMats = [
    trackMat(new T.MeshStandardMaterial({ map: honeyPotTex, roughness: 0.36, metalness: 0.04 })),
    trackMat(new T.MeshStandardMaterial({ map: cloudPotTex, roughness: 0.32, metalness: 0.03 })),
    trackMat(new T.MeshStandardMaterial({ map: bluePotTex, roughness: 0.34, metalness: 0.04 }))
  ]
  const canMat = trackMat(new T.MeshStandardMaterial({ color: '#78b8db', roughness: 0.3, metalness: 0.22 }))
  const canTrimMat = trackMat(new T.MeshStandardMaterial({ color: '#f7d586', roughness: 0.32, metalness: 0.48 }))
  const dropletMat = trackMat(
    new T.MeshStandardMaterial({
      color: '#6ec6ff',
      emissive: '#38a3f1',
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.9,
      roughness: 0.12
    })
  )
  const grassBladeMat = trackMat(
    new T.MeshStandardMaterial({ color: '#7ab357', roughness: 0.8, side: T.DoubleSide })
  )
  const wildflowerMat = trackMat(new T.MeshStandardMaterial({ color: '#fff9e6', roughness: 0.5 }))

  const addShadow = (parentObj: T.Object3D, x: number, y: number, z: number, sx: number, sz = sx) => {
    const s = new T.Mesh(shadowPlaneGeo, shadowMat)
    s.rotation.x = -PI / 2
    s.position.set(x, y, z)
    s.scale.set(sx, sz, 1)
    parentObj.add(s)
  }

  // ── 1. Sculpted Floating Diorama Island ──
  const island = group(root)
  const earth = new T.Mesh(islandBaseGeo, soilIslandMat)
  const grass = new T.Mesh(grassCapGeo, grassMat)
  island.add(earth, grass)

  // Cobblestone terrace pad for hero pot + gentle winding path forward
  const centerPad = new T.Mesh(stoneGeo, stoneMat)
  centerPad.position.set(0, 0.165, -0.04)
  centerPad.scale.set(2.35, 1.0, 2.1)
  island.add(centerPad)

  const pathCoords: readonly [number, number, number][] = [
    [-0.14, 0.145, 0.62],
    [0.08, 0.135, 0.96],
    [-0.08, 0.115, 1.32],
    [0.14, 0.095, 1.6]
  ]
  pathCoords.forEach(([x, y, z], i) => {
    const st = new T.Mesh(stoneGeo, stoneMat)
    st.position.set(x, y, z)
    st.scale.set(0.88 - i * 0.06, 0.72, 0.74 - i * 0.04)
    st.rotation.y = i * 0.55
    island.add(st)
  })

  // ── 2. Low Puffy Cloud Skirt cradling the island base ──
  const cloudSkirt = group(island, 0, -0.46, 0)
  for (let i = 0; i < 10; i++) {
    const a = (i * PI * 2) / 10
    const rad = 1.48 + (i % 2) * 0.24
    const size = 0.52 + (i % 3) * 0.09
    ball(cloudSkirt, i % 2 === 0 ? '#fffdf8' : '#eaf5ff', cos(a) * rad, (i % 2) * 0.08 - 0.14, sin(a) * rad * 0.9, size, size * 0.58, size * 0.92)
  }
  batch(cloudSkirt)

  // Floating decorative background cloud wisps reacting gently to tier selection
  const tierCloudA = group(root, -2.05, 0.68, -1.25)
  ball(tierCloudA, '#fffdf9', 0, 0, 0, 0.56, 0.24, 0.34)
  ball(tierCloudA, '#fffaf0', 0.42, -0.04, 0.06, 0.38, 0.2, 0.28)
  batch(tierCloudA)

  const tierCloudB = group(root, 2.02, 0.92, -1.05)
  ball(tierCloudB, '#fffdf9', 0, 0, 0, 0.5, 0.22, 0.3)
  ball(tierCloudB, '#eaf5ff', -0.38, -0.05, 0.06, 0.34, 0.18, 0.25)
  batch(tierCloudB)

  // ── 3. White Storybook Garden Arch & Curved Fence ──
  const archCurve = new T.CatmullRomCurve3([
    new T.Vector3(-1.12, 0.08, -0.96),
    new T.Vector3(-1.1, 1.32, -0.96),
    new T.Vector3(-0.78, 1.98, -0.94),
    new T.Vector3(0, 2.26, -0.94),
    new T.Vector3(0.78, 1.98, -0.94),
    new T.Vector3(1.1, 1.32, -0.96),
    new T.Vector3(1.12, 0.08, -0.96)
  ])
  const archGeo = trackGeo(new T.TubeGeometry(archCurve, 40, 0.052, 8, false))
  island.add(new T.Mesh(archGeo, woodWhiteMat))

  // Climbing vine wrapping gracefully around the trellis arch
  const vinePts: T.Vector3[] = []
  for (let i = 0; i <= 26; i++) {
    const u = i / 26
    const p = archCurve.getPoint(u)
    const swirl = u * PI * 6
    vinePts.push(new T.Vector3(p.x + cos(swirl) * 0.078, p.y + sin(swirl) * 0.03, p.z + sin(swirl) * 0.078))
  }
  const vineCurve = new T.CatmullRomCurve3(vinePts)
  const vineGeo = trackGeo(new T.TubeGeometry(vineCurve, 42, 0.022, 6, false))
  island.add(new T.Mesh(vineGeo, vineMat))

  // Delicate leaves & pastel blossoms clinging to the arch
  for (let i = 2; i <= 24; i += 2) {
    const pt = vineCurve.getPoint(i / 26)
    const lf = new T.Mesh(leafGeo, vineMat)
    lf.position.copy(pt)
    lf.scale.setScalar(0.36)
    lf.rotation.set(0.3, i * 0.7, (i % 4 === 0 ? 1 : -1) * 0.9)
    island.add(lf)
    if (i % 4 === 0) {
      const fl = new T.Mesh(tinyFlowerGeo, i % 8 === 0 ? blossomPinkMat : blossomCreamMat)
      fl.position.set(pt.x, pt.y + 0.04, pt.z + 0.045)
      fl.scale.setScalar(1.35)
      island.add(fl)
    }
  }

  // Two mini picket fence wings flanking the arch
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const px = side * (1.36 + k * 0.28)
      const pz = -0.66 + k * 0.34
      const post = new T.Mesh(postGeo, woodWhiteMat)
      post.position.set(px, 0.32, pz)
      const cap = new T.Mesh(finialGeo, woodWhiteMat)
      cap.position.set(px, 0.62, pz)
      island.add(post, cap)
      addShadow(island, px, 0.14, pz, 0.22)
    }
    const railPath = new T.CatmullRomCurve3([
      new T.Vector3(side * 1.12, 0.42, -0.94),
      new T.Vector3(side * 1.36, 0.4, -0.66),
      new T.Vector3(side * 1.64, 0.38, -0.32)
    ])
    island.add(new T.Mesh(trackGeo(new T.TubeGeometry(railPath, 16, 0.026, 6, false)), woodWhiteMat))
  }

  // ── 4. Instanced Grass Tufts & Tiny Wildflowers (only 2 draw calls!) ──
  const dummy = new T.Object3D()
  const grassInst = new T.InstancedMesh(grassBladeGeo, grassBladeMat, GRASS_TUFT_COUNT)
  for (let i = 0; i < GRASS_TUFT_COUNT; i++) {
    const a = T.MathUtils.seededRandom(310 + i * 3) * PI * 2
    const r = 0.72 + T.MathUtils.seededRandom(310 + i * 3 + 1) * 1.08
    const gx = cos(a) * r
    const gz = sin(a) * r * 0.88
    dummy.position.set(gx, 0.11, gz)
    dummy.rotation.set(0.35 + T.MathUtils.seededRandom(500 + i) * 0.4, a, (i % 2 === 0 ? 1 : -1) * 0.2)
    dummy.scale.setScalar(0.65 + T.MathUtils.seededRandom(600 + i) * 0.55)
    dummy.updateMatrix()
    grassInst.setMatrixAt(i, dummy.matrix)
  }
  island.add(grassInst)

  const wildInst = new T.InstancedMesh(tinyFlowerGeo, wildflowerMat, WILDFLOWER_COUNT)
  const colorScratch = new T.Color()
  const wfColors = ['#fffdf7', '#ffe285', '#ffb3ba', '#d7efff'] as const
  for (let i = 0; i < WILDFLOWER_COUNT; i++) {
    const a = T.MathUtils.seededRandom(710 + i * 3) * PI * 2
    const r = 0.82 + T.MathUtils.seededRandom(710 + i * 3 + 1) * 0.96
    dummy.position.set(cos(a) * r, 0.165, sin(a) * r * 0.86)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(1, 0.65, 1)
    dummy.updateMatrix()
    wildInst.setMatrixAt(i, dummy.matrix)
    colorScratch.set(wfColors[i % wfColors.length])
    wildInst.setColorAt(i, colorScratch)
  }
  wildInst.instanceColor!.needsUpdate = true
  island.add(wildInst)

  // ── 5. Detailed Sculpted Flower Builders ──
  const buildFlower = (parentPivot: T.Group, kind: GardenSpecies): T.Group => {
    const g = group(parentPivot, 0, 0.5, 0)
    const stem = new T.Mesh(stemGeo, stemMat)
    stem.position.y = 0.34
    g.add(stem)

    // Two expressive curved leaves embracing the stem
    for (const side of [-1, 1]) {
      const lf = new T.Mesh(leafGeo, stemMat)
      lf.position.set(side * 0.03, 0.24 + (side > 0 ? 0.05 : 0), 0.02)
      lf.rotation.set(0.75, side * 0.35, side * -0.95)
      lf.scale.setScalar(side > 0 ? 0.92 : 0.84)
      g.add(lf)
    }

    if (kind === GARDEN_SPECIES.SUNFLOWER) {
      const head = group(g, 0, 0.72, 0.05)
      head.rotation.x = -0.32
      // Fibonacci textured seed disc
      const disc = new T.Mesh(discGeo, sunDiscMat)
      disc.scale.set(1, 1, 0.42)
      head.add(disc)
      // 10 outer golden petals + 10 offset warm amber inner petals
      for (let i = 0; i < 10; i++) {
        const a = (i * PI * 2) / 10
        const pOut = new T.Mesh(sunPetalOuterGeo, sunOuterMat)
        pOut.position.set(cos(a) * 0.145, sin(a) * 0.145, -0.025)
        pOut.rotation.z = a - PI / 2
        pOut.rotation.x = 0.22
        head.add(pOut)

        const a2 = a + PI / 10
        const pIn = new T.Mesh(sunPetalInnerGeo, sunInnerMat)
        pIn.position.set(cos(a2) * 0.155, sin(a2) * 0.155, -0.005)
        pIn.rotation.z = a2 - PI / 2
        pIn.rotation.x = 0.1
        head.add(pIn)
      }
    } else if (kind === GARDEN_SPECIES.DAISY) {
      const head = group(g, 0, 0.7, 0.05)
      head.rotation.x = -0.34
      const center = new T.Mesh(daisyCenterGeo, daisyCenterMat)
      center.scale.set(1.05, 1.05, 0.56)
      head.add(center)
      for (let i = 0; i < 10; i++) {
        const a = (i * PI * 2) / 10
        const p = new T.Mesh(daisyPetalGeo, daisyPetalMat)
        p.position.set(cos(a) * 0.08, sin(a) * 0.08, -0.015)
        p.rotation.z = a - PI / 2
        p.rotation.x = 0.24
        head.add(p)
      }
    } else {
      // Sculpted layered Tulip cup (3 inner + 3 outer curved petals)
      const head = group(g, 0, 0.62, 0)
      for (let i = 0; i < 3; i++) {
        const a = (i * PI * 2) / 3
        const pOut = new T.Mesh(tulipPetalGeo, tulipOuterMat)
        pOut.position.set(cos(a) * 0.06, -0.02, sin(a) * 0.06)
        pOut.rotation.set(0.28, -a + PI / 2, 0)
        head.add(pOut)

        const a2 = a + PI / 3
        const pIn = new T.Mesh(tulipPetalGeo, tulipInnerMat)
        pIn.position.set(cos(a2) * 0.045, 0, sin(a2) * 0.045)
        pIn.rotation.set(0.18, -a2 + PI / 2, 0)
        pIn.scale.setScalar(0.92)
        head.add(pIn)
      }
    }

    return g
  }

  // ── 6. Three Handcrafted Ceramic Pots in a Golden-Ratio Triangle ──
  const potSpecs = [
    { x: 0, y: 0.19, z: -0.06, scale: 1.06, rotY: 0, matIdx: 0, isHero: true, defaultSpecies: 0 },
    { x: -0.94, y: 0.135, z: 0.34, scale: 0.84, rotY: 0.28, matIdx: 1, isHero: false, defaultSpecies: 1 },
    { x: 0.96, y: 0.13, z: 0.28, scale: 0.86, rotY: -0.26, matIdx: 2, isHero: false, defaultSpecies: 2 }
  ] as const

  const speciesOrder: readonly GardenSpecies[] = [
    GARDEN_SPECIES.SUNFLOWER,
    GARDEN_SPECIES.DAISY,
    GARDEN_SPECIES.TULIP
  ]

  const slots: FlowerSlot[] = potSpecs.map((spec, idx) => {
    const potGroup = group(island, spec.x, spec.y, spec.z)
    potGroup.rotation.y = spec.rotY
    potGroup.scale.setScalar(spec.scale)

    addShadow(island, spec.x, spec.y - 0.005, spec.z, 0.85 * spec.scale)

    const body = new T.Mesh(potGeo, potMats[spec.matIdx])
    const dirt = new T.Mesh(soilGeo, dirtMat)
    dirt.position.y = 0.49
    dirt.scale.set(1, 0.24, 1)
    potGroup.add(body, dirt)

    const pivot = group(potGroup)
    const speciesMeshes = speciesOrder.map((kind, sIdx) => {
      const m = buildFlower(pivot, kind)
      m.visible = sIdx === spec.defaultSpecies
      return m
    })

    return {
      pivot,
      speciesMeshes,
      baseScale: 1,
      phase: idx * 1.35,
      isHero: spec.isHero
    }
  })

  // ── 7. Charming Ceramic Watering Can (rests beside the pad, lifts & pours on tap!) ──
  const canHomePos = new T.Vector3(1.16, 0.16, 0.92)
  const canGroup = group(island, canHomePos.x, canHomePos.y, canHomePos.z)
  canGroup.rotation.y = -0.62
  addShadow(island, canHomePos.x, 0.135, canHomePos.z, 0.54)

  const canBodyGeo = trackGeo(
    new T.LatheGeometry(
      [
        new T.Vector2(0.01, 0),
        new T.Vector2(0.18, 0),
        new T.Vector2(0.21, 0.14),
        new T.Vector2(0.19, 0.34),
        new T.Vector2(0.14, 0.4),
        new T.Vector2(0.16, 0.42)
      ],
      20
    )
  )
  canGroup.add(new T.Mesh(canBodyGeo, canMat))
  const spoutCurve = new T.CatmullRomCurve3([
    new T.Vector3(-0.16, 0.12, 0),
    new T.Vector3(-0.34, 0.22, 0),
    new T.Vector3(-0.46, 0.36, 0)
  ])
  canGroup.add(new T.Mesh(trackGeo(new T.TubeGeometry(spoutCurve, 16, 0.03, 8, false)), canMat))
  const roseHead = new T.Mesh(trackGeo(new T.CylinderGeometry(0.068, 0.034, 0.055, 14)), canTrimMat)
  roseHead.position.set(-0.48, 0.38, 0)
  roseHead.rotation.z = 0.72
  canGroup.add(roseHead)
  const handleCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.16, 0.34, 0),
    new T.Vector3(0.32, 0.36, 0),
    new T.Vector3(0.34, 0.18, 0),
    new T.Vector3(0.19, 0.08, 0)
  ])
  canGroup.add(new T.Mesh(trackGeo(new T.TubeGeometry(handleCurve, 16, 0.024, 8, false)), canTrimMat))

  // ── 8. Single-draw-call InstancedMesh sparkling water droplets ──
  const droplets = new T.InstancedMesh(dropletGeo, dropletMat, DROPLET_COUNT)
  droplets.visible = false
  droplets.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(droplets)

  const dropletSeeds = Array.from({ length: DROPLET_COUNT }, (_, i) => ({
    spreadX: (T.MathUtils.seededRandom(840 + i * 3) - 0.5) * 0.48,
    spreadZ: (T.MathUtils.seededRandom(840 + i * 3 + 1) - 0.5) * 0.44,
    delay: T.MathUtils.seededRandom(840 + i * 3 + 2) * 0.55
  }))

  // ── 9. Sunlit Golden Pollen Motes (single InstancedMesh draw call!) ──
  const pollenCount = 16
  const pollenGeo = trackGeo(new T.SphereGeometry(0.026, 6, 5))
  const pollenMat = trackMat(
    new T.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.78 })
  )
  const pollenInst = new T.InstancedMesh(pollenGeo, pollenMat, pollenCount)
  pollenInst.instanceMatrix.setUsage(T.DynamicDrawUsage)
  island.add(pollenInst)
  const pollenSeeds = Array.from({ length: pollenCount }, (_, i) => ({
    radius: 0.55 + T.MathUtils.seededRandom(960 + i * 3) * 1.15,
    angle: T.MathUtils.seededRandom(960 + i * 3 + 1) * PI * 2,
    height: 0.55 + T.MathUtils.seededRandom(960 + i * 3 + 2) * 1.45,
    speed: 0.25 + T.MathUtils.seededRandom(990 + i) * 0.35
  }))

  // ── 10. Two Delicate Storybook Butterflies fluttering by the arch ──
  const bfWingGeo = trackGeo(createCurvedPetalGeo(0.14, 0.1, 0.02, 0.2))
  const bfMats = [
    trackMat(new T.MeshStandardMaterial({ color: '#ffd97d', roughness: 0.45, side: T.DoubleSide })),
    trackMat(new T.MeshStandardMaterial({ color: '#c4e4ff', roughness: 0.45, side: T.DoubleSide }))
  ]
  const gardenButterflies = [0, 1].map((idx) => {
    const body = group(island)
    const wingL = new T.Mesh(bfWingGeo, bfMats[idx])
    const wingR = new T.Mesh(bfWingGeo, bfMats[idx])
    wingL.rotation.set(-PI / 2, 0, PI / 2)
    wingR.rotation.set(-PI / 2, 0, -PI / 2)
    body.add(wingL, wingR)
    return { body, wingL, wingR, idx }
  })

  // Soft sunlit sky aura behind the diorama
  const haloMat = new T.SpriteMaterial({
    map: glow,
    color: GARDEN_TIERS[1].haloHex,
    opacity: 0,
    transparent: true,
    depthWrite: false
  })
  const halo = new T.Sprite(haloMat)
  halo.position.set(0, 0.65, -1.65)
  halo.scale.setScalar(7.2)
  root.add(halo)

  // Translucent sparkling water ripple ring expanding over the hero stone pad when watering
  const waterRippleGeo = trackGeo(new T.RingGeometry(0.46, 0.54, 48))
  const waterRippleMat = trackMat(
    new T.MeshBasicMaterial({
      color: '#7cd1ff',
      transparent: true,
      opacity: 0,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  const waterRipple = new T.Mesh(waterRippleGeo, waterRippleMat)
  waterRipple.rotation.x = -PI / 2
  waterRipple.position.set(0, 0.21, -0.04)
  waterRipple.visible = false
  island.add(waterRipple)

  const haloTarget = new T.Color(GARDEN_TIERS[1].haloHex)
  const dropletScratch = new T.Object3D()
  const pollenScratch = new T.Object3D()

  let currentHeight = 0
  let speciesSwapAge = 10
  let lastSpecies: GardenSpecies | null = null

  return {
    root,
    island,
    canGroup,
    update(
      p: number,
      t: number,
      dt: number,
      still: boolean,
      activeTier: number,
      activeSpecies: GardenSpecies,
      waterAge: number
    ) {
      // Dedicated clean Garden chapter window (p=3): exits cleanly BEFORE Basket rises at p=3.52!
      const show = ease(p, 2.52, 2.9) * (1 - ease(p, 3.1, 3.45))
      root.visible = show > 0.015
      if (!root.visible) return

      // Smooth tier altitude + halo color shift (Tầng 1 warm, Tầng 2 sky blue, Tầng 3 dawn blush)
      const tierIdx = clamp(activeTier, 0, GARDEN_TIERS.length - 1)
      const tier = GARDEN_TIERS[tierIdx]
      const targetH = tier.elevationOffset
      currentHeight = still ? targetH : damp(currentHeight, targetH, 6.5, dt)
      haloTarget.set(tier.haloHex)
      haloMat.color.lerp(haloTarget, still ? 1 : clamp(dt * 5, 0, 1))
      haloMat.opacity = show * 0.62

      // Centered cleanly at focal zone (camera.setViewOffset places world origin on the open left half!)
      const enterDrop = (1 - show) * -0.78
      root.position.set(0.08, -0.52 + currentHeight + enterDrop, -0.05)
      root.scale.setScalar(0.86 + show * 0.19)
      root.rotation.y = -0.14 + (p - 3) * 0.34 + (still ? 0 : sin(t * 0.36) * 0.045)

      island.position.y = still ? 0 : sin(t * 0.9) * 0.042
      tierCloudA.position.y = 0.62 - currentHeight * 0.8 + (still ? 0 : cos(t * 0.55) * 0.06)
      tierCloudB.position.y = 0.88 + currentHeight * 0.7 + (still ? 0 : sin(t * 0.62 + 1) * 0.06)

      // Swap hero pot's flower species with a silky vertical rise (zero zoom-bounce!)
      if (lastSpecies !== activeSpecies) {
        if (lastSpecies !== null) speciesSwapAge = 0
        lastSpecies = activeSpecies
        const chosenIdx = SPECIES_INDEX[activeSpecies]
        slots[0].speciesMeshes.forEach((m, sIdx) => {
          m.visible = sIdx === chosenIdx
        })
      }
      if (!still && speciesSwapAge < 0.55) {
        speciesSwapAge += dt
      }
      const swapEase = still || speciesSwapAge >= 0.55 ? 1 : ease(speciesSwapAge, 0, 0.55)
      slots[0].pivot.position.y = (1 - swapEase) * -0.16

      // Animated ceramic watering can lift -> pour -> return
      const watering = waterAge >= 0 && waterAge < 1.55
      if (watering && !still) {
        const lift = sin(PI * clamp(waterAge / 1.55, 0, 1))
        const pour = smoothBell(waterAge, 0.22, 1.32)
        canGroup.position.set(
          canHomePos.x - lift * 0.34,
          canHomePos.y + lift * 1.18,
          canHomePos.z - lift * 0.54
        )
        canGroup.rotation.set(0, -0.62 + lift * 0.45, pour * 0.62)
      } else {
        canGroup.position.copy(canHomePos)
        canGroup.rotation.set(0, -0.62, 0)
      }

      // Expanding water ripple on the stone pad synchronized with droplet impact
      const rippleProgress = waterAge >= 0.42 && waterAge < 1.48 ? (waterAge - 0.42) / 1.06 : -1
      if (rippleProgress >= 0 && !still) {
        waterRipple.visible = true
        waterRipple.scale.setScalar(0.85 + rippleProgress * 1.9)
        waterRippleMat.opacity = (1 - rippleProgress) * 0.72
      } else {
        waterRipple.visible = false
      }

      // Flowers sway softly in breeze & bloom gently upward when watered
      const bloomPulse = watering ? sin(PI * clamp(waterAge / 1.55, 0, 1)) * 0.1 : 0
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i]
        s.pivot.scale.setScalar(s.baseScale * (1 + (s.isHero ? bloomPulse : bloomPulse * 0.45)))
        s.pivot.rotation.z = still ? 0 : sin(t * 1.35 + s.phase) * 0.048
      }

      // Sparkling droplets cascading from the tilted spout straight onto the hero pot
      droplets.visible = watering && !still
      if (droplets.visible) {
        for (let i = 0; i < DROPLET_COUNT; i++) {
          const d = dropletSeeds[i]
          const age = waterAge - 0.18 - d.delay
          if (age <= 0 || age >= 0.72) {
            dropletScratch.scale.setScalar(0)
          } else {
            const u = age / 0.72
            dropletScratch.position.set(
              0.24 - u * 0.32 + d.spreadX * u,
              1.18 - u * 0.92,
              0.16 + d.spreadZ * u
            )
            dropletScratch.rotation.set(u * 3, t * 2 + i, 0)
            dropletScratch.scale.setScalar(sin(PI * u) * 0.95)
          }
          dropletScratch.updateMatrix()
          droplets.setMatrixAt(i, dropletScratch.matrix)
        }
        droplets.instanceMatrix.needsUpdate = true
      }

      // Drifting golden pollen motes lazily orbiting the blooms
      if (!still) {
        for (let i = 0; i < pollenCount; i++) {
          const ps = pollenSeeds[i]
          const a = ps.angle + t * ps.speed * 0.45
          const bob = sin(t * ps.speed * 2.1 + i) * 0.14
          pollenScratch.position.set(cos(a) * ps.radius, ps.height + bob, sin(a) * ps.radius * 0.72)
          const pulse = 0.6 + 0.4 * sin(t * 2.4 + i * 1.7)
          pollenScratch.scale.setScalar(pulse)
          pollenScratch.updateMatrix()
          pollenInst.setMatrixAt(i, pollenScratch.matrix)
        }
        pollenInst.instanceMatrix.needsUpdate = true
      }

      // Two playful butterflies circling gracefully above the white trellis arch
      gardenButterflies.forEach(({ body, wingL, wingR, idx }) => {
        const speed = idx === 0 ? 0.62 : -0.52
        const a = t * speed + idx * 2.4
        body.position.set(
          sin(a) * (idx === 0 ? 1.15 : 0.85),
          1.45 + cos(a * 2) * 0.24 + idx * 0.35,
          -0.18 + cos(a) * 0.55
        )
        body.rotation.y = Math.atan2(-sin(a), cos(a)) + (speed < 0 ? PI : 0)
        const flap = still ? 0.45 : sin(t * (13 + idx * 3)) * 0.72
        wingL.rotation.x = -PI / 2 + flap
        wingR.rotation.x = -PI / 2 - flap
      })
    },
    dispose() {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      texs.forEach((t) => t.dispose())
    }
  }
}

function smoothBell(t: number, start: number, end: number) {
  if (t <= start || t >= end) return 0
  return sin(PI * ((t - start) / (end - start)))
}
