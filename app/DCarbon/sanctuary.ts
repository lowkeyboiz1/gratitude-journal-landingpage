import * as T from 'three'
import { cushion } from '@landingpage/app/A/cloud'
import { batch } from '@landingpage/app/batch'
import { butterflies } from '@landingpage/app/butterflies'
import { group, type models } from '@landingpage/app/models'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const ease = T.MathUtils.smoothstep

export const ISLAND_ANCHORS: readonly T.Vector3[] = [
  new T.Vector3(0, 0, 0),
  new T.Vector3(-5.2, 1.85, -11.2),
  new T.Vector3(5.3, 3.7, -22.4),
  new T.Vector3(-5.1, 5.55, -33.6),
  new T.Vector3(0.0, 7.45, -44.8)
]

export function makeFourLeafClover(parent: T.Object3D, kit: Kit, x: number, y: number, z: number, scale: number) {
  const sprig = group(parent, x, y, z)
  const { ball, cord } = kit

  cord(
    sprig,
    '#5c8f58',
    [
      [0, -0.34, 0],
      [0.03, -0.16, 0.02],
      [0, 0, 0.03]
    ],
    0.024
  )

  for (let i = 0; i < 4; i++) {
    const angle = (i * tau) / 4 + PI * 0.25
    const leafGroup = group(sprig, cos(angle) * 0.16, sin(angle) * 0.16, 0.035)
    leafGroup.rotation.z = angle - PI * 0.5
    const leftLobe = ball(leafGroup, i % 2 === 0 ? '#5fa368' : '#4f9259', -0.052, 0.05, 0, 0.092, 0.132, 0.036)
    leftLobe.rotation.z = 0.28
    const rightLobe = ball(leafGroup, i % 2 === 0 ? '#68ad71' : '#589c62', 0.052, 0.05, 0, 0.092, 0.132, 0.036)
    rightLobe.rotation.z = -0.28
  }
  ball(sprig, '#dceec9', 0, 0, 0.05, 0.042, 0.042, 0.025)
  batch(sprig)
  sprig.scale.setScalar(scale)
  return sprig
}

export function makeGardenPot(
  parent: T.Object3D,
  kit: Kit,
  bodyColor: string,
  rimColor: string,
  withStarBud: boolean
) {
  const potGroup = group(parent)
  const { ball, daisy, star, cord } = kit

  const body = new T.Mesh(
    new T.CylinderGeometry(0.28, 0.2, 0.34, 24),
    new T.MeshStandardMaterial({ color: bodyColor, roughness: 0.68 })
  )
  body.position.y = 0.17
  potGroup.add(body)

  const rim = new T.Mesh(
    new T.TorusGeometry(0.275, 0.042, 10, 26),
    new T.MeshStandardMaterial({ color: rimColor, roughness: 0.62 })
  )
  rim.rotation.x = PI / 2
  rim.position.y = 0.33
  potGroup.add(rim)

  const soil = new T.Mesh(
    new T.CylinderGeometry(0.25, 0.24, 0.06, 20),
    new T.MeshStandardMaterial({ color: '#6b472b', roughness: 0.9 })
  )
  soil.position.y = 0.32
  potGroup.add(soil)

  cord(
    potGroup,
    '#67985d',
    [
      [0, 0.33, 0],
      [0.04, 0.52, 0.02],
      [0.08, 0.68, 0.03]
    ],
    0.018
  )
  ball(potGroup, '#5e9658', -0.09, 0.48, 0.03, 0.11, 0.046, 0.05).rotation.z = -0.52
  ball(potGroup, '#72ab68', 0.12, 0.52, -0.02, 0.1, 0.044, 0.048).rotation.z = 0.48

  const bloom = daisy(potGroup, 0.08, 0.7, 0.03, 0.17)
  bloom.rotation.set(-0.28, 0.2, -0.15)

  if (withStarBud) {
    const miniStar = star(potGroup, -0.12, 0.58, 0.08, 0.11)
    miniStar.rotation.set(0.1, 0.3, -0.22)
  } else {
    const clover = makeFourLeafClover(potGroup, kit, -0.11, 0.5, 0.08, 0.42)
    clover.rotation.set(-0.35, -0.2, 0.2)
  }

  return potGroup
}

// Sculpted Golden-Blossom Memory Tree ("Cây Ký Ức") for Island 2
export function makeMemoryTree(parent: T.Object3D, kit: Kit, glow: T.Texture) {
  const tree = group(parent)
  const { ball, cord, daisy, star } = kit

  // Curved warm-bark trunk & branches
  cord(
    tree,
    '#8b5a34',
    [
      [0, 0, 0],
      [-0.08, 0.62, 0.04],
      [0.06, 1.32, -0.02],
      [0.14, 1.92, -0.05]
    ],
    0.15
  )
  cord(
    tree,
    '#9a653c',
    [
      [0.02, 1.18, 0],
      [-0.56, 1.62, 0.14],
      [-0.92, 1.88, 0.2]
    ],
    0.075
  )
  cord(
    tree,
    '#9a653c',
    [
      [0.08, 1.36, -0.02],
      [0.64, 1.76, 0.08],
      [0.98, 2.02, 0.12]
    ],
    0.07
  )

  // Lush warm cream-sage & golden blossom canopy puffs
  const canopy = group(tree, 0.04, 2.15, 0)
  const puffs: readonly [string, number, number, number, number, number, number][] = [
    ['#84ad72', 0, 0.18, -0.06, 0.86, 0.66, 0.72],
    ['#98be82', -0.78, -0.14, 0.14, 0.62, 0.5, 0.56],
    ['#95bb7f', 0.82, -0.06, 0.1, 0.64, 0.52, 0.56],
    ['#a9ca92', -0.34, 0.44, 0.18, 0.58, 0.48, 0.52],
    ['#b5d39d', 0.4, 0.42, 0.16, 0.54, 0.46, 0.5],
    ['#759e64', 0.04, -0.22, -0.28, 0.74, 0.48, 0.58]
  ]
  for (const [col, x, y, z, w, h, d] of puffs) {
    ball(canopy, col, x, y, z, w, h, d)
  }
  batch(canopy)

  // Blossoms dotting the canopy
  for (const [bx, by, bz, s] of [
    [-0.64, 2.05, 0.52, 0.16],
    [0.08, 2.45, 0.56, 0.18],
    [0.72, 2.18, 0.48, 0.16],
    [-0.28, 2.66, 0.34, 0.14],
    [0.46, 2.54, 0.36, 0.15]
  ]) {
    const b = daisy(tree, bx, by, bz, s)
    b.rotation.set(0.18, bx * 0.35, -bx * 0.2)
  }

  // Hanging golden star memory charms dangling from branches
  const charms = [
    [-0.84, 1.76, 0.24, 0.54, 0.14],
    [0.86, 1.88, 0.16, 0.62, 0.15],
    [-0.24, 1.82, 0.44, 0.44, 0.12]
  ].map(([x, y, z, len, r]) => {
    const hanger = group(tree, x, y, z)
    cord(
      hanger,
      '#e5bc73',
      [
        [0, 0, 0],
        [0, -len, 0]
      ],
      0.011
    )
    const gem = star(hanger, 0, -len, 0, r)
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd068',
        opacity: 0.46,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sprite.scale.setScalar(r * 5.2)
    sprite.position.y = -len
    hanger.add(sprite)
    return { hanger, gem }
  })

  return {
    tree,
    update(t: number) {
      charms.forEach(({ hanger, gem }, i) => {
        hanger.rotation.z = sin(t * 1.15 + i * 1.7) * 0.085
        gem.rotation.y = t * 0.65 + i
      })
    }
  }
}

// Warm Amber Garden Lantern Post for Island 3 (Vườn Đêm Cầu Nguyện)
export function makeGardenLantern(parent: T.Object3D, kit: Kit, glow: T.Texture) {
  const post = group(parent)
  const { box, ball, cord, star } = kit

  // Wooden base & curved lantern neck
  box(post, '#5c3c24', 0, 0.08, 0, 0.42, 0.16, 0.42, 0.05)
  cord(
    post,
    '#6d472b',
    [
      [0, 0.12, 0],
      [-0.03, 0.96, 0],
      [0.08, 1.78, 0],
      [0.44, 2.02, 0],
      [0.58, 1.88, 0]
    ],
    0.056
  )

  // Hanging lantern housing
  const lantern = group(post, 0.58, 1.62, 0)
  box(lantern, '#4a301d', 0, 0.24, 0, 0.34, 0.08, 0.34, 0.03)
  box(lantern, '#4a301d', 0, -0.22, 0, 0.3, 0.07, 0.3, 0.03)

  const glassMat = new T.MeshStandardMaterial({
    color: '#ffe49c',
    emissive: '#ffb938',
    emissiveIntensity: 0.95,
    roughness: 0.25
  })
  const glassCore = new T.Mesh(new T.CylinderGeometry(0.12, 0.1, 0.36, 12), glassMat)
  lantern.add(glassCore)
  ball(lantern, '#5c3c24', 0, 0.32, 0, 0.11, 0.08, 0.11)
  star(lantern, 0, -0.32, 0, 0.08)

  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd272',
      opacity: 0.72,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  flare.scale.setScalar(2.35)
  lantern.add(flare)

  return {
    post,
    update(t: number, night: number) {
      lantern.rotation.z = sin(t * 1.25) * 0.055
      glassMat.emissiveIntensity = 0.35 + night * 0.95 + 0.12 * sin(t * 2.6)
      flare.material.opacity = (0.18 + night * 0.68) * (0.9 + 0.1 * sin(t * 2.6))
    },
    dispose() {
      glassMat.dispose()
    }
  }
}

function makeCrescentMoon(glow: T.Texture) {
  const holder = new T.Group()
  const shape = new T.Shape()
  shape.moveTo(0.18, 0.56)
  shape.bezierCurveTo(-0.74, 0.76, -0.9, -0.58, -0.03, -0.58)
  shape.quadraticCurveTo(0.35, -0.58, 0.53, -0.22)
  shape.bezierCurveTo(-0.06, -0.43, -0.34, 0.25, 0.18, 0.56)

  const moonMesh = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 4,
      curveSegments: 32
    }),
    new T.MeshStandardMaterial({
      color: '#ffe596',
      emissive: '#f5b23a',
      emissiveIntensity: 0.58,
      roughness: 0.36
    })
  )
  holder.add(moonMesh)

  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd16b',
      opacity: 0.65,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  halo.scale.setScalar(3.8)
  halo.position.z = -0.2
  holder.add(halo)

  return { holder, halo }
}

export function createCloudIslandPlatform(
  parent: T.Group,
  kit: Kit,
  glow: T.Texture,
  cloudMaterial: T.ShaderMaterial,
  variantIndex: number
) {
  const island = group(parent, 0, -1.46, 0)
  const { ball, daisy, cord } = kit

  const terrace = cushion()
  terrace.material.dispose()
  terrace.material = cloudMaterial
  terrace.scale.set(0.98, 0.9, 0.95)
  island.add(terrace)

  // Stepping stones / garden pots / clovers tailored per island so each tier feels hand-dressed
  const botanicals: T.Group[] = []

  if (variantIndex === 0 || variantIndex === 4) {
    const honeyPot = makeGardenPot(island, kit, '#c97835', '#e49b56', false)
    honeyPot.position.set(-1.94, 0.06, 0.24)
    honeyPot.rotation.set(0.04, 0.32, 0.08)
    honeyPot.scale.setScalar(0.86)

    const cloudPot = makeGardenPot(island, kit, '#f5e7ce', '#dfc190', true)
    cloudPot.position.set(1.9, 0.05, -0.26)
    cloudPot.rotation.set(0.03, -0.38, -0.07)
    cloudPot.scale.setScalar(0.82)
  } else if (variantIndex === 1) {
    const pot = makeGardenPot(island, kit, '#d48744', '#ebb071', true)
    pot.position.set(1.92, 0.06, 0.28)
    pot.scale.setScalar(0.8)
  }

  const cloverSpots: readonly [number, number, number, number][] = [
    [-1.44, 0.14, 0.68, 0.56],
    [1.46, 0.12, 0.64, 0.54],
    [-0.86, 0.08, 0.96, 0.46],
    [0.92, 0.08, 0.92, 0.48]
  ]
  for (const [x, y, z, s] of cloverSpots) {
    const clover = makeFourLeafClover(island, kit, x, y, z, s)
    clover.rotation.set(-0.42, x > 0 ? -0.22 : 0.22, x > 0 ? -0.15 : 0.15)
    botanicals.push(clover)
  }

  const daisySpots: readonly [number, number, number, number, number][] = [
    [-1.68, 0.42, 0.62, 0.16, -0.26],
    [1.64, 0.34, 0.58, 0.16, 0.26],
    [-1.18, -0.54, 0.68, 0.15, -0.2],
    [1.24, -0.52, 0.72, 0.17, 0.22]
  ]
  for (const [x, z, h, size, lean] of daisySpots) {
    const dir = Math.sign(x)
    const stem = group(island, x, -0.12, z)
    cord(
      stem,
      '#7ba066',
      [
        [0, 0, 0],
        [dir * 0.05, h * 0.54, 0.02],
        [dir * 0.12, h, 0.04]
      ],
      0.015
    )
    ball(stem, '#658f55', dir * 0.02, h * 0.42, 0.03, 0.1, 0.042, 0.048).rotation.z = dir * 0.58
    batch(stem)
    const flower = daisy(stem, dir * 0.12, h, 0.04, size)
    flower.rotation.set(-0.32, -dir * 0.3, lean)
    botanicals.push(stem)
  }

  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.9, 3.6),
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      opacity: 0.26,
      color: '#9c6828',
      depthWrite: false
    })
  )
  shadow.rotation.x = -PI / 2
  shadow.position.set(0, -0.92, 0)
  island.add(shadow)

  return {
    island,
    update(t: number, night: number) {
      botanicals.forEach((b, i) => {
        b.rotation.z = (i % 2 === 0 ? 0.12 : -0.12) + 0.045 * sin(t * 1.25 + i + variantIndex)
      })
      shadow.material.opacity = (1 - night * 0.68) * 0.26
    }
  }
}

export function createSharedCloudShader() {
  return new T.ShaderMaterial({
    uniforms: { sunrise: { value: 0 } },
    vertexShader: `
      varying vec3 N, P, V;
      void main() {
        N = normalMatrix * normal;
        P = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        V = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 N, P, V;
      uniform float sunrise;
      void main() {
        vec3 n = normalize(N);
        float rim = pow(1.0 - max(0.0, dot(normalize(V), n)), 2.25);
        float light = 0.62 * dot(n, normalize(vec3(-0.34, 0.85, 0.46))) + 0.38 + P.y * 0.28;
        vec3 dayShadow = vec3(0.875, 0.812, 0.725);
        vec3 dayHighlight = vec3(1.0, 0.992, 0.968);
        vec3 nightShadow = vec3(0.145, 0.204, 0.392);
        vec3 nightHighlight = vec3(0.545, 0.628, 0.882);
        vec3 base = mix(dayShadow, nightShadow, sunrise);
        vec3 top = mix(dayHighlight, nightHighlight, sunrise);
        vec3 col = mix(base, top, smoothstep(-0.26, 0.85, light));
        col = mix(col, mix(vec3(1.0, 0.945, 0.83), vec3(0.94, 0.85, 0.72), sunrise), smoothstep(0.58, 1.08, light) * 0.65);
        col += rim * mix(vec3(0.15, 0.11, 0.05), vec3(0.2, 0.16, 0.09), sunrise);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  })
}

// Continuous 3D Golden Starlight Ribbon + Pass-Through Drifting Cloud Gates connecting all 5 Islands!
export function createWorldOdysseyRibbon(scene: T.Scene, kit: Kit, glow: T.Texture) {
  const ribbonWaypoints = [
    ISLAND_ANCHORS[0].clone().add(new T.Vector3(0.1, 0.2, -1.2)),
    new T.Vector3(-2.4, 0.95, -5.6),
    ISLAND_ANCHORS[1].clone().add(new T.Vector3(0.4, 0.25, 0)),
    new T.Vector3(0.2, 2.8, -16.8),
    ISLAND_ANCHORS[2].clone().add(new T.Vector3(-0.3, 0.25, 0)),
    new T.Vector3(0.1, 4.65, -28.0),
    ISLAND_ANCHORS[3].clone().add(new T.Vector3(0.4, 0.25, 0)),
    new T.Vector3(-2.3, 6.5, -39.2),
    ISLAND_ANCHORS[4].clone().add(new T.Vector3(0, 0.35, 0.4))
  ]

  const curve = new T.CatmullRomCurve3(ribbonWaypoints, false, 'catmullrom', 0.5)
  const lineGeo = new T.BufferGeometry().setFromPoints(curve.getPoints(220))
  const lineMat = new T.LineDashedMaterial({
    color: '#f2b23d',
    dashSize: 0.26,
    gapSize: 0.2,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  })
  const trailLine = new T.Line(lineGeo, lineMat)
  trailLine.computeLineDistances()
  scene.add(trailLine)

  // Glowing golden wayfinder stars stationed along the inter-island bridges
  const bridgeFractions = [0.11, 0.17, 0.34, 0.41, 0.58, 0.65, 0.82, 0.89]
  const bridgeStars = bridgeFractions.map((u, i) => {
    const pt = curve.getPoint(u)
    const pivot = group(scene, pt.x, pt.y + 0.35, pt.z)
    const size = 0.14 + (i % 2) * 0.06
    const gem = kit.star(pivot, 0, 0, 0, size)
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd269',
        opacity: 0.48,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sprite.scale.setScalar(size * 6.5)
    pivot.add(sprite)
    return { pivot, gem, baseY: pt.y + 0.35 }
  })

  // Pass-through drifting 3D cloud gates between islands for genuine volumetric depth parallax
  const cloudMatDay = new T.Color('#fffdf6')
  const cloudMatNight = new T.Color('#253864')
  const gateMaterial = new T.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.92 })

  const gateCoords: readonly [number, number, number, number][] = [
    [-3.9, 1.35, -5.2, 0.68],
    [3.2, 0.45, -6.4, 0.62],
    [-3.4, 3.1, -16.2, 0.66],
    [3.8, 2.3, -17.4, 0.6],
    [-3.6, 5.1, -27.5, 0.65],
    [3.5, 4.3, -28.8, 0.62],
    [-3.5, 6.9, -38.8, 0.64],
    [3.4, 6.2, -40.0, 0.58]
  ]

  const cloudGates = gateCoords.map(([x, y, z, scale]) => {
    const c = group(scene, x, y, z)
    c.scale.setScalar(scale)
    for (const [px, py, r] of [
      [-0.78, -0.02, 0.52],
      [-0.12, 0.24, 0.74],
      [0.64, 0.04, 0.58],
      [0.14, -0.16, 0.64]
    ]) {
      const puff = new T.Mesh(new T.SphereGeometry(r, 15, 11), gateMaterial)
      puff.position.set(px, py, 0)
      puff.scale.set(1.15, 0.78, 0.72)
      c.add(puff)
    }
    batch(c)
    return { c, baseX: x, baseY: y }
  })

  // Guided 3D Traveling Gratitude Note ("Lá thư hành trình") gliding along the spline between stops!
  const traveler = group(scene)
  kit.box(traveler, '#fff9eb', 0, 0, 0, 0.82, 0.54, 0.048, 0.022)
  kit.box(traveler, '#f4dcb8', 0, 0.11, 0.028, 0.78, 0.24, 0.015, 0.007)
  kit.star(traveler, 0, -0.02, 0.042, 0.11).rotation.z = 0.12
  const travelerGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd36b',
      opacity: 0.62,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  travelerGlow.scale.setScalar(1.9)
  traveler.add(travelerGlow)

  const ptTemp = new T.Vector3()
  const tanTemp = new T.Vector3()

  return {
    curve,
    update(p: number, t: number, night: number) {
      gateMaterial.color.copy(cloudMatDay).lerp(cloudMatNight, night)
      lineMat.color.set(night > 0.45 ? '#ffe088' : '#eba42c')
      lineMat.opacity = 0.42 + night * 0.26

      bridgeStars.forEach(({ pivot, gem, baseY }, i) => {
        pivot.position.y = baseY + sin(t * 1.4 + i * 1.3) * 0.14
        gem.rotation.set(0.2 * sin(t + i), t * 0.8 + i, 0.18 * cos(t + i))
      })

      cloudGates.forEach(({ c, baseX, baseY }, i) => {
        const dir = i % 2 === 0 ? 1 : -1
        c.position.x = baseX + sin(t * 0.26 + i) * 0.3 * dir
        c.position.y = baseY + cos(t * 0.32 + i) * 0.11
      })

      // Show the guided folded gratitude note whenever scrolling between islands!
      const frac = p - Math.floor(p)
      const inTransit = sin(T.MathUtils.clamp(frac, 0, 1) * PI)
      traveler.visible = inTransit > 0.08 && p > 0.04 && p < 3.96
      if (traveler.visible) {
        const u = T.MathUtils.clamp(p / 4, 0, 1)
        curve.getPointAt(u, ptTemp)
        curve.getTangentAt(u, tanTemp)
        traveler.position.set(
          ptTemp.x + sin(t * 2.2) * 0.16,
          ptTemp.y + 0.72 + sin(frac * PI) * 0.58,
          ptTemp.z + 0.35
        )
        traveler.rotation.set(
          -0.28 + tanTemp.y * 0.5 + 0.08 * sin(t * 2.4),
          Math.atan2(tanTemp.x, tanTemp.z) + PI,
          sin(t * 2.1) * 0.18
        )
        traveler.scale.setScalar(0.55 + 0.65 * inTransit)
      }
    },
    dispose() {
      lineGeo.dispose()
      lineMat.dispose()
      gateMaterial.dispose()
    }
  }
}

export function createAppAtmosphere(scene: T.Scene, camera: T.PerspectiveCamera, glow: T.Texture) {
  const skyUniforms = {
    time: { value: 0 },
    night: { value: 0 },
    dawn: { value: 0 },
    center: { value: 0.72 },
    aspect: { value: 1.4 },
    warmth: { value: 0.3 }
  }

  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec2 st;
        void main() {
          st = uv;
          gl_Position = vec4(position.xy, 0.999, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 st;
        uniform float time, night, dawn, center, aspect, warmth;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 focal = vec2((st.x - center) * aspect, st.y - 0.52);
          float dist = length(focal);

          // Grati Memo warm Paper & Ink cream daylight + sunrise summit glow
          vec3 dayTop = mix(vec3(0.965, 0.941, 0.888), vec3(0.992, 0.948, 0.855), max(warmth, dawn * 0.85));
          vec3 dayBottom = vec3(1.0, 0.985, 0.952);
          vec3 daySky = mix(dayBottom, dayTop, smoothstep(0.04, 0.96, st.y));

          vec3 sunAura = mix(vec3(1.0, 0.912, 0.682), vec3(1.0, 0.835, 0.51), max(warmth * 0.7, dawn));
          daySky = mix(daySky, sunAura, exp(-3.0 * dist) * (0.62 + 0.14 * dawn));
          daySky += vec3(0.075, 0.052, 0.02) * exp(-9.2 * dist);

          float copySide = smoothstep(0.14, 0.58, abs(st.x - center));
          daySky = mix(daySky, vec3(0.992, 0.978, 0.948), copySide * 0.54);

          // Grati Memo Night Garden (Vườn Đêm Cầu Nguyện)
          vec3 nightTop = vec3(0.039, 0.072, 0.149);
          vec3 nightBottom = vec3(0.104, 0.174, 0.318);
          vec3 nightSky = mix(nightBottom, nightTop, smoothstep(0.0, 0.98, st.y));
          nightSky += vec3(0.19, 0.145, 0.065) * exp(-3.6 * dist);

          vec2 cell = floor(st * vec2(58.0, 36.0));
          vec2 local = fract(st * vec2(58.0, 36.0)) - 0.5;
          float rnd = hash(cell);
          if (rnd > 0.915 && st.y > 0.24) {
            float twinkle = 0.55 + 0.45 * sin(time * 2.2 + rnd * 42.0);
            float starDot = smoothstep(0.095, 0.015, length(local));
            nightSky += vec3(1.0, 0.895, 0.64) * starDot * twinkle * 0.82;
          }

          vec3 finalColor = mix(daySky, nightSky, night);
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `
    })
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  camera.add(backdrop)

  // Crescent moon stationed behind Island 3 (Vườn Đêm)
  const moon = makeCrescentMoon(glow)
  scene.add(moon.holder)

  // Camera-anchored golden fireflies / sunlight motes so all 5 islands sparkle cleanly
  const moteField = group(scene)
  const moteCount = 92
  const motePos = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (T.MathUtils.seededRandom(710 + i * 3) - 0.5) * 14.5
    motePos[i * 3 + 1] = (T.MathUtils.seededRandom(711 + i * 3) - 0.5) * 8.6
    motePos[i * 3 + 2] = (T.MathUtils.seededRandom(712 + i * 3) - 0.5) * 6.5 - 1.0
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
  const moteMat = new T.PointsMaterial({
    color: '#f5b742',
    size: 0.2,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.36
  })
  const motes = new T.Points(moteGeo, moteMat)
  moteField.add(motes)

  return {
    update(
      p: number,
      t: number,
      night: number,
      center: number,
      aspect: number,
      moodIndex: number,
      focusTarget: T.Vector3
    ) {
      const dawn = ease(p, 3.35, 3.95)
      skyUniforms.time.value = t
      skyUniforms.night.value = night
      skyUniforms.dawn.value = dawn
      skyUniforms.center.value = center
      skyUniforms.aspect.value = aspect
      skyUniforms.warmth.value = [0.68, 0.32, 0.42, 0.18, 0.1][moodIndex] ?? 0.32

      moon.holder.visible = night > 0.02
      if (moon.holder.visible) {
        const anchor3 = ISLAND_ANCHORS[3]
        moon.holder.position.set(
          anchor3.x - 2.35,
          anchor3.y + 2.35 + (1 - night) * 2.2 + sin(t * 0.7) * 0.06,
          anchor3.z - 2.1
        )
        moon.holder.rotation.z = 0.16 + sin(t * 0.5) * 0.06
        moon.holder.scale.setScalar(0.68 + 0.36 * night)
        moon.halo.material.opacity = night * 0.68
      }

      moteField.position.copy(focusTarget)
      motes.rotation.y = t * 0.03 + p * 0.18
      motes.position.y = sin(t * 0.45) * 0.12
      moteMat.opacity = 0.25 + night * 0.6 + dawn * 0.15
      moteMat.size = 0.17 + night * 0.14
      moteMat.color.set(night > 0.45 ? '#ffe394' : '#f3b23c')
    }
  }
}

export function createIslandButterflies(parent: T.Group) {
  const flutter = butterflies(parent)
  return (activeAmount: number, t: number) => {
    flutter(activeAmount, t)
  }
}
