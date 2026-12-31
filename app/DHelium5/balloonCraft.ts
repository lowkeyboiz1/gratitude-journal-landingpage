import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { BASKET_DROP_MODE, MAX_VISIBLE_BASKET_STARS, type BasketDropMode } from '@landingpage/app/DHelium5/constants'
import type { MaterialTextureSet, SilkTextureSet } from '@landingpage/app/DHelium5/textures'

const { PI, sin, cos, abs, pow, sign } = Math
const TAU = PI * 2

// Classic Montgolfier teardrop silhouette spline (r, y)
const BALLOON_SPLINE = new T.SplineCurve([
  new T.Vector2(0.60, 2.08),
  new T.Vector2(0.76, 2.42),
  new T.Vector2(1.24, 3.04),
  new T.Vector2(1.90, 3.84),
  new T.Vector2(2.40, 4.66),
  new T.Vector2(2.58, 5.26),
  new T.Vector2(2.34, 5.92),
  new T.Vector2(1.66, 6.48),
  new T.Vector2(0.84, 6.84),
  new T.Vector2(0.01, 6.96)
])

const GORE_COUNT = 16

const sampleBalloon = (v: number): { r: number; y: number } => {
  const p = BALLOON_SPLINE.getPoint(T.MathUtils.clamp(v, 0, 1))
  return { r: Math.max(0.005, p.x), y: p.y }
}

const goreBulgeFactor = (theta: number, v: number): number => {
  const seam = abs(sin((theta * GORE_COUNT) / 2))
  const pillow = pow(seam, 0.56)
  const envelope = sin(T.MathUtils.clamp(v, 0, 1) * PI)
  return 1.0 + 0.048 * pillow * (0.28 + 0.72 * envelope)
}

const basketSuperPoint = (angle: number, halfWidth: number): { x: number; z: number } => {
  const c = cos(angle)
  const s = sin(angle)
  const exp = 0.68
  return {
    x: sign(c) * pow(abs(c), exp) * halfWidth,
    z: sign(s) * pow(abs(s), exp) * halfWidth
  }
}

const createSpanRod = (pA: T.Vector3, pB: T.Vector3, radius: number, material: T.Material, seg = 8): T.Mesh => {
  const dir = new T.Vector3().subVectors(pB, pA)
  const len = Math.max(0.001, dir.length())
  const geo = new T.CylinderGeometry(radius, radius, len, seg)
  const mesh = new T.Mesh(geo, material)
  mesh.position.addVectors(pA, pB).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
  return mesh
}

export const createOrigamiStarGeometry = (outerR = 0.16, innerR = 0.072, thickness = 0.068): T.BufferGeometry => {
  const pts: T.Vector3[] = []
  const indices: number[] = []
  const n = 5
  // Front & back apex vertices
  pts.push(new T.Vector3(0, 0, thickness)) // 0 front apex
  pts.push(new T.Vector3(0, 0, -thickness)) // 1 back apex
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const a = (i / (n * 2)) * TAU + PI / 2
    pts.push(new T.Vector3(cos(a) * r, sin(a) * r, 0))
  }
  const ring = n * 2
  for (let i = 0; i < ring; i++) {
    const a = 2 + i
    const b = 2 + ((i + 1) % ring)
    indices.push(0, a, b) // front face
    indices.push(1, b, a) // back face
  }
  const flatPos: number[] = []
  for (const v of pts) flatPos.push(v.x, v.y, v.z)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(flatPos, 3))
  geo.setIndex(indices)
  const faceted = geo.toNonIndexed()
  faceted.computeVertexNormals()
  geo.dispose()
  return faceted
}

const createEnvelopeGeometry = (): T.BufferGeometry => {
  const uSeg = 128
  const vSeg = 56
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const { r: baseR, y } = sampleBalloon(v)
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const theta = u * TAU
      const rad = baseR * goreBulgeFactor(theta, v)
      positions.push(cos(theta) * rad, y, sin(theta) * rad)
      uvs.push(u, v)
    }
  }

  const stride = uSeg + 1
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * stride + i
      const b = a + stride
      // Verify outward winding: (a, b, a+1) with theta CW from +Y gives +normal outward
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const createWovenBasketGeometry = (bottomHalf: number, topHalf: number, yBottom: number, yTop: number): T.BufferGeometry => {
  const uSeg = 88
  const vSeg = 26
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const y = T.MathUtils.lerp(yBottom, yTop, v)
    const curve = sin(v * PI * 0.5) * 0.14 + 0.86 * v
    const hw = T.MathUtils.lerp(bottomHalf, topHalf, curve)
    const rowWave = sin(v * 14 * PI)
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const angle = u * TAU
      const base = basketSuperPoint(angle, hw)
      const len = Math.max(0.001, Math.hypot(base.x, base.z))
      const weaveRelief = 0.014 * sin(angle * 24 + Math.floor(v * 14) * PI) * abs(rowWave)
      const scale = (len + weaveRelief) / len
      positions.push(base.x * scale, y, base.z * scale)
      uvs.push(u * 2, v)
    }
  }

  const stride = uSeg + 1
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * stride + i
      const b = a + stride
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const createSuperEllipseRingCurve = (halfWidth: number, y: number, samples = 72): T.CatmullRomCurve3 => {
  const pts: T.Vector3[] = []
  for (let i = 0; i < samples; i++) {
    const p = basketSuperPoint((i / samples) * TAU, halfWidth)
    pts.push(new T.Vector3(p.x, y, p.z))
  }
  return new T.CatmullRomCurve3(pts, true)
}

const createLambCompanion = (
  brassMat: T.Material,
  onEarWiggle: () => void
): { root: T.Group; update: (time: number, tapAge: number, glowAmt: number) => void } => {
  const root = new T.Group()
  root.name = 'cloud_lamb_companion'
  void brassMat
  void onEarWiggle

  const woolMat = new T.MeshStandardMaterial({
    color: '#f5ede0',
    roughness: 0.94,
    metalness: 0.0
  })
  const woolShadeMat = new T.MeshStandardMaterial({
    color: '#dfd0bc',
    roughness: 0.96,
    metalness: 0.0
  })
  const faceMat = new T.MeshStandardMaterial({
    color: '#d4a680',
    roughness: 0.78
  })
  const eyeMat = new T.MeshStandardMaterial({
    color: '#251a14',
    roughness: 0.14,
    metalness: 0.1
  })
  const catchlightMat = new T.MeshBasicMaterial({ color: '#ffffff' })
  const blushMat = new T.MeshBasicMaterial({
    color: '#efa099',
    transparent: true,
    opacity: 0.65
  })
  const scarfMat = new T.MeshStandardMaterial({
    color: '#e29e3b',
    roughness: 0.78
  })
  const hoofMat = new T.MeshStandardMaterial({
    color: '#6e4e39',
    roughness: 0.68
  })

  // Fluffy cloud-wool body cluster
  const body = new T.Group()
  const puffOffsets: readonly (readonly [number, number, number, number])[] = [
    [0, 0.18, 0, 0.24],
    [-0.14, 0.2, 0.05, 0.16],
    [0.14, 0.2, 0.05, 0.16],
    [0, 0.23, -0.11, 0.18],
    [-0.11, 0.14, -0.1, 0.14],
    [0.11, 0.14, -0.1, 0.14],
    [0, 0.08, 0.04, 0.15]
  ]
  const puffGeo = new T.SphereGeometry(1, 16, 14)
  puffOffsets.forEach(([x, y, z, r], i) => {
    const puff = new T.Mesh(puffGeo, i % 3 === 1 ? woolShadeMat : woolMat)
    puff.position.set(x, y, z)
    puff.scale.setScalar(r)
    puff.castShadow = true
    body.add(puff)
  })
  root.add(body)

  // Head pivot
  const head = new T.Group()
  head.position.set(0, 0.34, 0.16)
  const skull = new T.Mesh(puffGeo, faceMat)
  skull.scale.set(0.165, 0.152, 0.155)
  skull.castShadow = true
  head.add(skull)

  // Top wool tuft crown
  const tuftOffsets: readonly (readonly [number, number, number, number])[] = [
    [0, 0.135, -0.02, 0.088],
    [-0.075, 0.115, 0.01, 0.068],
    [0.075, 0.115, 0.01, 0.068],
    [0, 0.125, 0.055, 0.058]
  ]
  for (const [x, y, z, r] of tuftOffsets) {
    const tuft = new T.Mesh(puffGeo, woolMat)
    tuft.position.set(x, y, z)
    tuft.scale.setScalar(r)
    head.add(tuft)
  }

  // Glossy eyes & catchlights
  const eyeGeo = new T.SphereGeometry(0.024, 12, 10)
  const catchGeo = new T.SphereGeometry(0.0085, 8, 8)
  for (const side of [-1, 1]) {
    const eye = new T.Mesh(eyeGeo, eyeMat)
    eye.position.set(side * 0.068, 0.018, 0.138)
    head.add(eye)
    const catchLight = new T.Mesh(catchGeo, catchlightMat)
    catchLight.position.set(side * 0.068 + 0.007, 0.026, 0.156)
    head.add(catchLight)

    const blush = new T.Mesh(new T.CircleGeometry(0.026, 12), blushMat)
    blush.position.set(side * 0.095, -0.026, 0.128)
    blush.rotation.y = side * 0.42
    head.add(blush)
  }

  // Cute tiny smile / snout
  const snout = new T.Mesh(new T.SphereGeometry(0.02, 10, 8), hoofMat)
  snout.scale.set(1.25, 0.72, 0.7)
  snout.position.set(0, -0.022, 0.149)
  head.add(snout)

  // Drooping ears (animated wiggle)
  const leftEar = new T.Group()
  leftEar.position.set(-0.145, 0.045, -0.01)
  const rightEar = new T.Group()
  rightEar.position.set(0.145, 0.045, -0.01)
  const earGeo = new T.SphereGeometry(0.068, 12, 10)
  const lEarMesh = new T.Mesh(earGeo, faceMat)
  lEarMesh.scale.set(0.55, 1.15, 0.42)
  lEarMesh.position.set(-0.025, -0.048, 0)
  lEarMesh.rotation.z = -0.35
  leftEar.add(lEarMesh)
  const rEarMesh = new T.Mesh(earGeo, faceMat)
  rEarMesh.scale.set(0.55, 1.15, 0.42)
  rEarMesh.position.set(0.025, -0.048, 0)
  rEarMesh.rotation.z = 0.35
  rightEar.add(rEarMesh)
  head.add(leftEar, rightEar)

  root.add(head)

  // Warm knitted honey scarf around neck + fluttering ribbon tail
  const scarfRing = new T.Mesh(new T.TorusGeometry(0.148, 0.036, 12, 28), scarfMat)
  scarfRing.position.set(0, 0.23, 0.115)
  scarfRing.rotation.x = PI / 2 - 0.28
  root.add(scarfRing)

  const tailPivot = new T.Group()
  tailPivot.position.set(0.11, 0.21, 0.21)
  const tailStrip = new T.Mesh(new RoundedBoxGeometry(0.058, 0.18, 0.018, 2, 0.008), scarfMat)
  tailStrip.position.set(0.01, -0.08, 0.01)
  tailStrip.rotation.z = 0.24
  tailPivot.add(tailStrip)
  root.add(tailPivot)

  // Little front paws resting happily atop the braided basket rim
  const pawGeo = new T.CapsuleGeometry(0.036, 0.065, 6, 10)
  for (const side of [-1, 1]) {
    const paw = new T.Mesh(pawGeo, hoofMat)
    paw.rotation.x = PI / 2 - 0.25
    paw.position.set(side * 0.092, 0.055, 0.23)
    root.add(paw)
  }

  return {
    root,
    update: (time: number, tapAge: number, glowAmt: number) => {
      const happyWave = tapAge >= 0 && tapAge < 1.35 ? sin(tapAge * 14) * Math.exp(-tapAge * 2.4) : 0
      head.rotation.y = sin(time * 0.65) * 0.12 + happyWave * 0.16
      head.rotation.z = sin(time * 0.42) * 0.04 + happyWave * 0.14
      head.position.y = 0.34 + abs(happyWave) * 0.035 + sin(time * 1.4) * 0.008
      leftEar.rotation.z = -0.08 + sin(time * 1.8) * 0.04 + happyWave * 0.36
      rightEar.rotation.z = 0.08 - sin(time * 1.8 + 0.5) * 0.04 - happyWave * 0.36
      tailPivot.rotation.z = sin(time * 2.3) * 0.14
      tailPivot.rotation.x = 0.18 + cos(time * 1.9) * 0.08
      body.scale.y = 1 + sin(time * 1.4) * 0.018
      // Subtle warm bounce on wool when basket lanterns glow
      woolMat.emissive.set('#ffcf86')
      woolMat.emissiveIntensity = glowAmt * 0.055
    }
  }
}

interface FlyingStarEntry {
  readonly group: T.Group
  readonly aura: T.Sprite
  readonly start: T.Vector3
  readonly ctrl: T.Vector3
  readonly end: T.Vector3
  active: boolean
  t: number
}

interface SparkEntry {
  readonly sprite: T.Sprite
  readonly vel: T.Vector3
  life: number
  maxLife: number
}

export interface GrandBalloonRig {
  readonly root: T.Group
  readonly basketHitGroup: T.Group
  readonly lambHitGroup: T.Group
  readonly burnerLight: T.PointLight
  readonly triggerStarBurst: (mode: BasketDropMode, currentStarCount: number) => void
  readonly triggerLambTap: () => void
  readonly syncVisibleStars: (count: number) => void
  readonly update: (
    time: number,
    dt: number,
    lanternStrength: number,
    rainComfort: number,
    hoveredBasket: boolean
  ) => void
  readonly dispose: () => void
}

export const createGrandBalloonRig = (
  silkTex: SilkTextureSet,
  rattanTex: MaterialTextureSet,
  linenTex: MaterialTextureSet,
  leatherTex: MaterialTextureSet,
  glowTex: T.CanvasTexture
): GrandBalloonRig => {
  const root = new T.Group()
  root.name = 'grand_gratitude_balloon'

  const brassMat = new T.MeshStandardMaterial({
    color: '#d9ab56',
    metalness: 0.86,
    roughness: 0.24
  })
  const agedBrassMat = new T.MeshStandardMaterial({
    color: '#a87b35',
    metalness: 0.82,
    roughness: 0.34
  })
  const copperMat = new T.MeshStandardMaterial({
    color: '#c97848',
    metalness: 0.88,
    roughness: 0.26
  })
  const walnutMat = new T.MeshStandardMaterial({
    color: '#4e2f1d',
    roughness: 0.56,
    metalness: 0.08
  })
  const leatherMat = new T.MeshStandardMaterial({
    map: leatherTex.map,
    bumpMap: leatherTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.66,
    metalness: 0.06
  })
  const hempMat = new T.MeshStandardMaterial({
    color: '#c8a978',
    roughness: 0.92
  })
  const silkMat = new T.MeshPhysicalMaterial({
    map: silkTex.map,
    bumpMap: silkTex.bumpMap,
    bumpScale: 0.018,
    roughnessMap: silkTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.14,
    sheen: 0.55,
    sheenRoughness: 0.62,
    sheenColor: new T.Color('#ffe8bc'),
    emissive: new T.Color('#ffaf52'),
    emissiveIntensity: 0.04,
    side: T.DoubleSide
  })

  // -------------------------------------------------------
  // 1. Balloon Silk Envelope + Brass Ribs + Crown + Bunting
  // -------------------------------------------------------
  const envelopeGroup = new T.Group()
  const envelopeMesh = new T.Mesh(createEnvelopeGeometry(), silkMat)
  envelopeMesh.castShadow = true
  envelopeMesh.receiveShadow = true
  envelopeGroup.add(envelopeMesh)

  // Vertical brass meridian tension cables clinging strictly outside each gore seam
  const ribMats = agedBrassMat
  for (let i = 0; i < GORE_COUNT; i++) {
    const theta = (i / GORE_COUNT) * TAU
    const curvePts: T.Vector3[] = []
    for (let j = 0; j <= 24; j++) {
      const v = 0.0 + (j / 24) * 0.96
      const { r, y } = sampleBalloon(v)
      const rad = r * goreBulgeFactor(theta, v) + 0.022
      curvePts.push(new T.Vector3(cos(theta) * rad, y, sin(theta) * rad))
    }
    const ribCurve = new T.CatmullRomCurve3(curvePts)
    const ribGeo = new T.TubeGeometry(ribCurve, 32, i % 2 === 0 ? 0.016 : 0.011, 6, false)
    envelopeGroup.add(new T.Mesh(ribGeo, ribMats))
  }

  // Equatorial brass gallery ring at v = 0.54 (widest dramatic profile)
  const eqV = 0.54
  const eqSample = sampleBalloon(eqV)
  const eqRadius = eqSample.r * 1.045 + 0.04
  const eqRing = new T.Mesh(new T.TorusGeometry(eqRadius, 0.042, 14, 96), brassMat)
  eqRing.position.y = eqSample.y
  eqRing.rotation.x = PI / 2
  envelopeGroup.add(eqRing)

  // Decorative scalloped silk bunting pennants around equatorial gallery ring
  const pennantColors = ['#f6d488', '#e38a66', '#86b8a9', '#fff6e3'] as const
  const pennantMats = pennantColors.map(
    (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.78, side: T.DoubleSide })
  )
  const pennantGeo = new T.BufferGeometry()
  pennantGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.14, 0, 0, 0.14, 0, 0, 0, -0.34, 0], 3)
  )
  pennantGeo.computeVertexNormals()
  const pennants: T.Mesh[] = []
  const pennantCount = 32
  for (let i = 0; i < pennantCount; i++) {
    const a = (i / pennantCount) * TAU
    const pMesh = new T.Mesh(pennantGeo, pennantMats[i % pennantMats.length])
    pMesh.position.set(cos(a) * (eqRadius + 0.03), eqSample.y - 0.03, sin(a) * (eqRadius + 0.03))
    pMesh.rotation.y = -a + PI / 2
    pMesh.userData.phase = i * 0.48
    envelopeGroup.add(pMesh)
    pennants.push(pMesh)
  }

  // Crown vent collar + 8-point sunburst finial (secular, zero cross!)
  const crownCap = new T.Mesh(new T.CylinderGeometry(0.32, 0.62, 0.18, 24), brassMat)
  crownCap.position.y = 6.96
  envelopeGroup.add(crownCap)
  const spireStem = new T.Mesh(new T.CylinderGeometry(0.025, 0.055, 0.36, 12), brassMat)
  spireStem.position.y = 7.22
  envelopeGroup.add(spireStem)
  const finialOrb = new T.Mesh(new T.SphereGeometry(0.095, 18, 16), brassMat)
  finialOrb.position.y = 7.46
  envelopeGroup.add(finialOrb)
  const finialStar = new T.Mesh(createOrigamiStarGeometry(0.24, 0.09, 0.04), brassMat)
  finialStar.position.y = 7.46
  envelopeGroup.add(finialStar)

  // Throat nomex collar ring at v = 0
  const throatRadius = 0.62
  const throatY = 2.08
  const throatRing = new T.Mesh(new T.TorusGeometry(throatRadius, 0.048, 14, 48), agedBrassMat)
  throatRing.position.y = throatY
  throatRing.rotation.x = PI / 2
  envelopeGroup.add(throatRing)

  root.add(envelopeGroup)

  // -------------------------------------------------------
  // 2. Load Frame, Burner Coils, GLSL Flame & Rigging Cables
  // -------------------------------------------------------
  const loadFrameY = 1.44
  const loadHalf = 0.62
  const loadRingCurve = createSuperEllipseRingCurve(loadHalf, loadFrameY, 48)
  const loadFrameMesh = new T.Mesh(new T.TubeGeometry(loadRingCurve, 64, 0.036, 10, true), walnutMat)
  root.add(loadFrameMesh)

  // Brass corner brackets on load frame
  const cornerAngles = [PI * 0.25, PI * 0.75, PI * 1.25, PI * 1.75] as const
  const bracketGeo = new T.SphereGeometry(0.058, 12, 10)
  for (const a of cornerAngles) {
    const lfPt = basketSuperPoint(a, loadHalf)
    const cap = new T.Mesh(bracketGeo, brassMat)
    cap.position.set(lfPt.x, loadFrameY, lfPt.z)
    root.add(cap)
  }

  // 8 taut hemp rigging cables joining load frame cleanly to throat collar ring
  const rigCount = 8
  for (let i = 0; i < rigCount; i++) {
    const a = (i / rigCount) * TAU + PI / 8
    const lowerPt = basketSuperPoint(a, loadHalf)
    const pA = new T.Vector3(lowerPt.x, loadFrameY + 0.02, lowerPt.z)
    const pB = new T.Vector3(cos(a) * throatRadius, throatY - 0.02, sin(a) * throatRadius)
    root.add(createSpanRod(pA, pB, 0.015, hempMat, 6))
  }

  // 4 upright brass burner struts joining load frame inner ring to burner collar
  const burnerY = 1.92
  for (const a of cornerAngles) {
    const lfPt = basketSuperPoint(a, 0.34)
    root.add(
      createSpanRod(
        new T.Vector3(lfPt.x, loadFrameY + 0.01, lfPt.z),
        new T.Vector3(cos(a) * 0.22, burnerY, sin(a) * 0.22),
        0.018,
        brassMat,
        8
      )
    )
  }
  const burnerCollar = new T.Mesh(new T.TorusGeometry(0.23, 0.026, 10, 28), copperMat)
  burnerCollar.position.y = burnerY
  burnerCollar.rotation.x = PI / 2
  root.add(burnerCollar)

  // Twin helical copper vaporizer coils
  for (const side of [-1, 1]) {
    const coilPts: T.Vector3[] = []
    for (let i = 0; i <= 40; i++) {
      const t = i / 40
      coilPts.push(new T.Vector3(side * 0.08 + cos(t * TAU * 3) * 0.068, burnerY - 0.02 + t * 0.14, sin(t * TAU * 3) * 0.068))
    }
    const coilGeo = new T.TubeGeometry(new T.CatmullRomCurve3(coilPts), 40, 0.012, 6, false)
    root.add(new T.Mesh(coilGeo, copperMat))
  }

  // Custom GLSL animated volumetric burner flame cone
  const flameUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0.7 }
  }
  const flameMat = new T.ShaderMaterial({
    uniforms: flameUniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 11.0 + uv.y * 8.0) * 0.05 * uv.y;
        float pulse = 0.88 + 0.18 * sin(uTime * 15.0 + uv.y * 5.0);
        p.x += sway;
        p.z += cos(uTime * 9.5 + uv.y * 7.0) * 0.035 * uv.y;
        p.y *= pulse * (0.75 + 0.45 * uIntensity);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uIntensity;
      void main() {
        float h = vUv.y;
        float core = smoothstep(1.0, 0.15, h);
        vec3 blueBase = vec3(0.45, 0.72, 1.0);
        vec3 goldMid = vec3(1.0, 0.80, 0.32);
        vec3 amberTip = vec3(1.0, 0.42, 0.12);
        vec3 col = mix(blueBase, goldMid, smoothstep(0.0, 0.25, h));
        col = mix(col, amberTip, smoothstep(0.42, 0.96, h));
        float alpha = (1.0 - smoothstep(0.55, 1.0, h)) * smoothstep(0.0, 0.09, h) * (0.45 + 0.55 * core) * uIntensity;
        gl_FragColor = vec4(col * 1.45, clamp(alpha, 0.0, 0.92));
      }
    `
  })
  const flameGeo = new T.ConeGeometry(0.18, 0.88, 16, 12, true)
  flameGeo.translate(0, 0.44, 0)
  const flameMesh = new T.Mesh(flameGeo, flameMat)
  flameMesh.position.y = burnerY + 0.06
  root.add(flameMesh)

  const burnerLight = new T.PointLight('#ffbb66', 2.4, 9.5, 1.6)
  burnerLight.position.set(0, 3.05, 0)
  root.add(burnerLight)

  // -------------------------------------------------------
  // 3. Handcrafted Rounded-Square Woven Rattan Basket
  // -------------------------------------------------------
  const basketHitGroup = new T.Group()
  basketHitGroup.name = 'gratitude_basket_group'

  const yBottom = -0.58
  const yTop = 0.66
  const bottomHalf = 0.68
  const topHalf = 0.94

  const rattanMat = new T.MeshStandardMaterial({
    map: rattanTex.map,
    bumpMap: rattanTex.bumpMap,
    bumpScale: 0.042,
    roughness: 0.72,
    metalness: 0.04,
    side: T.DoubleSide
  })
  const basketShell = new T.Mesh(createWovenBasketGeometry(bottomHalf, topHalf, yBottom, yTop), rattanMat)
  basketShell.castShadow = true
  basketShell.receiveShadow = true
  basketHitGroup.add(basketShell)

  // Solid wooden base plate
  const basePlate = new T.Mesh(new RoundedBoxGeometry(bottomHalf * 1.88, 0.08, bottomHalf * 1.88, 4, 0.08), walnutMat)
  basePlate.position.y = yBottom + 0.02
  basePlate.castShadow = true
  basePlate.receiveShadow = true
  basketHitGroup.add(basePlate)

  // Thick braided rattan top rim + lower woven collar band
  const rimCurve = createSuperEllipseRingCurve(topHalf + 0.015, yTop, 72)
  const rimMesh = new T.Mesh(
    new T.TubeGeometry(rimCurve, 84, 0.066, 12, true),
    new T.MeshStandardMaterial({
      color: '#d48d46',
      bumpMap: rattanTex.bumpMap,
      bumpScale: 0.028,
      roughness: 0.66
    })
  )
  rimMesh.castShadow = true
  basketHitGroup.add(rimMesh)

  const bottomBandCurve = createSuperEllipseRingCurve(bottomHalf + 0.015, yBottom + 0.08, 60)
  basketHitGroup.add(new T.Mesh(new T.TubeGeometry(bottomBandCurve, 64, 0.046, 10, true), leatherMat))

  // Quilted cream linen interior liner + cozy pillow floor
  const linenMat = new T.MeshStandardMaterial({
    map: linenTex.map,
    bumpMap: linenTex.bumpMap,
    bumpScale: 0.016,
    roughness: 0.9,
    side: T.DoubleSide
  })
  const innerLiner = new T.Mesh(createWovenBasketGeometry(bottomHalf - 0.07, topHalf - 0.065, yBottom + 0.06, yTop - 0.01), linenMat)
  innerLiner.receiveShadow = true
  basketHitGroup.add(innerLiner)

  const cushionPad = new T.Mesh(new RoundedBoxGeometry(1.42, 0.24, 1.42, 5, 0.14), linenMat)
  cushionPad.position.y = 0.02
  cushionPad.receiveShadow = true
  basketHitGroup.add(cushionPad)

  // 4 corner saddle-leather reinforcements, rivets, suspension straps & brass roller buckles
  for (const a of cornerAngles) {
    const botPt = basketSuperPoint(a, bottomHalf + 0.028)
    const topPt = basketSuperPoint(a, topHalf + 0.028)
    const strapTop = basketSuperPoint(a, loadHalf)

    // Corner leather guard running vertically along basket exterior corner
    basketHitGroup.add(
      createSpanRod(new T.Vector3(botPt.x, yBottom + 0.06, botPt.z), new T.Vector3(topPt.x, yTop + 0.01, topPt.z), 0.042, leatherMat, 8)
    )

    // Brass corner lug at rim
    const lug = new T.Mesh(new T.TorusGeometry(0.052, 0.014, 8, 16), brassMat)
    lug.position.set(topPt.x, yTop + 0.035, topPt.z)
    lug.rotation.y = -a + PI / 2
    basketHitGroup.add(lug)

    // Heavy leather suspension strap climbing straight from corner lug to walnut load frame
    const pA = new T.Vector3(topPt.x, yTop + 0.04, topPt.z)
    const pB = new T.Vector3(strapTop.x, loadFrameY - 0.01, strapTop.z)
    basketHitGroup.add(createSpanRod(pA, pB, 0.022, leatherMat, 8))

    // Brass roller buckle positioned cleanly at 42% up each strap
    const bucklePos = new T.Vector3().lerpVectors(pA, pB, 0.42)
    const buckle = new T.Mesh(new RoundedBoxGeometry(0.088, 0.078, 0.04, 2, 0.012), brassMat)
    buckle.position.copy(bucklePos)
    buckle.rotation.y = -a + PI / 4
    basketHitGroup.add(buckle)

    // Delicate golden tassel hanging cleanly below outer rim corner
    const tasselX = topPt.x * 1.11
    const tasselZ = topPt.z * 1.11
    const tasselCord = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.16, 6), brassMat)
    tasselCord.position.set(tasselX, yTop - 0.12, tasselZ)
    basketHitGroup.add(tasselCord)
    const tasselSkirt = new T.Mesh(new T.ConeGeometry(0.034, 0.105, 10), new T.MeshStandardMaterial({ color: '#c98827', roughness: 0.72 }))
    tasselSkirt.position.set(tasselX, yTop - 0.23, tasselZ)
    basketHitGroup.add(tasselSkirt)
  }

  // 4 hanging canvas sandbags swaying gently along outer basket mid-sides
  const sandbagPivots: T.Group[] = []
  const bagGeo = new T.LatheGeometry([
    new T.Vector2(0.001, -0.24),
    new T.Vector2(0.068, -0.21),
    new T.Vector2(0.095, -0.14),
    new T.Vector2(0.078, -0.06),
    new T.Vector2(0.032, -0.02),
    new T.Vector2(0.044, 0.0),
    new T.Vector2(0.001, 0.0)
  ], 14)
  const bagMat = new T.MeshStandardMaterial({ color: '#d7c39d', roughness: 0.9 })
  const sideAngles = [0, PI * 0.5, PI, PI * 1.5] as const
  for (let i = 0; i < sideAngles.length; i++) {
    const a = sideAngles[i]
    const anchor = basketSuperPoint(a, topHalf + 0.115)
    const pivot = new T.Group()
    pivot.position.set(anchor.x, yTop - 0.08, anchor.z)
    pivot.userData.phase = i * 1.4
    const hook = new T.Mesh(new T.TorusGeometry(0.024, 0.006, 6, 12), brassMat)
    pivot.add(hook)
    const bag = new T.Mesh(bagGeo, bagMat)
    bag.position.y = -0.02
    bag.castShadow = true
    pivot.add(bag)
    basketHitGroup.add(pivot)
    sandbagPivots.push(pivot)
  }

  // 2 Gooseneck brass corner lanterns with glass chimneys & glowing cores
  const lanternGlassMat = new T.MeshPhysicalMaterial({
    color: '#fff6de',
    roughness: 0.14,
    metalness: 0.02,
    transparent: true,
    opacity: 0.48,
    transmission: 0.25,
    clearcoat: 1.0
  })
  const lanternCoreMats: T.MeshBasicMaterial[] = []
  const lanternHaloSprites: T.Sprite[] = []
  const lanternLights: T.PointLight[] = []
  const lanternCorners: readonly (readonly [number, number])[] = [
    [-1, 1],
    [1, -1]
  ]
  for (const [sx, sz] of lanternCorners) {
    const baseCorner = basketSuperPoint(Math.atan2(sz, sx), topHalf + 0.03)
    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(baseCorner.x, yTop + 0.02, baseCorner.z),
      new T.Vector3(baseCorner.x + sx * 0.12, yTop + 0.34, baseCorner.z + sz * 0.12),
      new T.Vector3(baseCorner.x + sx * 0.22, yTop + 0.3, baseCorner.z + sz * 0.22)
    ])
    basketHitGroup.add(new T.Mesh(new T.TubeGeometry(armCurve, 18, 0.014, 8, false), brassMat))

    const lampX = baseCorner.x + sx * 0.22
    const lampY = yTop + 0.14
    const lampZ = baseCorner.z + sz * 0.22

    const capTop = new T.Mesh(new T.ConeGeometry(0.095, 0.075, 16), brassMat)
    capTop.position.set(lampX, lampY + 0.12, lampZ)
    basketHitGroup.add(capTop)

    const glass = new T.Mesh(new T.CylinderGeometry(0.068, 0.062, 0.16, 16), lanternGlassMat)
    glass.position.set(lampX, lampY + 0.01, lampZ)
    basketHitGroup.add(glass)

    const basePan = new T.Mesh(new T.CylinderGeometry(0.078, 0.056, 0.045, 16), brassMat)
    basePan.position.set(lampX, lampY - 0.09, lampZ)
    basketHitGroup.add(basePan)

    const coreMat = new T.MeshBasicMaterial({ color: '#ffd985' })
    const core = new T.Mesh(new T.SphereGeometry(0.038, 12, 10), coreMat)
    core.position.set(lampX, lampY + 0.01, lampZ)
    basketHitGroup.add(core)
    lanternCoreMats.push(coreMat)

    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffc966',
        opacity: 0.36,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    halo.position.set(lampX, lampY + 0.01, lampZ)
    halo.scale.setScalar(0.95)
    basketHitGroup.add(halo)
    lanternHaloSprites.push(halo)

    const pt = new T.PointLight('#ffbf62', 0.45, 4.6, 1.8)
    pt.position.set(lampX, lampY + 0.02, lampZ)
    basketHitGroup.add(pt)
    lanternLights.push(pt)
  }

  // Cozy interior treasures: tiny leather journal, folded envelopes, brass spyglass
  const miniBook = new T.Group()
  miniBook.position.set(0.32, 0.36, -0.24)
  miniBook.rotation.set(-0.28, -0.45, -0.18)
  miniBook.add(new T.Mesh(new RoundedBoxGeometry(0.36, 0.065, 0.44, 2, 0.018), new T.MeshStandardMaterial({ color: '#8f4f32', roughness: 0.62 })))
  const pages = new T.Mesh(new T.BoxGeometry(0.31, 0.048, 0.39), new T.MeshStandardMaterial({ color: '#fff7e8', roughness: 0.85 }))
  pages.position.x = 0.022
  miniBook.add(pages)
  const ribbon = new T.Mesh(new T.BoxGeometry(0.032, 0.01, 0.24), new T.MeshStandardMaterial({ color: '#e2a33a', roughness: 0.5 }))
  ribbon.position.set(0.06, 0.036, 0.2)
  miniBook.add(ribbon)
  basketHitGroup.add(miniBook)

  // Tiny brass spyglass tucked gently inside right-back corner
  const spyglass = new T.Mesh(new T.CylinderGeometry(0.032, 0.05, 0.36, 16), brassMat)
  spyglass.position.set(0.42, 0.56, -0.34)
  spyglass.rotation.set(-0.35, 0.25, -0.28)
  basketHitGroup.add(spyglass)

  // Folded cream envelopes tucked neatly inside right side
  const envMat = new T.MeshStandardMaterial({ color: '#fbf1df', roughness: 0.82 })
  const envAccent = new T.MeshStandardMaterial({ color: '#c87336', roughness: 0.5 })
  for (let i = 0; i < 3; i++) {
    const env = new T.Group()
    env.position.set(0.24 - i * 0.08, 0.54 + i * 0.03, 0.14 - i * 0.07)
    env.rotation.set(-0.35 + i * 0.14, 0.3 + i * 0.25, -0.2)
    env.add(new T.Mesh(new RoundedBoxGeometry(0.34, 0.23, 0.018, 2, 0.008), envMat))
    const seal = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.022, 12), envAccent)
    seal.rotation.x = PI / 2
    seal.position.set(0, 0.02, 0.008)
    env.add(seal)
    basketHitGroup.add(env)
  }

  // Origami 3D Golden Stars resting snugly inside the woven basket cavity
  const starGeo = createOrigamiStarGeometry(0.145, 0.062, 0.062)
  const starGoldMat = new T.MeshStandardMaterial({
    color: '#ffd166',
    emissive: new T.Color('#f7a427'),
    emissiveIntensity: 0.38,
    roughness: 0.28,
    metalness: 0.36
  })
  const starPile: T.Mesh[] = []
  for (let i = 0; i < MAX_VISIBLE_BASKET_STARS; i++) {
    // Golden spiral distribution strictly inside inner cushion cavity (radius <= 0.56)
    const layer = Math.floor(i / 8)
    const angle = i * 2.39996
    const rad = 0.16 + Math.sqrt((i % 8 + 0.5) / 8) * 0.38
    const mesh = new T.Mesh(starGeo, starGoldMat)
    mesh.position.set(cos(angle) * rad + 0.06, 0.24 + layer * 0.105, sin(angle) * rad - 0.04)
    mesh.rotation.set((i * 1.1) % PI, (i * 0.7) % TAU, (i * 0.9) % PI)
    const s = 0.76 + (i % 4) * 0.12
    mesh.scale.setScalar(s)
    mesh.castShadow = true
    mesh.visible = i < 5
    basketHitGroup.add(mesh)
    starPile.push(mesh)
  }

  // Soft comforting warm sanctuary dome around basket during Rain mood ("Buồn")
  const rainDomeMat = new T.SpriteMaterial({
    map: glowTex,
    color: '#ffd282',
    opacity: 0,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const rainComfortHalo = new T.Sprite(rainDomeMat)
  rainComfortHalo.position.set(0, 0.65, 0.1)
  rainComfortHalo.scale.setScalar(4.2)
  basketHitGroup.add(rainComfortHalo)

  // Rim hover glow ring (subtle, zero scale bounce!)
  const hoverRingMat = new T.MeshBasicMaterial({
    color: '#ffdf88',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  const hoverRing = new T.Mesh(new T.TubeGeometry(createSuperEllipseRingCurve(topHalf + 0.065, yTop + 0.02, 64), 72, 0.024, 8, true), hoverRingMat)
  basketHitGroup.add(hoverRing)

  // Ripple ring expanding upward when a star lands
  const rippleMat = new T.MeshBasicMaterial({
    color: '#ffdd7e',
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  const rippleRing = new T.Mesh(new T.TorusGeometry(0.95, 0.028, 10, 56), rippleMat)
  rippleRing.rotation.x = PI / 2
  rippleRing.position.y = yTop + 0.05
  basketHitGroup.add(rippleRing)

  // Plush cloud-lamb perched joyfully on front-left corner rim
  const lambCompanion = createLambCompanion(brassMat, () => {})
  lambCompanion.root.position.set(-0.34, yTop - 0.05, 0.56)
  lambCompanion.root.rotation.y = 0.42
  basketHitGroup.add(lambCompanion.root)

  root.add(basketHitGroup)

  // -------------------------------------------------------
  // 4. Pooled Flying Stars + Firefly Landing Sparks
  // -------------------------------------------------------
  const flyingStars: FlyingStarEntry[] = Array.from({ length: 6 }, () => {
    const g = new T.Group()
    g.visible = false
    const mesh = new T.Mesh(starGeo, starGoldMat)
    mesh.scale.setScalar(1.38)
    g.add(mesh)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffe294',
        opacity: 0.85,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.15)
    g.add(aura)
    root.add(g)
    return {
      group: g,
      aura,
      start: new T.Vector3(),
      ctrl: new T.Vector3(),
      end: new T.Vector3(),
      active: false,
      t: 0
    }
  })

  const sparks: SparkEntry[] = Array.from({ length: 36 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffdf88',
        opacity: 0,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sprite.scale.setScalar(0.24)
    sprite.visible = false
    root.add(sprite)
    return { sprite, vel: new T.Vector3(), life: 1, maxLife: 1 }
  })

  let burnerPulse = 0
  let rippleAge = 99
  let tapTiltVel = 0
  let tapTilt = 0
  let lambTapAt = -10
  let hoverAlpha = 0
  let latestTime = 0

  const spawnSparks = (origin: T.Vector3, count = 16) => {
    let emitted = 0
    for (const s of sparks) {
      if (s.life < s.maxLife) continue
      const theta = Math.random() * TAU
      const speed = 0.7 + Math.random() * 1.4
      s.sprite.position.copy(origin)
      s.sprite.visible = true
      s.vel.set(cos(theta) * speed, 1.3 + Math.random() * 1.6, sin(theta) * speed)
      s.life = 0
      s.maxLife = 0.65 + Math.random() * 0.45
      emitted += 1
      if (emitted >= count) break
    }
  }

  const triggerStarBurst = (mode: BasketDropMode, _currentStarCount: number) => {
    void _currentStarCount
    burnerPulse = mode === BASKET_DROP_MODE.WISH ? 1.55 : 1.05
    tapTiltVel = (Math.random() > 0.5 ? 1 : -1) * 0.42
    rippleAge = 0
    if (mode === BASKET_DROP_MODE.WISH) {
      spawnSparks(new T.Vector3(0, yTop + 0.3, 0), 20)
      return
    }
    const slot = flyingStars.find((f) => !f.active) ?? flyingStars[0]
    const side = Math.random() > 0.5 ? 1 : -1
    slot.start.set(side * (1.8 + Math.random() * 0.9), 2.3 + Math.random() * 0.8, 1.4 + Math.random() * 0.6)
    slot.ctrl.set(side * 0.7, 3.0, 0.9)
    slot.end.set((Math.random() - 0.5) * 0.42, 0.44, (Math.random() - 0.5) * 0.36)
    slot.active = true
    slot.t = 0
    slot.group.visible = true
  }

  const syncVisibleStars = (count: number) => {
    const clamped = Math.min(MAX_VISIBLE_BASKET_STARS, Math.max(0, count))
    for (let i = 0; i < starPile.length; i++) {
      starPile[i].visible = i < clamped
    }
  }

  return {
    root,
    basketHitGroup,
    lambHitGroup: lambCompanion.root,
    burnerLight,
    triggerStarBurst,
    triggerLambTap: () => {
      lambTapAt = latestTime
    },
    syncVisibleStars,
    update: (time: number, dt: number, lanternStrength: number, rainComfort: number, hoveredBasket: boolean) => {
      latestTime = time
      const safeDt = Math.min(dt, 0.05)

      // Gentle buoyant hovering motion (NO jarring spring bounce!)
      burnerPulse = T.MathUtils.damp(burnerPulse, 0, 2.2, safeDt)
      tapTiltVel *= Math.exp(-3.4 * safeDt)
      tapTilt = T.MathUtils.damp(tapTilt, tapTiltVel * 0.35, 3.8, safeDt)

      root.position.y = sin(time * 0.58) * 0.14 + burnerPulse * 0.08
      root.rotation.z = sin(time * 0.41) * 0.022 + tapTilt
      root.rotation.x = cos(time * 0.35) * 0.014

      // Animate burner flame & interior silk warmth
      const flamePower = 0.66 + 0.18 * sin(time * 2.1) + burnerPulse * 0.85 + lanternStrength * 0.25
      flameUniforms.uTime.value = time
      flameUniforms.uIntensity.value = flamePower
      burnerLight.intensity = 1.95 + burnerPulse * 3.6 + lanternStrength * 1.45 + 0.35 * sin(time * 9.5)
      silkMat.emissiveIntensity = 0.03 + lanternStrength * 0.12 + burnerPulse * 0.14

      // Flutter bunting pennants gently in breeze
      for (const p of pennants) {
        const ph = (p.userData.phase as number) ?? 0
        p.rotation.x = 0.14 + sin(time * 3.4 + ph) * 0.16
      }

      // Gently sway sandbags
      for (const pivot of sandbagPivots) {
        const ph = (pivot.userData.phase as number) ?? 0
        pivot.rotation.z = sin(time * 1.25 + ph) * 0.06
        pivot.rotation.x = cos(time * 1.05 + ph) * 0.045
      }

      // Dynamic brass lantern glow
      lanternCoreMats.forEach((m, idx) => {
        const flick = 0.88 + 0.12 * sin(time * 8.2 + idx * 2.4)
        m.color.setHex(lanternStrength > 0.6 ? 0xffe49e : 0xffd27a)
        lanternHaloSprites[idx].material.opacity = T.MathUtils.clamp((0.2 + lanternStrength * 0.56) * flick, 0, 0.9)
        lanternLights[idx].intensity = (0.35 + lanternStrength * 1.65) * flick
      })

      // Rain comfort dome
      rainDomeMat.opacity = T.MathUtils.damp(rainDomeMat.opacity, rainComfort * 0.38, 2.5, safeDt)

      // Subtle rim hover cue
      hoverAlpha = T.MathUtils.damp(hoverAlpha, hoveredBasket ? 0.62 : 0.0, 6.0, safeDt)
      hoverRingMat.opacity = hoverAlpha

      // Star pile gentle shimmer
      starGoldMat.emissiveIntensity = 0.28 + lanternStrength * 0.42 + sin(time * 2.4) * 0.08 + burnerPulse * 0.28

      // Expanding rim ripple after tap
      if (rippleAge < 1.2) {
        rippleAge += safeDt
        const p = T.MathUtils.clamp(rippleAge / 1.1, 0, 1)
        const s = 1 + p * 1.15
        rippleRing.scale.set(s, s, 1)
        rippleRing.position.y = yTop + 0.05 + p * 0.28
        rippleMat.opacity = (1 - p) * (1 - p) * 0.68
        rippleRing.visible = true
      } else {
        rippleRing.visible = false
      }

      // Update flying arc stars
      const tmp = new T.Vector3()
      for (const f of flyingStars) {
        if (!f.active) continue
        f.t += safeDt * 1.12
        const u = Math.min(1, f.t)
        const smooth = 1 - pow(1 - u, 2.2)
        // Quadratic bezier
        const inv = 1 - smooth
        tmp.set(
          inv * inv * f.start.x + 2 * inv * smooth * f.ctrl.x + smooth * smooth * f.end.x,
          inv * inv * f.start.y + 2 * inv * smooth * f.ctrl.y + smooth * smooth * f.end.y,
          inv * inv * f.start.z + 2 * inv * smooth * f.ctrl.z + smooth * smooth * f.end.z
        )
        f.group.position.copy(tmp)
        f.group.rotation.y += safeDt * 6.5
        f.group.rotation.x += safeDt * 3.1
        if (f.t >= 1) {
          f.active = false
          f.group.visible = false
          spawnSparks(new T.Vector3(f.end.x, yTop + 0.14, f.end.z), 18)
          rippleAge = 0
        }
      }

      // Update firefly sparks
      for (const s of sparks) {
        if (s.life >= s.maxLife) {
          s.sprite.visible = false
          continue
        }
        s.life += safeDt
        const p = s.life / s.maxLife
        s.sprite.position.addScaledVector(s.vel, safeDt)
        s.vel.y -= 1.8 * safeDt
        s.sprite.material.opacity = (1 - p) * 0.92
      }

      // Animate plush cloud-lamb companion
      lambCompanion.update(time, time - lambTapAt, lanternStrength)
    },
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
          if (obj instanceof T.Mesh) obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
    }
  }
}
