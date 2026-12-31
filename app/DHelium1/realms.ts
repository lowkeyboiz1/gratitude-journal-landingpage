import * as T from 'three'
import { type Screen } from '../content'
import { batch } from '../batch'
import { appPhone, gratitudeBasket, keepsakeCard, memoryCarousel, nightMoon } from '../DHelium/props'
import { group, type models } from '../models'
import {
  GARDEN_SPECIES,
  MOOD_AMBIENT_TINT,
  REALM_STOPS,
  RIBBON_THEME_MAP,
  type GardenSpecies,
  type RibbonTheme
} from './constants'
import {
  createAtmosphereShell,
  createInnerRimShell,
  createPlanetaryRing,
  makeBiomeTexture,
  makeBumpTexture,
  makeRingTexture,
  placeOnPlanet,
  type BiomeKind
} from './planetTextures'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const clamp = T.MathUtils.clamp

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
    pos.setZ(i, sin(t * PI) * arch - x * x * cup)
  }
  geo.computeVertexNormals()
  return geo
}

function createLathePotGeo(scale = 1) {
  return new T.LatheGeometry(
    [
      new T.Vector2(0.01, 0),
      new T.Vector2(0.24 * scale, 0),
      new T.Vector2(0.29 * scale, 0.06 * scale),
      new T.Vector2(0.38 * scale, 0.28 * scale),
      new T.Vector2(0.36 * scale, 0.44 * scale),
      new T.Vector2(0.3 * scale, 0.5 * scale),
      new T.Vector2(0.36 * scale, 0.56 * scale),
      new T.Vector2(0.35 * scale, 0.61 * scale),
      new T.Vector2(0.27 * scale, 0.61 * scale)
    ],
    24
  )
}

/**
 * 6 Handcrafted Spherical 3D Miniature Planets (The Little Prince × Mario Galaxy × VisionOS):
 *  - Soft optical atmospheric coronas (zero hard sticker outlines!)
 *  - Layered botanical crowns matched to each biome (zero cotton-bud sticks!)
 *  - Planet 4 true 3-moon orbital carousel bringing the active flower moon forward smoothly
 *  - Spotless hero props with zero ring slicing or clipping
 */
export function buildArchipelagoRealms(scene: T.Scene, kit: Kit, glow: T.Texture, onTextureLoad: () => void) {
  const disposables: (T.BufferGeometry | T.Material | T.Texture)[] = []
  const trackG = <G extends T.BufferGeometry>(g: G): G => (disposables.push(g), g)
  const trackM = <M extends T.Material>(m: M): M => (disposables.push(m), m)
  const trackT = <Tx extends T.Texture>(tx: Tx): Tx => (disposables.push(tx), tx)

  // Shared PBR materials
  const marbleLightMat = trackM(new T.MeshStandardMaterial({ color: '#faf4ea', roughness: 0.34, metalness: 0.04 }))
  const mossTerraceMat = trackM(new T.MeshStandardMaterial({ color: '#84be6f', roughness: 0.88 }))
  const blushTerraceMat = trackM(new T.MeshStandardMaterial({ color: '#f2d8d6', roughness: 0.58 }))
  const stoneWarmMat = trackM(new T.MeshStandardMaterial({ color: '#e6d7c1', roughness: 0.72 }))
  const brassMat = trackM(new T.MeshStandardMaterial({ color: '#e8bc62', roughness: 0.24, metalness: 0.8 }))
  const cloudPuffMat = trackM(new T.MeshStandardMaterial({ color: '#fffbf4', roughness: 0.96 }))

  // Harmonious 3-tone botanical foliage sets (zero stark white spheres!)
  const greenDeepMat = trackM(new T.MeshStandardMaterial({ color: '#3b734a', roughness: 0.82 }))
  const greenMidMat = trackM(new T.MeshStandardMaterial({ color: '#58945d', roughness: 0.78 }))
  const greenTopMat = trackM(new T.MeshStandardMaterial({ color: '#79b571', roughness: 0.76 }))

  const roseDeepMat = trackM(new T.MeshStandardMaterial({ color: '#b95c75', roughness: 0.8 }))
  const roseMidMat = trackM(new T.MeshStandardMaterial({ color: '#dc8ca1', roughness: 0.78 }))
  const roseTopMat = trackM(new T.MeshStandardMaterial({ color: '#f5c2cf', roughness: 0.74 }))

  const goldDeepMat = trackM(new T.MeshStandardMaterial({ color: '#9c8b5a', roughness: 0.8 }))
  const goldMidMat = trackM(new T.MeshStandardMaterial({ color: '#c4af78', roughness: 0.78 }))
  const goldTopMat = trackM(new T.MeshStandardMaterial({ color: '#e7d49f', roughness: 0.74 }))

  const trunkMat = trackM(new T.MeshStandardMaterial({ color: '#7a5236', roughness: 0.9 }))
  const woodOakMat = trackM(new T.MeshStandardMaterial({ color: '#9c6841', roughness: 0.68 }))
  const woodWhiteMat = trackM(new T.MeshStandardMaterial({ color: '#fff9ef', roughness: 0.64 }))
  const lanternGlowMat = trackM(
    new T.MeshStandardMaterial({
      color: '#ffebaf',
      emissive: '#ffbc48',
      emissiveIntensity: 1.05,
      roughness: 0.2
    })
  )
  const pearlMoonMat = trackM(
    new T.MeshStandardMaterial({
      color: '#fff4d8',
      emissive: '#ffda94',
      emissiveIntensity: 0.28,
      roughness: 0.56
    })
  )

  const puffGeo = trackG(new T.SphereGeometry(1, 14, 10))
  const cylGeo = trackG(new T.CylinderGeometry(1, 1, 1, 20))
  const potGeo = trackG(createLathePotGeo(1))
  const sunPetalGeo = trackG(createCurvedPetalGeo(0.28, 0.13, 0.05, 0.9))
  const daisyPetalGeo = trackG(createCurvedPetalGeo(0.24, 0.092, 0.045, 0.5))
  const tulipPetalGeo = trackG(createCurvedPetalGeo(0.32, 0.19, 0.09, 2.2))
  const leafGeo = trackG(createCurvedPetalGeo(0.34, 0.17, 0.06, 0.6))
  const dropletGeo = trackG(new T.OctahedronGeometry(0.056, 1))
  const lanternGeo = trackG(new T.CylinderGeometry(0.11, 0.085, 0.22, 8))

  // Helper: painterly spherical planet + optical scattering outer corona + soft inner Fresnel rim
  function createPlanetCore(
    parent: T.Group,
    radius: number,
    biome: BiomeKind,
    haloHex: string,
    haloIntensity: number,
    seed: number,
    bumpScale = 0.042
  ) {
    const tex = trackT(makeBiomeTexture(biome, seed))
    const bump = trackT(makeBumpTexture(seed))
    const geo = trackG(new T.SphereGeometry(radius, 52, 36))
    const mat = trackM(
      new T.MeshStandardMaterial({
        map: tex,
        bumpMap: bump,
        bumpScale,
        roughness: biome === 'ocean' ? 0.36 : biome === 'marble' ? 0.32 : 0.84,
        metalness: biome === 'ocean' ? 0.16 : 0.02
      })
    )
    const mesh = new T.Mesh(geo, mat)
    const atmo = createAtmosphereShell(radius * 1.24, haloHex, haloIntensity * 0.72)
    const innerRim = createInnerRimShell(radius * 1.008, haloHex, biome === 'ocean' ? 0.52 : 0.36)
    trackG(atmo.mesh.geometry)
    trackM(atmo.material)
    trackG(innerRim.mesh.geometry)
    trackM(innerRim.material)
    parent.add(mesh, innerRim.mesh, atmo.mesh)
    return { mesh, atmo, innerRim, mat }
  }

  function foliageSet(tone: 'green' | 'rose' | 'gold') {
    if (tone === 'rose') return [roseDeepMat, roseMidMat, roseTopMat] as const
    if (tone === 'gold') return [goldDeepMat, goldMidMat, goldTopMat] as const
    return [greenDeepMat, greenMidMat, greenTopMat] as const
  }

  // Lush overlapping Studio-Ghibli rounded tree sprouting cleanly along spherical normal
  function buildStoryTree(height = 0.84, tone: 'green' | 'rose' | 'gold' = 'green') {
    const g = new T.Group()
    const [deep, mid, top] = foliageSet(tone)
    const trunk = new T.Mesh(cylGeo, trunkMat)
    trunk.scale.set(0.044, height * 0.34, 0.044)
    trunk.position.y = height * 0.17
    g.add(trunk)
    const puffs: readonly [number, number, number, number, T.Material][] = [
      [0, height * 0.42, 0, height * 0.27, deep],
      [-height * 0.14, height * 0.5, height * 0.06, height * 0.2, mid],
      [height * 0.14, height * 0.53, -height * 0.06, height * 0.21, mid],
      [0, height * 0.62, -height * 0.08, height * 0.19, deep],
      [0, height * 0.72, 0.03, height * 0.19, top]
    ]
    puffs.forEach(([px, py, pz, r, mat]) => {
      const m = new T.Mesh(puffGeo, mat)
      m.position.set(px, py, pz)
      m.scale.set(r * 1.08, r * 0.88, r)
      g.add(m)
    })
    return g
  }

  function buildShrub(sc = 0.18, tone: 'green' | 'rose' | 'gold' = 'green') {
    const g = new T.Group()
    const [deep, mid, top] = foliageSet(tone)
    const s1 = new T.Mesh(puffGeo, deep)
    s1.position.y = sc * 0.28
    s1.scale.set(sc * 1.18, sc * 0.68, sc)
    const s2 = new T.Mesh(puffGeo, mid)
    s2.position.set(sc * 0.52, sc * 0.36, sc * 0.2)
    s2.scale.set(sc * 0.82, sc * 0.58, sc * 0.78)
    const s3 = new T.Mesh(puffGeo, top)
    s3.position.set(-sc * 0.28, sc * 0.44, sc * 0.16)
    s3.scale.set(sc * 0.6, sc * 0.45, sc * 0.6)
    g.add(s1, s2, s3)
    return g
  }

  function buildDaisyCluster() {
    const g = new T.Group()
    const petalMat = trackM(new T.MeshStandardMaterial({ color: '#fffdf5', roughness: 0.5 }))
    const coreMat = trackM(new T.MeshStandardMaterial({ color: '#ffd966', roughness: 0.5 }))
    for (let i = 0; i < 3; i++) {
      const stem = new T.Mesh(cylGeo, greenDeepMat)
      stem.scale.set(0.015, 0.16, 0.015)
      stem.position.set((i - 1) * 0.08, 0.08, (i % 2) * 0.06)
      const head = new T.Mesh(puffGeo, petalMat)
      head.scale.set(0.055, 0.025, 0.055)
      head.position.set((i - 1) * 0.08, 0.17, (i % 2) * 0.06)
      const center = new T.Mesh(puffGeo, coreMat)
      center.scale.setScalar(0.024)
      center.position.set((i - 1) * 0.08, 0.185, (i % 2) * 0.06)
      g.add(stem, head, center)
    }
    return g
  }

  function buildLanternPost(h = 0.46) {
    const g = new T.Group()
    const base = new T.Mesh(cylGeo, stoneWarmMat)
    base.scale.set(0.062, 0.08, 0.062)
    base.position.y = 0.04
    const pole = new T.Mesh(cylGeo, brassMat)
    pole.scale.set(0.016, h, 0.016)
    pole.position.y = h / 2
    const cap = new T.Mesh(trackG(new T.ConeGeometry(0.09, 0.07, 8)), brassMat)
    cap.position.y = h + 0.11
    const bulb = new T.Mesh(lanternGeo, lanternGlowMat)
    bulb.scale.setScalar(0.54)
    bulb.position.y = h + 0.035
    const halo = new T.Sprite(
      trackM(
        new T.SpriteMaterial({
          map: glow,
          color: '#ffd46e',
          opacity: 0.52,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    )
    halo.position.y = h + 0.035
    halo.scale.setScalar(0.66)
    g.add(base, pole, cap, bulb, halo)
    return g
  }

  function buildMicroCloud(sc = 0.55) {
    const g = new T.Group()
    const lobes: readonly [number, number, number, number][] = [
      [-0.55, -0.04, 0, 0.42],
      [-0.1, 0.14, 0.04, 0.52],
      [0.36, 0.06, -0.05, 0.44],
      [0.7, -0.06, 0.02, 0.34]
    ]
    lobes.forEach(([x, y, z, r]) => {
      const m = new T.Mesh(puffGeo, cloudPuffMat)
      m.position.set(x, y, z)
      m.scale.set(r * 1.2, r * 0.65, r * 0.85)
      g.add(m)
    })
    g.scale.setScalar(sc)
    return g
  }

  // Ambient meadow & spring textures use painted biome lakes instead of flat tangent discs

  // ════════════════════════════════════════════════════════════════════════
  // PLANET 1 — HÀNH TINH MÂY (Hero Meadow Globe + Saturn Ring + Basket + Lamb)
  // ════════════════════════════════════════════════════════════════════════
  const p1R = 2.32
  const p1Y = -0.58
  const planet1 = group(scene, ...REALM_STOPS[0].anchor)
  const p1Spin = group(planet1, 0, p1Y, 0)
  createPlanetCore(p1Spin, p1R, 'meadow', '#ffd899', 0.85, 1)

  const ringTex1 = trackT(makeRingTexture('#ffdf9b', '#fff5db'))
  const p1Ring = createPlanetaryRing(3.15, 4.45, ringTex1, 0.68)
  trackG(p1Ring.geo)
  trackM(p1Ring.mat)
  p1Ring.mesh.position.set(0, p1Y, 0)
  p1Ring.mesh.rotation.set(1.26, 0.22, -0.22)
  planet1.add(p1Ring.mesh)

  // Sculpted mossy meadow terrace melting seamlessly into the north pole
  const topY1 = p1R + p1Y // 1.74
  const cap1 = new T.Mesh(trackG(new T.CylinderGeometry(1.12, 1.48, 0.24, 32)), mossTerraceMat)
  cap1.position.set(0, topY1 - 0.1, 0)
  const capRim1 = new T.Mesh(trackG(new T.TorusGeometry(1.14, 0.036, 10, 48)), brassMat)
  capRim1.rotation.x = PI / 2
  capRim1.position.set(0, topY1 + 0.01, 0)
  planet1.add(cap1, capRim1)

  // Subtle radial daisies & shrubs (removed flat tangential pond disc peeking off silhouette!)
  const p1Trees: readonly [number, number, number][] = [
    [1.04, 2.38, 0.86],
    [1.08, -1.85, 0.8],
    [1.36, -0.45, 0.72],
    [1.56, 1.5, 0.75],
    [1.68, -2.55, 0.76],
    [2.16, 0.5, 0.74],
    [2.28, 2.8, 0.8]
  ]
  p1Trees.forEach(([polar, az, h]) => placeOnPlanet(p1Spin, buildStoryTree(h, 'green'), p1R, polar, az, 0.06))
  for (let i = 0; i < 8; i++) {
    placeOnPlanet(p1Spin, buildDaisyCluster(), p1R, 1.02 + (i % 3) * 0.4, i * 0.78, 0.02)
  }
  placeOnPlanet(p1Spin, buildShrub(0.18), p1R, 1.15, 1.85, 0.04)
  placeOnPlanet(p1Spin, buildShrub(0.17), p1R, 1.38, -1.2, 0.04)
  // Silhouette-placed glowing lanterns (never pointing nose-on into the camera)
  placeOnPlanet(p1Spin, buildLanternPost(0.46), p1R, 0.98, 1.62, 0.03)
  placeOnPlanet(p1Spin, buildLanternPost(0.46), p1R, 0.98, -1.62, 0.03)

  // Hero basket bottom (-0.72 * 0.76 = -0.547) rests FLUSH on topY1 + 0.01 (NO poke-through!)
  const heroBasket = gratitudeBasket(planet1, kit, glow)
  heroBasket.root.position.set(-0.34, topY1 + 0.55, 0.04)
  heroBasket.root.scale.setScalar(0.76)

  const heroLamb = group(planet1, 0.78, topY1 + 0.48, 0.2)
  heroLamb.scale.setScalar(0.4)
  heroLamb.rotation.y = -0.38
  const poseHeroLamb = kit.lamb(heroLamb)

  // Orbiting ringed mini-moon + soft micro cloud satellite
  const p1MoonOrbit = group(planet1, 0, p1Y + 0.65, 0)
  const p1MoonGroup = group(p1MoonOrbit, 3.85, 1.15, -1.25)
  p1MoonGroup.add(new T.Mesh(trackG(new T.SphereGeometry(0.32, 24, 18)), pearlMoonMat))
  const miniRingTex = trackT(makeRingTexture('#ffda8c', '#fff6e0'))
  const p1MiniRing = createPlanetaryRing(0.46, 0.68, miniRingTex, 0.62)
  trackG(p1MiniRing.geo)
  trackM(p1MiniRing.mat)
  p1MiniRing.mesh.rotation.set(1.22, 0.25, -0.25)
  p1MoonGroup.add(p1MiniRing.mesh)
  const p1MoonGlow = new T.Sprite(
    trackM(new T.SpriteMaterial({ map: glow, color: '#fff0bf', opacity: 0.48, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  )
  p1MoonGlow.scale.setScalar(1.7)
  p1MoonGroup.add(p1MoonGlow)
  const p1Cloud = buildMicroCloud(0.58)
  p1Cloud.position.set(-3.45, 1.25, 0.75)
  p1MoonOrbit.add(p1Cloud)

  // ════════════════════════════════════════════════════════════════════════
  // PLANET 2 — HÀNH TINH NHÀ KÍNH (Botanical Globe + Sparkling Glass Dome + Crystal)
  // ════════════════════════════════════════════════════════════════════════
  const p2R = 2.22
  const p2Y = -0.68
  const planet2 = group(scene, ...REALM_STOPS[1].anchor)
  const p2Spin = group(planet2, -0.35, p2Y, 0)
  createPlanetCore(p2Spin, p2R, 'botanical', '#96ecd0', 0.85, 2)

  // Gossamer translucent botanical-gold planetary dust ring (replaces harsh brown wire ring!)
  const ringTex2 = trackT(makeRingTexture('#d9ebaa', '#eef9e6'))
  const p2DustRing = createPlanetaryRing(2.96, 4.18, ringTex2, 0.62)
  trackG(p2DustRing.geo)
  trackM(p2DustRing.mat)
  p2DustRing.mesh.position.set(-0.35, p2Y, 0)
  p2DustRing.mesh.rotation.set(1.25, -0.22, 0.18)
  planet2.add(p2DustRing.mesh)

  const p2Trees: readonly [number, number, number][] = [
    [1.14, 0.55, 0.82],
    [1.22, 2.15, 0.76],
    [1.26, -1.4, 0.8],
    [1.68, 1.2, 0.74],
    [1.82, -2.25, 0.78],
    [2.16, -0.35, 0.75]
  ]
  p2Trees.forEach(([polar, az, h]) => placeOnPlanet(p2Spin, buildStoryTree(h, 'green'), p2R, polar, az, 0.06))
  placeOnPlanet(p2Spin, buildShrub(0.18), p2R, 1.06, -0.5, 0.03)
  placeOnPlanet(p2Spin, buildLanternPost(0.46), p2R, 1.08, 1.35, 0.03)
  placeOnPlanet(p2Spin, buildLanternPost(0.46), p2R, 1.12, -2.2, 0.03)

  const baseY2 = p2R + p2Y - 0.14
  const floor2 = new T.Mesh(trackG(new T.CylinderGeometry(1.56, 1.82, 0.28, 8)), marbleLightMat)
  floor2.position.set(-0.35, baseY2, 0)
  planet2.add(floor2)
  const lowWall2 = new T.Mesh(trackG(new T.CylinderGeometry(1.48, 1.48, 0.34, 8, 1, true)), stoneWarmMat)
  lowWall2.position.set(-0.35, baseY2 + 0.26, 0)
  planet2.add(lowWall2)

  // Luminous crystal glass conservatory dome (unmistakably glass, not bare wireframe!)
  const glassDomeMat = trackM(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
        varying vec3 vN, vV;
        void main() {
          vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vN, vV;
        void main() {
          float ndv = max(0.0, abs(dot(normalize(vN), normalize(vV))));
          float fresnel = pow(1.0 - ndv, 1.85);
          vec3 spec = vec3(1.0, 1.0, 0.96) * pow(max(0.0, dot(reflect(-normalize(vec3(-0.45, 0.78, 0.65)), normalize(vN)), normalize(vV))), 18.0);
          vec3 col = mix(vec3(0.76, 0.96, 0.98), vec3(1.0, 0.99, 0.92), fresnel * 0.78) + spec * 1.3;
          float alpha = clamp(0.22 + fresnel * 0.56 + length(spec) * 0.42, 0.0, 0.88);
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
  )
  const domeR = 1.44
  const glassDome = new T.Mesh(trackG(new T.SphereGeometry(domeR, 30, 18, 0, tau, 0, PI * 0.54)), glassDomeMat)
  glassDome.position.set(-0.35, baseY2 + 0.42, 0)
  planet2.add(glassDome)

  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(-0.35 + cos(a) * domeR, baseY2 + 0.12, sin(a) * domeR),
      new T.Vector3(-0.35 + cos(a) * domeR, baseY2 + 0.56, sin(a) * domeR),
      new T.Vector3(-0.35 + cos(a) * 0.96, baseY2 + 1.45, sin(a) * 0.96),
      new T.Vector3(-0.35 + cos(a) * 0.28, baseY2 + 1.84, sin(a) * 0.28)
    ])
    planet2.add(new T.Mesh(trackG(new T.TubeGeometry(curve, 16, 0.022, 6, false)), brassMat))
  }
  const oculus2 = new T.Mesh(trackG(new T.TorusGeometry(0.28, 0.036, 8, 24)), brassMat)
  oculus2.rotation.x = PI / 2
  oculus2.position.set(-0.35, baseY2 + 1.84, 0)
  planet2.add(oculus2)

  const crystalMat = trackM(
    new T.MeshStandardMaterial({
      color: MOOD_AMBIENT_TINT[1],
      emissive: MOOD_AMBIENT_TINT[1],
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.3
    })
  )
  const moodCrystal = new T.Mesh(trackG(new T.OctahedronGeometry(0.28, 0)), crystalMat)
  moodCrystal.position.set(-0.35, baseY2 + 1.24, 0)
  planet2.add(moodCrystal)
  const moodHaloMat = trackM(
    new T.SpriteMaterial({
      map: glow,
      color: MOOD_AMBIENT_TINT[1],
      opacity: 0.72,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  const moodHalo = new T.Sprite(moodHaloMat)
  moodHalo.position.set(-0.35, baseY2 + 1.24, 0)
  moodHalo.scale.setScalar(2.6)
  planet2.add(moodHalo)

  const desk2 = new T.Mesh(trackG(new T.BoxGeometry(0.84, 0.08, 0.52)), woodOakMat)
  desk2.position.set(-0.35, baseY2 + 0.42, 0.08)
  planet2.add(desk2)
  kit.star(planet2, -0.35, baseY2 + 0.65, 0.08, 0.18)

  const launchStars = Array.from({ length: 6 }, (_, i) => {
    const pivot = group(planet2)
    kit.star(pivot, 0, 0, 0, i === 0 ? 0.25 : 0.15)
    const sp = new T.Sprite(
      trackM(
        new T.SpriteMaterial({
          map: glow,
          color: '#ffe07e',
          opacity: 0.88,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    )
    sp.scale.setScalar(i === 0 ? 1.5 : 1.0)
    pivot.add(sp)
    pivot.visible = false
    return pivot
  })

  const phonePod2 = new T.Mesh(trackG(new T.TorusGeometry(0.55, 0.032, 8, 32)), brassMat)
  phonePod2.rotation.x = PI / 2
  phonePod2.position.set(2.98, 0.08, 0.92)
  planet2.add(phonePod2)
  const gratPhone = appPhone(planet2, kit, glow, onTextureLoad)

  // ════════════════════════════════════════════════════════════════════════
  // PLANET 3 — HÀNH TINH THƯ GIÓ (Rose-Gold Saturn Planet + Blossom Trees)
  // ════════════════════════════════════════════════════════════════════════
  const p3R = 2.12
  const p3Y = -0.82
  const planet3 = group(scene, ...REALM_STOPS[2].anchor)
  const p3Spin = group(planet3, 0, p3Y, 0)
  createPlanetCore(p3Spin, p3R, 'rose', '#ffc4d2', 0.88, 3)

  const ringTex3 = trackT(makeRingTexture('#ffd6c4', '#ffe9f0'))
  const p3Ring = createPlanetaryRing(2.86, 4.32, ringTex3, 0.74)
  trackG(p3Ring.geo)
  trackM(p3Ring.mat)
  p3Ring.mesh.position.set(0, p3Y + 0.05, -0.25)
  p3Ring.mesh.rotation.set(1.28, -0.18, 0.14)
  planet3.add(p3Ring.mesh)

  const lectern3 = new T.Mesh(trackG(new T.CylinderGeometry(0.98, 1.24, 0.22, 28)), blushTerraceMat)
  lectern3.position.set(0, p3R + p3Y - 0.05, 0)
  const lecternRim3 = new T.Mesh(trackG(new T.TorusGeometry(1.0, 0.03, 10, 44)), brassMat)
  lecternRim3.rotation.x = PI / 2
  lecternRim3.position.set(0, p3R + p3Y + 0.05, 0)
  planet3.add(lectern3, lecternRim3)

  const p3Trees: readonly [number, number, number][] = [
    [1.08, 0.85, 0.78],
    [1.12, -0.95, 0.82],
    [1.24, 2.35, 0.72],
    [1.46, -2.15, 0.74],
    [1.92, 0.35, 0.72],
    [2.12, -1.5, 0.76]
  ]
  p3Trees.forEach(([polar, az, h]) => placeOnPlanet(p3Spin, buildStoryTree(h, 'rose'), p3R, polar, az, 0.05))
  placeOnPlanet(p3Spin, buildLanternPost(0.44), p3R, 1.0, 1.45, 0.02)
  placeOnPlanet(p3Spin, buildLanternPost(0.44), p3R, 1.0, -1.45, 0.02)

  const memoryProp = memoryCarousel(planet3, kit)
  memoryProp.holder.position.set(0, p3R + p3Y + 0.86, 0.25)
  memoryProp.orbitGroup.visible = false

  // 18 glowing lanterns & mini wax-sealed letters on a wide rear-only arc (zero letter clipping!)
  const spiralGroup = group(planet3, 0, p3R + p3Y + 0.35, -1.35)
  const spiralItems = Array.from({ length: 18 }, (_, i) => {
    const g = group(spiralGroup)
    if (i % 2 === 0) {
      g.add(new T.Mesh(lanternGeo, lanternGlowMat))
      const aura = new T.Sprite(
        trackM(
          new T.SpriteMaterial({
            map: glow,
            color: '#ffd16c',
            opacity: 0.46,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending
          })
        )
      )
      aura.scale.setScalar(1.05)
      g.add(aura)
    } else {
      kit.box(g, '#fff6e4', 0, 0, 0, 0.56, 0.38, 0.03, 0.016)
      kit.star(g, 0, 0, 0.026, 0.06)
      batch(g)
    }
    return g
  })

  // ════════════════════════════════════════════════════════════════════════
  // PLANET 4 — HÀNH TINH VƯỜN HOA (Spring Core + True Orbiting 3-Moon Carousel!)
  // ════════════════════════════════════════════════════════════════════════
  const p4R = 1.4
  const p4Y = -1.32
  const planet4 = group(scene, ...REALM_STOPS[3].anchor)
  const p4Spin = group(planet4, 0, p4Y, 0)
  createPlanetCore(p4Spin, p4R, 'spring', '#98d8ff', 0.86, 4)

  const ringTex4 = trackT(makeRingTexture('#b8e6ff', '#e8f7ff'))
  const p4Ring = createPlanetaryRing(2.05, 3.05, ringTex4, 0.46)
  trackG(p4Ring.geo)
  trackM(p4Ring.mat)
  p4Ring.mesh.position.set(0, p4Y, 0)
  p4Ring.mesh.rotation.set(1.36, 0.14, 0)
  planet4.add(p4Ring.mesh)

  // Subtle low-latitude spring details leaving generous open sky above the core
  placeOnPlanet(p4Spin, buildShrub(0.15, 'green'), p4R, 1.56, 2.35, 0.03)
  placeOnPlanet(p4Spin, buildShrub(0.14, 'green'), p4R, 1.62, -1.75, 0.03)
  placeOnPlanet(p4Spin, buildDaisyCluster(), p4R, 1.35, -0.75, 0.02)

  const sunDiscMat = trackM(new T.MeshStandardMaterial({ color: '#5c3416', roughness: 0.85 }))
  const sunPetalMat = trackM(new T.MeshStandardMaterial({ color: '#ffca28', roughness: 0.45, side: T.DoubleSide }))
  const daisyPetalMat = trackM(new T.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.52, side: T.DoubleSide }))
  const daisyCenterMat = trackM(new T.MeshStandardMaterial({ color: '#f7b72a', roughness: 0.5 }))
  const tulipMat = trackM(new T.MeshStandardMaterial({ color: '#f28278', roughness: 0.48, side: T.DoubleSide }))
  const stemMat = trackM(new T.MeshStandardMaterial({ color: '#558742', roughness: 0.78 }))
  const potColors = ['#f2b94e', '#fcf8ef', '#6aa5cf'] as const
  const potMats = potColors.map((hex) => trackM(new T.MeshStandardMaterial({ color: hex, roughness: 0.32, metalness: 0.05 })))

  function buildFlower(kind: GardenSpecies): T.Group {
    const g = new T.Group()
    g.position.set(0, 0.46, 0)
    const stem = new T.Mesh(cylGeo, stemMat)
    stem.scale.set(0.036, 0.72, 0.036)
    stem.position.y = 0.36
    g.add(stem)
    for (const side of [-1, 1]) {
      const lf = new T.Mesh(leafGeo, stemMat)
      lf.position.set(side * 0.03, 0.25, 0.02)
      lf.rotation.set(0.7, side * 0.3, side * -0.95)
      lf.scale.setScalar(0.84)
      g.add(lf)
    }
    if (kind === GARDEN_SPECIES.SUNFLOWER) {
      const head = group(g, 0, 0.74, 0.06)
      head.rotation.x = -0.32
      const disc = new T.Mesh(puffGeo, sunDiscMat)
      disc.scale.set(0.24, 0.24, 0.1)
      head.add(disc)
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10
        const p = new T.Mesh(sunPetalGeo, sunPetalMat)
        p.position.set(cos(a) * 0.17, sin(a) * 0.17, -0.02)
        p.rotation.z = a - PI / 2
        head.add(p)
      }
    } else if (kind === GARDEN_SPECIES.DAISY) {
      const head = group(g, 0, 0.72, 0.05)
      head.rotation.x = -0.32
      const c = new T.Mesh(puffGeo, daisyCenterMat)
      c.scale.set(0.12, 0.12, 0.06)
      head.add(c)
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10
        const p = new T.Mesh(daisyPetalGeo, daisyPetalMat)
        p.position.set(cos(a) * 0.09, sin(a) * 0.09, -0.01)
        p.rotation.z = a - PI / 2
        head.add(p)
      }
    } else {
      const head = group(g, 0, 0.64, 0)
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5
        const p = new T.Mesh(tulipPetalGeo, tulipMat)
        p.position.set(cos(a) * 0.06, 0, sin(a) * 0.06)
        p.rotation.set(0.22, -a + PI / 2, 0)
        head.add(p)
      }
    }
    return g
  }

  // 3 spherical flower moons orbiting cleanly between 3 distinct carousel slots!
  // Slot 0 = center-front elevated spotlight; Slot -1 = left wing; Slot +1 = right wing.
  const moonBiomes: readonly { biome: BiomeKind; halo: string; species: GardenSpecies }[] = [
    { biome: 'meadow', halo: '#ffe18f', species: GARDEN_SPECIES.SUNFLOWER },
    { biome: 'marble', halo: '#bfe6ff', species: GARDEN_SPECIES.DAISY },
    { biome: 'rose', halo: '#ffc4cf', species: GARDEN_SPECIES.TULIP }
  ]
  const moonR = 0.84
  const flowerMoons: T.Group[] = []
  const moonHalos: T.Sprite[] = []
  const flowerPivots: T.Group[] = []

  moonBiomes.forEach(({ biome, halo, species }, idx) => {
    const initSlot = idx === 1 ? [0, 1.68, 1.25] : idx === 0 ? [-3.15, -0.35, -0.55] : [3.15, -0.35, -0.55]
    const mg = group(planet4, initSlot[0], initSlot[1], initSlot[2])
    createPlanetCore(mg, moonR, biome, halo, 0.78, 10 + idx, 0.026)

    const pot = new T.Mesh(potGeo, potMats[idx])
    pot.position.set(0, moonR - 0.14, 0)
    pot.scale.setScalar(0.84)
    mg.add(pot)

    const fp = group(mg, 0, moonR - 0.14, 0)
    fp.add(buildFlower(species))
    flowerPivots.push(fp)

    if (idx === 2) {
      const archCurve = new T.CatmullRomCurve3([
        new T.Vector3(-0.76, moonR - 0.16, -0.32),
        new T.Vector3(-0.7, moonR + 0.92, -0.32),
        new T.Vector3(0, moonR + 1.44, -0.32),
        new T.Vector3(0.7, moonR + 0.92, -0.32),
        new T.Vector3(0.76, moonR - 0.16, -0.32)
      ])
      mg.add(new T.Mesh(trackG(new T.TubeGeometry(archCurve, 26, 0.036, 8, false)), woodWhiteMat))
    }

    const sp = new T.Sprite(
      trackM(
        new T.SpriteMaterial({
          map: glow,
          color: halo,
          opacity: 0.28,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    )
    sp.position.set(0, 0.75, -0.8)
    sp.scale.setScalar(3.4)
    mg.add(sp)

    flowerMoons.push(mg)
    moonHalos.push(sp)
  })

  const canMat = trackM(new T.MeshStandardMaterial({ color: '#6cb8e4', roughness: 0.28, metalness: 0.24 }))
  const canGroup = group(planet4)
  const canBody = new T.Mesh(cylGeo, canMat)
  canBody.scale.set(0.24, 0.42, 0.24)
  canGroup.add(canBody)
  const canSpout = new T.Mesh(cylGeo, brassMat)
  canSpout.scale.set(0.05, 0.48, 0.05)
  canSpout.position.set(-0.28, 0.12, 0)
  canSpout.rotation.z = 0.88
  canGroup.add(canSpout)
  canGroup.visible = false

  const dropCount = 24
  const dropMat = trackM(
    new T.MeshStandardMaterial({ color: '#7cd4ff', emissive: '#3ea4f2', emissiveIntensity: 0.55, transparent: true, opacity: 0.92 })
  )
  const dropInst = new T.InstancedMesh(dropletGeo, dropMat, dropCount)
  dropInst.visible = false
  dropInst.instanceMatrix.setUsage(T.DynamicDrawUsage)
  planet4.add(dropInst)

  // ════════════════════════════════════════════════════════════════════════
  // PLANET 5 — HÀNH TINH ĐÊM SAO (Sapphire Ocean Globe + Rear Armillary)
  // ════════════════════════════════════════════════════════════════════════
  const p5R = 2.38
  const p5Y = -0.82
  const planet5 = group(scene, ...REALM_STOPS[4].anchor)
  const p5Spin = group(planet5, 0, p5Y, 0)
  createPlanetCore(p5Spin, p5R, 'ocean', '#5b9cff', 0.9, 5, 0.03)

  // Concentric golden brass armillary rings tucked neatly behind planet, well clear of sleeping lamb!
  const armillary = group(planet5, -0.05, -0.15, -3.15)
  const armRingA = new T.Mesh(trackG(new T.TorusGeometry(2.25, 0.03, 10, 76)), brassMat)
  const armRingB = new T.Mesh(trackG(new T.TorusGeometry(1.85, 0.022, 10, 68)), brassMat)
  armRingB.rotation.x = 0.72
  const armRingC = new T.Mesh(trackG(new T.TorusGeometry(2.65, 0.018, 10, 80)), brassMat)
  armRingC.rotation.y = 0.55
  armillary.add(armRingA, armRingB, armRingC)

  const ringTex5 = trackT(makeRingTexture('#ffd980', '#7ca8f0'))
  const p5Ring = createPlanetaryRing(3.15, 4.35, ringTex5, 0.44)
  trackG(p5Ring.geo)
  trackM(p5Ring.mat)
  p5Ring.mesh.position.set(0, p5Y, 0)
  p5Ring.mesh.rotation.set(1.24, 0.25, -0.18)
  planet5.add(p5Ring.mesh)

  const updateMoon5 = nightMoon(planet5, glow)

  // Delicate brass crescent collar hugging the dark ocean north pole (no black puck!)
  const collar5 = new T.Mesh(trackG(new T.TorusGeometry(0.92, 0.028, 10, 44)), brassMat)
  collar5.rotation.x = PI / 2
  collar5.position.set(0, p5R + p5Y - 0.18, 0)
  planet5.add(collar5)

  // Floating Prayer App Phone positioned cleanly LEFT-FORWARD (zero armillary slice!)
  const pier5 = new T.Mesh(trackG(new T.TorusGeometry(0.62, 0.034, 8, 32)), brassMat)
  pier5.rotation.x = PI / 2
  pier5.position.set(-3.1, 0.18, 1.35)
  planet5.add(pier5)
  const prayPhone = appPhone(planet5, kit, glow, onTextureLoad)

  // Sleeping plush Lamb perched RIGHT-FORWARD on a soft cloud pillow (100% clear sky!)
  const pillow5 = buildMicroCloud(0.92)
  pillow5.position.set(1.56, p5R + p5Y + 0.14, 1.32)
  planet5.add(pillow5)
  const nightLamb = group(planet5, 1.56, p5R + p5Y + 0.74, 1.32)
  nightLamb.scale.setScalar(0.38)
  nightLamb.rotation.y = -0.45
  const poseNightLamb = kit.lamb(nightLamb)

  const makeLantern = () => {
    const g = group(planet5)
    g.add(new T.Mesh(lanternGeo, lanternGlowMat))
    const sp = new T.Sprite(
      trackM(
        new T.SpriteMaterial({
          map: glow,
          color: '#ffdb82',
          opacity: 0.78,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    )
    sp.scale.setScalar(1.35)
    g.add(sp)
    return g
  }
  const ambientLanterns = Array.from({ length: 10 }, makeLantern)
  const burstLanterns = Array.from({ length: 6 }, (_, i) => {
    const g = makeLantern()
    g.visible = false
    g.userData.phase = i * 0.14
    return g
  })

  // ════════════════════════════════════════════════════════════════════════
  // PLANET 6 — HÀNH TINH LƯU GIỮ (Gold-Vein Marble Globe + Spotless Card!)
  // ════════════════════════════════════════════════════════════════════════
  const p6R = 2.24
  const p6Y = -0.78
  const planet6 = group(scene, ...REALM_STOPS[5].anchor)
  const p6Spin = group(planet6, 0, p6Y, 0)
  const core6 = createPlanetCore(p6Spin, p6R, 'marble', '#ffe19e', 0.84, 6, 0.025)

  const ringTex6 = trackT(makeRingTexture('#f2c86a', '#fff4dc'))
  const p6Ring = createPlanetaryRing(3.08, 4.55, ringTex6, 0.72)
  trackG(p6Ring.geo)
  trackM(p6Ring.mat)
  p6Ring.mesh.position.set(0, p6Y, -0.15)
  p6Ring.mesh.rotation.set(1.26, -0.2, 0.16)
  planet6.add(p6Ring.mesh)

  // Warm olive/champagne-gold botanical crowns kept well below the pedestal (polar >= 1.12)
  const p6Trees: readonly [number, number, number][] = [
    [1.14, 1.35, 0.76],
    [1.18, -1.55, 0.78],
    [1.48, 2.5, 0.72],
    [1.76, -0.45, 0.68],
    [2.16, 0.9, 0.72]
  ]
  p6Trees.forEach(([polar, az, h]) => placeOnPlanet(p6Spin, buildStoryTree(h, 'gold'), p6R, polar, az, 0.05))
  placeOnPlanet(p6Spin, buildLanternPost(0.44), p6R, 1.0, 0.65, 0.02)
  placeOnPlanet(p6Spin, buildLanternPost(0.44), p6R, 1.0, -0.65, 0.02)

  const pedTop6 = p6R + p6Y
  const step1 = new T.Mesh(trackG(new T.CylinderGeometry(1.16, 1.38, 0.24, 32)), stoneWarmMat)
  step1.position.set(0, pedTop6 - 0.08, 0)
  const step2 = new T.Mesh(trackG(new T.CylinderGeometry(0.86, 1.0, 0.26, 32)), marbleLightMat)
  step2.position.set(0, pedTop6 + 0.14, 0)
  const goldTrim6 = new T.Mesh(trackG(new T.TorusGeometry(0.88, 0.032, 10, 44)), brassMat)
  goldTrim6.rotation.x = PI / 2
  goldTrim6.position.set(0, pedTop6 + 0.26, 0)
  planet6.add(step1, step2, goldTrim6)

  const candleWaxMat = trackM(new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.52 }))
  for (const side of [-1, 1]) {
    const dish = new T.Mesh(trackG(new T.CylinderGeometry(0.14, 0.16, 0.05, 18)), brassMat)
    dish.position.set(side * 1.08, pedTop6 + 0.04, 0.38)
    const candle = new T.Mesh(cylGeo, candleWaxMat)
    candle.scale.set(0.085, 0.26, 0.085)
    candle.position.set(side * 1.08, pedTop6 + 0.18, 0.38)
    const flame = new T.Mesh(puffGeo, lanternGlowMat)
    flame.scale.set(0.042, 0.085, 0.042)
    flame.position.set(side * 1.08, pedTop6 + 0.36, 0.38)
    planet6.add(dish, candle, flame)
  }

  // Luminous pearl-gold star-moon replacing dark metallic sphere
  const p6BeadOrbit = group(planet6, 0, -0.05, 0)
  const p6MoonG = group(p6BeadOrbit, 3.65, 1.32, -0.95)
  p6MoonG.add(new T.Mesh(trackG(new T.SphereGeometry(0.26, 22, 16)), pearlMoonMat))
  const p6MoonHalo = new T.Sprite(
    trackM(new T.SpriteMaterial({ map: glow, color: '#ffe6a3', opacity: 0.58, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  )
  p6MoonHalo.scale.setScalar(1.45)
  p6MoonG.add(p6MoonHalo)

  // Keepsake card with slicing diagonal orbitalRing hidden strictly inside DHelium1!
  const keepsakeProp = keepsakeCard(planet6, kit)
  keepsakeProp.holder.children.forEach((child) => {
    if (child !== keepsakeProp.card) child.visible = false
  })

  const allPlanets = [planet1, planet2, planet3, planet4, planet5, planet6]
  const scratch = new T.Object3D()
  const targetHaloColor = new T.Color('#ffe19e')

  return {
    interactiveRoots: {
      phoneGrat: gratPhone.face,
      phonePray: prayPhone.face,
      basket: heroBasket.basket,
      lambHero: heroLamb,
      lambNight: nightLamb,
      memory: memoryProp.envelope,
      garden: planet4,
      keepsake: keepsakeProp.card
    },
    update(
      p: number,
      t: number,
      dt: number,
      still: boolean,
      mood: number,
      moodLabel: string,
      note: string,
      memoryQuote: string,
      memoryTag: string,
      prayerScreen: Screen,
      ribbonTheme: RibbonTheme,
      flipAngle: number,
      activeTier: number,
      activeSpecies: GardenSpecies,
      starAge: number,
      waterAge: number,
      lanternAge: number,
      spinOffset: number,
      nightMix: number,
      lookX: number,
      lookY: number
    ) {
      allPlanets.forEach((pl, i) => {
        pl.visible = Math.abs(p - i) < 1.15
      })

      const blend = still ? 1 : 1 - Math.exp(-9 * dt)

      // Planet 1: Hành tinh mây
      if (planet1.visible) {
        if (!still) {
          p1Spin.rotation.y = t * 0.085
          p1Ring.mesh.rotation.z = -0.22 + t * 0.045
          p1MoonOrbit.rotation.y = t * 0.22
        }
        heroBasket.update(0, t, 0, 0, 0.15, ribbonTheme, -1, -1)
        poseHeroLamb(t, mood, blend, lookX, lookY, still ? 0 : Math.max(0, sin(t * 2.2) * 0.15))
      }

      // Planet 2: Hành tinh nhà kính
      if (planet2.visible) {
        if (!still) {
          p2Spin.rotation.y = t * 0.075
          p2DustRing.mesh.rotation.z = 0.18 + t * 0.04
        }
        const mColor = MOOD_AMBIENT_TINT[mood] ?? MOOD_AMBIENT_TINT[1]
        crystalMat.color.set(mColor)
        crystalMat.emissive.set(mColor)
        moodHaloMat.color.set(mColor)
        moodCrystal.rotation.y = still ? 0 : t * 0.9
        moodCrystal.position.y = baseY2 + 1.24 + (still ? 0 : sin(t * 1.45) * 0.08)

        gratPhone.update(1.0, t, 'gratitude', dt, still, 0)
        gratPhone.phone.position.set(2.98, 1.44 + (still ? 0 : sin(t * 0.9) * 0.06), 0.92)
        gratPhone.phone.rotation.set(0, -0.34, 0)
        gratPhone.phone.scale.setScalar(0.55)

        launchStars.forEach((st, i) => {
          const local = starAge - i * 0.09
          const active = !still && local >= 0 && local < 1.65
          st.visible = active
          if (!active) return
          const u = local / 1.65
          const angle = u * tau * 0.9 + i * 1.1
          st.position.set(-0.35 + cos(angle) * (0.18 + u * 0.9), baseY2 + 1.4 + u * 3.8, sin(angle) * (0.18 + u * 0.55))
          st.scale.setScalar(sin(u * PI) * (i === 0 ? 1.2 : 0.78))
          st.rotation.set(0.2, u * tau, 0.2)
        })
      }

      // Planet 3: Hành tinh thư gió
      if (planet3.visible) {
        if (!still) {
          p3Spin.rotation.y = t * 0.08
          p3Ring.mesh.rotation.z = 0.14 - t * 0.04
        }
        memoryProp.update(2.0, t, memoryQuote, moodLabel, memoryTag, -1, spinOffset)
        memoryProp.envelope.position.set(0, 0.45 + (still ? 0 : sin(t * 0.85) * 0.05), 0.22)
        memoryProp.envelope.scale.setScalar(0.64)

        spiralGroup.rotation.y = spinOffset * 0.45 + (still ? 0 : sin(t * 0.25) * 0.16)
        spiralItems.forEach((item, i) => {
          const u = i / spiralItems.length
          const a = u * tau * 1.65
          const rad = 3.15 + 0.32 * sin(u * PI * 3)
          item.position.set(cos(a) * rad, -1.6 + u * 3.2, -0.75 - Math.abs(sin(a)) * 1.85)
          item.rotation.y = -a * 0.5
        })
      }

      // Planet 4: Hành tinh vườn hoa — TRUE 3-Moon Carousel Orbit!
      if (planet4.visible) {
        if (!still) {
          p4Spin.rotation.y = t * 0.09
          p4Ring.mesh.rotation.z = t * 0.05
        }
        const tierIdx = clamp(activeTier, 0, 2)
        // Map each moon into a dramatic 3-slot triangular carousel around the core:
        // Active -> center-front spotlight; others -> cleanly separated left & right rear wings!
        const leftIdx = (tierIdx + 2) % 3
        flowerMoons.forEach((mg, i) => {
          let tx = 0
          let ty = 1.68
          let tz = 1.25
          let ts = 1.18
          if (i !== tierIdx) {
            const isLeft = i === leftIdx
            tx = isLeft ? -3.15 : 3.15
            ty = -0.35
            tz = -0.55
            ts = 0.84
          }
          ty += still ? 0 : sin(t * 0.9 + i * 2.1) * 0.09
          const step = still ? 1 : clamp(dt * 4.8, 0, 1)
          mg.position.set(
            T.MathUtils.lerp(mg.position.x, tx, step),
            T.MathUtils.lerp(mg.position.y, ty, step),
            T.MathUtils.lerp(mg.position.z, tz, step)
          )
          mg.scale.setScalar(T.MathUtils.lerp(mg.scale.x, ts, step))
          moonHalos[i].material.opacity = i === tierIdx ? 0.62 : 0.2

          const isMatched = moonBiomes[i].species === activeSpecies
          flowerPivots[i].scale.setScalar(
            still ? (isMatched ? 1.15 : 0.96) : T.MathUtils.damp(flowerPivots[i].scale.x, isMatched ? 1.15 : 0.96, 6, dt)
          )
          flowerPivots[i].rotation.z = still ? 0 : sin(t * 1.25 + i * 1.6) * 0.05
        })

        const watering = !still && waterAge >= 0 && waterAge < 1.6
        canGroup.visible = watering
        dropInst.visible = watering
        if (watering) {
          const u = clamp(waterAge / 1.6, 0, 1)
          const lift = sin(PI * u)
          const mPos = flowerMoons[tierIdx].position
          canGroup.position.set(mPos.x + 0.78, mPos.y + moonR * 1.25 + 1.05 + lift * 0.32, mPos.z + 0.25)
          canGroup.rotation.z = lift * 0.54
          for (let i = 0; i < dropCount; i++) {
            const phase = (waterAge * 1.4 + i / dropCount) % 1
            scratch.position.set(
              mPos.x + 0.36 - phase * 0.36 + sin(i * 3.1) * 0.11,
              mPos.y + moonR * 1.25 + 1.12 - phase * 1.05,
              mPos.z + 0.18 + cos(i * 2.4) * 0.1
            )
            scratch.scale.setScalar(sin(phase * PI) * 0.95)
            scratch.rotation.set(phase * 3, t + i, 0)
            scratch.updateMatrix()
            dropInst.setMatrixAt(i, scratch.matrix)
          }
          dropInst.instanceMatrix.needsUpdate = true
        }
      }

      // Planet 5: Hành tinh đêm sao
      if (planet5.visible) {
        if (!still) {
          p5Spin.rotation.y = t * 0.06
          p5Ring.mesh.rotation.z = -0.18 + t * 0.035
          armRingA.rotation.z = t * 0.12
          armRingB.rotation.y = -t * 0.16
          armRingC.rotation.x = 0.55 + t * 0.08
        }
        updateMoon5(Math.max(0.32, nightMix), t)
        prayPhone.update(4.0, t, prayerScreen, dt, still, nightMix)
        prayPhone.phone.position.set(-3.1, 1.56 + (still ? 0 : sin(t * 0.85) * 0.06), 1.35)
        prayPhone.phone.rotation.set(0, 0.34, 0)
        prayPhone.phone.scale.setScalar(0.56)
        poseNightLamb(t, 1, blend, lookX, lookY, 0)

        ambientLanterns.forEach((l, i) => {
          const cycle = ((still ? 0.3 : t * 0.082) + i * 0.1) % 1
          const a = i * 0.95 + (still ? 0 : t * 0.13)
          l.position.set(cos(a) * (1.5 + cycle * 2.2), 0.8 + cycle * 4.8, sin(a) * (1.1 + cycle * 1.4))
          l.scale.setScalar(0.55 + sin(cycle * PI) * 0.52)
        })
        burstLanterns.forEach((l) => {
          const local = lanternAge - (l.userData.phase as number)
          const active = !still && local >= 0 && local < 2.8
          l.visible = active
          if (!active) return
          const u = local / 2.8
          const a = u * 3.2 + (l.userData.phase as number) * 14
          l.position.set(cos(a) * (0.4 + u * 1.4), 0.65 + u * 5.6, sin(a) * (0.4 + u * 1.4))
          l.scale.setScalar(sin(u * PI) * 1.25)
        })
      }

      // Planet 6: Hành tinh lưu giữ
      if (planet6.visible) {
        if (!still) {
          p6Spin.rotation.y = t * 0.065
          p6Ring.mesh.rotation.z = 0.16 + t * 0.04
          p6BeadOrbit.rotation.y = t * 0.24
        }
        targetHaloColor.set(RIBBON_THEME_MAP[ribbonTheme].skyTintHex).lerp(new T.Color('#ffe2a2'), 0.45)
        core6.atmo.material.uniforms.uColor.value.lerp(targetHaloColor, still ? 1 : clamp(dt * 4, 0, 1))
        core6.innerRim.material.uniforms.uColor.value.lerp(targetHaloColor, still ? 1 : clamp(dt * 4, 0, 1))

        keepsakeProp.update(5.0, t, note, moodLabel, ribbonTheme, flipAngle)
        keepsakeProp.holder.position.set(0, pedTop6 + 1.56 + (still ? 0 : sin(t * 0.9) * 0.06), 0.1)
        keepsakeProp.holder.scale.setScalar(0.68)
      }

      if (!still) {
        allPlanets.forEach((pl, i) => {
          if (pl.visible) pl.position.y = REALM_STOPS[i].anchor[1] + sin(t * 0.44 + i * 1.15) * 0.11
        })
      }
    },
    dispose() {
      disposables.forEach((d) => d.dispose())
      heroBasket.dispose()
      memoryProp.dispose()
      keepsakeProp.dispose()
      gratPhone.dispose()
      prayPhone.dispose()
    }
  }
}
