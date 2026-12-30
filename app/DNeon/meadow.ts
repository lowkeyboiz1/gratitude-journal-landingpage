import * as T from 'three'
import { cushion } from '../A/cloud'
import { batch } from '../batch'
import { butterflies } from '../butterflies'
import { meadow } from '../meadow'
import { group, type models } from '../models'

const { PI, sin, cos } = Math
const tau = PI * 2

function makeCrescentMoon(glow: T.Texture) {
  const moonPivot = new T.Group()
  const moonShape = new T.Shape()
  moonShape.moveTo(0.17, 0.56)
  moonShape.bezierCurveTo(-0.74, 0.78, -0.9, -0.6, -0.025, -0.6)
  moonShape.quadraticCurveTo(0.35, -0.6, 0.54, -0.23)
  moonShape.bezierCurveTo(-0.06, -0.44, -0.34, 0.25, 0.17, 0.56)

  const mesh = new T.Mesh(
    new T.ExtrudeGeometry(moonShape, {
      depth: 0.08,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 4,
      curveSegments: 32
    }),
    new T.MeshStandardMaterial({
      color: '#ffe394',
      emissive: '#ffbe49',
      emissiveIntensity: 0.54,
      roughness: 0.34
    })
  )
  moonPivot.add(mesh)

  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffc65f',
      opacity: 0.58,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  halo.scale.setScalar(3.9)
  halo.position.z = -0.22
  moonPivot.add(halo)

  // Delicate celestial astrolabe ring slowly turning around the crescent moon
  const ringPts = Array.from({ length: 121 }, (_, i) => {
    const a = (tau * i) / 120
    return new T.Vector3(cos(a) * 1.48, sin(a) * 1.48, 0)
  })
  const astrolabe = new T.Line(
    new T.BufferGeometry().setFromPoints(ringPts),
    new T.LineDashedMaterial({
      color: '#ffdf92',
      transparent: true,
      opacity: 0.42,
      dashSize: 0.08,
      gapSize: 0.11,
      depthWrite: false
    })
  )
  astrolabe.computeLineDistances()
  astrolabe.position.z = -0.15
  moonPivot.add(astrolabe)

  return { moonPivot, halo, astrolabe }
}

// Soft diagonal volumetric morning sunbeams (lightweight additive shader planes)
function makeVolumetricSunbeams() {
  const beams = new T.Group()
  const uniforms = {
    uTime: { value: 0 },
    uStrength: { value: 1 }
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uStrength;
      void main() {
        float across = sin(vUv.x * 3.14159265);
        float along = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 11.0 + uTime * 0.65);
        float alpha = pow(across, 2.2) * along * shimmer * 0.13 * uStrength;
        vec3 col = vec3(1.0, 0.91, 0.68);
        gl_FragColor = vec4(col, alpha);
      }
    `
  })

  const specs: [number, number, number, number, number, number][] = [
    [-0.9, 1.8, -3.2, 2.2, 7.6, -0.34],
    [0.85, 2.1, -3.6, 2.6, 8.2, -0.28],
    [2.3, 1.6, -3.4, 1.9, 7.2, -0.38]
  ]
  for (const [x, y, z, w, h, rz] of specs) {
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    plane.position.set(x, y, z)
    plane.rotation.z = rz
    beams.add(plane)
  }

  return { beams, uniforms }
}

// Flowing 3D Golden Ribbon Thread ("Sợi chỉ ánh sáng cảm tạ") weaving behind the diorama
function makeGoldenRibbon() {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(-4.8, -1.8, -2.8),
    new T.Vector3(-2.1, 0.65, -2.1),
    new T.Vector3(0.4, -0.35, -1.9),
    new T.Vector3(2.6, 1.35, -2.4),
    new T.Vector3(5.1, -0.2, -3.0)
  ])
  const geo = new T.TubeGeometry(curve, 96, 0.022, 6, false)
  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uNight: { value: 0 }
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uProgress, uNight;
      void main() {
        float pulse = 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * 2.1 - uProgress * 6.0);
        float edge = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        vec3 col = mix(vec3(0.98, 0.74, 0.28), vec3(1.0, 0.87, 0.56), uNight);
        float alpha = edge * (0.14 + 0.34 * pow(pulse, 2.0)) * (0.58 + 0.42 * uNight);
        gl_FragColor = vec4(col, alpha);
      }
    `
  })
  const ribbon = new T.Mesh(geo, mat)
  return { ribbon, uniforms }
}

export function gardenBackdrop(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  kit: ReturnType<typeof models>,
  glow: T.Texture
) {
  const drawLandscape = meadow(camera)

  const veilUniforms = {
    center: { value: 0.72 },
    night: { value: 0 }
  }
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      uniforms: veilUniforms,
      vertexShader: `
        varying vec2 st;
        void main() { st = uv; gl_Position = vec4(position.xy, 0.998, 1.0); }
      `,
      fragmentShader: `
        varying vec2 st;
        uniform float center, night;
        void main() {
          float side = smoothstep(0.06, 0.52, abs(st.x - center));
          vec3 tint = mix(vec3(1.0, 0.98, 0.945), vec3(0.032, 0.088, 0.175), night);
          gl_FragColor = vec4(tint, side * (0.76 - 0.12 * night));
        }
      `
    })
  )
  veil.frustumCulled = false
  veil.renderOrder = -50
  camera.add(veil)

  const { beams, uniforms: beamUniforms } = makeVolumetricSunbeams()
  scene.add(beams)

  const { ribbon, uniforms: ribbonUniforms } = makeGoldenRibbon()
  scene.add(ribbon)

  // Floating golden fireflies & pollen motes
  const moteCount = 112
  const seed = (n: number) => T.MathUtils.seededRandom(612 + n)
  const motePositions = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (seed(i * 3) - 0.5) * 15
    motePositions[i * 3 + 1] = (seed(i * 3 + 1) - 0.5) * 8.8
    motePositions[i * 3 + 2] = (seed(i * 3 + 2) - 0.5) * 5.2 - 1.2
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(motePositions, 3))
  const moteMat = new T.PointsMaterial({
    color: '#ffcf64',
    size: 0.21,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.36
  })
  const motes = new T.Points(moteGeo, moteMat)
  scene.add(motes)

  // High Night Garden starlight canopy
  const starCount = 210
  const starPositions = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (seed(900 + i * 3) - 0.5) * 26
    starPositions[i * 3 + 1] = (seed(900 + i * 3 + 1) - 0.15) * 14
    starPositions[i * 3 + 2] = -9.5 - seed(900 + i * 3 + 2) * 6
  }
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.BufferAttribute(starPositions, 3))
  const starMat = new T.PointsMaterial({
    color: '#fff1c1',
    size: 0.16,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0
  })
  const starField = new T.Points(starGeo, starMat)
  scene.add(starField)

  const { moonPivot, halo: moonHalo, astrolabe } = makeCrescentMoon(glow)
  scene.add(moonPivot)

  // Tranquil moonlit mist-mirror pond ripple disc beneath Night Garden
  const pondUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 }
  }
  const pond = new T.Mesh(
    new T.CircleGeometry(3.8, 48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: pondUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime, uNight;
        void main() {
          vec2 d = vUv - 0.5;
          float r = length(d) * 2.0;
          float ripple = 0.5 + 0.5 * sin(r * 22.0 - uTime * 2.0);
          float glow = exp(-r * 2.6) * (0.55 + 0.45 * ripple);
          float fade = (1.0 - smoothstep(0.42, 1.0, r)) * uNight;
          gl_FragColor = vec4(vec3(1.0, 0.84, 0.52), glow * fade * 0.28);
        }
      `
    })
  )
  pond.rotation.x = -PI / 2
  pond.position.set(0.2, -2.55, -0.4)
  scene.add(pond)

  // Moonlit white cosmos / daisy sprigs rising in Night Garden (echoing night-garden.webp)
  const nightGardenBank = group(scene, 0, -3.4, -1.6)
  const nightBlooms: T.Group[] = []
  const nightStemSpecs: [number, number, number, number][] = [
    [-2.85, 1.55, 0.26, 0.22],
    [-2.2, 2.2, 0.33, -0.15],
    [-1.55, 1.28, 0.22, 0.18],
    [1.65, 1.38, 0.24, -0.2],
    [2.28, 2.3, 0.34, 0.14],
    [2.9, 1.68, 0.25, -0.24]
  ]
  for (let i = 0; i < nightStemSpecs.length; i++) {
    const [x, h, size, z] = nightStemSpecs[i]
    const dir = Math.sign(x)
    const stem = group(nightGardenBank, x, 0, z)
    kit.cord(
      stem,
      '#6c7a5f',
      [
        [0, 0, 0],
        [dir * 0.1, h * 0.5, 0],
        [dir * 0.32, h, 0.04]
      ],
      0.018
    )
    kit.ball(stem, '#567465', -dir * 0.02, h * 0.42, 0, 0.09, 0.3, 0.045).rotation.z = dir * 0.58
    batch(stem)
    const bloom = kit.daisy(stem, dir * 0.32, h, 0.04, size)
    bloom.rotation.set(-0.34, -dir * 0.42, i * 0.35)
    nightBlooms.push(stem)
  }

  return (p: number, t: number, lookX: number, night: number, center: number, aspect: number, mood: number) => {
    drawLandscape(p, t, lookX, night, center, aspect, mood / 4)
    veilUniforms.center.value = center
    veilUniforms.night.value = night

    beamUniforms.uTime.value = t
    beamUniforms.uStrength.value = Math.max(0, 1 - night * 1.45)
    beams.visible = beamUniforms.uStrength.value > 0.02
    beams.position.x = lookX * 0.45

    ribbonUniforms.uTime.value = t
    ribbonUniforms.uProgress.value = p
    ribbonUniforms.uNight.value = night
    ribbon.rotation.z = sin(p * PI * 0.5) * 0.14
    ribbon.position.y = sin(t * 0.35) * 0.18

    motes.rotation.y = t * 0.024 + p * 0.16
    motes.position.y = sin(t * 0.44) * 0.15
    moteMat.opacity = 0.28 + night * 0.64
    moteMat.size = 0.18 + night * 0.14
    moteMat.color.set(night > 0.45 ? '#ffe79e' : '#f7bd46')

    starField.visible = night > 0.02
    if (starField.visible) {
      starMat.opacity = night * (0.74 + 0.16 * sin(t * 1.4))
      starField.rotation.z = t * 0.008
    }

    moonPivot.visible = night > 0.02
    if (moonPivot.visible) {
      moonPivot.position.set(1.94, 2.08 + 3.4 * (1 - night) + 0.08 * sin(t * 0.8), -2.2)
      moonPivot.rotation.z = -0.18 + 0.08 * sin(t * 0.5)
      moonPivot.scale.setScalar(0.86 + 0.16 * night)
      moonHalo.material.opacity = night * 0.6
      astrolabe.rotation.z = -t * 0.14
      astrolabe.rotation.x = 0.28
      astrolabe.material.opacity = night * 0.42
    }

    pond.visible = night > 0.04
    if (pond.visible) {
      pondUniforms.uTime.value = t
      pondUniforms.uNight.value = night
    }

    nightGardenBank.visible = night > 0.02
    if (nightGardenBank.visible) {
      nightGardenBank.position.y = -2.88 - (1 - night) * 3.4
      nightBlooms.forEach((stem, i) => {
        stem.rotation.z = 0.062 * sin(t * 1.15 + i)
      })
    }
  }
}

export function meadowCloudPedestal(parent: T.Group, kit: ReturnType<typeof models>, glow: T.Texture) {
  const island = group(parent, 0, -1.44, 0)
  const { ball, daisy, cord } = kit

  const mist = cushion()
  mist.scale.setScalar(0.92)
  const mat = mist.material as T.ShaderMaterial
  mat.fragmentShader = `
    varying vec3 N, P, V;
    uniform float sunrise;
    void main() {
      vec3 n = normalize(N);
      float edge = pow(1.0 - max(0.0, dot(normalize(V), n)), 2.2);
      float a = 0.62 * dot(n, normalize(vec3(-0.34, 0.84, 0.46))) + 0.36 + P.y * 0.28;
      vec3 dayShade = vec3(0.84, 0.78, 0.70);
      vec3 dayLit = vec3(1.0, 0.988, 0.955);
      vec3 nightShade = vec3(0.11, 0.18, 0.34);
      vec3 nightLit = vec3(0.42, 0.52, 0.76);
      vec3 base = mix(dayShade, nightShade, sunrise);
      vec3 top = mix(dayLit, nightLit, sunrise);
      vec3 color = mix(base, top, smoothstep(-0.28, 0.84, a));
      color = mix(color, mix(vec3(1.0, 0.94, 0.82), vec3(0.94, 0.85, 0.70), sunrise), smoothstep(0.56, 1.08, a) * 0.72);
      color += edge * mix(vec3(0.16, 0.12, 0.06), vec3(0.22, 0.17, 0.09), sunrise);
      gl_FragColor = vec4(color, 1.0);
    }
  `
  mat.needsUpdate = true
  island.add(mist)

  const sprigs: T.Group[] = []
  const spots: [number, number, number, number, number][] = [
    [-1.78, 0.28, 0.62, 0.17, -0.35],
    [-1.4, 0.56, 0.72, 0.15, -0.2],
    [1.68, 0.38, 0.66, 0.16, 0.34],
    [1.36, -0.58, 0.76, 0.18, 0.22],
    [-1.24, -0.58, 0.7, 0.16, -0.26]
  ]

  for (let i = 0; i < spots.length; i++) {
    const [x, z, h, size, lean] = spots[i]
    const dir = Math.sign(x)
    const stem = group(island, x, -0.14, z)
    cord(
      stem,
      '#84a36d',
      [
        [0, 0, 0],
        [dir * 0.06, h * 0.55, 0.03],
        [dir * 0.14, h, 0.05]
      ],
      0.015
    )
    ball(stem, '#6d945c', dir * 0.02, h * 0.42, 0.03, 0.11, 0.045, 0.05).rotation.z = dir * 0.6
    batch(stem)
    const bloom = daisy(stem, dir * 0.14, h, 0.05, size)
    bloom.rotation.set(-0.32, -dir * 0.32, lean)
    sprigs.push(stem)
  }

  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.8, 3.6),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.32, color: '#8f5f24', depthWrite: false })
  )
  shadow.rotation.x = -PI / 2
  shadow.position.set(0, -0.92, 0)
  island.add(shadow)

  return {
    island,
    update(t: number, night: number) {
      mat.uniforms.sunrise.value = night
      sprigs.forEach((s, i) => {
        s.rotation.z = 0.048 * sin(t * 1.18 + i)
      })
      shadow.material.opacity = (1 - night * 0.72) * 0.3
    }
  }
}

export function gardenButterflies(stage: T.Group) {
  const flutter = butterflies(stage)
  return (p: number, t: number, night: number) => {
    flutter(night > 0.65 ? 2.2 : p, t)
  }
}
