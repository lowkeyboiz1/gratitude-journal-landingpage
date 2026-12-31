import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { starGeometry } from '@landingpage/app/sky'
import {
  GARDEN_SPECIES,
  MAX_VISIBLE_BASKET_STARS,
  MEMORY_SLIPS,
  type GardenSpecies,
  type MemorySlipSpec
} from '@landingpage/app/DHelium3/constants'
import {
  createBrassMedallionTexture,
  createCeladonGlazeTexture,
  createOpenJournalPageTexture,
  paintDraftCardCanvas,
  paintMemorySlipCanvas,
  type PbrMapSet
} from '@landingpage/app/DHelium3/textures'
import { type Screen, screens } from '@landingpage/app/content'

const { PI, sin, cos } = Math
const TAU = PI * 2

export interface SharedMaterials {
  readonly travertine: T.MeshStandardMaterial
  readonly brass: T.MeshPhysicalMaterial
  readonly darkBrass: T.MeshStandardMaterial
  readonly celadon: T.MeshPhysicalMaterial
  readonly oak: T.MeshStandardMaterial
  readonly linen: T.MeshStandardMaterial
  readonly rattan: T.MeshStandardMaterial
  readonly leather: T.MeshStandardMaterial
  readonly goldStar: T.MeshPhysicalMaterial
  readonly glassDome: T.MeshPhysicalMaterial
  readonly sageSilk: T.MeshStandardMaterial
  readonly soil: T.MeshStandardMaterial
  readonly leaf: T.MeshStandardMaterial
  readonly whitePetal: T.MeshStandardMaterial
  readonly amberCore: T.MeshStandardMaterial
  readonly porcelain: T.MeshPhysicalMaterial
}

export function createSharedMaterials(maps: {
  travertine: PbrMapSet
  rattan: PbrMapSet
  oak: PbrMapSet
  linen: PbrMapSet
  celadonTex: T.CanvasTexture
}): SharedMaterials {
  return {
    travertine: new T.MeshStandardMaterial({
      map: maps.travertine.map,
      bumpMap: maps.travertine.bumpMap,
      bumpScale: 0.018,
      roughnessMap: maps.travertine.roughnessMap,
      roughness: 0.86,
      metalness: 0.02
    }),
    brass: new T.MeshPhysicalMaterial({
      color: '#dfb76c',
      metalness: 0.88,
      roughness: 0.28,
      clearcoat: 0.22,
      clearcoatRoughness: 0.26
    }),
    darkBrass: new T.MeshStandardMaterial({
      color: '#8e6b36',
      metalness: 0.82,
      roughness: 0.42
    }),
    celadon: new T.MeshPhysicalMaterial({
      map: maps.celadonTex,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14
    }),
    oak: new T.MeshStandardMaterial({
      map: maps.oak.map,
      bumpMap: maps.oak.bumpMap,
      bumpScale: 0.012,
      roughnessMap: maps.oak.roughnessMap,
      roughness: 0.62,
      metalness: 0.02
    }),
    linen: new T.MeshStandardMaterial({
      map: maps.linen.map,
      bumpMap: maps.linen.bumpMap,
      bumpScale: 0.008,
      roughnessMap: maps.linen.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
      side: T.DoubleSide
    }),
    rattan: new T.MeshStandardMaterial({
      map: maps.rattan.map,
      bumpMap: maps.rattan.bumpMap,
      bumpScale: 0.028,
      roughnessMap: maps.rattan.roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
      side: T.DoubleSide
    }),
    leather: new T.MeshStandardMaterial({
      color: '#7f4524',
      roughness: 0.56,
      metalness: 0.06
    }),
    goldStar: new T.MeshPhysicalMaterial({
      color: '#ffbe34',
      emissive: '#e5880d',
      emissiveIntensity: 0.42,
      metalness: 0.64,
      roughness: 0.2,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12
    }),
    glassDome: new T.MeshPhysicalMaterial({
      color: '#e8f0f2',
      transparent: true,
      opacity: 0.055,
      roughness: 0.08,
      metalness: 0.04,
      reflectivity: 0.78,
      clearcoat: 1.0,
      side: T.DoubleSide,
      depthWrite: false
    }),
    sageSilk: new T.MeshStandardMaterial({
      color: '#487664',
      roughness: 0.56,
      metalness: 0.04,
      side: T.DoubleSide
    }),
    soil: new T.MeshStandardMaterial({
      color: '#463225',
      roughness: 0.96,
      metalness: 0.0
    }),
    leaf: new T.MeshStandardMaterial({
      color: '#4f7f5a',
      roughness: 0.58,
      metalness: 0.02,
      side: T.DoubleSide
    }),
    whitePetal: new T.MeshStandardMaterial({
      color: '#fffdf4',
      roughness: 0.66,
      metalness: 0.0,
      side: T.DoubleSide
    }),
    amberCore: new T.MeshStandardMaterial({
      color: '#f2a11c',
      roughness: 0.62,
      metalness: 0.02
    }),
    porcelain: new T.MeshPhysicalMaterial({
      color: '#faf6ef',
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1
    })
  }
}

export interface RippleSlot {
  center: T.Vector2
  age: number
}

export interface CourtyardAssembly {
  readonly root: T.Group
  readonly outerGroundMat: T.MeshStandardMaterial
  readonly waterUniforms: {
    uTime: { value: number }
    uShallow: { value: T.Color }
    uDeep: { value: T.Color }
    uSun: { value: T.Color }
    uSunDir: { value: T.Vector3 }
    uRipple0: { value: T.Vector4 }
    uRipple1: { value: T.Vector4 }
    uRipple2: { value: T.Vector4 }
    uRipple3: { value: T.Vector4 }
  }
  readonly triggerRipple: (x: number, z: number) => void
  readonly updateRipples: (dt: number, elapsed: number) => void
}

function buildWaterlilyPad(mats: SharedMaterials, radius: number, rotY: number, hasBloom: boolean): T.Group {
  const g = new T.Group()
  g.rotation.y = rotY
  const shape = new T.Shape()
  const notch = 0.24
  shape.moveTo(0, 0)
  shape.absarc(0, 0, radius, notch, TAU - notch, false)
  shape.lineTo(0, 0)
  const padGeo = new T.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 })
  padGeo.rotateX(-PI / 2)
  const padMat = new T.MeshStandardMaterial({ color: '#4c7b59', roughness: 0.56, metalness: 0.02 })
  const pad = new T.Mesh(padGeo, padMat)
  pad.position.y = 0.004
  pad.receiveShadow = true
  g.add(pad)

  if (hasBloom) {
    const petalGeo = new T.SphereGeometry(0.065, 10, 8)
    petalGeo.scale(0.55, 0.35, 1.45)
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 8 : 6
      const tilt = ring === 0 ? 0.35 : 0.72
      const dist = ring === 0 ? 0.085 : 0.055
      for (let i = 0; i < count; i++) {
        const a = (i * TAU) / count + ring * 0.35
        const p = new T.Mesh(petalGeo, mats.whitePetal)
        p.position.set(cos(a) * dist, 0.032 + ring * 0.024, sin(a) * dist)
        p.rotation.y = -a + PI / 2
        p.rotation.x = tilt
        g.add(p)
      }
    }
    const core = new T.Mesh(new T.SphereGeometry(0.042, 12, 10), mats.amberCore)
    core.scale.y = 0.65
    core.position.y = 0.048
    g.add(core)
  }
  return g
}

export function buildCourtyardAndPond(mats: SharedMaterials): CourtyardAssembly {
  const root = new T.Group()

  // Glazed dark-celadon pond floor
  const bed = new T.Mesh(
    new T.CylinderGeometry(7.52, 7.62, 0.14, 64),
    new T.MeshStandardMaterial({ color: '#1f4243', roughness: 0.42, metalness: 0.08 })
  )
  bed.position.y = -0.34
  bed.receiveShadow = true
  root.add(bed)

  // Subtle submerged travertine mosaic rings on pond floor
  for (const r of [3.2, 5.2]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.06, 8, 64), mats.darkBrass)
    ring.rotation.x = PI / 2
    ring.position.y = -0.26
    root.add(ring)
  }

  // Carved travertine outer coping wall (ring extruded with clean bevel)
  const copingShape = new T.Shape()
  copingShape.absarc(0, 0, 8.22, 0, TAU, false)
  const copingHole = new T.Path()
  copingHole.absarc(0, 0, 7.42, 0, TAU, true)
  copingShape.holes.push(copingHole)
  const copingGeo = new T.ExtrudeGeometry(copingShape, {
    depth: 0.54,
    bevelEnabled: true,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    bevelSegments: 3,
    curveSegments: 64
  })
  copingGeo.rotateX(-PI / 2)
  const coping = new T.Mesh(copingGeo, mats.travertine)
  coping.position.y = -0.38
  coping.receiveShadow = true
  coping.castShadow = true
  root.add(coping)

  // Brushed brass inner coping trim ring
  const copingTrim = new T.Mesh(new T.TorusGeometry(7.46, 0.032, 12, 84), mats.brass)
  copingTrim.rotation.x = PI / 2
  copingTrim.position.y = 0.215
  root.add(copingTrim)

  // Outer courtyard surround stone apron extending softly into mist (color shifts day/night)
  const outerGroundMat = new T.MeshStandardMaterial({ color: '#9c9282', roughness: 0.94, metalness: 0.0 })
  const outerGround = new T.Mesh(new T.RingGeometry(8.18, 36, 64), outerGroundMat)
  outerGround.rotation.x = -PI / 2
  outerGround.position.y = -0.26
  outerGround.receiveShadow = true
  root.add(outerGround)

  // Custom GLSL animated reflective water surface with 4 live drop ripples
  const waterUniforms = {
    uTime: { value: 0 },
    uShallow: { value: new T.Color('#5c8f87') },
    uDeep: { value: new T.Color('#264d4e') },
    uSun: { value: new T.Color('#ffe9b8') },
    uSunDir: { value: new T.Vector3(-0.6, 0.72, 0.35).normalize() },
    uRipple0: { value: new T.Vector4(0, 0, 10, 0) },
    uRipple1: { value: new T.Vector4(0, 0, 10, 0) },
    uRipple2: { value: new T.Vector4(0, 0, 10, 0) },
    uRipple3: { value: new T.Vector4(0, 0, 10, 0) }
  }
  const waterMat = new T.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSun;
      uniform vec3 uSunDir;
      uniform vec4 uRipple0;
      uniform vec4 uRipple1;
      uniform vec4 uRipple2;
      uniform vec4 uRipple3;
      varying vec3 vWorldPos;

      float rippleWave(vec2 p, vec4 r) {
        if (r.w <= 0.0) return 0.0;
        float d = length(p - r.xy);
        float front = r.z * 2.15;
        float band = exp(-pow((d - front) * 3.1, 2.0));
        float osc = sin((d - front) * 18.0);
        float fade = exp(-r.z * 1.15);
        return band * osc * fade * r.w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = length(p);

        float w1 = sin(p.x * 1.9 + uTime * 1.1) * cos(p.y * 1.7 - uTime * 0.85) * 0.018;
        float w2 = sin((p.x + p.y) * 3.4 - uTime * 1.45) * 0.008;
        float rip = rippleWave(p, uRipple0) + rippleWave(p, uRipple1) + rippleWave(p, uRipple2) + rippleWave(p, uRipple3);

        // Analytical water normal
        vec3 n = normalize(vec3(
          cos(p.x * 1.9 + uTime * 1.1) * 0.032 + rip * 0.38,
          1.0,
          -sin(p.y * 1.7 - uTime * 0.85) * 0.03 + rip * 0.38
        ));
        vec3 v = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.2);

        float edgeFactor = smoothstep(2.0, 6.2, dist);
        vec3 base = mix(uShallow, uDeep, 0.38 + 0.42 * edgeFactor);

        // Subtle sunlit caustic shimmer
        float caustic = pow(max(0.0, 0.5 + 0.5 * sin(p.x * 3.8 + w1 * 18.0 + uTime * 0.7) * cos(p.y * 3.4 - w2 * 20.0 + uTime * 0.55)), 4.0);
        base += uSun * caustic * 0.14 * (1.0 - edgeFactor * 0.45);

        // Fresnel sky glow & sun specular
        vec3 h = normalize(uSunDir + v);
        float spec = pow(max(dot(n, h), 0.0), 68.0);
        vec3 col = mix(base, uSun * 0.85, fresnel * 0.42);
        col += uSun * spec * 0.65;
        col += uSun * max(0.0, rip) * 0.34;

        // Soft shoreline foam/reflection ring near plinths
        float shore = smoothstep(7.45, 7.12, dist);
        float alpha = mix(0.76, 0.9, fresnel) * shore + (1.0 - shore) * 0.88;
        gl_FragColor = vec4(col, alpha);
      }
    `
  })
  const water = new T.Mesh(new T.CircleGeometry(7.48, 72), waterMat)
  water.rotation.x = -PI / 2
  water.position.y = 0.0
  root.add(water)

  // Central beveled travertine dais (top EXACTLY at Y = 0.28)
  const daisLower = new T.Mesh(new T.CylinderGeometry(2.34, 2.48, 0.46, 56), mats.travertine)
  daisLower.position.y = -0.09 // top = 0.14
  daisLower.receiveShadow = true
  daisLower.castShadow = true
  root.add(daisLower)

  const daisLowerRing = new T.Mesh(new T.TorusGeometry(2.32, 0.028, 10, 64), mats.brass)
  daisLowerRing.rotation.x = PI / 2
  daisLowerRing.position.y = 0.14
  root.add(daisLowerRing)

  const daisUpper = new T.Mesh(new T.CylinderGeometry(1.94, 2.04, 0.14, 56), mats.travertine)
  daisUpper.position.y = 0.21 // bottom = 0.14, top = 0.28
  daisUpper.receiveShadow = true
  daisUpper.castShadow = true
  root.add(daisUpper)

  // Inlaid brushed brass ring on top dais
  const brassInlay = new T.Mesh(new T.TorusGeometry(1.82, 0.024, 10, 64), mats.brass)
  brassInlay.rotation.x = PI / 2
  brassInlay.position.y = 0.282
  root.add(brassInlay)

  const innerBrassRing = new T.Mesh(new T.TorusGeometry(1.06, 0.015, 8, 56), mats.darkBrass)
  innerBrassRing.rotation.x = PI / 2
  innerBrassRing.position.y = 0.283
  root.add(innerBrassRing)

  // Sculpted stepping stones connecting central dais to surrounding stations
  const stonePositions: readonly [number, number, number, number][] = [
    [-2.7, 0.85, 0.42, 0.18],
    [-3.32, 1.32, 0.36, -0.3],
    [2.65, 0.62, 0.44, 0.4],
    [3.25, 0.98, 0.38, -0.25],
    [0.0, -2.95, 0.48, 0.08],
    [-2.25, -2.15, 0.38, 0.5]
  ]
  stonePositions.forEach(([x, z, r, rot]) => {
    const stone = new T.Mesh(new T.CylinderGeometry(r, r * 1.08, 0.32, 24), mats.travertine)
    stone.position.set(x, -0.05, z) // top = 0.11
    stone.scale.set(1.18, 1, 0.86)
    stone.rotation.y = rot
    stone.receiveShadow = true
    stone.castShadow = true
    root.add(stone)
  })

  // Floating waterlily pads & cream lotus blossoms in clear open pond water
  const lilies: readonly [number, number, number, number, boolean][] = [
    [-1.4, 3.65, 0.44, 0.6, true],
    [-0.78, 4.02, 0.34, 2.2, false],
    [1.62, 3.55, 0.42, 1.4, true],
    [2.28, 3.22, 0.3, 3.8, false],
    [-5.65, -0.55, 0.4, 0.4, false],
    [5.45, -1.65, 0.44, 2.8, true],
    [4.75, -2.2, 0.32, 1.0, false]
  ]
  lilies.forEach(([x, z, r, rot, bloom]) => {
    const pad = buildWaterlilyPad(mats, r, rot, bloom)
    pad.position.set(x, 0.0, z)
    root.add(pad)
  })

  // Live ripple ring buffer (4 slots)
  const ripples: RippleSlot[] = [
    { center: new T.Vector2(0, 0), age: 10 },
    { center: new T.Vector2(0, 0), age: 10 },
    { center: new T.Vector2(0, 0), age: 10 },
    { center: new T.Vector2(0, 0), age: 10 }
  ]
  let nextSlot = 0

  function triggerRipple(x: number, z: number) {
    ripples[nextSlot].center.set(x, z)
    ripples[nextSlot].age = 0
    nextSlot = (nextSlot + 1) % ripples.length
  }

  function updateRipples(dt: number, elapsed: number) {
    waterUniforms.uTime.value = elapsed
    const uniforms = [
      waterUniforms.uRipple0,
      waterUniforms.uRipple1,
      waterUniforms.uRipple2,
      waterUniforms.uRipple3
    ]
    for (let i = 0; i < ripples.length; i++) {
      ripples[i].age += dt
      const active = ripples[i].age < 4.5 ? 1.0 : 0.0
      uniforms[i].value.set(ripples[i].center.x, ripples[i].center.y, ripples[i].age, active)
    }
  }

  return { root, outerGroundMat, waterUniforms, triggerRipple, updateRipples }
}

function basketProfile(v: number): { y: number; r: number } {
  const y = 0.02 + v * 0.78
  const r = 0.56 + 0.34 * sin(v * PI * 0.62) + 0.04 * v * v
  return { y, r }
}

export interface BasketAssembly {
  readonly root: T.Group
  readonly hitGroup: T.Group
  readonly bodyPivot: T.Group
  readonly tagPivot: T.Group
  readonly starMeshes: readonly T.Mesh[]
  readonly rimHalo: T.Mesh
  readonly innerGlow: T.PointLight
  readonly mouthWorldOffset: T.Vector3
  readonly updateStarCount: (count: number) => void
}

export function buildWovenGratitudeBasket(mats: SharedMaterials): BasketAssembly {
  const root = new T.Group()
  const bodyPivot = new T.Group()
  const hitGroup = new T.Group()
  bodyPivot.add(hitGroup)
  root.add(bodyPivot)

  // Flat braided wicker base ring resting DEAD-FLAT at Y = 0.0
  const foot = new T.Mesh(new T.CylinderGeometry(0.57, 0.54, 0.075, 42), mats.rattan)
  foot.position.y = 0.0375
  foot.castShadow = true
  foot.receiveShadow = true
  hitGroup.add(foot)

  // Parametric 3D woven outer bowl geometry with real over-under sinusoidal relief & proper UVs
  const uSeg = 84
  const vSeg = 28
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const { y, r } = basketProfile(v)
    const rowBand = Math.floor(v * 10)
    const rowPhase = (v * 10 - rowBand) * PI
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const a = u * TAU
      const weave = sin(a * 20 + rowBand * PI) * sin(rowPhase)
      const rad = r + 0.018 * weave
      positions.push(cos(a) * rad, y, sin(a) * rad)
      uvs.push(u * 2.5, v * 1.1)
    }
  }
  const stride = uSeg + 1
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * stride + i
      const b = a + stride
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const bowlGeo = new T.BufferGeometry()
  bowlGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  bowlGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  bowlGeo.setIndex(indices)
  bowlGeo.computeVertexNormals()
  const bowlMesh = new T.Mesh(bowlGeo, mats.rattan)
  bowlMesh.castShadow = true
  bowlMesh.receiveShadow = true
  hitGroup.add(bowlMesh)

  // Sculpted twisted braided rim torus sitting at top of bowl (Y = 0.80)
  const rimProfile = basketProfile(1.0)
  const rimCurvePts: T.Vector3[] = []
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * TAU
    rimCurvePts.push(new T.Vector3(cos(a) * (rimProfile.r + 0.008), rimProfile.y + 0.01 * sin(a * 24), sin(a) * (rimProfile.r + 0.008)))
  }
  const rimCurve = new T.CatmullRomCurve3(rimCurvePts, true)
  const rimGeo = new T.TubeGeometry(rimCurve, 96, 0.068, 12, true)
  const rimMesh = new T.Mesh(rimGeo, mats.rattan)
  rimMesh.castShadow = true
  rimMesh.receiveShadow = true
  hitGroup.add(rimMesh)

  // Softly draped embroidered cream linen liner overhanging rim with scalloped folds
  const linU = 72
  const linV = 18
  const linPos: number[] = []
  const linUv: number[] = []
  const linIdx: number[] = []
  for (let j = 0; j <= linV; j++) {
    const t = j / linV // 0 = inner floor center, 0.62 = rim crest, 1.0 = outer overhang drape
    for (let i = 0; i <= linU; i++) {
      const u = i / linU
      const a = u * TAU
      const fold = sin(a * 12) * 0.022
      let rad = 0
      let y = 0
      if (t <= 0.62) {
        const s = t / 0.62
        if (s < 0.25) {
          rad = (s / 0.25) * 0.48
          y = 0.24
        } else {
          const p = basketProfile((s - 0.25) / 0.75)
          rad = p.r - 0.075
          y = p.y - 0.005
        }
      } else {
        const d = (t - 0.62) / 0.38
        rad = rimProfile.r + 0.078 + 0.025 * sin(d * PI) + fold * d
        y = rimProfile.y + 0.068 * Math.cos(d * PI * 0.5) - d * 0.26 - 0.03 * Math.abs(sin(a * 12)) * d
      }
      linPos.push(cos(a) * rad, y, sin(a) * rad)
      linUv.push(u * 2.0, t)
    }
  }
  const linStride = linU + 1
  for (let j = 0; j < linV; j++) {
    for (let i = 0; i < linU; i++) {
      const a = j * linStride + i
      const b = a + linStride
      linIdx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const linerGeo = new T.BufferGeometry()
  linerGeo.setAttribute('position', new T.Float32BufferAttribute(linPos, 3))
  linerGeo.setAttribute('uv', new T.Float32BufferAttribute(linUv, 2))
  linerGeo.setIndex(linIdx)
  linerGeo.computeVertexNormals()
  const liner = new T.Mesh(linerGeo, mats.linen)
  liner.castShadow = true
  liner.receiveShadow = true
  hitGroup.add(liner)

  // Soft sage-silk stitched border trim along the outer overhanging liner edge
  const edgePts: T.Vector3[] = []
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * TAU
    const fold = sin(a * 12) * 0.022
    const rad = rimProfile.r + 0.08 + fold
    const y = rimProfile.y - 0.25 - 0.028 * Math.abs(sin(a * 12))
    edgePts.push(new T.Vector3(cos(a) * rad, y, sin(a) * rad))
  }
  const edgeCurve = new T.CatmullRomCurve3(edgePts, true)
  const edgeTrim = new T.Mesh(new T.TubeGeometry(edgeCurve, 96, 0.012, 8, true), mats.sageSilk)
  hitGroup.add(edgeTrim)

  // Twin twisted arched wicker handles anchored securely inside brass grommets
  const handleR = rimProfile.r - 0.02
  for (const strand of [-1, 1]) {
    const pts: T.Vector3[] = []
    for (let i = 0; i <= 36; i++) {
      const t = i / 36
      const ang = t * PI
      const x = cos(ang) * handleR
      const y = rimProfile.y + sin(ang) * 1.04
      const twist = sin(t * TAU * 3.5) * 0.028 * strand
      const z = cos(t * TAU * 3.5) * 0.024 * strand + twist * 0.35
      pts.push(new T.Vector3(x, y, z))
    }
    const hGeo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.036, 10, false)
    const hMesh = new T.Mesh(hGeo, mats.rattan)
    hMesh.castShadow = true
    hitGroup.add(hMesh)
  }

  // Brass anchor cuffs where handles meet rim
  for (const side of [-1, 1]) {
    const cuff = new T.Mesh(new T.CylinderGeometry(0.068, 0.072, 0.14, 18), mats.brass)
    cuff.position.set(side * handleR, rimProfile.y + 0.04, 0)
    cuff.rotation.z = side * 0.12
    cuff.castShadow = true
    hitGroup.add(cuff)
  }

  // Stitched saddle-leather grip crowning the handle apex
  const gripCurve = new T.CatmullRomCurve3([
    new T.Vector3(-0.24, rimProfile.y + 0.995, 0),
    new T.Vector3(0, rimProfile.y + 1.045, 0),
    new T.Vector3(0.24, rimProfile.y + 0.995, 0)
  ])
  const grip = new T.Mesh(new T.TubeGeometry(gripCurve, 20, 0.064, 14, false), mats.leather)
  grip.castShadow = true
  hitGroup.add(grip)
  for (const side of [-1, 1]) {
    const band = new T.Mesh(new T.TorusGeometry(0.065, 0.012, 8, 18), mats.brass)
    band.position.set(side * 0.22, rimProfile.y + 1.0, 0)
    band.rotation.y = PI / 2
    hitGroup.add(band)
  }

  // Sage silk bow tied gently onto the front-left handle base
  const bowGroup = new T.Group()
  bowGroup.position.set(-0.78, rimProfile.y + 0.26, 0.07)
  bowGroup.rotation.set(0.2, 0.35, -0.35)
  const knot = new T.Mesh(new T.SphereGeometry(0.042, 12, 10), mats.sageSilk)
  knot.scale.set(1, 0.85, 0.8)
  bowGroup.add(knot)
  for (const side of [-1, 1]) {
    const loop = new T.Mesh(new T.TorusGeometry(0.088, 0.024, 10, 20), mats.sageSilk)
    loop.position.set(side * 0.088, 0.025, 0)
    loop.scale.set(1.2, 0.72, 0.55)
    loop.rotation.z = side * 0.22
    bowGroup.add(loop)
    const tail = new T.Mesh(new T.BoxGeometry(0.042, 0.22, 0.01), mats.sageSilk)
    tail.position.set(side * 0.048, -0.12, 0.015)
    tail.rotation.z = side * 0.28
    bowGroup.add(tail)
  }
  hitGroup.add(bowGroup)

  // Swinging embossed circular champagne-brass medallion tag hanging from right front handle
  const tagPivot = new T.Group()
  tagPivot.position.set(0.76, rimProfile.y + 0.28, 0.06)
  const chain = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.22, 6), mats.brass)
  chain.position.set(0, -0.11, 0.05)
  chain.rotation.x = 0.2
  tagPivot.add(chain)
  const medallionTex = createBrassMedallionTexture()
  const medallionEdge = new T.Mesh(new T.CylinderGeometry(0.115, 0.115, 0.018, 28), mats.brass)
  medallionEdge.rotation.x = PI / 2
  medallionEdge.position.set(0, -0.24, 0.07)
  tagPivot.add(medallionEdge)
  const faceMat = new T.MeshPhysicalMaterial({
    map: medallionTex,
    metalness: 0.78,
    roughness: 0.24,
    clearcoat: 0.4
  })
  const faceFront = new T.Mesh(new T.CircleGeometry(0.108, 28), faceMat)
  faceFront.position.set(0, -0.24, 0.081)
  tagPivot.add(faceFront)
  const faceBack = new T.Mesh(new T.CircleGeometry(0.108, 28), faceMat)
  faceBack.rotation.y = PI
  faceBack.position.set(0, -0.24, 0.059)
  tagPivot.add(faceBack)
  hitGroup.add(tagPivot)

  // Decorative tucked rolled parchment letter inside basket
  const scroll = new T.Group()
  scroll.position.set(-0.34, 0.62, -0.22)
  scroll.rotation.set(0.32, 0.4, 0.56)
  const roll = new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.64, 20), mats.linen)
  roll.castShadow = true
  scroll.add(roll)
  const scrollTie = new T.Mesh(new T.TorusGeometry(0.098, 0.014, 8, 20), mats.sageSilk)
  scrollTie.rotation.x = PI / 2
  scroll.add(scrollTie)
  hitGroup.add(scroll)

  // Two tucked miniature white daisies peeking over the basket rim
  const buildTinyDaisy = (x: number, y: number, z: number, rz: number) => {
    const dg = new T.Group()
    dg.position.set(x, y, z)
    dg.rotation.set(-0.35, 0.2, rz)
    const pGeo = new T.SphereGeometry(0.055, 8, 6)
    pGeo.scale(0.5, 0.28, 1.5)
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      const p = new T.Mesh(pGeo, mats.whitePetal)
      p.position.set(cos(a) * 0.075, 0, sin(a) * 0.075)
      p.rotation.y = -a + PI / 2
      dg.add(p)
    }
    const ctr = new T.Mesh(new T.SphereGeometry(0.048, 10, 8), mats.amberCore)
    ctr.scale.y = 0.65
    ctr.position.y = 0.018
    dg.add(ctr)
    return dg
  }
  hitGroup.add(buildTinyDaisy(0.42, 0.84, 0.44, -0.2))
  hitGroup.add(buildTinyDaisy(-0.46, 0.83, 0.32, 0.32))

  // Pool of 24 plump sculpted metallic golden stars brimming warmly above the linen rim
  const sharedStarGeo = starGeometry()
  const starMeshes: T.Mesh[] = []
  for (let i = 0; i < MAX_VISIBLE_BASKET_STARS; i++) {
    const layer = Math.floor(i / 6)
    const idx = i % 6
    const angle = idx * (TAU / 6) + layer * 0.54
    const rad = i < 4 ? 0.16 + idx * 0.11 : 0.2 + (idx % 3) * 0.18
    const sx = cos(angle) * rad
    const sz = sin(angle) * rad
    const sy = 0.66 + layer * 0.1 + (idx % 2) * 0.045
    const s = new T.Mesh(sharedStarGeo, mats.goldStar)
    s.position.set(sx, sy, sz)
    s.scale.setScalar(0.175 + (i % 3) * 0.022)
    s.rotation.set(0.32 + (i % 4) * 0.22, angle * 1.25, (i % 5) * 0.28)
    s.castShadow = true
    hitGroup.add(s)
    starMeshes.push(s)
  }

  // Subtle grounded contact shadow disc right beneath basket foot on travertine dais
  const shadowDisc = new T.Mesh(
    new T.CircleGeometry(0.76, 36),
    new T.MeshBasicMaterial({
      color: '#2b1b0e',
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    })
  )
  shadowDisc.rotation.x = -PI / 2
  shadowDisc.position.y = 0.004
  root.add(shadowDisc)

  // Warm ambient interior glow light emanating from the stars inside the basket
  const innerGlow = new T.PointLight('#ffcf70', 0.85, 5.5, 1.8)
  innerGlow.position.set(0, 0.92, 0)
  root.add(innerGlow)

  // Soft hover/pulse halo ring resting gently around basket foot
  const rimHalo = new T.Mesh(
    new T.TorusGeometry(0.95, 0.022, 10, 64),
    new T.MeshBasicMaterial({
      color: '#ffd275',
      transparent: true,
      opacity: 0.0,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  )
  rimHalo.rotation.x = PI / 2
  rimHalo.position.y = 0.04
  root.add(rimHalo)

  function updateStarCount(count: number) {
    const shown = Math.max(1, Math.min(MAX_VISIBLE_BASKET_STARS, count))
    for (let i = 0; i < starMeshes.length; i++) {
      starMeshes[i].visible = i < shown
    }
  }

  return {
    root,
    hitGroup,
    bodyPivot,
    tagPivot,
    starMeshes,
    rimHalo,
    innerGlow,
    mouthWorldOffset: new T.Vector3(0, 0.88, 0),
    updateStarCount
  }
}

export interface ConservatoryAssembly {
  readonly root: T.Group
  readonly fairyBulbMat: T.MeshStandardMaterial
  readonly godRayMats: readonly T.ShaderMaterial[]
  readonly ivyPivots: readonly T.Group[]
}

export function buildConservatoryPergola(mats: SharedMaterials): ConservatoryAssembly {
  const root = new T.Group()
  const pierR = 7.82
  const oculusR = 2.45
  const oculusY = 7.15

  // 8 arches arranged symmetrically leaving front camera zone (+Z) wide open!
  const archAngles: readonly number[] = [
    0.58, 1.28, 1.98, 2.7, -2.7, -1.98, -1.28, -0.58
  ]

  const archCurves: T.CatmullRomCurve3[] = []
  archAngles.forEach((a) => {
    // Travertine pier base seated on coping rim (top at Y = 0.21)
    const pier = new T.Mesh(new T.CylinderGeometry(0.18, 0.23, 0.56, 16), mats.travertine)
    pier.position.set(cos(a) * pierR, 0.42, sin(a) * pierR)
    pier.castShadow = true
    pier.receiveShadow = true
    root.add(pier)

    const collar = new T.Mesh(new T.TorusGeometry(0.19, 0.025, 8, 20), mats.brass)
    collar.rotation.x = PI / 2
    collar.position.set(cos(a) * pierR, 0.7, sin(a) * pierR)
    root.add(collar)

    // Tapered curved Art-Nouveau champagne-brass rib rising cleanly to skylight oculus
    const pts = [
      new T.Vector3(cos(a) * pierR, 0.68, sin(a) * pierR),
      new T.Vector3(cos(a) * (pierR - 0.16), 2.85, sin(a) * (pierR - 0.16)),
      new T.Vector3(cos(a) * (pierR - 1.25), 5.05, sin(a) * (pierR - 1.25)),
      new T.Vector3(cos(a) * (oculusR + 1.5), 6.58, sin(a) * (oculusR + 1.5)),
      new T.Vector3(cos(a) * oculusR, oculusY, sin(a) * oculusR)
    ]
    const curve = new T.CatmullRomCurve3(pts)
    archCurves.push(curve)
    const rib = new T.Mesh(new T.TubeGeometry(curve, 36, 0.072, 12, false), mats.brass)
    rib.castShadow = true
    root.add(rib)

    // Purely botanical curved scroll bracket near mid-arch (zero cross geometry)
    const spandrelPts = [
      new T.Vector3(cos(a) * (pierR - 0.12), 2.2, sin(a) * (pierR - 0.12)),
      new T.Vector3(cos(a) * (pierR - 0.72), 3.0, sin(a) * (pierR - 0.72)),
      new T.Vector3(cos(a) * (pierR - 1.1), 3.22, sin(a) * (pierR - 1.1))
    ]
    const spandrel = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spandrelPts), 16, 0.026, 8, false), mats.darkBrass)
    root.add(spandrel)
  })

  // Open circular brass skylight oculus ring at top
  const oculusOuter = new T.Mesh(new T.TorusGeometry(oculusR, 0.11, 14, 72), mats.brass)
  oculusOuter.rotation.x = PI / 2
  oculusOuter.position.y = oculusY
  root.add(oculusOuter)

  const oculusInner = new T.Mesh(new T.TorusGeometry(oculusR - 0.22, 0.036, 10, 64), mats.darkBrass)
  oculusInner.rotation.x = PI / 2
  oculusInner.position.y = oculusY - 0.04
  root.add(oculusInner)

  // Two delicate horizontal brass purlin rings binding the dome
  for (const [y, r] of [
    [3.35, 7.5],
    [5.48, 5.95]
  ] as const) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.048, 10, 72), mats.brass)
    ring.rotation.x = PI / 2
    ring.position.y = y
    root.add(ring)
  }

  // Translucent curved glass dome panels across back upper half for real sunlit specular highlights
  const glassDomeGeo = new T.SphereGeometry(7.72, 48, 18, PI * 0.18, PI * 1.64, 0.34, 0.78)
  const glassDome = new T.Mesh(glassDomeGeo, mats.glassDome)
  glassDome.scale.set(1, 0.88, 1)
  glassDome.position.y = 0.72
  root.add(glassDome)

  // Hanging brushed-brass botanical planters with trailing sculpted ivy vines along perimeter
  const ivyPivots: T.Group[] = []
  const planterAngles = [1.0, 2.34, -2.34, -1.0]
  planterAngles.forEach((a) => {
    const pivot = new T.Group()
    const pr = 6.25
    pivot.position.set(cos(a) * pr, 5.25, sin(a) * pr)
    // Slim brass suspension rod up to purlin
    const rod = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.35, 6), mats.brass)
    rod.position.y = -0.68
    pivot.add(rod)
    const bowl = new T.Mesh(new T.CylinderGeometry(0.32, 0.18, 0.24, 20), mats.celadon)
    bowl.position.y = -1.42
    bowl.castShadow = true
    pivot.add(bowl)
    const rim = new T.Mesh(new T.TorusGeometry(0.32, 0.022, 8, 22), mats.brass)
    rim.rotation.x = PI / 2
    rim.position.y = -1.3
    pivot.add(rim)
    // Trailing curved ivy vine stems with connected overlapping emerald leaves
    const leafGeo = new T.SphereGeometry(0.088, 8, 6)
    leafGeo.scale(0.85, 0.18, 1.32)
    const stemMat = new T.MeshStandardMaterial({ color: '#2f593b', roughness: 0.72 })
    for (let s = 0; s < 5; s++) {
      const sa = (s * TAU) / 5
      const len = 0.78 + (s % 2) * 0.36
      const pts: T.Vector3[] = []
      for (let k = 0; k <= 5; k++) {
        const kt = k / 5
        pts.push(
          new T.Vector3(
            cos(sa) * (0.29 + 0.09 * sin(kt * PI * 0.8)),
            -1.3 - kt * len,
            sin(sa) * (0.29 + 0.09 * sin(kt * PI * 0.8))
          )
        )
      }
      const vineCurve = new T.CatmullRomCurve3(pts)
      const vineStem = new T.Mesh(new T.TubeGeometry(vineCurve, 14, 0.012, 6, false), stemMat)
      pivot.add(vineStem)
      const leafCount = 6
      for (let k = 0; k < leafCount; k++) {
        const kt = (k + 0.5) / leafCount
        const pos = vineCurve.getPoint(kt)
        const lm = new T.Mesh(leafGeo, mats.leaf)
        const alt = k % 2 ? 1 : -1
        lm.position.copy(pos).add(new T.Vector3(cos(sa + 1.1 * alt) * 0.055, 0, sin(sa + 1.1 * alt) * 0.055))
        lm.rotation.set(0.55, sa + alt * 0.65, alt * 0.25)
        lm.scale.setScalar(1.05 - kt * 0.32)
        pivot.add(lm)
      }
    }
    root.add(pivot)
    ivyPivots.push(pivot)
  })

  // Catenary warm fairy-light festoons strung between consecutive arch ribs
  const fairyBulbMat = new T.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffbf5e',
    emissiveIntensity: 0.45,
    roughness: 0.25
  })
  const bulbGeo = new T.SphereGeometry(0.055, 10, 8)
  for (let i = 0; i < archAngles.length - 1; i++) {
    const a0 = archAngles[i]
    const a1 = archAngles[i + 1]
    // Skip spanning the wide open front entrance if gap > 1.0 rad
    if (Math.abs(a1 - a0) > 1.0) continue
    const p0 = new T.Vector3(cos(a0) * 7.15, 3.65, sin(a0) * 7.15)
    const p2 = new T.Vector3(cos(a1) * 7.15, 3.65, sin(a1) * 7.15)
    const mid = p0.clone().lerp(p2, 0.5)
    mid.y -= 0.46
    const cat = new T.CatmullRomCurve3([p0, mid, p2])
    const wire = new T.Mesh(new T.TubeGeometry(cat, 18, 0.008, 6, false), mats.darkBrass)
    root.add(wire)
    for (let b = 1; b <= 5; b++) {
      const bp = cat.getPoint(b / 6)
      const bulb = new T.Mesh(bulbGeo, fairyBulbMat)
      bulb.position.copy(bp).add(new T.Vector3(0, -0.05, 0))
      root.add(bulb)
    }
  }

  // Soft volumetric diagonal god-ray shafts streaming through open oculus onto central dais
  const godRayMats: T.ShaderMaterial[] = []
  const rayConfigs: readonly [number, number, number, number, number][] = [
    [-0.95, 3.85, -0.5, 1.45, 7.6],
    [0.25, 3.7, -0.35, 1.15, 7.2],
    [-1.85, 3.6, 0.75, 0.95, 6.9]
  ]
  rayConfigs.forEach(([x, y, z, r, h]) => {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: {
        uColor: { value: new T.Color('#ffe4a8') },
        uOpacity: { value: 0.14 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.6);
          float vertFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.3, vUv.y);
          float alpha = fresnel * vertFade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    })
    const cone = new T.Mesh(new T.CylinderGeometry(r * 0.42, r * 1.18, h, 24, 1, true), mat)
    cone.position.set(x, y, z)
    cone.rotation.z = -0.32
    cone.rotation.x = 0.08
    root.add(cone)
    godRayMats.push(mat)
  })

  return { root, fairyBulbMat, godRayMats, ivyPivots }
}

function buildDetailedFlower(species: GardenSpecies, mats: SharedMaterials): T.Group {
  const flower = new T.Group()
  if (species === GARDEN_SPECIES.SUNFLOWER) {
    const pGeo = new T.SphereGeometry(0.09, 8, 6)
    pGeo.scale(0.42, 0.18, 1.5)
    const pMat = new T.MeshStandardMaterial({ color: '#f5b22c', roughness: 0.56, side: T.DoubleSide })
    for (let i = 0; i < 14; i++) {
      const a = (i * TAU) / 14
      const petal = new T.Mesh(pGeo, pMat)
      petal.position.set(cos(a) * 0.16, 0.01 * (i % 2), sin(a) * 0.16)
      petal.rotation.y = -a + PI / 2
      petal.rotation.x = 0.18
      flower.add(petal)
    }
    const core = new T.Mesh(
      new T.SphereGeometry(0.115, 16, 12),
      new T.MeshStandardMaterial({ color: '#4c2c18', roughness: 0.92 })
    )
    core.scale.y = 0.55
    core.position.y = 0.02
    flower.add(core)
  } else if (species === GARDEN_SPECIES.DAISY) {
    const pGeo = new T.SphereGeometry(0.075, 8, 6)
    pGeo.scale(0.42, 0.18, 1.55)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const petal = new T.Mesh(pGeo, mats.whitePetal)
      petal.position.set(cos(a) * 0.13, 0.008 * (i % 2), sin(a) * 0.13)
      petal.rotation.y = -a + PI / 2
      petal.rotation.x = 0.14
      flower.add(petal)
    }
    const core = new T.Mesh(new T.SphereGeometry(0.075, 14, 10), mats.amberCore)
    core.scale.y = 0.62
    core.position.y = 0.024
    flower.add(core)
  } else {
    // Cupped multi-petal rose-blush Tulip chalet
    const pMat = new T.MeshPhysicalMaterial({
      color: '#eb8ca2',
      roughness: 0.44,
      clearcoat: 0.18,
      side: T.DoubleSide
    })
    const pGeo = new T.SphereGeometry(0.11, 12, 10)
    pGeo.scale(0.75, 1.35, 0.34)
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      const petal = new T.Mesh(pGeo, pMat)
      petal.position.set(cos(a) * 0.072, 0.08, sin(a) * 0.072)
      petal.rotation.y = -a + PI / 2
      petal.rotation.x = -0.22
      flower.add(petal)
    }
    const stamen = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), mats.amberCore)
    stamen.position.y = 0.04
    flower.add(stamen)
  }
  return flower
}

export interface BotanicalTerraceAssembly {
  readonly root: T.Group
  readonly waterCanPivot: T.Group
  readonly updateSpecies: (species: GardenSpecies) => void
  readonly updateGrowth: (bloomScale: number, elapsed: number) => void
  readonly waterMat: T.ShaderMaterial
}

export function buildBotanicalTerrace(mats: SharedMaterials): BotanicalTerraceAssembly {
  const root = new T.Group()
  const island = new T.Mesh(new T.CylinderGeometry(1.78, 1.9, 0.5, 42), mats.travertine)
  island.position.y = -0.09 // top = 0.16
  island.receiveShadow = true
  island.castShadow = true
  root.add(island)

  const tierConfigs: readonly { cx: number; cz: number; base: number; top: number; r: number }[] = [
    { cx: 0.0, cz: 0.0, base: 0.16, top: 0.42, r: 1.48 },
    { cx: 0.24, cz: -0.2, base: 0.42, top: 1.12, r: 1.06 },
    { cx: 0.08, cz: -0.34, base: 1.12, top: 1.84, r: 0.68 }
  ]

  // Animated waterfall spill material
  const waterMat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new T.Color('#8ee2d9') }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        float streak = 0.55 + 0.45 * sin(vUv.x * 24.0 + sin(vUv.y * 8.0 + uTime * 3.0));
        float flow = 0.5 + 0.5 * sin(vUv.y * 16.0 + uTime * 5.2);
        vec3 col = mix(uTint, vec3(1.0), flow * streak * 0.55);
        float alpha = (0.48 + 0.28 * flow) * smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
        gl_FragColor = vec4(col, alpha);
      }
    `
  })

  // Render tiered stone basins with inlaid shimmering turquoise water discs & brass rim lips
  tierConfigs.forEach((tier, idx) => {
    const height = tier.top - tier.base
    const drum = new T.Mesh(
      new T.CylinderGeometry(tier.r, tier.r * 1.06, height, 36),
      idx === 1 ? mats.celadon : mats.travertine
    )
    drum.position.set(tier.cx, tier.base + height / 2, tier.cz)
    drum.castShadow = true
    drum.receiveShadow = true
    root.add(drum)

    const brassTrim = new T.Mesh(new T.TorusGeometry(tier.r + 0.01, 0.022, 8, 48), mats.brass)
    brassTrim.rotation.x = PI / 2
    brassTrim.position.set(tier.cx, tier.top, tier.cz)
    root.add(brassTrim)

    const waterPool = new T.Mesh(
      new T.CircleGeometry(tier.r - 0.08, 32),
      new T.MeshPhysicalMaterial({
        color: '#5faea8',
        roughness: 0.1,
        metalness: 0.08,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.78
      })
    )
    waterPool.rotation.x = -PI / 2
    waterPool.position.set(tier.cx, tier.top + 0.01, tier.cz)
    root.add(waterPool)
  })

  // Helper to sculpt overhanging stone coping lip + outward curved waterfall + soft feathered splash glow
  const splashGlowMat = new T.MeshBasicMaterial({
    color: '#dffaf6',
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  })
  const buildSpillArc = (x0: number, y0: number, z0: number, dirX: number, dirZ: number, dropH: number, width: number) => {
    const dir = new T.Vector2(dirX, dirZ).normalize()
    const yaw = Math.atan2(dir.x, dir.y)

    // Radial brushed-brass trough spout pointing strictly outward
    const spoutGroup = new T.Group()
    spoutGroup.position.set(x0, y0, z0)
    spoutGroup.rotation.y = yaw
    const trough = new T.Mesh(new RoundedBoxGeometry(width * 0.86, 0.055, 0.34, 2, 0.015), mats.brass)
    trough.position.set(0, 0.015, 0.06)
    spoutGroup.add(trough)

    // Curved parabolic falling water ribbon clearly outside the drum wall
    const segY = 14
    const pos: number[] = []
    const uvs: number[] = []
    const idx: number[] = []
    for (let j = 0; j <= segY; j++) {
      const t = j / segY
      const zOut = 0.2 + t * 0.32 + t * t * 0.06
      const yDown = -t * t * dropH
      const halfW = width * (0.42 + t * 0.16)
      pos.push(-halfW, yDown, zOut, halfW, yDown, zOut)
      uvs.push(0, t, 1, t)
      if (j < segY) {
        const a = j * 2
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    }
    const arcGeo = new T.BufferGeometry()
    arcGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    arcGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    arcGeo.setIndex(idx)
    arcGeo.computeVertexNormals()
    spoutGroup.add(new T.Mesh(arcGeo, waterMat))

    // Delicate soft splash mist disc where waterfall lands inside lower basin
    const splashInner = new T.Mesh(new T.CircleGeometry(width * 0.72, 24), splashGlowMat)
    splashInner.rotation.x = -PI / 2
    splashInner.position.set(0, -dropH + 0.022, 0.56)
    spoutGroup.add(splashInner)

    const splashOuter = new T.Mesh(
      new T.RingGeometry(width * 0.76, width * 0.96, 24),
      new T.MeshBasicMaterial({ color: '#e9faf8', transparent: true, opacity: 0.22, depthWrite: false })
    )
    splashOuter.rotation.x = -PI / 2
    splashOuter.position.set(0, -dropH + 0.023, 0.56)
    spoutGroup.add(splashOuter)
    root.add(spoutGroup)
  }

  // Tier 3 -> Tier 2 spillover (drum radius 0.68, centered at (0.08, 1.84, -0.34))
  buildSpillArc(-0.18, 1.84, 0.28, -0.38, 0.92, 0.72, 0.22)
  // Tier 2 -> Tier 1 spillover (drum radius 1.06, centered at (0.24, 1.12, -0.20))
  buildSpillArc(-0.34, 1.12, 0.68, -0.52, 0.85, 0.7, 0.28)

  // 9 glazed ceramic flower pots (3 per tier, spaced cleanly from waterfalls)
  const potProfilePts = [
    new T.Vector2(0.0, 0.0),
    new T.Vector2(0.14, 0.0),
    new T.Vector2(0.18, 0.14),
    new T.Vector2(0.2, 0.25),
    new T.Vector2(0.225, 0.28),
    new T.Vector2(0.22, 0.31),
    new T.Vector2(0.175, 0.31),
    new T.Vector2(0.16, 0.24)
  ]
  const potGeo = new T.LatheGeometry(potProfilePts, 22)
  const potGlazes = [
    new T.MeshPhysicalMaterial({ map: createCeladonGlazeTexture('#c98055'), roughness: 0.28, clearcoat: 0.6 }),
    mats.celadon,
    mats.porcelain
  ]

  const plantSlots: { pivot: T.Group; headHolder: T.Group; stemH: number; phase: number }[] = []
  const potCoords: readonly [number, number, number, number, number][] = [
    // Tier 1 (top Y = 0.42)
    [-1.08, 0.42, 0.56, 0.9, 0],
    [0.98, 0.42, 0.72, 1.0, 1],
    [1.18, 0.42, -0.54, 0.94, 2],
    // Tier 2 (top Y = 1.12)
    [-0.58, 1.12, -0.56, 0.92, 1],
    [0.98, 1.12, 0.18, 0.96, 2],
    [0.68, 1.12, -0.82, 0.88, 0],
    // Tier 3 (top Y = 1.84)
    [-0.24, 1.84, -0.52, 0.88, 2],
    [0.38, 1.84, -0.32, 0.92, 0],
    [0.14, 1.84, 0.08, 1.08, 1]
  ]
  potCoords.forEach(([x, y, z, scale, glazeIdx], i) => {
    const potGroup = new T.Group()
    potGroup.position.set(x, y, z)
    const pot = new T.Mesh(potGeo, potGlazes[glazeIdx])
    pot.scale.setScalar(scale)
    pot.castShadow = true
    pot.receiveShadow = true
    potGroup.add(pot)

    const soilDisc = new T.Mesh(new T.CylinderGeometry(0.165 * scale, 0.165 * scale, 0.02, 16), mats.soil)
    soilDisc.position.y = 0.255 * scale
    potGroup.add(soilDisc)

    const plantPivot = new T.Group()
    plantPivot.position.y = 0.26 * scale
    const stemH = 0.36 * scale + (i % 3) * 0.09
    const stemCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.03 * (i % 2 ? 1 : -1), stemH * 0.55, 0.02),
      new T.Vector3(0, stemH, 0.02)
    ])
    const stem = new T.Mesh(new T.TubeGeometry(stemCurve, 12, 0.022, 8, false), mats.leaf)
    stem.castShadow = true
    plantPivot.add(stem)

    const leafGeo = new T.SphereGeometry(0.115, 8, 6)
    leafGeo.scale(0.58, 0.15, 1.38)
    for (const side of [-1, 1]) {
      const l = new T.Mesh(leafGeo, mats.leaf)
      l.position.set(side * 0.09, stemH * 0.44, 0.03)
      l.rotation.set(0.32, side * 1.15, -side * 0.35)
      plantPivot.add(l)
    }
    // Lush rosette foliage cluster covering potting soil base
    for (let b = 0; b < 4; b++) {
      const ba = (b * TAU) / 4 + i * 0.4
      const bl = new T.Mesh(leafGeo, mats.leaf)
      bl.position.set(cos(ba) * 0.11, 0.045, sin(ba) * 0.11)
      bl.rotation.set(0.42, -ba + PI / 2, 0)
      bl.scale.setScalar(0.85)
      plantPivot.add(bl)
    }

    const headHolder = new T.Group()
    headHolder.position.set(0, stemH, 0.02)
    headHolder.rotation.x = 0.35
    plantPivot.add(headHolder)
    potGroup.add(plantPivot)
    root.add(potGroup)
    plantSlots.push({ pivot: plantPivot, headHolder, stemH, phase: i * 0.92 })
  })

  // Sculpted miniature brushed-brass watering can seated DEAD-FLAT on Tier 1 rim (Y = 0.42 -> body center 0.60)
  const waterCanPivot = new T.Group()
  waterCanPivot.position.set(-1.12, 0.6, -0.32)
  waterCanPivot.rotation.y = 0.45
  const canBody = new T.Mesh(new T.CylinderGeometry(0.16, 0.21, 0.36, 20), mats.brass)
  canBody.castShadow = true
  waterCanPivot.add(canBody)
  const canSpoutPts = [
    new T.Vector3(0.14, -0.06, 0),
    new T.Vector3(0.38, 0.08, 0),
    new T.Vector3(0.5, 0.18, 0)
  ]
  const canSpout = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(canSpoutPts), 14, 0.028, 8, false), mats.brass)
  waterCanPivot.add(canSpout)
  const rose = new T.Mesh(new T.CylinderGeometry(0.068, 0.03, 0.06, 14), mats.darkBrass)
  rose.position.set(0.52, 0.2, 0)
  rose.rotation.z = -1.05
  waterCanPivot.add(rose)
  const canHandle = new T.Mesh(new T.TorusGeometry(0.16, 0.02, 8, 22, PI * 1.15), mats.brass)
  canHandle.position.set(-0.08, 0.12, 0)
  canHandle.rotation.z = 0.65
  waterCanPivot.add(canHandle)
  root.add(waterCanPivot)

  function updateSpecies(species: GardenSpecies) {
    plantSlots.forEach((slot) => {
      while (slot.headHolder.children.length > 0) {
        const child = slot.headHolder.children.pop()!
        child.traverse((obj) => {
          if (obj instanceof T.Mesh) {
            obj.geometry.dispose()
            if (obj.material !== mats.whitePetal && obj.material !== mats.amberCore && obj.material instanceof T.Material) {
              obj.material.dispose()
            }
          }
        })
      }
      slot.headHolder.add(buildDetailedFlower(species, mats))
    })
  }
  updateSpecies(GARDEN_SPECIES.SUNFLOWER)

  function updateGrowth(bloomScale: number, elapsed: number) {
    waterMat.uniforms.uTime.value = elapsed
    plantSlots.forEach((slot) => {
      slot.pivot.rotation.z = sin(elapsed * 1.35 + slot.phase) * 0.045
      slot.pivot.rotation.x = cos(elapsed * 1.1 + slot.phase) * 0.03
      slot.headHolder.scale.setScalar(bloomScale)
    })
  }

  return { root, waterCanPivot, updateSpecies, updateGrowth, waterMat }
}

export interface WritingNookAssembly {
  readonly root: T.Group
  readonly draftCardHit: T.Mesh
  readonly draftCardGroup: T.Group
  readonly steamRibbons: readonly T.Mesh[]
  readonly updateDraftCard: (text: string, moodLabel: string, accentHex: string) => void
  readonly dispose: () => void
}

export function buildWritingNook(mats: SharedMaterials): WritingNookAssembly {
  const root = new T.Group()
  const island = new T.Mesh(new T.CylinderGeometry(1.68, 1.78, 0.5, 42), mats.travertine)
  island.position.y = -0.09 // top = 0.16
  island.receiveShadow = true
  island.castShadow = true
  root.add(island)

  // Honey-oak writing desk resting firmly on island Y = 0.16 (local table height = 0.86 -> world 1.02)
  const desk = new T.Group()
  desk.position.y = 0.16
  const tabletop = new T.Mesh(new RoundedBoxGeometry(1.68, 0.085, 1.02, 3, 0.03), mats.oak)
  tabletop.position.y = 0.82
  tabletop.castShadow = true
  tabletop.receiveShadow = true
  desk.add(tabletop)

  // 4 tapered turned oak legs with brass ferrules resting at local Y = 0.0
  for (const sx of [-0.66, 0.66]) {
    for (const sz of [-0.36, 0.36]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.048, 0.03, 0.78, 14), mats.oak)
      leg.position.set(sx, 0.39, sz)
      leg.castShadow = true
      desk.add(leg)
      const ferrule = new T.Mesh(new T.CylinderGeometry(0.034, 0.031, 0.14, 14), mats.brass)
      ferrule.position.set(sx, 0.07, sz)
      desk.add(ferrule)
    }
  }

  // Open linen-bound journal on tabletop (local Y = 0.862)
  const journalCover = new T.Mesh(new RoundedBoxGeometry(0.92, 0.034, 0.62, 2, 0.012), mats.celadon)
  journalCover.position.set(-0.18, 0.88, 0.08)
  journalCover.rotation.y = 0.14
  journalCover.castShadow = true
  desk.add(journalCover)

  const pagesTex = createOpenJournalPageTexture()
  const pagesMat = new T.MeshStandardMaterial({ map: pagesTex, roughness: 0.88 })
  const pagesMesh = new T.Mesh(new RoundedBoxGeometry(0.84, 0.042, 0.56, 2, 0.01), pagesMat)
  pagesMesh.position.set(-0.18, 0.902, 0.08)
  pagesMesh.rotation.y = 0.14
  pagesMesh.receiveShadow = true
  desk.add(pagesMesh)

  // Sage silk bookmark ribbon curling out
  const rib = new T.Mesh(new T.BoxGeometry(0.036, 0.008, 0.24), mats.sageSilk)
  rib.position.set(-0.18, 0.92, 0.4)
  rib.rotation.set(0.18, 0.28, 0)
  desk.add(rib)

  // Ceramic pen rest & brass fountain pen
  const penRest = new T.Mesh(new RoundedBoxGeometry(0.16, 0.036, 0.055, 2, 0.015), mats.celadon)
  penRest.position.set(0.36, 0.88, 0.24)
  penRest.rotation.y = -0.35
  desk.add(penRest)
  const penBody = new T.Mesh(new T.CylinderGeometry(0.016, 0.013, 0.34, 12), mats.brass)
  penBody.rotation.set(0, -0.35, PI / 2)
  penBody.position.set(0.36, 0.915, 0.24)
  desk.add(penBody)

  // Porcelain teacup & saucer moved to front-right corner so steam clears draft card cleanly
  const saucer = new T.Mesh(new T.CylinderGeometry(0.14, 0.1, 0.025, 22), mats.porcelain)
  saucer.position.set(0.6, 0.875, 0.26)
  desk.add(saucer)
  const cup = new T.Mesh(new T.CylinderGeometry(0.095, 0.072, 0.11, 20), mats.porcelain)
  cup.position.set(0.6, 0.94, 0.26)
  cup.castShadow = true
  desk.add(cup)
  const tea = new T.Mesh(
    new T.CircleGeometry(0.082, 18),
    new T.MeshPhysicalMaterial({ color: '#c47b2b', roughness: 0.12, clearcoat: 0.9 })
  )
  tea.rotation.x = -PI / 2
  tea.position.set(0.6, 0.992, 0.26)
  desk.add(tea)

  // Soft feathery steam puffs rising from hot tea (subtle, never blocking draft text)
  const steamRibbons: T.Mesh[] = []
  const steamCanvas = document.createElement('canvas')
  steamCanvas.width = 64
  steamCanvas.height = 64
  const sCtx = steamCanvas.getContext('2d')!
  const sg = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30)
  sg.addColorStop(0, 'rgba(255,253,246,0.65)')
  sg.addColorStop(0.55, 'rgba(255,253,246,0.22)')
  sg.addColorStop(1, 'rgba(255,253,246,0)')
  sCtx.fillStyle = sg
  sCtx.fillRect(0, 0, 64, 64)
  const steamTex = new T.CanvasTexture(steamCanvas)
  const steamMat = new T.MeshBasicMaterial({
    map: steamTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: T.DoubleSide
  })
  for (let i = 0; i < 3; i++) {
    const s = new T.Mesh(new T.PlaneGeometry(0.16, 0.2), steamMat)
    s.position.set(0.6 + (i - 1) * 0.025, 1.08 + i * 0.09, 0.26)
    desk.add(s)
    steamRibbons.push(s)
  }

  // Ribbed celadon bud vase holding 2 tiny daisies & 1 sunflower
  const vasePts = [
    new T.Vector2(0, 0),
    new T.Vector2(0.08, 0),
    new T.Vector2(0.11, 0.11),
    new T.Vector2(0.06, 0.22),
    new T.Vector2(0.048, 0.3),
    new T.Vector2(0.06, 0.33),
    new T.Vector2(0.04, 0.33)
  ]
  const vase = new T.Mesh(new T.LatheGeometry(vasePts, 20), mats.celadon)
  vase.position.set(-0.56, 0.86, -0.26)
  vase.castShadow = true
  desk.add(vase)
  const miniStem = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.36, 6), mats.leaf)
  miniStem.position.set(-0.56, 1.24, -0.26)
  desk.add(miniStem)
  const miniFlower = buildDetailedFlower(GARDEN_SPECIES.SUNFLOWER, mats)
  miniFlower.scale.setScalar(0.62)
  miniFlower.position.set(-0.56, 1.42, -0.26)
  miniFlower.rotation.x = 0.65
  desk.add(miniFlower)

  root.add(desk)

  // Grounded oak-and-brass miniature tabletop easel holding the live cotton draft card
  const draftCanvas = document.createElement('canvas')
  draftCanvas.width = 640
  draftCanvas.height = 420
  const draftTex = new T.CanvasTexture(draftCanvas)
  draftTex.colorSpace = T.SRGBColorSpace
  draftTex.anisotropy = 4

  const draftCardGroup = new T.Group()
  draftCardGroup.position.set(0.08, 1.4, -0.22)
  draftCardGroup.rotation.set(-0.18, 0.16, 0)
  const easelStand = new T.Mesh(new RoundedBoxGeometry(0.68, 0.04, 0.14, 2, 0.015), mats.brass)
  easelStand.position.set(0, -0.36, -0.02)
  draftCardGroup.add(easelStand)
  const cardBack = new T.Mesh(new RoundedBoxGeometry(1.04, 0.68, 0.03, 2, 0.02), mats.brass)
  cardBack.castShadow = true
  draftCardGroup.add(cardBack)
  const draftCardHit = new T.Mesh(
    new T.PlaneGeometry(0.98, 0.62),
    new T.MeshStandardMaterial({ map: draftTex, roughness: 0.78 })
  )
  draftCardHit.position.z = 0.017
  draftCardGroup.add(draftCardHit)
  root.add(draftCardGroup)

  function updateDraftCard(text: string, moodLabel: string, accentHex: string) {
    paintDraftCardCanvas(draftCanvas, text, moodLabel, accentHex)
    draftTex.needsUpdate = true
  }
  updateDraftCard('', 'Nắng sớm', '#b86c1f')

  return {
    root,
    draftCardHit,
    draftCardGroup,
    steamRibbons,
    updateDraftCard,
    dispose: () => {
      draftTex.dispose()
      pagesTex.dispose()
      steamTex.dispose()
    }
  }
}

export interface MemoryGalleryAssembly {
  readonly root: T.Group
  readonly carousel: T.Group
  readonly cardHits: readonly T.Mesh[]
  readonly phoneGroup: T.Group
  readonly phoneScreenMesh: T.Mesh
  readonly setActiveScreen: (screen: Screen) => void
  readonly dispose: () => void
}

export function buildMemoryGallery(mats: SharedMaterials): MemoryGalleryAssembly {
  const root = new T.Group()

  // Wide travertine island crescent behind pond
  const island = new T.Mesh(new T.CylinderGeometry(2.35, 2.5, 0.5, 48), mats.travertine)
  island.position.y = -0.09 // top = 0.16
  island.scale.set(1.22, 1, 0.78)
  island.receiveShadow = true
  island.castShadow = true
  root.add(island)

  // Sculpted brass overhead gallery arch
  const archPts = [
    new T.Vector3(-2.35, 0.16, -0.35),
    new T.Vector3(-2.15, 2.3, -0.35),
    new T.Vector3(0, 2.95, -0.35),
    new T.Vector3(2.15, 2.3, -0.35),
    new T.Vector3(2.35, 0.16, -0.35)
  ]
  const arch = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(archPts), 42, 0.056, 12, false), mats.brass)
  arch.castShadow = true
  root.add(arch)

  // Overhead carousel brass ring
  const carousel = new T.Group()
  carousel.position.set(0, 1.56, 0.05)
  const ring = new T.Mesh(new T.TorusGeometry(1.52, 0.028, 10, 64), mats.brass)
  ring.rotation.x = PI / 2
  ring.position.y = 0.86
  carousel.add(ring)
  root.add(carousel)

  const texturesToDispose: T.Texture[] = []
  const cardHits: T.Mesh[] = []

  MEMORY_SLIPS.forEach((slip: MemorySlipSpec, idx: number) => {
    const a = (idx * TAU) / MEMORY_SLIPS.length
    const r = 1.52
    const slot = new T.Group()
    slot.position.set(sin(a) * r, 0, cos(a) * r)
    slot.rotation.y = a

    // Delicate vertical brass filament wire
    const wire = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.42, 6), mats.brass)
    wire.position.y = 0.65
    slot.add(wire)

    // Painted cotton memory envelope card
    const c = document.createElement('canvas')
    c.width = 480
    c.height = 600
    paintMemorySlipCanvas(c, slip)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    texturesToDispose.push(tex)

    const body = new T.Mesh(new RoundedBoxGeometry(0.86, 1.08, 0.028, 2, 0.02), mats.linen)
    body.castShadow = true
    slot.add(body)

    const face = new T.Mesh(
      new T.PlaneGeometry(0.82, 1.04),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.78 })
    )
    face.position.z = 0.016
    face.userData = { memoryIndex: idx }
    slot.add(face)
    cardHits.push(face)

    // Brass clip clasp on top edge
    const clip = new T.Mesh(new RoundedBoxGeometry(0.14, 0.055, 0.05, 1, 0.01), mats.brass)
    clip.position.y = 0.54
    slot.add(clip)

    carousel.add(slot)
  })

  // Companion ceramic-and-brass 3D Smartphone Pedestal displaying real app screens
  const phoneGroup = new T.Group()
  phoneGroup.position.set(1.94, 0.16, 0.88)
  phoneGroup.rotation.y = -0.32

  const standBase = new T.Mesh(new T.CylinderGeometry(0.54, 0.6, 0.16, 28), mats.travertine)
  standBase.position.y = 0.08
  standBase.castShadow = true
  standBase.receiveShadow = true
  phoneGroup.add(standBase)

  const standArm = new T.Mesh(new T.CylinderGeometry(0.036, 0.052, 0.62, 14), mats.brass)
  standArm.position.y = 0.44
  phoneGroup.add(standArm)

  const chassis = new T.Group()
  chassis.position.set(0, 1.16, 0.04)
  chassis.rotation.x = -0.08
  const shell = new T.Mesh(new RoundedBoxGeometry(0.76, 1.54, 0.075, 4, 0.08), mats.brass)
  shell.castShadow = true
  chassis.add(shell)

  const loader = new T.TextureLoader()
  const screenCache = new Map<Screen, T.Texture>()
  const getScreenTex = (screen: Screen): T.Texture => {
    if (!screenCache.has(screen)) {
      const t = loader.load(screens[screen].image.src)
      t.colorSpace = T.SRGBColorSpace
      t.anisotropy = 4
      screenCache.set(screen, t)
      texturesToDispose.push(t)
    }
    return screenCache.get(screen)!
  }

  const phoneScreenMat = new T.MeshStandardMaterial({
    map: getScreenTex('memory'),
    roughness: 0.18,
    metalness: 0.04
  })
  const phoneScreenMesh = new T.Mesh(new T.PlaneGeometry(0.68, 1.44), phoneScreenMat)
  phoneScreenMesh.position.z = 0.04
  chassis.add(phoneScreenMesh)
  phoneGroup.add(chassis)
  root.add(phoneGroup)

  function setActiveScreen(screen: Screen) {
    phoneScreenMat.map = getScreenTex(screen)
    phoneScreenMat.needsUpdate = true
    phoneGroup.userData.screen = screen
  }
  setActiveScreen('memory')

  return {
    root,
    carousel,
    cardHits,
    phoneGroup,
    phoneScreenMesh,
    setActiveScreen,
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose())
    }
  }
}

export interface SkyLanternItem {
  readonly group: T.Group
  readonly flameSprite: T.Sprite
  readonly shellMat: T.MeshPhysicalMaterial
  active: boolean
  age: number
  baseX: number
  baseZ: number
  speed: number
  phase: number
}

export interface NightLanternAssembly {
  readonly root: T.Group
  readonly beacons: readonly { group: T.Group; light: T.PointLight; flame: T.Sprite; glowMat: T.MeshStandardMaterial }[]
  readonly skyLanterns: readonly SkyLanternItem[]
  readonly launchSkyLantern: (originX: number, originY: number, originZ: number) => void
  readonly update: (dt: number, elapsed: number, prayerStep: number, nightFactor: number) => void
}

export function buildNightLanterns(mats: SharedMaterials, glowTex: T.CanvasTexture): NightLanternAssembly {
  const root = new T.Group()

  // 4 floating travertine-and-brass lotus candle beacons around central dais
  const beaconCoords: readonly [number, number][] = [
    [-2.55, 2.05],
    [2.55, 2.05],
    [2.72, -1.95],
    [-2.52, -1.92]
  ]
  const beacons = beaconCoords.map(([x, z]) => {
    const g = new T.Group()
    g.position.set(x, 0.0, z)

    const pad = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.24, 8), mats.travertine)
    pad.position.y = -0.02 // top = 0.10
    pad.receiveShadow = true
    pad.castShadow = true
    g.add(pad)

    const baseCup = new T.Mesh(new T.CylinderGeometry(0.24, 0.18, 0.08, 16), mats.brass)
    baseCup.position.y = 0.14
    g.add(baseCup)

    const glowMat = new T.MeshStandardMaterial({
      color: '#fff2cc',
      emissive: '#ffaa38',
      emissiveIntensity: 0.2,
      roughness: 0.26,
      transparent: true,
      opacity: 0.9
    })
    const glass = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.34, 18), glowMat)
    glass.position.y = 0.35
    g.add(glass)

    const cap = new T.Mesh(new T.TorusGeometry(0.165, 0.018, 8, 20), mats.brass)
    cap.rotation.x = PI / 2
    cap.position.y = 0.52
    g.add(cap)

    const flame = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffd275',
        transparent: true,
        opacity: 0.0,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    flame.position.y = 0.42
    flame.scale.setScalar(0.95)
    g.add(flame)

    const light = new T.PointLight('#ffb752', 0, 5.8, 1.8)
    light.position.y = 0.58
    g.add(light)

    root.add(g)
    return { group: g, light, flame, glowMat }
  })

  // Pleated silk sky lanterns (LatheGeometry silhouette + bamboo hoop + warm inner flame)
  const lanternProfile = [
    new T.Vector2(0.14, 0.0),
    new T.Vector2(0.19, 0.06),
    new T.Vector2(0.26, 0.28),
    new T.Vector2(0.25, 0.44),
    new T.Vector2(0.16, 0.54),
    new T.Vector2(0.0, 0.56)
  ]
  const lanternGeo = new T.LatheGeometry(lanternProfile, 16)
  const skyLanterns: SkyLanternItem[] = Array.from({ length: 12 }, (_, i) => {
    const g = new T.Group()
    g.visible = false
    const shellMat = new T.MeshPhysicalMaterial({
      color: '#ffe1a8',
      emissive: '#ff9c38',
      emissiveIntensity: 1.15,
      roughness: 0.65,
      transparent: true,
      opacity: 0.92,
      side: T.DoubleSide
    })
    const shell = new T.Mesh(lanternGeo, shellMat)
    g.add(shell)
    const hoop = new T.Mesh(new T.TorusGeometry(0.14, 0.014, 6, 18), mats.darkBrass)
    hoop.rotation.x = PI / 2
    g.add(hoop)
    const flameSprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffd078',
        transparent: true,
        opacity: 0.88,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    flameSprite.position.y = 0.14
    flameSprite.scale.setScalar(0.95)
    g.add(flameSprite)
    root.add(g)
    return {
      group: g,
      flameSprite,
      shellMat,
      active: false,
      age: 0,
      baseX: 0,
      baseZ: 0,
      speed: 0.65 + (i % 4) * 0.12,
      phase: i * 1.17
    }
  })
  let cursor = 0

  function launchSkyLantern(originX: number, originY: number, originZ: number) {
    const item = skyLanterns[cursor]
    cursor = (cursor + 1) % skyLanterns.length
    item.active = true
    item.age = 0
    item.baseX = originX
    item.baseZ = originZ
    item.group.position.set(originX, originY, originZ)
    item.group.scale.setScalar(0.32)
    item.group.visible = true
  }

  function update(dt: number, elapsed: number, prayerStep: number, nightFactor: number) {
    beacons.forEach((b, idx) => {
      const stepLit = idx <= prayerStep ? 1 : 0.28
      const flicker = 0.92 + 0.08 * sin(elapsed * 5.2 + idx * 2.1)
      const strength = nightFactor * stepLit * flicker
      b.light.intensity = strength * 2.6
      b.glowMat.emissiveIntensity = 0.18 + strength * 1.65
      b.flame.material.opacity = strength * 0.82
    })

    skyLanterns.forEach((l) => {
      if (!l.active) return
      l.age += dt
      if (l.age > 14) {
        l.active = false
        l.group.visible = false
        return
      }
      const rise = l.age * l.speed
      const grow = Math.min(1, 0.32 + l.age * 0.6)
      const fadeOut = l.age > 10 ? 1 - (l.age - 10) / 4 : 1
      l.group.position.set(
        l.baseX + sin(elapsed * 0.65 + l.phase) * 0.42 + l.age * 0.04,
        1.15 + rise,
        l.baseZ + cos(elapsed * 0.55 + l.phase) * 0.34 - l.age * 0.03
      )
      l.group.scale.setScalar(grow)
      l.group.rotation.y = elapsed * 0.22 + l.phase
      l.shellMat.opacity = 0.92 * fadeOut
      l.flameSprite.material.opacity = 0.88 * fadeOut
    })
  }

  return { root, beacons, skyLanterns, launchSkyLantern, update }
}

export interface KeepsakeEaselAssembly {
  readonly root: T.Group
  readonly cardPivot: T.Group
  readonly cardHit: T.Mesh
  readonly frontMat: T.MeshPhysicalMaterial
  readonly backMat: T.MeshPhysicalMaterial
}

export function buildKeepsakeEasel(
  mats: SharedMaterials,
  frontTex: T.CanvasTexture,
  backTex: T.CanvasTexture
): KeepsakeEaselAssembly {
  const root = new T.Group()

  const island = new T.Mesh(new T.CylinderGeometry(1.32, 1.42, 0.5, 42), mats.travertine)
  island.position.y = -0.09 // top = 0.16
  island.receiveShadow = true
  island.castShadow = true
  root.add(island)

  const trim = new T.Mesh(new T.TorusGeometry(1.24, 0.022, 8, 48), mats.brass)
  trim.rotation.x = PI / 2
  trim.position.y = 0.162
  root.add(trim)

  // Minimalist brushed-brass easel stand seated cleanly on Y = 0.16
  const stand = new T.Group()
  stand.position.y = 0.16
  const footBar = new T.Mesh(new RoundedBoxGeometry(1.18, 0.06, 0.44, 2, 0.02), mats.brass)
  footBar.position.y = 0.03
  footBar.castShadow = true
  stand.add(footBar)
  for (const sx of [-0.42, 0.42]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.02, 0.025, 0.62, 10), mats.brass)
    post.position.set(sx, 0.34, -0.06)
    stand.add(post)
  }
  root.add(stand)

  // Hovering museum-grade double-sided thick cotton-rag Keepsake Card
  const cardPivot = new T.Group()
  cardPivot.position.set(0, 1.56, 0)

  const cardBody = new T.Mesh(new RoundedBoxGeometry(1.54, 2.04, 0.048, 3, 0.04), mats.brass)
  cardBody.castShadow = true
  cardPivot.add(cardBody)

  // Matte cotton-rag art paper faces (zero harsh specular glare blob over typography)
  const frontMat = new T.MeshPhysicalMaterial({
    map: frontTex,
    roughness: 0.84,
    metalness: 0.01,
    clearcoat: 0.04,
    clearcoatRoughness: 0.72
  })
  const backMat = new T.MeshPhysicalMaterial({
    map: backTex,
    roughness: 0.82,
    metalness: 0.02,
    clearcoat: 0.06,
    clearcoatRoughness: 0.68
  })

  const frontFace = new T.Mesh(new T.PlaneGeometry(1.48, 1.98), frontMat)
  frontFace.position.z = 0.026
  cardPivot.add(frontFace)

  const backFace = new T.Mesh(new T.PlaneGeometry(1.48, 1.98), backMat)
  backFace.rotation.y = PI
  backFace.position.z = -0.026
  cardPivot.add(backFace)

  const cardHit = cardBody
  root.add(cardPivot)

  return { root, cardPivot, cardHit, frontMat, backMat }
}
