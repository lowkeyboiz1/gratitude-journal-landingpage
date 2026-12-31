import * as T from 'three'
import { cushion } from '../A/cloud'
import { batch } from '../batch'
import { butterflies } from '../butterflies'
import { group, type models } from '../models'
import { GARDEN_TIERS, RIBBON_THEME_MAP, type RibbonTheme } from './constants'

const tau = Math.PI * 2
const ease = T.MathUtils.smoothstep
const clamp = T.MathUtils.clamp

/**
 * Bespoke 6-chapter sky dome & 5-layer parallax meadow ridges exclusively for DHelium.
 * Smoothly blends between:
 *  p=0 Hero:         Honey-mint morning
 *  p=1 Gratitude:    Warm sunlit apricot reacting to mood
 *  p=2 Memories:     Dusty-rose champagne afternoon
 *  p=3 Cloud Garden: Crisp spring azure sky & lush emerald hills (shifts per tier!)
 *  p=4 Prayer Night: Velvet sapphire indigo midnight & twinkling stars
 *  p=5 Keepsake:     Radiant golden-hour dawn tinted softly by ribbon theme
 */
function heliumLandscape(camera: T.PerspectiveCamera) {
  const skyUniforms = {
    uHero: { value: 1 },
    uGrat: { value: 0 },
    uMem: { value: 0 },
    uGarden: { value: 0 },
    uNight: { value: 0 },
    uKeep: { value: 0 },
    uAspect: { value: 1 },
    uCenter: { value: 0.72 },
    uMoodWarmth: { value: 0.25 },
    uTierTop: { value: new T.Color(GARDEN_TIERS[1].skyTopHex) },
    uTierHorizon: { value: new T.Color(GARDEN_TIERS[1].skyHorizonHex) },
    uKeepTint: { value: new T.Color(RIBBON_THEME_MAP.honey.skyTintHex) },
    uTime: { value: 0 }
  }

  const sky = new T.Mesh(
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
        uniform float uHero, uGrat, uMem, uGarden, uNight, uKeep;
        uniform float uAspect, uCenter, uMoodWarmth, uTime;
        uniform vec3 uTierTop, uTierHorizon, uKeepTint;

        void main() {
          vec2 pt = vec2((st.x - uCenter) * uAspect, st.y);

          // 6 art-directed chapter sky gradients
          vec3 top =
            uHero   * vec3(0.57, 0.82, 0.89) +
            uGrat   * mix(vec3(0.50, 0.78, 0.91), vec3(0.68, 0.77, 0.90), uMoodWarmth * 0.45) +
            uMem    * vec3(0.84, 0.72, 0.84) +
            uGarden * uTierTop +
            uNight  * vec3(0.025, 0.052, 0.145) +
            uKeep   * mix(vec3(0.58, 0.81, 0.88), uKeepTint * 0.86, 0.36);

          vec3 horizon =
            uHero   * vec3(1.0, 0.93, 0.78) +
            uGrat   * mix(vec3(1.0, 0.92, 0.76), vec3(1.0, 0.85, 0.68), uMoodWarmth * 0.5) +
            uMem    * vec3(1.0, 0.84, 0.74) +
            uGarden * uTierHorizon +
            uNight  * vec3(0.18, 0.24, 0.48) +
            uKeep   * mix(vec3(1.0, 0.92, 0.76), uKeepTint, 0.45);

          float h = smoothstep(0.14, 1.06, st.y + pt.x * 0.13);
          vec3 base = mix(horizon, top, h);

          // Subtle milky-way twilight glow band exclusively in Night Garden
          float bandDist = abs((st.x - 0.55) * 0.72 + (st.y - 0.58) * 0.92);
          float milky = exp(-bandDist * bandDist * 14.0) * smoothstep(0.12, 0.85, st.y);
          base += uNight * milky * vec3(0.09, 0.14, 0.26);

          // Soft atmospheric sun / dawn bloom orbiting gently behind focal side
          vec2 sunPos = vec2(-0.18 + 0.34 * uMem - 0.16 * uGarden + 0.12 * uKeep, 0.72 - 0.12 * uMem + 0.08 * uGarden);
          float sunD = length(pt - sunPos);
          float dayMask = 1.0 - uNight;
          vec3 sunGlowCol = mix(vec3(1.0, 0.95, 0.78), vec3(1.0, 0.84, 0.64), uMem * 0.7 + uMoodWarmth * 0.3);
          base = mix(base, sunGlowCol, dayMask * 0.64 * exp(-3.6 * sunD));
          base += vec3(0.19, 0.15, 0.09) * dayMask * exp(-10.5 * sunD);
          base = mix(base, vec3(1.0, 0.99, 0.90), dayMask * 0.88 * (1.0 - smoothstep(0.052, 0.072, sunD)));

          // Subtle lower horizon haze to anchor the floating clouds softly
          float lowMist = 1.0 - smoothstep(-0.08, 0.16, st.y);
          vec3 mistColor = mix(vec3(1.0, 0.975, 0.93), vec3(0.045, 0.08, 0.19), uNight);
          base = mix(base, mistColor, lowMist * mix(0.68, 0.75, uNight));

          // Ultra-gentle organic atmospheric dither prevents 8-bit sky banding
          float dither = (fract(sin(dot(gl_FragCoord.xy + uTime * 0.001, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(base + dither, 1.0);
        }
      `
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  camera.add(sky)

  let seedState = 1783
  const random = () => ((seedState = (Math.imul(seedState, 1664525) + 1013904223) >>> 0) / 4294967296)
  const clock = { value: 0 }
  const uNightR = skyUniforms.uNight
  const uMemR = skyUniforms.uMem
  const uGardenR = skyUniforms.uGarden

  const ridges: readonly (readonly [string, string])[] = [
    ['#a1c4c5', '#ffe8be'],
    ['#80baad', '#e6e8b0'],
    ['#63a98d', '#d8e692'],
    ['#368c78', '#b5d86e'],
    ['#206354', '#86bc56']
  ]

  const layers = ridges.map(([shade, lit], i) => {
    const positions: number[] = []
    const colors: number[] = []
    const wind: number[] = []
    const faces: number[] = []
    const dark = new T.Color(shade)
    const light = new T.Color(lit)

    const vertex = (x: number, y: number, z: number, c: T.Color, w = 0) => {
      positions.push(x, y, z)
      colors.push(c.r, c.g, c.b)
      wind.push(w)
      return wind.length - 1
    }

    const peak = (x: number) =>
      -1.08 -
      i * 0.6 +
      Math.sin(x * 0.7 + i * 2.74) * 0.42 +
      Math.sin(x * 1.24 + i * 4) * 0.18 +
      Math.cos(x * 0.31 + i) * 0.3

    for (let j = 0; j <= 176; j++) {
      const x = j * 0.125 - 11
      const y = peak(x)
      const base = vertex(x, y, 0, light.clone().lerp(dark, 0.16 + 0.16 * Math.cos(x * 1.66)))
      vertex(x, y - 1.7, 0.02, dark)
      vertex(x, -10, 0.02, dark)
      if (j) {
        faces.push(
          base - 3,
          base - 2,
          base,
          base,
          base - 2,
          base + 1,
          base - 2,
          base - 1,
          base + 1,
          base + 1,
          base - 1,
          base + 2
        )
      }
    }

    const leaf = (x: number, y: number, z: number, a: number, w: number, h: number, color: T.Color, bend: number) => {
      const u = Math.cos(a)
      const v = Math.sin(a)
      const k = vertex(x - u * w, y - v * w, z, color, bend)
      vertex(x - v * h, y + u * h, z, color.clone().multiplyScalar(1.13), bend + h)
      vertex(x + u * w, y + v * w, z, color, bend)
      vertex(x + v * h * 0.55, y - u * h * 0.55, z, color.clone().multiplyScalar(0.81), bend)
      faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }

    if (i === 1 || i === 2) {
      for (let j = 0; j < 32; j++) {
        const x = random() * 17 - 8.5
        const y = peak(x) - 0.027
        const h = 0.12 + random() ** 2 * 0.62
        const c = dark.clone().multiplyScalar(0.62 + random() * 0.28)
        const trunk = vertex(x - 0.012, y - 0.042, 0.04, c)
        vertex(x + 0.012, y - 0.042, 0.04, c)
        vertex(x, y + h * 0.55, 0.04, c)
        faces.push(trunk, trunk + 1, trunk + 2)
        for (let m = 0; m < 8; m++) {
          const a = m / 8
          const b = (m + 1) / 8
          const a1 = 0.132 * h * Math.sin(Math.PI * a) ** 0.56
          const b1 = 0.132 * h * Math.sin(Math.PI * b) ** 0.56
          const k = vertex(x - a1, y + a * h, 0.035, c)
          vertex(x + a1, y + a * h, 0.035, c.clone().lerp(light, 0.34))
          vertex(x - b1, y + b * h, 0.035, c)
          vertex(x + b1, y + b * h, 0.035, c.clone().lerp(light, 0.34))
          faces.push(k, k + 1, k + 2, k + 1, k + 2, k + 3)
        }
      }
    }

    if (i >= 2) {
      const white = new T.Color('#fff9dd')
      const gold = new T.Color('#ffaf35')
      const peach = new T.Color('#ff9c79')
      for (let j = 0; j < 420; j++) {
        const x = random() * 14 - 7
        const y = peak(x) - random() ** 2 * 1.38
        const z = 0.06 + (1 - random()) * 0.09
        const h = (0.034 + random() ** 3 * 0.16) * (i - 1) * 0.65
        const grass = dark.clone().lerp(light, random())
        leaf(x, y, z, random() - 0.5, h * 0.18, h, grass, 0)
        if (j % 3) continue
        const r = h * 0.34
        if (i === 4 && r > 0.041) {
          const dye = j % 5 ? white : peach
          for (let n = 0; n < 7; n++) {
            const a = (tau * n) / 7
            leaf(x - Math.sin(a) * r * 0.54, y + h + Math.cos(a) * r * 0.54, z + 0.09, a, r * 0.28, r * 0.65, dye, h)
          }
          leaf(x, y + h, z + 0.095, 0, r * 0.38, r * 0.44, gold, h)
        } else {
          leaf(x, y + h, z + 0.09, 0, r, r, j % 2 ? white : gold, h)
        }
      }
    }

    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geom.setAttribute('wind', new T.Float32BufferAttribute(wind, 1))
    geom.setIndex(faces)

    const material = new T.ShaderMaterial({
      uniforms: { clock, uNight: uNightR, uMem: uMemR, uGarden: uGardenR, depth: { value: i / 4 } },
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      vertexColors: true,
      vertexShader: `
        uniform float clock, uNight, uMem, uGarden, depth;
        attribute float wind;
        varying vec3 tint;
        void main() {
          vec3 p = position;
          p.x += wind * 0.17 * sin(clock * 1.4 + position.x * 2.3 + position.y);
          vec3 c = color;
          c = mix(c, vec3(0.99, 0.72, 0.62), uMem * (0.48 - 0.18 * depth));
          c = mix(c, c * vec3(0.94, 1.08, 0.96) + vec3(0.03, 0.07, 0.04), uGarden * (0.55 - 0.15 * depth));
          vec3 blue = mix(vec3(0.08, 0.105, 0.26), vec3(0.008, 0.036, 0.085), depth);
          tint = mix(c, blue + color * vec3(0.015, 0.03, 0.095), uNight);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 tint;
        void main() {
          gl_FragColor = vec4(tint, 1.0);
          #include <colorspace_fragment>
        }
      `
    })
    const ridge = new T.Mesh(geom, material)
    ridge.renderOrder = -30 + i
    camera.add(ridge)
    return ridge
  })

  const tierTopTarget = new T.Color(GARDEN_TIERS[1].skyTopHex)
  const tierHorTarget = new T.Color(GARDEN_TIERS[1].skyHorizonHex)
  const keepTintTarget = new T.Color(RIBBON_THEME_MAP.honey.skyTintHex)

  return (
    p: number,
    t: number,
    lookX: number,
    center: number,
    aspect: number,
    moodNorm: number,
    tierIdx: number,
    ribbonTheme: RibbonTheme,
    dt: number,
    still: boolean
  ) => {
    // Smooth normalized chapter weights that always sum to ~1 across p=0..5
    const wHero = 1 - ease(p, 0.18, 0.88)
    const wGrat = ease(p, 0.18, 0.88) * (1 - ease(p, 1.18, 1.88))
    const wMem = ease(p, 1.18, 1.88) * (1 - ease(p, 2.16, 2.84))
    const wGarden = ease(p, 2.16, 2.84) * (1 - ease(p, 3.1, 3.74))
    const wNight = ease(p, 3.1, 3.74) * (1 - ease(p, 4.18, 4.86))
    const wKeep = ease(p, 4.18, 4.86)
    const sum = Math.max(0.0001, wHero + wGrat + wMem + wGarden + wNight + wKeep)

    skyUniforms.uHero.value = wHero / sum
    skyUniforms.uGrat.value = wGrat / sum
    skyUniforms.uMem.value = wMem / sum
    skyUniforms.uGarden.value = wGarden / sum
    skyUniforms.uNight.value = wNight / sum
    skyUniforms.uKeep.value = wKeep / sum
    skyUniforms.uCenter.value = center
    skyUniforms.uAspect.value = aspect
    skyUniforms.uMoodWarmth.value = moodNorm
    skyUniforms.uTime.value = t

    const activeTier = GARDEN_TIERS[clamp(tierIdx, 0, GARDEN_TIERS.length - 1)]
    tierTopTarget.set(activeTier.skyTopHex)
    tierHorTarget.set(activeTier.skyHorizonHex)
    keepTintTarget.set(RIBBON_THEME_MAP[ribbonTheme].skyTintHex)
    const mixStep = still ? 1 : clamp(dt * 4.2, 0, 1)
    skyUniforms.uTierTop.value.lerp(tierTopTarget, mixStep)
    skyUniforms.uTierHorizon.value.lerp(tierHorTarget, mixStep)
    skyUniforms.uKeepTint.value.lerp(keepTintTarget, mixStep)

    clock.value = t
    const climb =
      ease(p, 0.04, 0.92) * (1 - ease(p, 1.5, 2.4)) * 0.85 +
      wGarden * 0.45 +
      wNight * 0.35

    layers.forEach((layer, i) => {
      const scale = ((35 - i * 3) * Math.tan((35 * Math.PI) / 360)) / 4
      layer.scale.setScalar(scale)
      layer.position.set(
        scale * (lookX * 0.28 - p * 0.46) * (i + 1) * 0.32,
        scale * (-climb * (1.75 + i * 0.48) - (wNight / sum) * 0.5),
        -35 + i * 3
      )
    })

    return {
      nightMix: wNight / sum,
      gardenMix: wGarden / sum,
      memMix: wMem / sum,
      keepMix: wKeep / sum
    }
  }
}

export function gardenAtmosphere(scene: T.Scene, camera: T.PerspectiveCamera, glow: T.Texture) {
  const drawLandscape = heliumLandscape(camera)

  // Soft volumetric god-rays / moonlight shafts angled gently across the focal side
  const rayUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uGarden: { value: 0 },
    uCenter: { value: 0.72 }
  }
  const rays = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: rayUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.996, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime, uNight, uGarden, uCenter;
        void main() {
          vec2 p = vec2(vUv.x - uCenter, vUv.y - 1.05);
          float diag = p.x * 0.88 - p.y * 0.42;
          float beam1 = exp(-pow((diag + 0.08 + sin(uTime * 0.24) * 0.028) * 6.2, 2.0));
          float beam2 = exp(-pow((diag - 0.16 + cos(uTime * 0.2) * 0.036) * 8.0, 2.0));
          float beam3 = exp(-pow((diag + 0.34 + sin(uTime * 0.17 + 1.4) * 0.028) * 9.2, 2.0));
          float verticalFade = smoothstep(-0.15, 0.95, vUv.y);
          float strength = (beam1 * 0.56 + beam2 * 0.34 + beam3 * 0.26) * verticalFade;
          vec3 dayColor = mix(vec3(1.0, 0.92, 0.70), vec3(0.92, 0.98, 1.0), uGarden * 0.45);
          vec3 nightColor = vec3(0.46, 0.65, 0.98);
          vec3 col = mix(dayColor, nightColor, uNight);
          float alpha = strength * mix(0.15, 0.095, uNight);
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
  )
  rays.frustumCulled = false
  rays.renderOrder = -15
  camera.add(rays)

  // Translucent reading veil softly diffuses the background sky & clouds strictly behind copy
  const veilUniforms = {
    center: { value: 0.72 },
    night: { value: 0 },
    garden: { value: 0 },
    mobile: { value: 0 }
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
        void main() {
          st = uv;
          gl_Position = vec4(position.xy, 0.994, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 st;
        uniform float center, night, garden, mobile;
        void main() {
          float side = smoothstep(0.05, 0.44, abs(st.x - center));
          float mask = mix(side, 0.14, mobile);
          vec3 dayTint = mix(vec3(1.0, 0.982, 0.948), vec3(0.955, 0.985, 1.0), garden * 0.52);
          vec3 nightTint = vec3(0.024, 0.055, 0.13);
          vec3 tint = mix(dayTint, nightTint, night);
          float strength = mix(0.84, 0.62, night);
          gl_FragColor = vec4(tint, mask * strength);
        }
      `
    })
  )
  veil.frustumCulled = false
  veil.renderOrder = -10
  camera.add(veil)

  // Twinkling 3D starfield illuminating the Night Garden sky
  const starCount = 260
  const seed = (n: number) => T.MathUtils.seededRandom(910 + n)
  const starPos = new Float32Array(starCount * 3)
  const starSize = new Float32Array(starCount)
  const starPhase = new Float32Array(starCount)
  for (let i = 0; i < starCount; i++) {
    const theta = (seed(i * 4) - 0.5) * Math.PI * 1.2
    const phi = 0.05 + seed(i * 4 + 1) * 0.74
    const r = 15 + seed(i * 4 + 2) * 14
    starPos[i * 3] = Math.sin(theta) * Math.cos(phi) * r
    starPos[i * 3 + 1] = Math.sin(phi) * r * 0.8 + 0.5
    starPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r
    starSize[i] = 9 + seed(i * 4 + 3) * 19
    starPhase[i] = seed(i * 5 + 1) * tau
  }
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3))
  starGeo.setAttribute('aSize', new T.BufferAttribute(starSize, 1))
  starGeo.setAttribute('aPhase', new T.BufferAttribute(starPhase, 1))
  const starUniforms = { uTime: { value: 0 }, uNight: { value: 0 }, uMap: { value: glow } }
  const starField = new T.Points(
    starGeo,
    new T.ShaderMaterial({
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        attribute float aSize, aPhase;
        varying float vTwinkle;
        uniform float uTime;
        void main() {
          vTwinkle = 0.52 + 0.48 * sin(uTime * 1.85 + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * vTwinkle * (18.0 / max(4.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uNight;
        varying float vTwinkle;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          vec3 col = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.91, 0.64), vTwinkle);
          gl_FragColor = vec4(col, tex.a * uNight * (0.34 + 0.66 * vTwinkle));
        }
      `
    })
  )
  scene.add(starField)

  // Graceful diagonal shooting star streak in Night Garden
  const shootGeo = new T.PlaneGeometry(3.6, 0.055)
  const shootMat = new T.MeshBasicMaterial({
    color: '#ffebb0',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const shootingStar = new T.Mesh(shootGeo, shootMat)
  shootingStar.rotation.z = -0.35
  scene.add(shootingStar)

  // Background volumetric 3D cloud banks placed cleanly to frame the sky WITHOUT crowding headlines
  const cloudBanks: { mesh: T.Group; baseX: number; baseY: number; baseZ: number; speed: number }[] = []
  const bankMat = new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.96, metalness: 0 })
  const bankSpecs: readonly [number, number, number, number][] = [
    [-7.4, -2.5, -9.2, 1.35],
    [6.6, -2.0, -10.2, 1.55],
    [-6.2, 2.8, -11.4, 1.15],
    [6.9, 3.1, -12.0, 1.32],
    [0.8, -4.0, -8.4, 1.48]
  ]
  const puffGeo = new T.SphereGeometry(1, 14, 10)
  for (let i = 0; i < bankSpecs.length; i++) {
    const [bx, by, bz, scale] = bankSpecs[i]
    const bank = group(scene, bx, by, bz)
    const lobes: readonly [number, number, number, number][] = [
      [-1.05, -0.08, 0, 0.78],
      [-0.35, 0.25, 0.1, 0.95],
      [0.48, 0.16, -0.08, 0.88],
      [1.15, -0.1, 0.05, 0.68]
    ]
    for (const [lx, ly, lz, r] of lobes) {
      const m = new T.Mesh(puffGeo, bankMat)
      m.position.set(lx, ly, lz)
      m.scale.set(r * 1.18, r * 0.72, r * 0.82)
      bank.add(m)
    }
    bank.scale.setScalar(scale)
    cloudBanks.push({ mesh: bank, baseX: bx, baseY: by, baseZ: bz, speed: 0.14 + (i % 3) * 0.05 })
  }

  // Silky translucent foreground transition cloud wisps that sweep gently across during chapter transitions
  const transitionWisps = Array.from({ length: 4 }, (_, i) => {
    const sprMat = new T.SpriteMaterial({
      map: glow,
      color: '#fffbf2',
      opacity: 0,
      transparent: true,
      depthWrite: false
    })
    const spr = new T.Sprite(sprMat)
    spr.renderOrder = 20
    scene.add(spr)
    return { spr, mat: sprMat, dir: i % 2 === 0 ? 1 : -1, yOff: [-0.85, -0.35, 0.25, 0.78][i] }
  })

  // Delicate golden stardust spline ribbon guiding the eye across the sanctuary
  const ribbonCurve = new T.CatmullRomCurve3([
    new T.Vector3(-4.4, -0.5, -2.5),
    new T.Vector3(-2.5, 1.5, -1.7),
    new T.Vector3(0.0, 2.2, -3.0),
    new T.Vector3(2.9, 0.85, -1.8),
    new T.Vector3(4.3, -1.1, -2.7)
  ])
  const ribbonGeo = new T.TubeGeometry(ribbonCurve, 90, 0.012, 6, false)
  const ribbonMat = new T.MeshBasicMaterial({
    color: '#ffcf6b',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const stardustRibbon = new T.Mesh(ribbonGeo, ribbonMat)
  scene.add(stardustRibbon)

  // Midground drifting golden pollen motes & Night Garden fireflies
  const moteCount = 96
  const motePos = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (seed(i * 3 + 20) - 0.5) * 14
    motePos[i * 3 + 1] = (seed(i * 3 + 21) - 0.5) * 8.2
    motePos[i * 3 + 2] = (seed(i * 3 + 22) - 0.5) * 5.6 - 0.8
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
  const moteMat = new T.PointsMaterial({
    color: '#ffcf64',
    size: 0.19,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.36
  })
  const motes = new T.Points(moteGeo, moteMat)
  scene.add(motes)

  // Soft foreground bokeh dust drifting gently past the lens
  const bokehCount = 14
  const bokehPos = new Float32Array(bokehCount * 3)
  for (let i = 0; i < bokehCount; i++) {
    bokehPos[i * 3] = (seed(i * 6 + 60) - 0.5) * 9.5
    bokehPos[i * 3 + 1] = (seed(i * 6 + 61) - 0.5) * 5.2
    bokehPos[i * 3 + 2] = 2.2 + seed(i * 6 + 62) * 2.0
  }
  const bokehGeo = new T.BufferGeometry()
  bokehGeo.setAttribute('position', new T.BufferAttribute(bokehPos, 3))
  const bokehMat = new T.PointsMaterial({
    color: '#ffe8a8',
    size: 0.58,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.14
  })
  const bokeh = new T.Points(bokehGeo, bokehMat)
  scene.add(bokeh)

  const dayCloudColor = new T.Color('#fff9ee')
  const memCloudColor = new T.Color('#ffe0d2')
  const gardenCloudColor = new T.Color('#f7fcff')
  const nightCloudColor = new T.Color('#132648')
  const wispDayColor = new T.Color('#fffaf0')
  const wispNightColor = new T.Color('#1d345e')

  return (
    p: number,
    t: number,
    lookX: number,
    center: number,
    aspect: number,
    mood: number,
    tierIdx: number,
    ribbonTheme: RibbonTheme,
    isMobile: boolean,
    dt: number,
    still: boolean
  ) => {
    const moodNorm = mood / 4
    const { nightMix, gardenMix, memMix } = drawLandscape(
      p,
      t,
      lookX,
      center,
      aspect,
      moodNorm,
      tierIdx,
      ribbonTheme,
      dt,
      still
    )

    rayUniforms.uTime.value = t
    rayUniforms.uNight.value = nightMix
    rayUniforms.uGarden.value = gardenMix
    rayUniforms.uCenter.value = center
    veilUniforms.center.value = center
    veilUniforms.night.value = nightMix
    veilUniforms.garden.value = gardenMix
    veilUniforms.mobile.value = isMobile ? 1 : 0

    starUniforms.uTime.value = t
    starUniforms.uNight.value = nightMix

    // Subtle shooting star cycling diagonally across upper sky during Night Garden
    const cycle = (t * 0.17) % 1
    if (nightMix > 0.28 && cycle < 0.14) {
      const u = cycle / 0.14
      shootingStar.visible = true
      shootingStar.position.set(4.8 - u * 8.8, 4.3 - u * 3.1, -9.8)
      shootMat.opacity = nightMix * Math.sin(u * Math.PI) * 0.78
    } else {
      shootingStar.visible = false
    }

    bankMat.color
      .copy(dayCloudColor)
      .lerp(memCloudColor, memMix)
      .lerp(gardenCloudColor, gardenMix)
      .lerp(nightCloudColor, nightMix)

    cloudBanks.forEach(({ mesh, baseX, baseY, baseZ, speed }, i) => {
      mesh.position.set(
        baseX + Math.sin(t * speed + i * 1.4) * 0.42 - (p - 2.5) * 0.26 * (i % 2 ? 1 : -1),
        baseY + Math.cos(t * speed * 0.65 + i) * 0.16,
        baseZ
      )
    })

    // Cinematic silky mist wisps peak specifically at the major scene swaps (p≈2.5, p≈3.5, p≈4.5)
    const frac = p - Math.floor(p)
    const bridgePulse = Math.sin(frac * Math.PI)
    const majorSwap =
      ease(p, 2.05, 2.5) * (1 - ease(p, 2.5, 2.95)) +
      ease(p, 3.05, 3.5) * (1 - ease(p, 3.5, 3.95)) +
      ease(p, 4.05, 4.5) * (1 - ease(p, 4.5, 4.95))
    const wispStrength = clamp(majorSwap * 0.95 + bridgePulse * 0.18, 0, 1)

    transitionWisps.forEach(({ spr, mat, dir, yOff }, i) => {
      spr.visible = wispStrength > 0.02
      if (!spr.visible) return
      mat.color.copy(wispDayColor).lerp(wispNightColor, nightMix * 0.85)
      mat.opacity = wispStrength * (0.28 + (i % 2) * 0.1)
      const slide = (frac - 0.5) * 2.8 * dir
      spr.position.set(slide + dir * (i < 2 ? -1.4 : 1.5), yOff + Math.sin(t * 0.3 + i) * 0.12, 1.8 - i * 0.25)
      spr.scale.set(5.4 + i * 0.8, 2.4 + i * 0.2, 1)
    })

    stardustRibbon.rotation.y = Math.sin(t * 0.14 + p * 0.55) * 0.16
    stardustRibbon.position.y = Math.sin(t * 0.25) * 0.14
    ribbonMat.opacity = 0.18 + nightMix * 0.34 - gardenMix * 0.06
    ribbonMat.color.set(nightMix > 0.45 ? '#ffe399' : gardenMix > 0.4 ? '#d9f2ff' : '#f7ba40')

    motes.rotation.y = t * 0.022 + p * 0.14
    motes.position.y = Math.sin(t * 0.45) * 0.12
    moteMat.opacity = 0.26 + nightMix * 0.62
    moteMat.size = 0.17 + nightMix * 0.15
    moteMat.color.set(nightMix > 0.45 ? '#ffe79f' : gardenMix > 0.45 ? '#fff7d4' : '#f7ba42')

    bokeh.position.x = lookX * 0.5 + Math.sin(t * 0.18) * 0.32
    bokeh.position.y = Math.cos(t * 0.22) * 0.16
    bokehMat.opacity = 0.1 + nightMix * 0.14
  }
}

export function cloudPedestal(parent: T.Group, kit: ReturnType<typeof models>, glow: T.Texture) {
  const pedestal = group(parent, 0, -1.46, -0.05)
  const { ball, daisy, cord } = kit

  // Continuous sculpted MarchingCubes cloud terrace transitioning from sunlit cream to sapphire indigo
  const mist = cushion()
  mist.scale.setScalar(0.96)
  const mat = mist.material as T.ShaderMaterial
  mat.fragmentShader = `
    varying vec3 N, P, V;
    uniform float sunrise;
    void main() {
      vec3 n = normalize(N);
      float edge = pow(1.0 - max(0.0, dot(normalize(V), n)), 2.25);
      float a = 0.62 * dot(n, normalize(vec3(-0.34, 0.84, 0.46))) + 0.36 + P.y * 0.28;
      vec3 dayShade = vec3(0.84, 0.77, 0.69);
      vec3 dayLit = vec3(1.0, 0.99, 0.96);
      vec3 nightShade = vec3(0.10, 0.16, 0.33);
      vec3 nightLit = vec3(0.45, 0.56, 0.85);
      vec3 base = mix(dayShade, nightShade, sunrise);
      vec3 top = mix(dayLit, nightLit, sunrise);
      vec3 color = mix(base, top, smoothstep(-0.28, 0.84, a));
      color = mix(color, mix(vec3(1.0, 0.95, 0.82), vec3(0.96, 0.84, 0.66), sunrise), smoothstep(0.56, 1.08, a) * 0.72);
      color += edge * mix(vec3(0.16, 0.12, 0.06), vec3(0.24, 0.19, 0.11), sunrise);
      gl_FragColor = vec4(color, 1.0);
    }
  `
  mat.needsUpdate = true
  pedestal.add(mist)

  // Soft glowing moonlight mirror pool ring on the cloud terrace during Night Garden
  const mirrorPool = new T.Mesh(
    new T.CircleGeometry(1.75, 48),
    new T.MeshBasicMaterial({
      color: '#ffd985',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: glow
    })
  )
  mirrorPool.rotation.x = -Math.PI / 2
  mirrorPool.position.set(0.45, 0.57, -0.05)
  pedestal.add(mirrorPool)

  // Daytime daisy clusters framed cleanly along outer cloud rim (clear of basket & lamb feet!)
  const daySprigs: T.Group[] = []
  const spots: readonly [number, number, number, number, number][] = [
    [-2.24, 0.24, 0.62, 0.16, -0.34],
    [-1.88, 0.72, 0.48, 0.14, -0.22],
    [2.32, -0.38, 0.62, 0.15, 0.3],
    [-1.48, -0.68, 0.7, 0.16, -0.25],
    [0.86, 0.94, 0.36, 0.12, 0.14],
    [-0.24, 0.92, 0.38, 0.12, -0.08]
  ]
  for (const [x, z, h, size, lean] of spots) {
    const dir = Math.sign(x) || 1
    const stem = group(pedestal, x, -0.12, z)
    cord(
      stem,
      '#84a36d',
      [
        [0, 0, 0],
        [dir * 0.06, h * 0.54, 0.03],
        [dir * 0.14, h, 0.05]
      ],
      0.014
    )
    ball(stem, '#6d945c', dir * 0.02, h * 0.42, 0.03, 0.1, 0.042, 0.048).rotation.z = dir * 0.58
    batch(stem)
    const bloom = daisy(stem, dir * 0.14, h, 0.05, size)
    bloom.rotation.set(-0.32, -dir * 0.28, lean)
    daySprigs.push(stem)
  }

  // Luminous Night Garden cosmos daisy ring blooming around the perimeter (clear of lamb's hooves!)
  const nightBlooms = group(pedestal)
  const cosmosSpecs: readonly [number, number, number, number][] = [
    [-2.38, 0.44, 1.02, 0.22],
    [-1.98, 0.78, 0.78, 0.18],
    [2.52, -0.18, 0.94, 0.2],
    [2.24, -0.66, 0.88, 0.19],
    [-1.68, -0.64, 0.98, 0.19],
    [0.14, -0.92, 0.84, 0.18]
  ]
  const cosmosNodes: { stem: T.Group; aura: T.Sprite }[] = cosmosSpecs.map(([x, z, h, size]) => {
    const dir = Math.sign(x) || 1
    const stem = group(nightBlooms, x, -0.22, z)
    cord(
      stem,
      '#587f6e',
      [
        [0, 0, 0],
        [dir * 0.08, h * 0.56, 0.02],
        [dir * 0.18, h, 0.04]
      ],
      0.014
    )
    batch(stem)
    const flower = daisy(stem, dir * 0.18, h, 0.04, size)
    flower.rotation.set(-0.28, -dir * 0.3, dir * 0.25)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd985',
        opacity: 0.45,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.position.set(dir * 0.18, h, 0.06)
    aura.scale.setScalar(size * 4.8)
    stem.add(aura)
    return { stem, aura }
  })

  // Ground shadow under pedestal
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6.4, 3.9),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.28, color: '#8f5f24', depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -0.92, 0)
  pedestal.add(shadow)

  const basketShadow = new T.Mesh(
    new T.PlaneGeometry(2.4, 1.6),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.26, color: '#6b4218', depthWrite: false })
  )
  basketShadow.rotation.x = -Math.PI / 2
  basketShadow.position.set(-0.46, 0.56, 0.02)
  pedestal.add(basketShadow)

  const lambShadow = new T.Mesh(
    new T.PlaneGeometry(1.5, 1.1),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.24, color: '#6b4218', depthWrite: false })
  )
  lambShadow.rotation.x = -Math.PI / 2
  lambShadow.position.set(1.76, 0.56, 0.45)
  pedestal.add(lambShadow)

  return {
    pedestal,
    update(t: number, night: number, gardenHide: number, basketX: number, basketZ: number, lambX: number, lambZ: number) {
      const keep = 1 - gardenHide
      pedestal.visible = keep > 0.02
      if (!pedestal.visible) return
      pedestal.position.y = -1.46 - gardenHide * 1.35
      pedestal.scale.setScalar(0.75 + 0.25 * keep)

      mat.uniforms.sunrise.value = night
      daySprigs.forEach((s, i) => {
        s.rotation.z = 0.042 * Math.sin(t * 1.2 + i)
      })
      nightBlooms.visible = night > 0.02
      if (nightBlooms.visible) {
        cosmosNodes.forEach(({ stem, aura }, i) => {
          stem.scale.setScalar(0.35 + 0.65 * night)
          stem.rotation.z = 0.055 * Math.sin(t * 1.35 + i * 1.3)
          aura.material.opacity = night * (0.4 + 0.16 * Math.sin(t * 2.1 + i))
        })
      }
      mirrorPool.visible = night > 0.05
      mirrorPool.position.set(basketX - pedestal.position.x, 0.58, basketZ - pedestal.position.z)
      mirrorPool.material.opacity = night * (0.28 + 0.08 * Math.sin(t * 1.6))

      shadow.material.opacity = (1 - night * 0.72) * 0.26 * keep
      basketShadow.position.set(basketX - pedestal.position.x, 0.56, basketZ - pedestal.position.z)
      basketShadow.material.opacity = (1 - night * 0.55) * 0.24 * keep
      lambShadow.position.set(lambX - pedestal.position.x, 0.56, lambZ - pedestal.position.z)
      lambShadow.material.opacity = (1 - night * 0.55) * 0.22 * keep
    }
  }
}

export function gardenButterflies(stage: T.Group) {
  const flutter = butterflies(stage)
  return (p: number, t: number, night: number, gardenHide: number) => {
    const phase = p < 2.5 ? ease(p, 0, 0.65) * 0.92 : ease(p, 4.2, 5.0)
    flutter(phase * (1 - night * 0.85) * (1 - gardenHide * 0.65), t)
  }
}
