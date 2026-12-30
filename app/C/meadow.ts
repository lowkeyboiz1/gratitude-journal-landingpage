import * as T from 'three'
import { cushion } from '../A/cloud'
import { butterflies } from '../butterflies'
import { meadow } from '../meadow'
import { batch } from '../batch'
import { group, type models } from '../models'

const { PI, sin, cos } = Math
const ease = T.MathUtils.smoothstep

export function gardenAtmosphere(scene: T.Scene, camera: T.PerspectiveCamera, glow: T.Texture) {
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
          float side = smoothstep(0.08, 0.54, abs(st.x - center));
          vec3 tint = mix(vec3(1.0, 0.98, 0.945), vec3(0.055, 0.09, 0.18), night);
          gl_FragColor = vec4(tint, side * (0.74 - 0.2 * night));
        }
      `
    })
  )
  veil.frustumCulled = false
  veil.renderOrder = -50
  camera.add(veil)

  const count = 90
  const seed = (n: number) => T.MathUtils.seededRandom(520 + n)
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (seed(i * 3) - 0.5) * 14
    positions[i * 3 + 1] = (seed(i * 3 + 1) - 0.5) * 8.5
    positions[i * 3 + 2] = (seed(i * 3 + 2) - 0.5) * 5.5 - 1.2
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(positions, 3))
  const moteMat = new T.PointsMaterial({
    color: '#ffcf64',
    size: 0.22,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.42
  })
  const motes = new T.Points(moteGeo, moteMat)
  scene.add(motes)

  return (p: number, t: number, lookX: number, night: number, center: number, aspect: number, mood: number) => {
    drawLandscape(p, t, lookX, night, center, aspect, mood / 4)
    veilUniforms.center.value = center
    veilUniforms.night.value = night

    motes.rotation.y = t * 0.024 + p * 0.15
    motes.position.y = Math.sin(t * 0.42) * 0.12
    moteMat.opacity = 0.28 + night * 0.62
    moteMat.size = 0.18 + night * 0.14
    moteMat.color.set(night > 0.45 ? '#ffe498' : '#f8be49')
  }
}

export function cloudPedestal(parent: T.Group, kit: ReturnType<typeof models>, glow: T.Texture) {
  const pedestal = group(parent, 0, -1.42, 0)
  const { ball, daisy, cord } = kit

  const mist = cushion()
  mist.scale.setScalar(0.96)
  const mat = mist.material as T.ShaderMaterial
  mat.fragmentShader = `
    varying vec3 N, P, V;
    uniform float sunrise;
    void main() {
      vec3 n = normalize(N);
      float edge = pow(1.0 - max(0.0, dot(normalize(V), n)), 2.2);
      float a = 0.62 * dot(n, normalize(vec3(-0.34, 0.84, 0.46))) + 0.36 + P.y * 0.28;
      vec3 dayShade = vec3(0.84, 0.78, 0.71);
      vec3 dayLit = vec3(1.0, 0.988, 0.955);
      vec3 nightShade = vec3(0.16, 0.20, 0.40);
      vec3 nightLit = vec3(0.56, 0.63, 0.88);
      vec3 base = mix(dayShade, nightShade, sunrise);
      vec3 top = mix(dayLit, nightLit, sunrise);
      vec3 color = mix(base, top, smoothstep(-0.28, 0.84, a));
      color = mix(color, mix(vec3(1.0, 0.94, 0.82), vec3(0.92, 0.84, 0.75), sunrise), smoothstep(0.56, 1.08, a) * 0.72);
      color += edge * mix(vec3(0.16, 0.12, 0.06), vec3(0.18, 0.15, 0.09), sunrise);
      gl_FragColor = vec4(color, 1.0);
    }
  `
  mat.needsUpdate = true
  pedestal.add(mist)

  const sprigs: T.Group[] = []
  const spots: [number, number, number, number, number][] = [
    [-1.82, 0.24, 0.64, 0.17, -0.35],
    [-1.46, 0.54, 0.74, 0.15, -0.2],
    [1.72, 0.38, 0.66, 0.16, 0.34],
    [1.36, -0.58, 0.78, 0.18, 0.22],
    [-1.24, -0.58, 0.72, 0.16, -0.26]
  ]

  for (let i = 0; i < spots.length; i++) {
    const [x, z, h, size, lean] = spots[i]
    const dir = Math.sign(x)
    const stem = group(pedestal, x, -0.14, z)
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

  // Sculpted wooden sanctuary arch trellis framing the back of the cloud island (echoing garden/island.webp)
  const arch = group(pedestal, 0, 0.15, -1.08)
  const archPoints = Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * PI
    return [cos(a) * 1.95, 0.15 + sin(a) * 2.55, 0]
  })
  cord(arch, '#b9773b', archPoints, 0.088)
  for (const side of [-1, 1]) {
    cord(
      arch,
      '#9d5e29',
      [
        [side * 1.95, -0.35, 0],
        [side * 1.95, 0.2, 0]
      ],
      0.105
    )
  }
  // Climbing chamomile blossoms & sage foliage along the arch
  for (let i = 2; i <= 26; i += 3) {
    const a = (i / 28) * PI
    const ax = cos(a) * 1.95
    const ay = 0.15 + sin(a) * 2.55
    const dir = cos(a) >= 0 ? 1 : -1
    ball(arch, i % 2 ? '#6f9959' : '#85ad69', ax + dir * 0.08, ay, 0.08, 0.16, 0.11, 0.1)
    if (i % 6 === 2) {
      const bloom = daisy(arch, ax + dir * 0.06, ay + 0.04, 0.14, 0.16)
      bloom.rotation.set(-0.2, dir * 0.25, dir * 0.2)
    }
  }
  batch(arch)

  // Hanging warm brass garden lantern suspended from the right curve of the arch
  const lanternPivot = group(arch, 1.32, 2.08, 0.18)
  cord(
    lanternPivot,
    '#744a24',
    [
      [0, 0.18, 0],
      [0, -0.22, 0]
    ],
    0.016
  )
  const lanternBody = group(lanternPivot, 0, -0.36, 0)
  kit.box(lanternBody, '#5d3b21', 0, 0.14, 0, 0.22, 0.05, 0.22, 0.018)
  const lanternCore = new T.Mesh(
    new T.CylinderGeometry(0.085, 0.075, 0.18, 8),
    new T.MeshBasicMaterial({ color: '#ffe588' })
  )
  lanternBody.add(lanternCore)
  kit.box(lanternBody, '#5d3b21', 0, -0.11, 0, 0.2, 0.045, 0.2, 0.015)
  const lanternGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffca59',
      opacity: 0.45,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  lanternGlow.scale.setScalar(1.6)
  lanternBody.add(lanternGlow)

  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.8, 3.6),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.32, color: '#8f5f24', depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -0.92, 0)
  pedestal.add(shadow)

  return {
    pedestal,
    arch,
    update(p: number, t: number, night: number) {
      mat.uniforms.sunrise.value = night
      sprigs.forEach((s, i) => {
        s.rotation.z = 0.05 * Math.sin(t * 1.2 + i)
      })
      // Arch welcomes at Ch0 and glows as the Night Garden trellis in Ch3
      const archShow = Math.max(1 - ease(p, 0.35, 0.88), ease(p, 2.38, 2.86) * (1 - ease(p, 3.32, 3.78)))
      arch.visible = archShow > 0.02
      if (arch.visible) {
        arch.position.y = 0.15 - (1 - archShow) * 3.4
        arch.scale.setScalar(0.5 + 0.5 * archShow)
        lanternPivot.rotation.z = 0.06 * sin(t * 1.4)
        lanternGlow.material.opacity = 0.24 + night * 0.66 + 0.08 * sin(t * 2.5)
        lanternGlow.scale.setScalar(1.25 + night * 1.35)
      }
      shadow.material.opacity = (1 - night * 0.72) * 0.3
    }
  }
}

export function gardenButterflies(stage: T.Group) {
  const flutter = butterflies(stage)
  return (p: number, t: number) => {
    flutter(p, t)
  }
}
