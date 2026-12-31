import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { starGeometry } from '@landingpage/app/sky'
import {
  GARDEN_SPECIES,
  INTERACTIVE_TARGET,
  MAX_BASKET_STARS,
  MEMORY_SLIPS,
  type GardenSpecies
} from '@landingpage/app/DHelium4/constants'
import {
  createAlabasterStoneMaps,
  createCeladonGlazeMap,
  createGinghamMaps,
  createHinokiWoodMaps,
  createRattanMaps,
  paintJournalPages,
  paintKeepsakeBack,
  paintKeepsakeFront,
  paintMemoryCard
} from '@landingpage/app/DHelium4/textures'

const { PI, sin, cos, max, min } = Math
const TAU = PI * 2

export interface SanctuaryMaterials {
  readonly alabaster: T.MeshStandardMaterial
  readonly alabasterWarm: T.MeshStandardMaterial
  readonly hinoki: T.MeshStandardMaterial
  readonly hinokiDark: T.MeshStandardMaterial
  readonly celadon: T.MeshPhysicalMaterial
  readonly brass: T.MeshStandardMaterial
  readonly rattan: T.MeshStandardMaterial
  readonly gingham: T.MeshStandardMaterial
  readonly goldStar: T.MeshStandardMaterial
  readonly mossGrass: T.MeshStandardMaterial
  readonly blossomCoral: T.MeshStandardMaterial
  readonly blossomCream: T.MeshStandardMaterial
  readonly blossomBlush: T.MeshStandardMaterial
  readonly parchment: T.MeshStandardMaterial
  readonly leafGreen: T.MeshStandardMaterial
  readonly lanternSilk: T.MeshStandardMaterial
  readonly starGeo: T.BufferGeometry
  readonly dispose: () => void
}

export function createSanctuaryMaterials(): SanctuaryMaterials {
  const alabasterMaps = createAlabasterStoneMaps()
  const hinokiMaps = createHinokiWoodMaps()
  const rattanMaps = createRattanMaps()
  const ginghamMaps = createGinghamMaps()
  const celadonMap = createCeladonGlazeMap()
  const starGeo = starGeometry()

  const alabaster = new T.MeshStandardMaterial({
    color: '#fdf9f0',
    map: alabasterMaps.map,
    bumpMap: alabasterMaps.bumpMap,
    bumpScale: 0.016,
    roughness: 0.54,
    metalness: 0.04
  })

  const alabasterWarm = new T.MeshStandardMaterial({
    color: '#f2e4ce',
    map: alabasterMaps.map,
    bumpMap: alabasterMaps.bumpMap,
    bumpScale: 0.02,
    roughness: 0.62,
    metalness: 0.03
  })

  const hinoki = new T.MeshStandardMaterial({
    color: '#e5bc8d',
    map: hinokiMaps.map,
    bumpMap: hinokiMaps.bumpMap,
    bumpScale: 0.02,
    roughness: 0.62,
    metalness: 0.04
  })

  const hinokiDark = new T.MeshStandardMaterial({
    color: '#9f6b41',
    map: hinokiMaps.map,
    bumpMap: hinokiMaps.bumpMap,
    bumpScale: 0.024,
    roughness: 0.68,
    metalness: 0.05
  })

  const celadon = new T.MeshPhysicalMaterial({
    color: '#88d5cb',
    map: celadonMap,
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16
  })

  const brass = new T.MeshStandardMaterial({
    color: '#ecc674',
    metalness: 0.88,
    roughness: 0.22
  })

  const rattan = new T.MeshStandardMaterial({
    color: '#ffffff',
    map: rattanMaps.map,
    bumpMap: rattanMaps.bumpMap,
    bumpScale: 0.042,
    roughnessMap: rattanMaps.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
    side: T.DoubleSide
  })

  const gingham = new T.MeshStandardMaterial({
    color: '#ffffff',
    map: ginghamMaps.map,
    bumpMap: ginghamMaps.bumpMap,
    bumpScale: 0.012,
    roughness: 0.86,
    side: T.DoubleSide
  })

  const goldStar = new T.MeshStandardMaterial({
    color: '#ffcf52',
    emissive: '#f59e0b',
    emissiveIntensity: 0.34,
    metalness: 0.48,
    roughness: 0.24
  })

  const mossGrass = new T.MeshStandardMaterial({
    color: '#63ab84',
    roughness: 0.88,
    metalness: 0.02
  })

  const blossomCoral = new T.MeshStandardMaterial({
    color: '#f9a39b',
    roughness: 0.72,
    metalness: 0.02
  })

  const blossomCream = new T.MeshStandardMaterial({
    color: '#fff3e8',
    roughness: 0.74,
    metalness: 0.02
  })

  const blossomBlush = new T.MeshStandardMaterial({
    color: '#fbc4ba',
    roughness: 0.72,
    metalness: 0.02
  })

  const parchment = new T.MeshStandardMaterial({
    color: '#fff8ea',
    roughness: 0.82,
    metalness: 0.02
  })

  const leafGreen = new T.MeshStandardMaterial({
    color: '#4f8f66',
    roughness: 0.76,
    metalness: 0.02
  })

  const lanternSilk = new T.MeshStandardMaterial({
    color: '#fff2cf',
    emissive: '#ffaa3b',
    emissiveIntensity: 0.85,
    roughness: 0.65,
    transparent: true,
    opacity: 0.94,
    side: T.DoubleSide
  })

  const allMaterials: T.Material[] = [
    alabaster,
    alabasterWarm,
    hinoki,
    hinokiDark,
    celadon,
    brass,
    rattan,
    gingham,
    goldStar,
    mossGrass,
    blossomCoral,
    blossomCream,
    blossomBlush,
    parchment,
    leafGreen,
    lanternSilk
  ]

  const allTextures: T.Texture[] = [
    alabasterMaps.map,
    alabasterMaps.bumpMap,
    hinokiMaps.map,
    hinokiMaps.bumpMap,
    rattanMaps.map,
    rattanMaps.bumpMap,
    rattanMaps.roughnessMap!,
    ginghamMaps.map,
    ginghamMaps.bumpMap,
    celadonMap
  ]

  return {
    alabaster,
    alabasterWarm,
    hinoki,
    hinokiDark,
    celadon,
    brass,
    rattan,
    gingham,
    goldStar,
    mossGrass,
    blossomCoral,
    blossomCream,
    blossomBlush,
    parchment,
    leafGreen,
    lanternSilk,
    starGeo,
    dispose() {
      starGeo.dispose()
      allMaterials.forEach((m) => m.dispose())
      allTextures.forEach((t) => t.dispose())
    }
  }
}

function enableShadows(obj: T.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof T.Mesh) {
      child.castShadow = cast
      child.receiveShadow = receive
    }
  })
}

function createDaisyBloom(mats: SanctuaryMaterials, scale = 1): T.Group {
  const g = new T.Group()
  const petalGeo = new T.SphereGeometry(0.11, 10, 8)
  petalGeo.scale(1.45, 0.55, 0.42)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const p = new T.Mesh(petalGeo, mats.blossomCream)
    p.position.set(cos(a) * 0.14, sin(a) * 0.14, 0)
    p.rotation.z = a
    g.add(p)
  }
  const center = new T.Mesh(new T.SphereGeometry(0.095, 12, 10), mats.goldStar)
  center.scale.set(1, 1, 0.55)
  center.position.z = 0.035
  g.add(center)
  g.scale.setScalar(scale)
  return g
}

export interface IslandRig {
  readonly root: T.Group
  readonly archSunRing: T.Group
  readonly update: (time: number, nightMix: number, cloudTint: T.Color) => void
}

/**
 * Builds the Monument-Valley × Studio Ghibli sculpted floating jade sanctuary:
 * terraced alabaster deck, sweeping sanctuary archway with rotating brass halo,
 * curved cedar garden bridge, 4 sculptural blossom trees, drifting origami paper boats,
 * and volumetric sunlit horizon clouds.
 */
export function buildSanctuaryIsland(
  mats: SanctuaryMaterials,
  glowTex: T.Texture,
  petalTex: T.Texture
): IslandRig {
  const root = new T.Group()

  // 1. Sculpted terraced alabaster & celadon island platform (y = -0.35 to 0.60)
  const lowerCliff = new T.Mesh(new T.CylinderGeometry(7.35, 6.25, 0.62, 48), mats.alabasterWarm)
  lowerCliff.position.y = 0.06
  root.add(lowerCliff)

  // Glowing celadon waterline inlay molding
  const waterRim = new T.Mesh(new T.TorusGeometry(7.24, 0.12, 12, 64), mats.celadon)
  waterRim.rotation.x = PI / 2
  waterRim.position.y = 0.34
  root.add(waterRim)

  // Main upper travertine deck (flush top surface y = 0.60)
  const mainDeck = new T.Mesh(new T.CylinderGeometry(7.05, 7.22, 0.28, 48), mats.alabaster)
  mainDeck.position.y = 0.46
  root.add(mainDeck)

  // Carved brass compass inlay rings embedded cleanly into courtyard floor
  for (const r of [2.45, 3.65, 6.72]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.025, 8, 72), mats.brass)
    ring.rotation.x = PI / 2
    ring.position.y = 0.604
    root.add(ring)
  }

  // Organic jade moss garden beds hugging the outer rim (leaving clear central travertine walkways)
  const grassBeds: [number, number, number, number][] = [
    [-4.35, -0.75, 1.95, 1.25],
    [4.2, -1.9, 1.85, 1.35],
    [2.65, 4.55, 2.05, 1.25],
    [-2.75, 4.65, 1.75, 1.15],
    [-1.4, -5.85, 1.65, 1.05]
  ]
  for (const [gx, gz, rx, rz] of grassBeds) {
    const bed = new T.Mesh(new T.SphereGeometry(1, 22, 14), mats.mossGrass)
    bed.scale.set(rx, 0.14, rz)
    bed.position.set(gx, 0.56, gz)
    root.add(bed)
  }

  // Subtle decorative stepping stones leading from center to bridge & north terrace
  const stepCoords: [number, number, number][] = [
    [-2.15, 0.612, 0.72],
    [-2.68, 0.612, 1.08],
    [2.35, 0.612, 0.52],
    [3.12, 0.612, 0.86],
    [0.0, 0.612, -2.95],
    [0.0, 0.612, -3.75],
    [0.0, 0.612, -4.55],
    [1.45, 0.612, -2.95],
    [2.15, 0.612, -3.65]
  ]
  for (const [sx, sy, sz] of stepCoords) {
    const stone = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 0.05, 18), mats.alabasterWarm)
    stone.position.set(sx, sy, sz)
    root.add(stone)
  }

  // 2. Sweeping Monument-Valley Alabaster Sanctuary Archway behind the Hero Basket (z = -2.25)
  const archGroup = new T.Group()
  archGroup.position.set(0, 0.6, -2.25)
  const archSpan = 2.68
  const colHeight = 2.25

  for (const side of [-1, 1]) {
    // Pedestal base
    const base = new T.Mesh(new RoundedBoxGeometry(0.66, 0.42, 0.66, 2, 0.06), mats.alabaster)
    base.position.set(side * archSpan, 0.21, 0)
    archGroup.add(base)

    // Celadon accent collar
    const collar = new T.Mesh(new T.CylinderGeometry(0.27, 0.29, 0.14, 24), mats.celadon)
    collar.position.set(side * archSpan, 0.48, 0)
    archGroup.add(collar)

    // Fluted column shaft
    const col = new T.Mesh(new T.CylinderGeometry(0.21, 0.24, colHeight, 24), mats.alabaster)
    col.position.set(side * archSpan, 0.52 + colHeight * 0.5, 0)
    archGroup.add(col)

    // Brass capital ring
    const cap = new T.Mesh(new T.TorusGeometry(0.24, 0.045, 10, 24), mats.brass)
    cap.rotation.x = PI / 2
    cap.position.set(side * archSpan, 0.52 + colHeight, 0)
    archGroup.add(cap)
  }

  // Grand semicircular porcelain arch span
  const archCurve = new T.Mesh(new T.TorusGeometry(archSpan, 0.21, 18, 56, PI), mats.alabaster)
  archCurve.position.set(0, 0.52 + colHeight, 0)
  archGroup.add(archCurve)

  // Inner gilded brass filigree arch trim
  const innerArch = new T.Mesh(new T.TorusGeometry(archSpan - 0.28, 0.036, 10, 56, PI), mats.brass)
  innerArch.position.set(0, 0.52 + colHeight, 0)
  archGroup.add(innerArch)

  // Rotating kinetic celestial brass ring suspended at the crown of the arch (pure circular astrolabe, no crosses)
  const archSunRing = new T.Group()
  archSunRing.position.set(0, 0.52 + colHeight + archSpan * 0.72, 0)
  const outerBrassRing = new T.Mesh(new T.TorusGeometry(0.56, 0.032, 12, 36), mats.brass)
  const innerBrassRing = new T.Mesh(new T.TorusGeometry(0.36, 0.022, 10, 32), mats.brass)
  innerBrassRing.rotation.y = PI / 3
  const centerStar = new T.Mesh(mats.starGeo, mats.goldStar)
  centerStar.scale.setScalar(0.22)
  archSunRing.add(outerBrassRing, innerBrassRing, centerStar)
  archGroup.add(archSunRing)
  root.add(archGroup)

  // 3. Curved Hinoki Cedar Garden Bridge linking center plaza toward West Writing Pavilion
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(-3.15, 0.6, 1.48)
  bridgeGroup.rotation.y = -0.46
  const plankCount = 11
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1)
    const x = (t - 0.5) * 1.95
    const y = 0.06 + sin(t * PI) * 0.26
    const slope = cos(t * PI) * 0.35
    const plank = new T.Mesh(new RoundedBoxGeometry(0.16, 0.055, 1.05, 1, 0.015), mats.hinoki)
    plank.position.set(x, y, 0)
    plank.rotation.z = slope
    bridgeGroup.add(plank)
  }
  for (const side of [-1, 1]) {
    const railPts: T.Vector3[] = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      railPts.push(new T.Vector3((t - 0.5) * 1.95, 0.46 + sin(t * PI) * 0.26, side * 0.48))
    }
    const railCurve = new T.CatmullRomCurve3(railPts)
    bridgeGroup.add(new T.Mesh(new T.TubeGeometry(railCurve, 24, 0.032, 8, false), mats.hinokiDark))
    for (const pt of [0, 0.5, 1]) {
      const post = new T.Mesh(new T.CylinderGeometry(0.035, 0.042, 0.46, 10), mats.hinokiDark)
      post.position.set((pt - 0.5) * 1.92, 0.24 + sin(pt * PI) * 0.24, side * 0.48)
      bridgeGroup.add(post)
      const cap = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), mats.brass)
      cap.position.set((pt - 0.5) * 1.92, 0.49 + sin(pt * PI) * 0.24, side * 0.48)
      bridgeGroup.add(cap)
    }
  }
  root.add(bridgeGroup)

  // 4. Four Sculpted Stylized Coral & Cream Blossom Trees placed cleanly along outer flanks & satellite islets (zero camera occlusion!)
  const treeCanopies: T.Group[] = []
  const treeSpecs: { x: number; y: number; z: number; scale: number; rot: number; islet?: boolean; palette: T.MeshStandardMaterial[] }[] = [
    { x: -6.85, y: 0.58, z: -1.55, scale: 0.94, rot: 0.4, palette: [mats.blossomCoral, mats.blossomBlush, mats.blossomCream] },
    { x: 6.75, y: 0.58, z: -2.45, scale: 0.94, rot: 2.1, palette: [mats.blossomBlush, mats.blossomCream, mats.blossomCoral] },
    { x: -7.85, y: 0.42, z: -6.65, scale: 0.96, rot: 1.2, islet: true, palette: [mats.blossomCream, mats.blossomBlush, mats.blossomCoral] },
    { x: 8.65, y: 0.42, z: -7.15, scale: 0.92, rot: 3.7, islet: true, palette: [mats.blossomCoral, mats.blossomCream, mats.blossomBlush] }
  ]

  for (const spec of treeSpecs) {
    if (spec.islet) {
      const islet = new T.Mesh(new T.CylinderGeometry(1.35, 1.05, 0.58, 22), mats.alabasterWarm)
      islet.position.set(spec.x, 0.14, spec.z)
      root.add(islet)
      const cap = new T.Mesh(new T.SphereGeometry(1.22, 18, 12), mats.mossGrass)
      cap.scale.set(1, 0.22, 1)
      cap.position.set(spec.x, 0.42, spec.z)
      root.add(cap)
    }
    const tree = new T.Group()
    tree.position.set(spec.x, spec.y, spec.z)
    tree.rotation.y = spec.rot
    tree.scale.setScalar(spec.scale)

    // Gracefully curved tapered trunk
    const trunkCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.08, 0.72, 0.05),
      new T.Vector3(-0.06, 1.48, -0.04),
      new T.Vector3(0.14, 2.08, 0.1)
    ])
    const trunk = new T.Mesh(new T.TubeGeometry(trunkCurve, 18, 0.14, 10, false), mats.hinokiDark)
    tree.add(trunk)

    // Secondary branch
    const branchCurve = new T.CatmullRomCurve3([
      new T.Vector3(-0.02, 1.22, -0.02),
      new T.Vector3(-0.46, 1.66, 0.22),
      new T.Vector3(-0.74, 1.92, 0.28)
    ])
    tree.add(new T.Mesh(new T.TubeGeometry(branchCurve, 12, 0.072, 8, false), mats.hinokiDark))

    // Sculpted layered cloud-like blossom foliage canopy
    const canopy = new T.Group()
    const lobes: [number, number, number, number, number][] = [
      [0.14, 2.38, 0.08, 0.95, 0],
      [-0.64, 2.05, 0.24, 0.76, 1],
      [0.72, 2.12, -0.18, 0.72, 2],
      [0.04, 2.75, -0.22, 0.68, 1],
      [-0.22, 2.28, -0.58, 0.66, 0],
      [0.36, 2.16, 0.56, 0.62, 2]
    ]
    for (const [lx, ly, lz, lr, matIdx] of lobes) {
      const puff = new T.Mesh(new T.SphereGeometry(lr, 18, 14), spec.palette[matIdx])
      puff.position.set(lx, ly, lz)
      puff.scale.set(1.12, 0.78, 1.08)
      canopy.add(puff)
    }
    tree.add(canopy)
    treeCanopies.push(canopy)
    root.add(tree)
  }

  // 5. Floating Sculpted Origami Paper Boats with tiny glowing stars gliding around the lagoon
  interface BoatEntry {
    readonly group: T.Group
    readonly radius: number
    readonly speed: number
    readonly phase: number
  }
  const boats: BoatEntry[] = []
  const boatConfigs = [
    { radius: 9.2, speed: 0.11, phase: 0.4 },
    { radius: 10.6, speed: -0.09, phase: 1.9 },
    { radius: 11.4, speed: 0.085, phase: 3.3 },
    { radius: 9.8, speed: 0.105, phase: 4.8 },
    { radius: 12.2, speed: -0.075, phase: 5.7 }
  ]

  // Crisp origami boat hull geometry
  const hullShape = new T.Shape()
  hullShape.moveTo(-0.42, 0)
  hullShape.lineTo(0.42, 0)
  hullShape.lineTo(0.24, -0.18)
  hullShape.lineTo(-0.24, -0.18)
  hullShape.closePath()
  const hullGeo = new T.ExtrudeGeometry(hullShape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 })
  hullGeo.translate(0, 0.18, -0.12)

  for (const cfg of boatConfigs) {
    const boat = new T.Group()
    const hull = new T.Mesh(hullGeo, mats.parchment)
    const sail = new T.Mesh(new T.ConeGeometry(0.18, 0.42, 4), mats.alabaster)
    sail.position.set(0, 0.34, 0)
    sail.rotation.y = PI / 4
    const miniStar = new T.Mesh(mats.starGeo, mats.goldStar)
    miniStar.scale.setScalar(0.11)
    miniStar.position.set(0, 0.24, 0.14)
    const boatGlow = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffd670',
        opacity: 0.55,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    boatGlow.scale.setScalar(0.85)
    boatGlow.position.set(0, 0.28, 0)
    boat.add(hull, sail, miniStar, boatGlow)
    root.add(boat)
    boats.push({ group: boat, ...cfg })
  }

  // 6. Drifting 3D Blossom Petals floating over the courtyard
  interface PetalParticle {
    readonly sprite: T.Sprite
    readonly baseAngle: number
    readonly radius: number
    readonly speed: number
    readonly heightOffset: number
  }
  const petals: PetalParticle[] = []
  for (let i = 0; i < 34; i++) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: petalTex,
        transparent: true,
        opacity: 0.84,
        depthWrite: false
      })
    )
    sprite.scale.setScalar(0.16 + (i % 4) * 0.03)
    root.add(sprite)
    petals.push({
      sprite,
      baseAngle: (i / 34) * TAU,
      radius: 2.2 + (i % 7) * 1.15,
      speed: 0.14 + (i % 5) * 0.035,
      heightOffset: (i % 9) * 0.45
    })
  }

  // 7. Distant Sculpted Sunlit Volumetric Cloud Ring circling the horizon
  const cloudMat = new T.MeshStandardMaterial({
    color: '#fff9ef',
    roughness: 0.94,
    metalness: 0.0
  })
  const cloudGroup = new T.Group()
  const cloudSpecs: { angle: number; dist: number; y: number; scale: number }[] = [
    { angle: 0.2, dist: 29, y: 6.4, scale: 1.5 },
    { angle: 0.85, dist: 33, y: 8.2, scale: 1.9 },
    { angle: 1.55, dist: 28, y: 5.8, scale: 1.35 },
    { angle: 2.25, dist: 34, y: 9.0, scale: 2.1 },
    { angle: 2.95, dist: 30, y: 6.8, scale: 1.65 },
    { angle: 3.65, dist: 32, y: 7.5, scale: 1.75 },
    { angle: 4.35, dist: 27, y: 5.6, scale: 1.4 },
    { angle: 5.15, dist: 35, y: 8.8, scale: 2.0 },
    { angle: 5.8, dist: 30, y: 6.2, scale: 1.45 }
  ]
  for (const c of cloudSpecs) {
    const cloud = new T.Group()
    cloud.position.set(cos(c.angle) * c.dist, c.y, sin(c.angle) * c.dist)
    cloud.lookAt(0, c.y, 0)
    cloud.scale.setScalar(c.scale)
    const puffs: [number, number, number, number][] = [
      [0, 0.25, 0, 1.45],
      [-1.35, -0.05, 0.15, 1.08],
      [1.38, -0.02, -0.1, 1.12],
      [-2.3, -0.25, 0.05, 0.78],
      [2.32, -0.22, 0.1, 0.82],
      [0.45, 0.65, -0.25, 0.95]
    ]
    for (const [px, py, pz, pr] of puffs) {
      const s = new T.Mesh(new T.SphereGeometry(pr, 16, 12), cloudMat)
      s.position.set(px, py, pz)
      s.scale.set(1.25, 0.72, 0.9)
      cloud.add(s)
    }
    cloudGroup.add(cloud)
  }
  root.add(cloudGroup)

  enableShadows(root, true, true)
  cloudGroup.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = false
      o.receiveShadow = false
    }
  })

  return {
    root,
    archSunRing,
    update(time: number, nightMix: number, cloudTint: T.Color) {
      // Gentle rotating kinetic brass sun-ring on the arch
      archSunRing.rotation.y = time * 0.42
      archSunRing.children[1].rotation.x = time * 0.68

      // Soft breeze sway in blossom canopies
      treeCanopies.forEach((canopy, i) => {
        canopy.rotation.z = sin(time * 1.1 + i * 1.7) * 0.032
        canopy.rotation.x = cos(time * 0.85 + i) * 0.024
      })

      // Glide origami paper boats along the lagoon current
      for (const b of boats) {
        const angle = b.phase + time * b.speed
        const x = cos(angle) * b.radius
        const z = sin(angle) * b.radius
        b.group.position.set(x, 0.05 + sin(time * 1.8 + b.phase * 2) * 0.03, z)
        const dir = b.speed >= 0 ? -1 : 1
        b.group.rotation.y = -angle + (dir > 0 ? 0 : PI)
        b.group.rotation.z = sin(time * 1.5 + b.phase) * 0.06
      }

      // Drifting blossom petals
      for (const p of petals) {
        const a = p.baseAngle + time * p.speed * 0.45
        const fall = ((time * 0.36 + p.heightOffset) % 4.2)
        const py = 4.4 - fall
        p.sprite.position.set(
          cos(a) * p.radius + sin(time * 1.6 + p.heightOffset) * 0.45,
          py,
          sin(a) * p.radius + cos(time * 1.3 + p.baseAngle) * 0.45
        )
        const edgeAlpha = min(1, py * 0.7) * min(1, (4.4 - py) * 0.9)
        p.sprite.material.opacity = edgeAlpha * (0.82 - nightMix * 0.45)
      }

      // Slow cloud drift & atmosphere tint
      cloudGroup.rotation.y = time * 0.012
      cloudMat.color.lerp(cloudTint, 0.08)
    }
  }
}

function basketWallRadius(v: number): { y: number; r: number } {
  const y = v * 1.08
  const r = 0.76 + 0.54 * sin(v * PI * 0.55) + 0.06 * v
  return { y, r }
}

function createSculptedWovenBowl(mats: SanctuaryMaterials): T.Mesh {
  const uSeg = 96
  const vSeg = 36
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  // Outer woven rattan surface with rolled braided lip
  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const { y, r } = basketWallRadius(v)
    const rowBand = Math.floor(v * 12)
    const rowPhase = (v * 12 - rowBand) * PI
    const isRim = v > 0.88

    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const angle = u * TAU
      const weave = sin(angle * 22 + rowBand * PI) * sin(rowPhase)
      const rimRoll = isRim ? 0.062 * sin(((v - 0.88) / 0.12) * PI) : 0
      const relief = isRim ? 0.014 * cos(angle * 28 + v * 36) : 0.024 * weave
      const rad = r + relief + rimRoll
      positions.push(cos(angle) * rad, y, sin(angle) * rad)
      uvs.push(u, v)
    }
  }

  // Inner smooth tapered bowl surface
  const innerSeg = 10
  for (let j = 0; j <= innerSeg; j++) {
    const v = 1 - j / innerSeg
    const { y, r } = basketWallRadius(v)
    const rad = j === innerSeg ? 0 : max(0, r - 0.095)
    const innerY = j === innerSeg ? 0.14 : y - 0.02
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const angle = u * TAU
      positions.push(cos(angle) * rad, innerY, sin(angle) * rad)
      uvs.push(u, v)
    }
  }

  const stride = uSeg + 1
  const totalRows = vSeg + 1 + innerSeg
  for (let j = 0; j < totalRows; j++) {
    if (j === vSeg) continue
    for (let i = 0; i < uSeg; i++) {
      const a = j * stride + i
      const b = a + stride
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  for (let i = 0; i < uSeg; i++) {
    const a = vSeg * stride + i
    const b = (vSeg + 1) * stride + i
    indices.push(a, a + 1, b, a + 1, b + 1, b)
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return new T.Mesh(geo, mats.rattan)
}

function createSculptedHandle(mats: SanctuaryMaterials): T.Group {
  const handle = new T.Group()
  const steps = 48

  for (let strand = 0; strand < 2; strand++) {
    const pts: T.Vector3[] = []
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const a = t * PI
      const cx = cos(a) * 1.32
      const cy = 1.02 + sin(a) * 1.46
      const twist = t * PI * 8 + strand * PI
      const nx = cos(a)
      const ny = sin(a)
      pts.push(new T.Vector3(cx + nx * cos(twist) * 0.035, cy + ny * cos(twist) * 0.035, sin(twist) * 0.035))
    }
    const curve = new T.CatmullRomCurve3(pts)
    handle.add(new T.Mesh(new T.TubeGeometry(curve, 52, 0.048, 10, false), mats.rattan))
  }

  // Brass attachment collars at both ends of handle
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const collar = new T.Mesh(new T.TorusGeometry(0.095, 0.024, 10, 22), mats.brass)
      collar.position.set(side * 1.31, 1.04 + k * 0.052, 0)
      collar.rotation.set(PI / 2, side * 0.12, 0)
      handle.add(collar)
    }
  }

  // Sculpted coral-silk ribbon bow tied near the right side of the handle arch
  const bow = new T.Group()
  bow.position.set(1.06, 1.84, 0.04)
  bow.rotation.set(0.12, 0.25, -0.58)
  const bowMat = new T.MeshStandardMaterial({ color: '#f0877c', roughness: 0.56, metalness: 0.08 })
  const knot = new T.Mesh(new T.SphereGeometry(0.075, 12, 10), bowMat)
  bow.add(knot)
  for (const s of [-1, 1]) {
    const loop = new T.Mesh(new T.TorusGeometry(0.13, 0.04, 10, 20), bowMat)
    loop.position.set(s * 0.13, 0.03, 0)
    loop.scale.set(1.15, 0.72, 0.55)
    loop.rotation.z = s * 0.24
    bow.add(loop)

    const tailPts = [
      new T.Vector3(s * 0.03, -0.02, 0),
      new T.Vector3(s * 0.11, -0.22, 0.05),
      new T.Vector3(s * 0.18, -0.44, -0.02)
    ]
    const tail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tailPts), 14, 0.028, 6, false), bowMat)
    tail.scale.set(1.5, 1, 0.35)
    bow.add(tail)
  }
  handle.add(bow)
  return handle
}

function createDrapedGinghamCloth(mats: SanctuaryMaterials): T.Mesh {
  const uSteps = 28
  const vSteps = 24
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= vSteps; j++) {
    const v = j / vSteps
    for (let i = 0; i <= uSteps; i++) {
      const u = i / uSteps
      const taper = 1 - 0.4 * max(0, (v - 0.38) / 0.62)
      const angle = 0.24 + (u - 0.5) * 0.96 * taper
      let r: number
      let y: number
      if (v < 0.32) {
        const t = v / 0.32
        r = 0.94 + t * 0.48
        y = 0.96 + sin(t * PI * 0.5) * 0.2
      } else {
        const t = (v - 0.32) / 0.68
        const wall = basketWallRadius(1 - t * 0.72)
        r = wall.r + 0.095 + 0.032 * sin(t * PI)
        y = 1.16 - t * 0.84
      }
      const pleat = 0.024 * sin(u * 13 + v * 3.8) * max(0, v - 0.18)
      positions.push(sin(angle) * (r + pleat), y, cos(angle) * (r + pleat))
      uvs.push(u * 1.15, v * 1.15)
      if (i > 0 && j > 0) {
        const a = j * (uSteps + 1) + i
        const b = a - (uSteps + 1)
        indices.push(a - 1, b, a, a - 1, b - 1, b)
      }
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new T.Mesh(geo, mats.gingham)
}

export interface HeroBasketRig {
  readonly root: T.Group
  readonly basketPivot: T.Group
  readonly hitMesh: T.Mesh
  readonly anchorPoint: T.Vector3
  readonly update: (
    time: number,
    starCount: number,
    tapImpulse: number,
    hovered: boolean,
    nightMix: number
  ) => void
}

/**
 * The Crown Jewel Hero 3D Giỏ Cảm Tạ resting on a rotating brass-inlaid travertine
 * music-box turntable at (0, 0.60, 0).
 */
export function buildMasterpieceBasket(mats: SanctuaryMaterials, glowTex: T.Texture): HeroBasketRig {
  const root = new T.Group()
  root.position.set(0, 0.6, 0)

  // Octagonal travertine & cedar turntable plinth (y = 0 to 0.45 in local space -> world y = 0.60 to 1.05)
  const lowerStep = new T.Mesh(new T.CylinderGeometry(2.05, 2.22, 0.18, 8), mats.alabaster)
  lowerStep.position.y = 0.09
  lowerStep.rotation.y = PI / 8
  root.add(lowerStep)

  const upperPlinth = new T.Mesh(new T.CylinderGeometry(1.68, 1.82, 0.27, 32), mats.alabasterWarm)
  upperPlinth.position.y = 0.315
  root.add(upperPlinth)

  // Rotating machined brass clockwork gear ring around plinth
  const clockworkRing = new T.Group()
  clockworkRing.position.y = 0.25
  const gearTorus = new T.Mesh(new T.TorusGeometry(1.86, 0.045, 10, 48), mats.brass)
  gearTorus.rotation.x = PI / 2
  clockworkRing.add(gearTorus)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU
    const tooth = new T.Mesh(new RoundedBoxGeometry(0.11, 0.07, 0.14, 1, 0.02), mats.brass)
    tooth.position.set(cos(a) * 1.94, 0, sin(a) * 1.94)
    tooth.rotation.y = -a
    clockworkRing.add(tooth)
  }
  root.add(clockworkRing)

  // Luminous celadon top disc inlay
  const topInlay = new T.Mesh(new T.CylinderGeometry(1.52, 1.54, 0.02, 32), mats.celadon)
  topInlay.position.y = 0.455
  root.add(topInlay)

  // Interactive hover selection ring on the plinth
  const hoverRingMat = new T.MeshBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.18,
    side: T.DoubleSide,
    depthWrite: false
  })
  const hoverRing = new T.Mesh(new T.RingGeometry(1.56, 1.69, 48), hoverRingMat)
  hoverRing.rotation.x = -PI / 2
  hoverRing.position.y = 0.47
  root.add(hoverRing)

  // Expanding pulse shockwave ring on basket tap
  const pulseRingMat = new T.MeshBasicMaterial({
    color: '#ffcf5c',
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false
  })
  const pulseRing = new T.Mesh(new T.RingGeometry(1.38, 1.54, 48), pulseRingMat)
  pulseRing.rotation.x = -PI / 2
  pulseRing.position.y = 1.55
  root.add(pulseRing)

  // Animated Basket Group sitting flush on plinth top (local y = 0.46 -> world y = 1.06)
  const basketPivot = new T.Group()
  basketPivot.position.y = 0.46
  root.add(basketPivot)

  basketPivot.add(createSculptedWovenBowl(mats), createSculptedHandle(mats), createDrapedGinghamCloth(mats))

  // Soft cream inner cushion lining
  const cushion = new T.Mesh(new T.SphereGeometry(1, 24, 14), mats.parchment)
  cushion.scale.set(1.06, 0.34, 1.02)
  cushion.position.set(0, 0.78, 0)
  basketPivot.add(cushion)

  // Real warm internal golden PointLight illuminating the wicker rim, flowers & cloth
  const innerLight = new T.PointLight('#ffc857', 1.4, 7.5, 1.6)
  innerLight.position.set(0, 1.48, 0.25)
  basketPivot.add(innerLight)

  // 3 Hero oversized plump golden cushion stars prominently crowning the basket
  const heroStarSpecs = [
    { x: 0, y: 1.34, z: 0.08, s: 0.54, ry: 0.08, rz: -0.05 },
    { x: -0.58, y: 1.2, z: 0.2, s: 0.4, ry: -0.24, rz: 0.22 },
    { x: 0.57, y: 1.2, z: 0.14, s: 0.39, ry: 0.22, rz: -0.24 }
  ]
  const heroStars = heroStarSpecs.map((spec) => {
    const pivot = new T.Group()
    pivot.position.set(spec.x, spec.y, spec.z)
    const mesh = new T.Mesh(mats.starGeo, mats.goldStar)
    mesh.scale.setScalar(spec.s)
    mesh.rotation.set(-0.08, spec.ry, spec.rz)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffd466',
        opacity: 0.44,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(spec.s * 3.8)
    aura.position.z = -0.1
    pivot.add(mesh, aura)
    basketPivot.add(pivot)
    return { pivot, mesh, aura, baseY: spec.y, baseRy: spec.ry }
  })

  // Collectible additional 3D golden stars filling the basket as user clicks (up to MAX_BASKET_STARS)
  const extraStarMeshes: { mesh: T.Mesh; baseY: number; phase: number }[] = []
  const extraCount = MAX_BASKET_STARS - 3
  for (let i = 0; i < extraCount; i++) {
    const goldenAngle = i * 2.39996
    const ringR = 0.24 + ((i % 9) / 9) * 0.68
    const layerY = 1.0 + Math.floor(i / 9) * 0.2 + (i % 3) * 0.04
    const mesh = new T.Mesh(mats.starGeo, mats.goldStar)
    const s = 0.19 + (i % 4) * 0.025
    mesh.scale.setScalar(s)
    mesh.position.set(cos(goldenAngle) * ringR, layerY, sin(goldenAngle) * ringR)
    mesh.rotation.set((i % 5) * 0.35 - 0.5, goldenAngle, (i % 3) * 0.3 - 0.3)
    mesh.visible = false
    basketPivot.add(mesh)
    extraStarMeshes.push({ mesh, baseY: layerY, phase: i * 0.9 })
  }

  // 4 Cream wax-sealed gratitude notes tucked warmly behind the golden stars
  const sealMat = new T.MeshStandardMaterial({ color: '#d96f5c', roughness: 0.48, metalness: 0.08 })
  const tuckedNotes: [number, number, number, number][] = [
    [-0.46, 1.32, -0.44, 0.22],
    [-0.1, 1.4, -0.5, 0.04],
    [0.26, 1.36, -0.48, -0.14],
    [0.56, 1.26, -0.36, -0.28]
  ]
  for (const [nx, ny, nz, rz] of tuckedNotes) {
    const slip = new T.Group()
    slip.position.set(nx, ny, nz)
    slip.rotation.set(-0.18, rz * 0.4, rz)
    const card = new T.Mesh(new RoundedBoxGeometry(0.54, 0.46, 0.036, 1, 0.015), mats.parchment)
    const wax = new T.Mesh(new T.CylinderGeometry(0.062, 0.065, 0.022, 16), sealMat)
    wax.rotation.x = PI / 2
    wax.position.set(0, 0.06, 0.022)
    slip.add(card, wax)
    basketPivot.add(slip)
  }

  // 10 Chamomile daisies & olive leaves tucked along the inner basket rim
  const daisyRing: T.Group[] = []
  const flowerAngles = [-2.55, -1.95, -1.35, -0.82, -0.28, 0.26, 0.85, 1.45, 2.05, 2.68]
  flowerAngles.forEach((a, i) => {
    const sprig = new T.Group()
    const r = 1.05 + (i % 2) * 0.06
    sprig.position.set(cos(a) * r, 1.14 + (i % 3) * 0.03, sin(a) * r)
    sprig.lookAt(cos(a) * 3, 1.8, sin(a) * 3)
    const bloom = createDaisyBloom(mats, 0.72 + (i % 3) * 0.1)
    const leafL = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), mats.leafGreen)
    leafL.scale.set(1.5, 0.45, 0.6)
    leafL.position.set(-0.11, -0.06, -0.04)
    const leafR = leafL.clone()
    leafR.position.set(0.11, -0.06, -0.04)
    sprig.add(bloom, leafL, leafR)
    basketPivot.add(sprig)
    daisyRing.push(sprig)
  })

  // Invisible generous raycast collider mesh for buttery-smooth clicking & hovering
  const hitMesh = new T.Mesh(
    new T.CylinderGeometry(1.55, 1.32, 2.55, 20),
    new T.MeshBasicMaterial({ visible: false })
  )
  hitMesh.position.y = 1.65
  hitMesh.userData.target = INTERACTIVE_TARGET.BASKET
  root.add(hitMesh)

  enableShadows(root, true, true)
  hitMesh.castShadow = false
  hitMesh.receiveShadow = false
  hoverRing.castShadow = false
  pulseRing.castShadow = false

  return {
    root,
    basketPivot,
    hitMesh,
    anchorPoint: new T.Vector3(0, 3.62, 0),
    update(time: number, starCount: number, tapImpulse: number, hovered: boolean, nightMix: number) {
      // Turntable gear spins gently (faster during tap impulse)
      clockworkRing.rotation.y += 0.004 + tapImpulse * 0.055

      // Juicy spring squash-and-stretch + joyful sway on tap
      const bounce = sin(tapImpulse * PI)
      const wobble = bounce * sin(tapImpulse * PI * 4.5) * 0.1
      basketPivot.position.y = 0.46 + bounce * 0.16 + (hovered ? 0.05 : 0) + sin(time * 1.4) * 0.018
      basketPivot.rotation.z = wobble + sin(time * 0.95) * 0.014
      const sx = 1 + bounce * 0.075 * sin(tapImpulse * PI * 3.5)
      basketPivot.scale.set(sx, 1 / Math.sqrt(sx), sx)

      // Hover & tap rings
      hoverRingMat.opacity = hovered ? 0.65 + 0.2 * sin(time * 4.2) : 0.16 + nightMix * 0.24
      hoverRing.scale.setScalar(hovered ? 1.04 + 0.02 * sin(time * 4) : 1.0)

      pulseRing.visible = tapImpulse > 0.02 && tapImpulse < 0.98
      if (pulseRing.visible) {
        const expand = 1 - tapImpulse
        pulseRing.scale.setScalar(0.95 + expand * 1.45)
        pulseRingMat.opacity = tapImpulse * 0.85
      }

      // Warm internal light reacts to tap + night
      innerLight.intensity = 1.25 + nightMix * 2.6 + bounce * 2.8 + (hovered ? 0.55 : 0)

      // Animate 3 hero stars
      heroStars.forEach(({ pivot, mesh, aura, baseY, baseRy }, i) => {
        pivot.position.y = baseY + bounce * (0.3 + i * 0.06) + sin(time * 1.65 + i * 1.9) * 0.035
        mesh.rotation.y = baseRy + sin(time * 0.85 + i) * 0.16 + bounce * 0.5
        aura.material.opacity = 0.34 + nightMix * 0.48 + bounce * 0.42
      })

      // Dynamically show collected stars up to starCount
      const visibleExtras = max(0, min(extraStarMeshes.length, starCount - 3))
      for (let i = 0; i < extraStarMeshes.length; i++) {
        const item = extraStarMeshes[i]
        item.mesh.visible = i < visibleExtras
        if (item.mesh.visible) {
          item.mesh.position.y = item.baseY + bounce * 0.18 + sin(time * 1.8 + item.phase) * 0.015
          item.mesh.rotation.y = item.phase + time * 0.45
        }
      }

      daisyRing.forEach((sprig, i) => {
        sprig.rotation.z = sin(time * 1.5 + i) * 0.045
      })
    }
  }
}

export interface WritingPavilionRig {
  readonly root: T.Group
  readonly journalHitMesh: T.Mesh
  readonly launchOrigin: T.Vector3
  readonly updateJournalText: (text: string, moodLabel: string, promptText: string) => void
  readonly update: (time: number, moodIndex: number, moodColorHex: string, typingPulse: number) => void
}

/**
 * Zone 2 — Hinoki Cedar Writing Pavilion with live 1024x512 Open Journal &
 * Kinetic 3D Mood Weather Sculpture at (-4.8, 0.60, 2.2)
 */
export function buildWritingPavilion(mats: SanctuaryMaterials, glowTex: T.Texture): WritingPavilionRig {
  const root = new T.Group()
  root.position.set(-4.8, 0.6, 2.2)
  root.rotation.y = 0.52

  // Elevated cedar circular platform
  const deck = new T.Mesh(new T.CylinderGeometry(1.78, 1.9, 0.16, 32), mats.hinoki)
  deck.position.y = 0.08
  root.add(deck)
  const rim = new T.Mesh(new T.TorusGeometry(1.79, 0.045, 10, 48), mats.alabaster)
  rim.rotation.x = PI / 2
  rim.position.y = 0.16
  root.add(rim)

  // Sculpted Hinoki Writing Desk (tabletop at y = 0.96 -> world y = 1.56)
  const tableTop = new T.Mesh(new RoundedBoxGeometry(2.15, 0.1, 1.24, 2, 0.04), mats.hinoki)
  tableTop.position.set(0, 0.92, 0)
  root.add(tableTop)
  for (const lx of [-0.84, 0.84]) {
    for (const lz of [-0.42, 0.42]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.055, 0.042, 0.78, 12), mats.hinokiDark)
      leg.position.set(lx, 0.5, lz)
      root.add(leg)
    }
  }

  // Open 3D Hardcover Grati Memo Journal with LIVE CanvasTexture pages
  const journalGroup = new T.Group()
  journalGroup.position.set(-0.08, 1.0, 0.06)
  journalGroup.rotation.set(0.18, 0.06, 0)

  const coverMat = new T.MeshStandardMaterial({ color: '#1b6d67', roughness: 0.64, metalness: 0.06 })
  const coverBase = new T.Mesh(new RoundedBoxGeometry(1.42, 0.045, 0.94, 2, 0.018), coverMat)
  journalGroup.add(coverBase)

  const pageCanvas = document.createElement('canvas')
  pageCanvas.width = 1024
  pageCanvas.height = 512
  paintJournalPages(pageCanvas, 'Cả nhà ngồi ăn cơm cùng nhau, chẳng ai phải vội.', 'Bình an', 'Lúc nào trong ngày bạn thấy lòng mình nhẹ nhất?')
  const pageTex = new T.CanvasTexture(pageCanvas)
  pageTex.colorSpace = T.SRGBColorSpace
  pageTex.anisotropy = 8

  const pageGeo = new T.PlaneGeometry(1.32, 0.86, 20, 4)
  // Subtle natural curved open-book page arch
  const pPos = pageGeo.attributes.position
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i)
    const arch = sin(Math.abs(x / 0.66) * PI) * 0.042
    pPos.setZ(i, arch)
  }
  pageGeo.computeVertexNormals()
  const pageMesh = new T.Mesh(
    pageGeo,
    new T.MeshStandardMaterial({ map: pageTex, roughness: 0.84, metalness: 0.0 })
  )
  pageMesh.rotation.x = -PI / 2
  pageMesh.position.y = 0.032
  journalGroup.add(pageMesh)

  const journalHitMesh = new T.Mesh(
    new T.BoxGeometry(1.52, 0.35, 1.06),
    new T.MeshBasicMaterial({ visible: false })
  )
  journalHitMesh.position.y = 0.12
  journalHitMesh.userData.target = INTERACTIVE_TARGET.JOURNAL
  journalGroup.add(journalHitMesh)
  root.add(journalGroup)

  // Brass Inkwell + Animated Fountain Pen
  const inkwell = new T.Mesh(new T.CylinderGeometry(0.08, 0.105, 0.14, 16), mats.brass)
  inkwell.position.set(0.76, 1.04, -0.22)
  root.add(inkwell)

  const penPivot = new T.Group()
  penPivot.position.set(0.62, 1.18, 0.12)
  const penBody = new T.Mesh(new T.CylinderGeometry(0.02, 0.028, 0.62, 12), mats.celadon)
  penBody.rotation.z = -0.58
  penBody.rotation.x = 0.22
  const penNib = new T.Mesh(new T.ConeGeometry(0.022, 0.1, 10), mats.brass)
  penNib.position.set(-0.2, -0.28, -0.06)
  penNib.rotation.z = PI - 0.58
  penPivot.add(penBody, penNib)
  root.add(penPivot)

  // Celadon teacup on coaster
  const cup = new T.Mesh(new T.CylinderGeometry(0.11, 0.08, 0.16, 18), mats.celadon)
  cup.position.set(-0.82, 1.05, -0.24)
  root.add(cup)

  // Kinetic 3D Mood Weather Sculpture hovering gracefully above the desk
  const weatherSculpture = new T.Group()
  weatherSculpture.position.set(0, 2.32, -0.28)
  const outerGimbal = new T.Mesh(new T.TorusGeometry(0.56, 0.024, 10, 40), mats.brass)
  const innerGimbal = new T.Mesh(new T.TorusGeometry(0.42, 0.018, 10, 36), mats.brass)
  weatherSculpture.add(outerGimbal, innerGimbal)

  const moodCoreMat = new T.MeshPhysicalMaterial({
    color: '#3ec7b8',
    emissive: '#3ec7b8',
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 0.9
  })
  const moodCore = new T.Mesh(new T.IcosahedronGeometry(0.24, 2), moodCoreMat)
  weatherSculpture.add(moodCore)

  // Orbiting mini weather beads (sun rays / breeze leaves / raindrops)
  const orbitBeads: T.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const bead = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), mats.goldStar)
    weatherSculpture.add(bead)
    orbitBeads.push(bead)
  }

  const moodGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#9af2e5',
      opacity: 0.52,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  moodGlow.scale.setScalar(1.85)
  weatherSculpture.add(moodGlow)
  root.add(weatherSculpture)

  enableShadows(root, true, true)
  journalHitMesh.castShadow = false
  journalHitMesh.receiveShadow = false

  const targetColor = new T.Color('#3ec7b8')

  return {
    root,
    journalHitMesh,
    launchOrigin: new T.Vector3(-4.8, 1.82, 2.2),
    updateJournalText(text: string, moodLabel: string, promptText: string) {
      paintJournalPages(pageCanvas, text, moodLabel, promptText)
      pageTex.needsUpdate = true
    },
    update(time: number, moodIndex: number, moodColorHex: string, typingPulse: number) {
      targetColor.set(moodColorHex)
      moodCoreMat.color.lerp(targetColor, 0.08)
      moodCoreMat.emissive.lerp(targetColor, 0.08)
      moodGlow.material.color.lerp(targetColor, 0.08)

      weatherSculpture.position.y = 2.32 + sin(time * 1.4) * 0.09
      outerGimbal.rotation.y = time * 0.52
      outerGimbal.rotation.x = sin(time * 0.7) * 0.28
      innerGimbal.rotation.z = -time * 0.74
      innerGimbal.rotation.y = cos(time * 0.6) * 0.45

      const morphScale = moodIndex === 4 ? 0.85 : 1 + sin(time * 2.2) * 0.06
      moodCore.scale.setScalar(morphScale)
      moodCore.rotation.y = time * 0.8

      orbitBeads.forEach((bead, i) => {
        const a = time * (moodIndex === 0 ? 1.55 : 0.95) + (i / orbitBeads.length) * TAU
        const r = moodIndex === 4 ? 0.32 : 0.39
        const yOff = moodIndex === 4 ? -((time * 0.7 + i * 0.22) % 0.65) : sin(a * 2) * 0.14
        bead.position.set(cos(a) * r, yOff, sin(a) * r)
      })

      // Subtle writing pen animation when typing
      penPivot.position.y = 1.18 + sin(time * 2.2) * 0.02 + typingPulse * sin(time * 18) * 0.04
      penPivot.rotation.z = sin(time * 1.6) * 0.04 + typingPulse * cos(time * 14) * 0.12
    }
  }
}

export interface MemoryCarouselRig {
  readonly root: T.Group
  readonly phoneScreenMat: T.MeshBasicMaterial
  readonly update: (time: number, activeIndex: number, nightMix: number) => void
}

/**
 * Zone 3 — Kinetic Brass-and-Wood Music-Box Memory Carousel + 3D Glass Smartphone
 * at (-3.8, 0.60, -4.2)
 */
export function buildMemoryCarousel(mats: SanctuaryMaterials, glowTex: T.Texture): MemoryCarouselRig {
  const root = new T.Group()
  root.position.set(-3.8, 0.6, -4.2)

  // Carved circular pedestal
  const base = new T.Mesh(new T.CylinderGeometry(1.85, 2.02, 0.24, 32), mats.alabaster)
  base.position.y = 0.12
  root.add(base)

  const brassRim = new T.Mesh(new T.TorusGeometry(1.85, 0.045, 10, 48), mats.brass)
  brassRim.rotation.x = PI / 2
  brassRim.position.y = 0.24
  root.add(brassRim)

  // Rotating Carousel Spindle
  const carousel = new T.Group()
  carousel.position.y = 0.24
  root.add(carousel)

  const spindle = new T.Mesh(new T.CylinderGeometry(0.11, 0.16, 2.65, 18), mats.brass)
  spindle.position.y = 1.32
  carousel.add(spindle)

  // Crystal crown lantern finial atop the spindle
  const crown = new T.Mesh(new T.OctahedronGeometry(0.28, 0), mats.goldStar)
  crown.position.y = 2.82
  carousel.add(crown)
  const crownGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#ffd97a',
      opacity: 0.6,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  crownGlow.scale.setScalar(1.7)
  crownGlow.position.y = 2.82
  carousel.add(crownGlow)

  // 6 Suspended Tactile 3D Memory Postcards
  const cardGroups: T.Group[] = []
  const radius = 1.46
  MEMORY_SLIPS.forEach((slip, i) => {
    const angle = (i / MEMORY_SLIPS.length) * TAU
    const arm = new T.Group()
    arm.rotation.y = angle

    // Curved brass hanger arm
    const hangerPts = [
      new T.Vector3(0.08, 2.48, 0),
      new T.Vector3(radius * 0.55, 2.62, 0),
      new T.Vector3(radius, 2.38, 0)
    ]
    arm.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hangerPts), 16, 0.024, 8, false), mats.brass))

    const cardCanvas = document.createElement('canvas')
    cardCanvas.width = 512
    cardCanvas.height = 640
    paintMemoryCard(cardCanvas, slip)
    const cardTex = new T.CanvasTexture(cardCanvas)
    cardTex.colorSpace = T.SRGBColorSpace
    cardTex.anisotropy = 8

    const cardHolder = new T.Group()
    cardHolder.position.set(radius, 1.48, 0)
    cardHolder.rotation.y = PI / 2

    const frame = new T.Mesh(new RoundedBoxGeometry(0.96, 1.22, 0.052, 2, 0.02), mats.brass)
    const face = new T.Mesh(
      new T.PlaneGeometry(0.88, 1.14),
      new T.MeshStandardMaterial({ map: cardTex, roughness: 0.55, metalness: 0.04 })
    )
    face.position.z = 0.028
    const back = face.clone()
    back.position.z = -0.028
    back.rotation.y = PI

    const hit = new T.Mesh(
      new T.BoxGeometry(1.06, 1.32, 0.16),
      new T.MeshBasicMaterial({ visible: false })
    )
    hit.userData.target = INTERACTIVE_TARGET.MEMORY_CARD
    hit.userData.memoryIndex = i

    cardHolder.add(frame, face, back, hit)
    arm.add(cardHolder)
    carousel.add(arm)
    cardGroups.push(cardHolder)
  })

  // Sleek 3D Chamfered Ceramic-Gold Smartphone showcasing real Grati Memo screens (clean alabaster back + gold emblem!)
  const phoneStand = new T.Group()
  phoneStand.position.set(-2.05, 0.0, 0.72)
  phoneStand.rotation.y = 0.36

  const phonePedestal = new T.Mesh(new T.CylinderGeometry(0.56, 0.66, 0.18, 24), mats.alabaster)
  phonePedestal.position.y = 0.09
  phoneStand.add(phonePedestal)

  const phoneGroup = new T.Group()
  phoneGroup.position.set(0, 1.28, 0)
  phoneGroup.rotation.x = -0.06
  const phoneBody = new T.Mesh(new RoundedBoxGeometry(0.88, 1.78, 0.08, 3, 0.08), mats.brass)
  const phoneBezel = new T.Mesh(
    new RoundedBoxGeometry(0.82, 1.72, 0.04, 3, 0.04),
    new T.MeshStandardMaterial({ color: '#1b2636', roughness: 0.25, metalness: 0.25 })
  )
  phoneBezel.position.z = 0.024
  const phoneBackPlate = new T.Mesh(new RoundedBoxGeometry(0.82, 1.72, 0.02, 2, 0.04), mats.alabaster)
  phoneBackPlate.position.z = -0.036
  const backEmblem = new T.Mesh(mats.starGeo, mats.goldStar)
  backEmblem.scale.setScalar(0.14)
  backEmblem.position.set(0, 0.08, -0.055)
  const phoneScreenMat = new T.MeshBasicMaterial({ color: '#f9f2e4' })
  const phoneScreen = new T.Mesh(new T.PlaneGeometry(0.75, 1.62), phoneScreenMat)
  phoneScreen.position.z = 0.046
  phoneScreen.userData.target = INTERACTIVE_TARGET.PHONE

  phoneGroup.add(phoneBody, phoneBezel, phoneBackPlate, backEmblem, phoneScreen)
  phoneStand.add(phoneGroup)
  root.add(phoneStand)

  enableShadows(root, true, true)
  phoneScreen.castShadow = false

  let currentAngle = -PI / 2

  return {
    root,
    phoneScreenMat,
    update(time: number, activeIndex: number, nightMix: number) {
      // Exact phase alignment: activeIndex memory card faces straight toward the front camera (+Z)
      const targetAngle = -PI / 2 - (activeIndex / MEMORY_SLIPS.length) * TAU
      const diff = ((targetAngle - currentAngle + PI * 3) % TAU) - PI
      currentAngle += diff * 0.09
      carousel.rotation.y = currentAngle

      crown.rotation.y = time * 0.9
      crownGlow.material.opacity = 0.48 + nightMix * 0.4 + 0.14 * sin(time * 2.4)

      cardGroups.forEach((holder, i) => {
        const isActive = i === activeIndex
        const targetY = isActive ? 1.62 : 1.44
        holder.position.y += (targetY - holder.position.y) * 0.1
        holder.rotation.z = sin(time * 1.4 + i) * 0.03
        const targetScale = isActive ? 1.12 : 0.96
        holder.scale.x += (targetScale - holder.scale.x) * 0.1
        holder.scale.y += (targetScale - holder.scale.y) * 0.1
        holder.scale.z += (targetScale - holder.scale.z) * 0.1
      })

      phoneGroup.position.y = 1.28 + sin(time * 1.35) * 0.04
    }
  }
}

export interface WaterfallGardenRig {
  readonly root: T.Group
  readonly hitMesh: T.Mesh
  readonly triggerMist: () => void
  readonly update: (time: number, species: GardenSpecies, tierFocus: number, nightMix: number) => void
}

function buildFlowerCluster(mats: SanctuaryMaterials, species: GardenSpecies, scale = 1): T.Group {
  const g = new T.Group()
  const stem = new T.Mesh(new T.CylinderGeometry(0.022, 0.03, 0.46, 8), mats.leafGreen)
  stem.position.y = 0.23
  g.add(stem)

  for (const s of [-1, 1]) {
    const leaf = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), mats.leafGreen)
    leaf.scale.set(1.5, 0.35, 0.65)
    leaf.position.set(s * 0.11, 0.18, 0)
    leaf.rotation.z = s * 0.48
    g.add(leaf)
  }

  const head = new T.Group()
  head.position.y = 0.48
  head.rotation.x = -0.35

  if (species === GARDEN_SPECIES.SUNFLOWER) {
    const petalMat = new T.MeshStandardMaterial({ color: '#facc15', roughness: 0.62 })
    const centerMat = new T.MeshStandardMaterial({ color: '#5c3318', roughness: 0.85 })
    const pGeo = new T.SphereGeometry(0.085, 8, 6)
    pGeo.scale(1.6, 0.55, 0.35)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      const p = new T.Mesh(pGeo, petalMat)
      p.position.set(cos(a) * 0.16, sin(a) * 0.16, 0)
      p.rotation.z = a
      head.add(p)
    }
    const core = new T.Mesh(new T.SphereGeometry(0.125, 12, 10), centerMat)
    core.scale.set(1, 1, 0.48)
    core.position.z = 0.03
    head.add(core)
  } else if (species === GARDEN_SPECIES.DAISY) {
    head.add(createDaisyBloom(mats, 1.08))
  } else {
    const tulipMat = new T.MeshStandardMaterial({ color: '#f47b72', roughness: 0.54 })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      const cup = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), tulipMat)
      cup.scale.set(0.75, 1.45, 0.52)
      cup.position.set(cos(a) * 0.075, 0.06, sin(a) * 0.075)
      cup.rotation.y = -a
      cup.rotation.z = 0.24
      head.add(cup)
    }
  }
  g.add(head)
  g.scale.setScalar(scale)
  return g
}

/**
 * Zone 4 — Sculpted Three-Tiered Botanical Waterfall Terrace at (4.9, 0.60, 1.4)
 */
export function buildWaterfallGarden(
  mats: SanctuaryMaterials,
  waterfallMat: T.ShaderMaterial,
  glowTex: T.Texture
): WaterfallGardenRig {
  const root = new T.Group()
  root.position.set(4.9, 0.6, 1.4)
  root.rotation.y = -0.32

  const tierSpecs = [
    { y: 0.0, h: 0.44, rTop: 2.15, rBot: 2.32, ox: 0, oz: 0 },
    { y: 0.44, h: 0.78, rTop: 1.56, rBot: 1.72, ox: -0.22, oz: -0.22 },
    { y: 1.22, h: 0.84, rTop: 1.02, rBot: 1.15, ox: -0.36, oz: -0.38 }
  ]

  tierSpecs.forEach((tier) => {
    const rock = new T.Mesh(new T.CylinderGeometry(tier.rTop, tier.rBot, tier.h, 28), mats.alabaster)
    rock.position.set(tier.ox, tier.y + tier.h * 0.5, tier.oz)
    root.add(rock)

    const lip = new T.Mesh(new T.TorusGeometry(tier.rTop - 0.04, 0.07, 10, 36), mats.celadon)
    lip.rotation.x = PI / 2
    lip.position.set(tier.ox, tier.y + tier.h, tier.oz)
    root.add(lip)

    const pool = new T.Mesh(
      new T.CylinderGeometry(tier.rTop - 0.14, tier.rTop - 0.14, 0.04, 24),
      new T.MeshPhysicalMaterial({ color: '#4ed2c9', roughness: 0.12, metalness: 0.05, clearcoat: 1 })
    )
    pool.position.set(tier.ox, tier.y + tier.h - 0.01, tier.oz)
    root.add(pool)
  })

  // Crown sculpted porcelain fountain arch at Tier 3
  const spoutArch = new T.Mesh(new T.TorusGeometry(0.45, 0.08, 12, 24, PI), mats.celadon)
  spoutArch.position.set(-0.36, 2.08, -0.38)
  spoutArch.rotation.y = 0.75
  root.add(spoutArch)

  // Three animated cascading GLSL waterfall curtains flowing Tier 3 -> 2 -> 1 -> Lagoon!
  const falls: [number, number, number, number, number, number][] = [
    [0.24, 1.66, 0.22, 0.56, 0.92, 0.78],
    [0.78, 0.86, 0.76, 0.72, 0.94, 0.78],
    [1.36, -0.02, 1.32, 0.92, 1.28, 0.78]
  ]
  for (const [fx, fy, fz, fw, fh, ry] of falls) {
    const sheet = new T.Mesh(new T.PlaneGeometry(fw, fh, 6, 12), waterfallMat)
    sheet.position.set(fx, fy, fz)
    sheet.rotation.y = ry
    sheet.rotation.x = -0.14
    root.add(sheet)
  }

  // Soft billowing mist sprites at each splash zone
  const mists: T.Sprite[] = []
  const mistPositions: [number, number, number, number][] = [
    [0.36, 1.26, 0.34, 1.15],
    [0.92, 0.5, 0.92, 1.35],
    [1.54, -0.45, 1.52, 1.85]
  ]
  for (const [mx, my, mz, ms] of mistPositions) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#e8fffd',
        opacity: 0.42,
        transparent: true,
        depthWrite: false
      })
    )
    sp.position.set(mx, my, mz)
    sp.scale.setScalar(ms)
    root.add(sp)
    mists.push(sp)
  }

  // Build switchable 3D flower collections across all 3 tiers
  const speciesGroups: Record<GardenSpecies, T.Group> = {
    [GARDEN_SPECIES.SUNFLOWER]: new T.Group(),
    [GARDEN_SPECIES.DAISY]: new T.Group(),
    [GARDEN_SPECIES.TULIP]: new T.Group()
  }

  const flowerPlacements: { x: number; y: number; z: number; s: number; tier: number }[] = [
    // Tier 1
    { x: -1.65, y: 0.44, z: 0.95, s: 0.95, tier: 0 },
    { x: -1.9, y: 0.44, z: -0.25, s: 1.05, tier: 0 },
    { x: -0.85, y: 0.44, z: 1.65, s: 0.92, tier: 0 },
    { x: 0.35, y: 0.44, z: 1.75, s: 0.88, tier: 0 },
    { x: 1.52, y: 0.44, z: -0.95, s: 0.94, tier: 0 },
    // Tier 2
    { x: -1.35, y: 1.22, z: 0.42, s: 0.96, tier: 1 },
    { x: -1.12, y: 1.22, z: -1.15, s: 1.02, tier: 1 },
    { x: 0.15, y: 1.22, z: -1.32, s: 0.9, tier: 1 },
    { x: -0.35, y: 1.22, z: 1.05, s: 0.92, tier: 1 },
    // Tier 3
    { x: -0.85, y: 2.06, z: -0.15, s: 0.96, tier: 2 },
    { x: -0.52, y: 2.06, z: -0.95, s: 0.94, tier: 2 },
    { x: 0.15, y: 2.06, z: -0.78, s: 0.88, tier: 2 }
  ]

  for (const spKey of [GARDEN_SPECIES.SUNFLOWER, GARDEN_SPECIES.DAISY, GARDEN_SPECIES.TULIP]) {
    const grp = speciesGroups[spKey]
    flowerPlacements.forEach((fp, idx) => {
      const f = buildFlowerCluster(mats, spKey, fp.s)
      f.position.set(fp.x, fp.y, fp.z)
      f.rotation.y = idx * 1.15
      f.userData.tier = fp.tier
      f.userData.baseScale = fp.s
      grp.add(f)
    })
    grp.visible = spKey === GARDEN_SPECIES.SUNFLOWER
    root.add(grp)
  }

  // 4 Animated Fluttering 3D Butterflies hovering around the waterfall blooms
  interface ButterflyEntry {
    readonly group: T.Group
    readonly leftWing: T.Mesh
    readonly rightWing: T.Mesh
    readonly phase: number
    readonly radius: number
    readonly height: number
  }
  const butterflies: ButterflyEntry[] = []
  const wingColors = ['#ffd46b', '#93f2e8', '#ffb2a8', '#fff4d2']
  for (let i = 0; i < 4; i++) {
    const bf = new T.Group()
    const wMat = new T.MeshStandardMaterial({
      color: wingColors[i],
      emissive: wingColors[i],
      emissiveIntensity: 0.25,
      side: T.DoubleSide,
      roughness: 0.45
    })
    const wGeo = new T.CircleGeometry(0.11, 10)
    const leftWing = new T.Mesh(wGeo, wMat)
    leftWing.position.x = -0.07
    const rightWing = new T.Mesh(wGeo, wMat)
    rightWing.position.x = 0.07
    bf.add(leftWing, rightWing)
    root.add(bf)
    butterflies.push({ group: bf, leftWing, rightWing, phase: i * 1.6, radius: 1.45 + i * 0.24, height: 1.35 + i * 0.45 })
  }

  // 28 Shimmering interactive watering-mist droplets
  interface MistDrop {
    readonly sprite: T.Sprite
    readonly x: number
    readonly z: number
    readonly offset: number
  }
  const drops: MistDrop[] = []
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU
    const r = 0.35 + (i % 6) * 0.32
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#a6fff6',
        opacity: 0,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sp.scale.setScalar(0.24)
    root.add(sp)
    drops.push({ sprite: sp, x: cos(a) * r - 0.15, z: sin(a) * r - 0.15, offset: (i % 7) * 0.14 })
  }

  const hitMesh = new T.Mesh(
    new T.CylinderGeometry(2.1, 2.3, 2.6, 16),
    new T.MeshBasicMaterial({ visible: false })
  )
  hitMesh.position.y = 1.3
  hitMesh.userData.target = INTERACTIVE_TARGET.WATERFALL
  root.add(hitMesh)

  enableShadows(root, true, true)
  hitMesh.castShadow = false
  hitMesh.receiveShadow = false

  let mistTimer = 0

  return {
    root,
    hitMesh,
    triggerMist() {
      mistTimer = 1.0
    },
    update(time: number, species: GardenSpecies, tierFocus: number, nightMix: number) {
      if (mistTimer > 0) mistTimer = max(0, mistTimer - 0.016)

      // Switch species visibility & pulse active tier blossoms
      for (const spKey of [GARDEN_SPECIES.SUNFLOWER, GARDEN_SPECIES.DAISY, GARDEN_SPECIES.TULIP]) {
        const grp = speciesGroups[spKey]
        grp.visible = spKey === species
        if (grp.visible) {
          grp.children.forEach((flower, idx) => {
            const tier = (flower.userData.tier as number) ?? 0
            const baseS = (flower.userData.baseScale as number) ?? 1
            const highlight = tier === tierFocus ? 1.16 : 0.96
            const mistBloom = 1 + sin(mistTimer * PI) * 0.24
            const targetS = baseS * highlight * mistBloom
            flower.scale.x += (targetS - flower.scale.x) * 0.1
            flower.scale.y += (targetS - flower.scale.y) * 0.1
            flower.scale.z += (targetS - flower.scale.z) * 0.1
            flower.rotation.z = sin(time * 1.9 + idx) * (0.045 + mistTimer * 0.08)
          })
        }
      }

      // Animate mist sprites
      mists.forEach((sp, i) => {
        sp.material.opacity = (0.34 + 0.12 * sin(time * 2.1 + i) + mistTimer * 0.32) * (1 - nightMix * 0.22)
      })

      // Animate watering droplets shower
      for (const d of drops) {
        if (mistTimer <= 0.01) {
          d.sprite.material.opacity = 0
        } else {
          const u = ((1 - mistTimer) * 1.6 + d.offset) % 1
          d.sprite.position.set(d.x, 3.2 - u * 2.5, d.z)
          d.sprite.material.opacity = sin(u * PI) * min(1, mistTimer * 2) * 0.95
        }
      }

      // Fluttering butterflies
      for (const bf of butterflies) {
        const a = time * 0.72 + bf.phase
        bf.group.position.set(
          cos(a) * bf.radius - 0.15,
          bf.height + sin(time * 2.2 + bf.phase) * 0.22 + mistTimer * 0.45,
          sin(a) * bf.radius - 0.15
        )
        bf.group.rotation.y = -a
        const flap = sin(time * 16 + bf.phase) * 0.72
        bf.leftWing.rotation.y = flap
        bf.rightWing.rotation.y = -flap
      }
    }
  }
}

export interface StarlightPierRig {
  readonly root: T.Group
  readonly hitMesh: T.Mesh
  readonly launchLantern: () => void
  readonly update: (time: number, nightMix: number, prayerStep: number) => void
}

/**
 * Zone 5 — Bioluminescent Hinoki Timber Starlight Pier & Rising 3D Silk Sky Lanterns
 * at (3.2, 0.24, -4.8)
 */
export function buildStarlightPier(mats: SanctuaryMaterials, glowTex: T.Texture): StarlightPierRig {
  const root = new T.Group()
  root.position.set(3.2, 0.22, -4.8)
  root.rotation.y = -0.68

  // Hinoki boardwalk planks extending over the mirror lagoon
  for (let i = 0; i < 14; i++) {
    const plank = new T.Mesh(new RoundedBoxGeometry(1.75, 0.08, 0.24, 1, 0.02), mats.hinoki)
    plank.position.set(0, 0.04, -i * 0.28 + 1.4)
    root.add(plank)
  }

  // Timber support pilings & warm wooden post lanterns along both sides of the pier
  const postGlows: T.Sprite[] = []
  const pierLight = new T.PointLight('#ffbd59', 0.6, 8.5, 1.5)
  pierLight.position.set(0, 1.25, -1.2)
  root.add(pierLight)

  for (const side of [-1, 1]) {
    for (const pz of [0.85, -0.55, -1.95]) {
      const piling = new T.Mesh(new T.CylinderGeometry(0.065, 0.075, 1.15, 10), mats.hinokiDark)
      piling.position.set(side * 0.84, 0.26, pz)
      root.add(piling)

      const lampCage = new T.Mesh(new RoundedBoxGeometry(0.2, 0.26, 0.2, 1, 0.03), mats.lanternSilk)
      lampCage.position.set(side * 0.84, 0.96, pz)
      root.add(lampCage)

      const lampCap = new T.Mesh(new T.ConeGeometry(0.18, 0.12, 4), mats.hinokiDark)
      lampCap.position.set(side * 0.84, 1.14, pz)
      lampCap.rotation.y = PI / 4
      root.add(lampCap)

      const glow = new T.Sprite(
        new T.SpriteMaterial({
          map: glowTex,
          color: '#ffcb6b',
          opacity: 0.4,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
      glow.position.set(side * 0.84, 0.96, pz)
      glow.scale.setScalar(1.05)
      root.add(glow)
      postGlows.push(glow)
    }
  }

  // Ceremonial glowing starlight prayer lantern basket perched at the tip of the timber pier
  const pierPedestal = new T.Mesh(new T.CylinderGeometry(0.46, 0.52, 0.22, 16), mats.alabaster)
  pierPedestal.position.set(0, 0.19, -2.05)
  root.add(pierPedestal)
  const pierBowl = new T.Mesh(new T.CylinderGeometry(0.44, 0.3, 0.38, 18), mats.rattan)
  pierBowl.position.set(0, 0.48, -2.05)
  root.add(pierBowl)
  const pierStar = new T.Mesh(mats.starGeo, mats.goldStar)
  pierStar.scale.setScalar(0.32)
  pierStar.position.set(0, 0.78, -2.05)
  root.add(pierStar)
  const pierStarGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#ffd46e',
      opacity: 0.72,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  pierStarGlow.scale.setScalar(1.9)
  pierStarGlow.position.set(0, 0.78, -2.05)
  root.add(pierStarGlow)

  // 20 Buoyant 3D Silk Sky Lanterns gently ascending into the night sky
  interface SkyLantern {
    readonly group: T.Group
    readonly glow: T.Sprite
    readonly baseX: number
    readonly baseZ: number
    readonly speed: number
    readonly phase: number
    boostProgress: number
  }
  const lanterns: SkyLantern[] = []
  const lanternBodyGeo = new T.CylinderGeometry(0.24, 0.15, 0.48, 12, 1, true)
  const lanternTopGeo = new T.SphereGeometry(0.24, 12, 8, 0, TAU, 0, PI * 0.5)
  const flameGeo = new T.SphereGeometry(0.06, 8, 6)
  const flameMat = new T.MeshBasicMaterial({ color: '#fff3c4' })

  for (let i = 0; i < 20; i++) {
    const g = new T.Group()
    const body = new T.Mesh(lanternBodyGeo, mats.lanternSilk)
    const dome = new T.Mesh(lanternTopGeo, mats.lanternSilk)
    dome.position.y = 0.22
    const rimRing = new T.Mesh(new T.TorusGeometry(0.14, 0.014, 6, 16), mats.hinokiDark)
    rimRing.rotation.x = PI / 2
    rimRing.position.y = -0.22
    const flame = new T.Mesh(flameGeo, flameMat)
    flame.position.y = -0.1
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffc65c',
        opacity: 0.72,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    glow.scale.setScalar(1.45)
    g.add(body, dome, rimRing, flame, glow)
    root.add(g)

    lanterns.push({
      group: g,
      glow,
      baseX: ((i % 5) - 2) * 0.92 + sin(i * 1.7) * 0.4,
      baseZ: -1.4 - Math.floor(i / 5) * 1.15,
      speed: 0.28 + (i % 4) * 0.07,
      phase: (i / 16) * 8.5,
      boostProgress: 0
    })
  }
  let launchCursor = 0

  const hitMesh = new T.Mesh(
    new T.BoxGeometry(2.6, 2.2, 4.4),
    new T.MeshBasicMaterial({ visible: false })
  )
  hitMesh.position.set(0, 1.0, -0.6)
  hitMesh.userData.target = INTERACTIVE_TARGET.LANTERN_PIER
  root.add(hitMesh)

  enableShadows(root, true, true)
  hitMesh.castShadow = false
  hitMesh.receiveShadow = false

  return {
    root,
    hitMesh,
    launchLantern() {
      const slot = lanterns[launchCursor % lanterns.length]
      launchCursor += 1
      slot.boostProgress = 1.0
    },
    update(time: number, nightMix: number, prayerStep: number) {
      const answeredGold = prayerStep === 3 ? 1 : 0
      pierLight.intensity = 0.45 + nightMix * 2.5 + answeredGold * 1.1
      postGlows.forEach((g, i) => {
        g.material.opacity = 0.24 + nightMix * 0.62 + 0.08 * sin(time * 3.1 + i)
      })

      mats.lanternSilk.emissiveIntensity = 0.55 + nightMix * 0.95 + answeredGold * 0.45

      for (const l of lanterns) {
        if (l.boostProgress > 0) {
          l.boostProgress = max(0, l.boostProgress - 0.008)
          const u = 1 - l.boostProgress
          l.group.position.set(
            sin(u * PI * 2.2) * 0.55,
            0.95 + u * 6.4,
            -2.15 + cos(u * PI * 1.8) * 0.35
          )
          const s = 0.72 + sin(u * PI) * 0.52
          l.group.scale.setScalar(s)
          l.glow.material.opacity = sin(u * PI) * 0.95
        } else {
          const cycle = (time * l.speed + l.phase) % 8.5
          const y = 0.85 + cycle
          const fade = min(1, cycle * 0.9) * min(1, (8.5 - cycle) * 0.45)
          l.group.position.set(
            l.baseX + sin(time * 0.65 + l.phase) * 0.36,
            y,
            l.baseZ + cos(time * 0.55 + l.phase) * 0.28
          )
          const vis = (0.35 + nightMix * 0.65) * fade
          l.group.scale.setScalar(max(0.001, vis * (0.85 + answeredGold * 0.16)))
          l.group.rotation.y = sin(time * 0.5 + l.phase) * 0.28
          l.glow.material.opacity = vis * (0.55 + nightMix * 0.4 + answeredGold * 0.2)
        }
      }
    }
  }
}

export interface KeepsakeAtelierRig {
  readonly root: T.Group
  readonly cardHitMesh: T.Mesh
  readonly repaint: (message: string, moodLabel: string, seal: 'daisy' | 'star' | 'cloud', palette: 'alabaster' | 'jade_silk' | 'midnight_gold') => void
  readonly update: (time: number, flipped: boolean) => void
}

/**
 * Zone 6 — Floating Sunrise Keepsake Atelier with large double-sided flippable 3D Postcard
 * at (0, 0.60, -6.2)
 */
export function buildKeepsakeAtelier(mats: SanctuaryMaterials, glowTex: T.Texture): KeepsakeAtelierRig {
  const root = new T.Group()
  root.position.set(0, 0.6, -6.2)
  root.rotation.y = PI

  // Sculpted semicircular overlook dais
  const dais = new T.Mesh(new T.CylinderGeometry(1.55, 1.72, 0.22, 32), mats.alabaster)
  dais.position.y = 0.11
  root.add(dais)

  const ring = new T.Mesh(new T.TorusGeometry(1.38, 0.036, 10, 48), mats.brass)
  ring.rotation.x = PI / 2
  ring.position.y = 0.23
  root.add(ring)

  // Floating Double-Sided 3D Keepsake Postcard
  const cardPivot = new T.Group()
  cardPivot.position.set(0, 1.76, 0)
  root.add(cardPivot)

  const frontCanvas = document.createElement('canvas')
  frontCanvas.width = 1024
  frontCanvas.height = 1360
  const backCanvas = document.createElement('canvas')
  backCanvas.width = 1024
  backCanvas.height = 1360

  paintKeepsakeFront(frontCanvas, 'Cả nhà ngồi ăn cơm cùng nhau, bình an và chẳng ai phải vội.', 'Bình an', 'daisy', 'alabaster')
  paintKeepsakeBack(backCanvas, 'Bình an', 'daisy', 'alabaster')

  const frontTex = new T.CanvasTexture(frontCanvas)
  frontTex.colorSpace = T.SRGBColorSpace
  frontTex.anisotropy = 8

  const backTex = new T.CanvasTexture(backCanvas)
  backTex.colorSpace = T.SRGBColorSpace
  backTex.anisotropy = 8

  const cardFrame = new T.Mesh(new RoundedBoxGeometry(1.88, 2.48, 0.055, 3, 0.024), mats.brass)
  const frontFace = new T.Mesh(
    new T.PlaneGeometry(1.8, 2.4),
    new T.MeshStandardMaterial({ map: frontTex, roughness: 0.48, metalness: 0.04 })
  )
  frontFace.position.z = 0.031
  const backFace = new T.Mesh(
    new T.PlaneGeometry(1.8, 2.4),
    new T.MeshStandardMaterial({ map: backTex, roughness: 0.48, metalness: 0.04 })
  )
  backFace.position.z = -0.031
  backFace.rotation.y = PI

  const cardGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: '#ffdf9a',
      opacity: 0.32,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  cardGlow.scale.set(3.4, 4.0, 1)
  cardGlow.position.z = -0.18

  const cardHitMesh = new T.Mesh(
    new T.BoxGeometry(2.02, 2.62, 0.22),
    new T.MeshBasicMaterial({ visible: false })
  )
  cardHitMesh.userData.target = INTERACTIVE_TARGET.KEEPSAKE_CARD

  cardPivot.add(cardFrame, frontFace, backFace, cardGlow, cardHitMesh)
  enableShadows(root, true, true)
  cardHitMesh.castShadow = false
  cardHitMesh.receiveShadow = false

  let flipAngle = 0

  return {
    root,
    cardHitMesh,
    repaint(message, moodLabel, seal, palette) {
      paintKeepsakeFront(frontCanvas, message, moodLabel, seal, palette)
      paintKeepsakeBack(backCanvas, moodLabel, seal, palette)
      frontTex.needsUpdate = true
      backTex.needsUpdate = true
    },
    update(time: number, flipped: boolean) {
      const target = flipped ? PI : 0
      flipAngle += (target - flipAngle) * 0.1
      cardPivot.rotation.y = flipAngle + sin(time * 0.8) * 0.09
      cardPivot.rotation.x = sin(time * 0.65) * 0.04
      cardPivot.position.y = 1.76 + sin(time * 1.35) * 0.065
    }
  }
}
