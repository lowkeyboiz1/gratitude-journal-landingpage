import * as T from 'three'
import { cushion } from '../A/cloud'
import { batch } from '../batch'
import { butterflies } from '../butterflies'
import { group, type models } from '../models'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const ease = T.MathUtils.smoothstep

/**
 * Living WebGL2 Sanctuary Atmosphere:
 * - Painterly sky + layered sunlit clouds responding to BOTH scroll story & 5 live Mood Weathers
 * - Volumetric diagonal sunbeam shafts (warming in sunrise, silver-gold in Night Prayer)
 * - Floating chamomile petals (Vui vẻ / Bình an), gentle rain streaks (Buồn), midnight starfield & fireflies
 */
export function createSanctuarySky(scene: T.Scene, noise: T.DataTexture, glow: T.Texture) {
  const uniforms = {
    mist: { value: noise },
    time: { value: 0 },
    story: { value: 0 },
    aspect: { value: 1 },
    focus: { value: 0.72 },
    night: { value: 0 },
    dusk: { value: 0 },
    rain: { value: 0 },
    moodTint: { value: new T.Color('#ffe4a0') },
    dpr: { value: 1 }
  }

  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `
        varying vec2 st;
        void main() {
          st = uv;
          gl_Position = vec4(position.xy, 0.999, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 st;
        uniform sampler2D mist;
        uniform float time, story, aspect, focus, night, dusk, rain;
        uniform vec3 moodTint;

        float sampleNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return texture2D(mist, (i + u + 0.5) / 128.0).r;
        }

        float fbm(vec2 p) {
          mat2 r = mat2(1.62, -1.28, 1.28, 1.62);
          float v = sampleNoise(p) * 0.54;
          p = r * p + 6.4;
          v += sampleNoise(p) * 0.27;
          p = r * p + 13.7;
          v += sampleNoise(p) * 0.13;
          p = r * p + 4.1;
          return v + sampleNoise(p) * 0.06;
        }

        void main() {
          vec2 q = vec2((st.x - focus) * aspect, st.y - 0.52);
          float halo = exp(-dot(q, q) * 3.1);
          float innerSun = exp(-dot(q, q) * 10.5);

          float afternoon = smoothstep(1.3, 2.25, story) * (1.0 - smoothstep(2.4, 3.0, story));
          float sunrise = smoothstep(3.3, 4.0, story);

          // Base cream-morning sky inspired by clouds.webp & paper-ink.webp
          vec3 dayTop = mix(vec3(0.915, 0.955, 0.978), vec3(0.992, 0.938, 0.858), afternoon * 0.7 + sunrise * 0.5);
          vec3 dayMid = mix(vec3(1.0, 0.98, 0.938), vec3(1.0, 0.95, 0.88), afternoon * 0.65);
          vec3 dayBot = vec3(1.0, 0.982, 0.946);

          // Mood weather overrides in daylight: Dusk (Mệt mỏi) & Gentle Rain Mist (Buồn)
          dayTop = mix(dayTop, vec3(0.79, 0.74, 0.88), dusk * 0.72);
          dayMid = mix(dayMid, vec3(0.98, 0.85, 0.78), dusk * 0.65);
          dayTop = mix(dayTop, vec3(0.76, 0.84, 0.91), rain * 0.75);
          dayMid = mix(dayMid, vec3(0.90, 0.93, 0.95), rain * 0.62);

          vec3 daySky = mix(dayMid, dayTop, smoothstep(0.32, 0.96, st.y));
          daySky = mix(daySky, dayBot, 1.0 - smoothstep(0.0, 0.34, st.y));
          daySky = mix(daySky, moodTint, halo * (0.48 - 0.14 * rain));
          daySky += vec3(0.09, 0.062, 0.018) * innerSun * (1.0 - rain * 0.55);

          // Painterly sunlit volumetric clouds drifting across horizon
          vec2 cloudUv = vec2(st.x * aspect * 2.15 + story * 0.42 + time * 0.01, st.y * 2.85 - story * 0.14);
          float c1 = fbm(cloudUv);
          float c2 = fbm(cloudUv * 1.6 + vec2(3.1 - time * 0.012, 1.7));
          float bankMask = (1.0 - smoothstep(0.12, 0.58, st.y - (c1 - 0.5) * 0.25));
          vec3 cloudLit = mix(vec3(1.0, 0.996, 0.985), vec3(1.0, 0.945, 0.83), halo * 0.55 + sunrise * 0.35);
          cloudLit = mix(cloudLit, vec3(1.0, 0.90, 0.84), dusk * 0.55);
          cloudLit = mix(cloudLit, vec3(0.92, 0.95, 0.98), rain * 0.5);
          vec3 cloudShade = mix(vec3(0.935, 0.892, 0.825), vec3(0.84, 0.78, 0.85), dusk * 0.6);
          cloudShade = mix(cloudShade, vec3(0.77, 0.83, 0.89), rain * 0.65);
          vec3 cloudColor = mix(cloudShade, cloudLit, smoothstep(0.28, 0.74, c2 + st.y * 0.45));
          daySky = mix(daySky, cloudColor, bankMask * 0.76);

          float wisp = smoothstep(0.55, 0.82, c1) * smoothstep(0.42, 0.92, st.y) * (0.28 + 0.52 * halo);
          daySky = mix(daySky, cloudLit, wisp * 0.55);

          // Midnight Botanical Prayer Sky (exact palette of screen-prayer.webp & night.webp)
          vec3 nightTop = vec3(0.036, 0.072, 0.152);
          vec3 nightMid = vec3(0.068, 0.132, 0.258);
          vec3 nightGlow = vec3(0.16, 0.24, 0.40);
          vec3 nightSky = mix(nightMid, nightTop, smoothstep(0.16, 0.92, st.y));
          nightSky = mix(nightSky, nightGlow, halo * (0.64 + 0.3 * c1));
          nightSky += vec3(0.19, 0.135, 0.05) * innerSun;
          float nightMist = (1.0 - smoothstep(0.0, 0.35, st.y - (c1 - 0.5) * 0.17));
          nightSky = mix(nightSky, vec3(0.08, 0.15, 0.26), nightMist * 0.68);

          vec3 base = mix(daySky, nightSky, night);

          // Soft directional reading veil opposite the 3D hero center so copy stays effortless to read
          float copySide = smoothstep(0.1, 0.56, abs(st.x - focus));
          vec3 veilTone = mix(vec3(1.0, 0.982, 0.948), vec3(0.043, 0.084, 0.168), night);
          base = mix(base, veilTone, copySide * mix(0.7, 0.54, night));

          // Micro grain to prevent banding
          base += (texture2D(mist, gl_FragCoord.xy / 128.0).r - 0.5) * 0.011;

          gl_FragColor = vec4(base, 1.0);
        }
      `
    })
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  scene.add(backdrop)

  // Volumetric diagonal sunbeam / moonbeam shafts piercing onto the 3D stage
  const beamUniforms = {
    time: { value: 0 },
    intensity: { value: 0.28 },
    tint: { value: new T.Color('#ffe5a3') }
  }
  const beamMat = new T.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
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
      uniform float time, intensity;
      uniform vec3 tint;
      void main() {
        float edge = sin(vUv.x * 3.14159);
        float vertical = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
        float shimmer = 0.72 + 0.28 * sin(vUv.x * 9.0 + time * 0.7);
        float alpha = pow(edge, 2.2) * vertical * shimmer * intensity;
        gl_FragColor = vec4(tint, alpha);
      }
    `
  })
  const beamGroup = group(scene, 0, 1.4, -2.4)
  const beams = [-1.45, 0.15, 1.55].map((x, idx) => {
    const shaft = new T.Mesh(new T.PlaneGeometry(1.75 + idx * 0.22, 8.6), beamMat)
    shaft.position.set(x, 0, -idx * 0.35)
    shaft.rotation.z = -0.34 + idx * 0.04
    beamGroup.add(shaft)
    return shaft
  })

  // Twinkling midnight star canopy (Chapter 3)
  let seed = 41893
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const starPositions: number[] = []
  for (let i = 0; i < 480; i++) starPositions.push(rnd(), rnd(), rnd())
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.Float32BufferAttribute(starPositions, 3))

  const starField = new T.Points(
    starGeo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        uniform float time, story, night, dpr;
        varying float alpha, warm;
        void main() {
          vec2 pt = fract(position.xy + vec2(-0.025 * story, 0.03 * story + time * 0.001));
          warm = step(0.64, position.z);
          float twinkle = 0.45 + 0.55 * sin(position.x * 412.0 + time * (1.2 + position.z * 1.4));
          alpha = night * twinkle * smoothstep(0.14, 0.42, pt.y) * (0.35 + 0.65 * position.z);
          gl_Position = vec4(pt * 2.0 - 1.0, 0.998, 1.0);
          gl_PointSize = (1.6 + position.z * 2.9 + warm * 2.2) * dpr;
        }
      `,
      fragmentShader: `
        varying float alpha, warm;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          float g = exp(-d * 7.5) + warm * 0.25 * exp(-d * 4.5);
          vec3 col = mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.85, 0.52), warm);
          gl_FragColor = vec4(col, g * alpha);
        }
      `
    })
  )
  starField.frustumCulled = false
  starField.renderOrder = -20
  scene.add(starField)

  // Floating golden sunlit pollen motes -> luminous midnight fireflies
  const moteCount = 80
  const moteArr = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    moteArr[i * 3] = (T.MathUtils.seededRandom(800 + i * 3) - 0.5) * 11.5
    moteArr[i * 3 + 1] = (T.MathUtils.seededRandom(801 + i * 3) - 0.5) * 7.2
    moteArr[i * 3 + 2] = (T.MathUtils.seededRandom(802 + i * 3) - 0.5) * 4.6 - 0.8
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(moteArr, 3))
  const moteMat = new T.PointsMaterial({
    map: glow,
    color: '#f6bc48',
    size: 0.2,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.32
  })
  const motes = new T.Points(moteGeo, moteMat)
  scene.add(motes)

  // Floating chamomile petals drifting softly in bright moods (Vui vẻ / Bình an)
  const petalShape = new T.Shape()
  petalShape.moveTo(0, -0.09)
  petalShape.bezierCurveTo(0.06, -0.04, 0.065, 0.05, 0, 0.1)
  petalShape.bezierCurveTo(-0.065, 0.05, -0.06, -0.04, 0, -0.09)
  const petalGeo = new T.ShapeGeometry(petalShape, 6)
  const petalMat = new T.MeshStandardMaterial({
    color: '#fffdf4',
    emissive: '#ffe7ad',
    emissiveIntensity: 0.22,
    roughness: 0.72,
    side: T.DoubleSide
  })
  const petalGroup = group(scene)
  const petals = Array.from({ length: 24 }, (_, i) => {
    const mesh = new T.Mesh(petalGeo, petalMat)
    const sx = (T.MathUtils.seededRandom(1200 + i) - 0.5) * 7.6
    const sy = (T.MathUtils.seededRandom(1300 + i) - 0.5) * 5.2
    const sz = (T.MathUtils.seededRandom(1400 + i) - 0.5) * 2.8
    const speed = 0.28 + T.MathUtils.seededRandom(1500 + i) * 0.26
    mesh.scale.setScalar(0.65 + T.MathUtils.seededRandom(1600 + i) * 0.65)
    petalGroup.add(mesh)
    return { mesh, sx, sy, sz, speed, phase: i * 1.3 }
  })

  // Poetic shimmering rain streaks (activated softly when mood === 4 "Buồn" in daylight)
  const rainCount = 72
  const rainSeeds = Array.from({ length: rainCount }, (_, i) => ({
    x: (T.MathUtils.seededRandom(2100 + i) - 0.5) * 8.4,
    y: T.MathUtils.seededRandom(2200 + i) * 6.8,
    z: (T.MathUtils.seededRandom(2300 + i) - 0.5) * 3.4 - 0.4,
    len: 0.28 + T.MathUtils.seededRandom(2400 + i) * 0.24,
    speed: 4.2 + T.MathUtils.seededRandom(2500 + i) * 2.2
  }))
  const rainPositions = new Float32Array(rainCount * 6)
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(rainPositions, 3))
  const rainMat = new T.LineBasicMaterial({
    color: '#d9ecfa',
    transparent: true,
    opacity: 0
  })
  const rainLines = new T.LineSegments(rainGeo, rainMat)
  scene.add(rainLines)

  const moodPalette = ['#ffe49b', '#f8ebd0', '#f6e1bc', '#f0cfbe', '#cfe0ee'].map((hex) => new T.Color(hex))
  const targetMoodColor = new T.Color('#f8ebd0')
  const dayBeamColor = new T.Color('#ffe49c')
  const nightBeamColor = new T.Color('#b8d0ff')
  let smoothDusk = 0
  let smoothRain = 0

  return (
    p: number,
    t: number,
    focus: number,
    aspect: number,
    night: number,
    moodIndex: number,
    dpr: number,
    dt: number
  ) => {
    const rate = Math.min(1, dt * 5.5)
    const inDayWriting = (1 - night) * (1 - ease(p, 1.55, 2.15))
    const targetDusk = moodIndex === 3 ? inDayWriting : 0
    const targetRain = moodIndex === 4 ? inDayWriting : 0
    smoothDusk += (targetDusk - smoothDusk) * rate
    smoothRain += (targetRain - smoothRain) * rate

    uniforms.time.value = t
    uniforms.story.value = p
    uniforms.focus.value = focus
    uniforms.aspect.value = aspect
    uniforms.night.value = night
    uniforms.dusk.value = smoothDusk
    uniforms.rain.value = smoothRain
    uniforms.dpr.value = dpr

    targetMoodColor.copy(moodPalette[moodIndex] ?? moodPalette[1])
    uniforms.moodTint.value.lerp(targetMoodColor, rate)

    // Volumetric sunbeams
    beamUniforms.time.value = t
    beamUniforms.tint.value.copy(dayBeamColor).lerp(nightBeamColor, night)
    const sunBoost = moodIndex === 0 ? 0.34 : moodIndex === 1 ? 0.24 : 0.16
    beamUniforms.intensity.value = (sunBoost * (1 - smoothRain * 0.78) * (1 - night) + night * 0.14)
    beams.forEach((shaft, idx) => {
      shaft.position.x = [-1.45, 0.15, 1.55][idx] + sin(t * 0.35 + idx) * 0.22
    })

    // Chamomile petals drift in sunny / peaceful chapters
    const petalStrength = (1 - night) * (1 - smoothRain) * (moodIndex <= 1 ? 1 : 0.35) * (1 - ease(p, 1.5, 2.2) * (1 - ease(p, 3.4, 3.9)))
    petalGroup.visible = petalStrength > 0.04
    if (petalGroup.visible) {
      petals.forEach(({ mesh, sx, sy, sz, speed, phase }) => {
        const y = ((sy - t * speed + 3.2) % 6.4 + 6.4) % 6.4 - 3.2
        mesh.position.set(sx + sin(t * 0.8 + phase) * 0.45, y, sz)
        mesh.rotation.set(t * 0.9 + phase, t * 0.6 + phase, sin(t + phase) * 0.8)
        mesh.scale.setScalar((0.55 + 0.45 * petalStrength) * 0.88)
      })
    }

    // Gentle diagonal shimmering rain streaks for mood === 4 ("Buồn")
    rainLines.visible = smoothRain > 0.02
    if (rainLines.visible) {
      rainMat.opacity = smoothRain * 0.48
      const posAttr = rainGeo.getAttribute('position') as T.BufferAttribute
      for (let i = 0; i < rainCount; i++) {
        const drop = rainSeeds[i]
        const curY = 3.5 - ((drop.y + t * drop.speed) % 7.0)
        const curX = drop.x - (3.5 - curY) * 0.16
        posAttr.setXYZ(i * 2, curX, curY, drop.z)
        posAttr.setXYZ(i * 2 + 1, curX - drop.len * 0.16, curY - drop.len, drop.z)
      }
      posAttr.needsUpdate = true
    }

    starField.visible = night > 0.01
    motes.rotation.y = t * 0.026 + p * 0.14
    motes.position.y = sin(t * 0.45) * 0.12
    moteMat.opacity = 0.24 + night * 0.62 + smoothDusk * 0.2
    moteMat.size = 0.16 + night * 0.16
    moteMat.color.set(night > 0.45 ? '#ffe394' : '#f4b53d')

    return { smoothDusk, smoothRain }
  }
}

/**
 * Floating Grati Memo Sanctuary Cloud Island:
 * - Organic sculpted cloud cushion + lush meadow cap + wildflowers
 * - Carved wooden garden lantern post (garden/lamp.webp motif) with real dynamic PointLight for dusk & night!
 */
export function createFloatingCloudIsland(parent: T.Group, kit: Kit, glow: T.Texture) {
  const island = group(parent, 0, -1.52, 0)
  const { ball, box, daisy, cord } = kit

  const cloudMesh = cushion()
  cloudMesh.scale.set(0.98, 0.88, 0.94)
  const cloudMat = cloudMesh.material as T.ShaderMaterial
  cloudMat.fragmentShader = `
    varying vec3 N, P, V;
    uniform float sunrise;
    void main() {
      vec3 n = normalize(N);
      float fresnel = pow(1.0 - max(0.0, dot(normalize(V), n)), 2.2);
      float lit = 0.62 * dot(n, normalize(vec3(-0.34, 0.86, 0.44))) + 0.38 + P.y * 0.26;
      vec3 dayBase = vec3(0.87, 0.818, 0.748);
      vec3 dayTop = vec3(1.0, 0.992, 0.968);
      vec3 nightBase = vec3(0.11, 0.165, 0.312);
      vec3 nightTop = vec3(0.37, 0.46, 0.675);
      vec3 low = mix(dayBase, nightBase, sunrise);
      vec3 high = mix(dayTop, nightTop, sunrise);
      vec3 col = mix(low, high, smoothstep(-0.28, 0.82, lit));
      col = mix(col, mix(vec3(1.0, 0.945, 0.82), vec3(0.96, 0.86, 0.66), sunrise), smoothstep(0.58, 1.06, lit) * 0.6);
      col += fresnel * mix(vec3(0.16, 0.11, 0.05), vec3(0.21, 0.17, 0.10), sunrise);
      gl_FragColor = vec4(col, 1.0);
    }
  `
  cloudMat.needsUpdate = true
  island.add(cloudMesh)

  // Soft mossy meadow cap nestled seamlessly into the cloud top
  const meadowCap = ball(island, '#8fb474', -0.05, 0.38, 0.02, 2.08, 0.24, 1.24)
  meadowCap.receiveShadow = true
  const meadowHighlight = ball(island, '#a8c982', -0.15, 0.44, 0.12, 1.66, 0.19, 0.96)
  meadowHighlight.receiveShadow = true

  // Tiny warm stepping pebbles along front meadow edge
  for (const [px, pz, r] of [
    [-0.95, 0.96, 0.12],
    [-0.64, 1.08, 0.15],
    [-0.28, 1.12, 0.11],
    [0.86, 1.02, 0.13]
  ]) {
    ball(island, '#ebd9be', px, 0.41, pz, r * 1.25, r * 0.42, r)
  }

  // Sculpted wooden Garden Lantern Post (echoing Grati Memo's garden/lamp.webp)
  const lanternPost = group(island, -1.78, 0.46, -0.58)
  lanternPost.rotation.y = 0.28
  cord(
    lanternPost,
    '#6e4527',
    [
      [0, 0, 0],
      [0.02, 0.78, 0],
      [0.04, 1.38, 0.02],
      [0.24, 1.56, 0.05],
      [0.44, 1.46, 0.06]
    ],
    0.042
  )
  ball(lanternPost, '#56331b', 0, 0.04, 0, 0.12, 0.08, 0.12)
  box(lanternPost, '#5d3a21', 0.44, 1.35, 0.06, 0.24, 0.06, 0.24, 0.02)
  const bulbMat = new T.MeshStandardMaterial({
    color: '#fff4cf',
    emissive: '#ffb838',
    emissiveIntensity: 0.35,
    roughness: 0.25
  })
  const bulb = new T.Mesh(new T.SphereGeometry(0.115, 16, 12), bulbMat)
  bulb.position.set(0.44, 1.22, 0.06)
  lanternPost.add(bulb)
  box(lanternPost, '#5d3a21', 0.44, 1.09, 0.06, 0.18, 0.05, 0.18, 0.02)
  batch(lanternPost, [bulb])

  const lanternHalo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffca57',
      opacity: 0.25,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  lanternHalo.position.set(0.44, 1.22, 0.06)
  lanternHalo.scale.setScalar(1.9)
  lanternPost.add(lanternHalo)

  const lanternLight = new T.PointLight('#ffbf52', 0.4, 7.5, 1.7)
  lanternLight.position.set(0.44, 1.22, 0.25)
  lanternPost.add(lanternLight)

  // Soft ground shadow directly beneath the cloud
  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.8, 3.5),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.28, color: '#9c6c2d', depthWrite: false })
  )
  shadow.rotation.x = -PI / 2
  shadow.position.set(0, -0.82, 0)
  island.add(shadow)

  // Swaying chamomile daisies nestled along the meadow rim
  const sprigs: T.Group[] = []
  const spots: [number, number, number, number, number][] = [
    [-1.92, 0.36, 0.66, 0.175, -0.34],
    [-1.56, 0.68, 0.56, 0.15, -0.22],
    [1.82, 0.46, 0.64, 0.165, 0.3],
    [1.46, -0.56, 0.72, 0.175, 0.22],
    [-1.24, -0.62, 0.66, 0.155, -0.24]
  ]
  for (const [x, z, h, size, lean] of spots) {
    const dir = Math.sign(x)
    const stem = group(island, x, 0.08, z)
    cord(
      stem,
      '#7ca163',
      [
        [0, 0, 0],
        [dir * 0.06, h * 0.55, 0.03],
        [dir * 0.14, h, 0.05]
      ],
      0.015
    )
    ball(stem, '#658f53', dir * 0.03, h * 0.42, 0.03, 0.1, 0.045, 0.045).rotation.z = dir * 0.6
    batch(stem)
    const bloom = daisy(stem, dir * 0.14, h, 0.05, size)
    bloom.rotation.set(-0.3, -dir * 0.3, lean)
    sprigs.push(stem)
  }

  return {
    island,
    update(t: number, night: number, dusk: number) {
      cloudMat.uniforms.sunrise.value = night
      shadow.material.opacity = (1 - night * 0.76) * 0.28

      // Garden lantern glows warmly in dusk ("Mệt mỏi") and blazes gently in Night Prayer Garden
      const lampOn = Math.max(night, dusk * 0.85)
      const flicker = 0.92 + 0.08 * sin(t * 5.2)
      bulbMat.emissiveIntensity = (0.28 + lampOn * 1.95) * flicker
      lanternHalo.material.opacity = (0.14 + lampOn * 0.78) * flicker
      lanternHalo.scale.setScalar(1.3 + lampOn * 1.55)
      lanternLight.intensity = (0.25 + lampOn * 3.8) * flicker

      sprigs.forEach((s, i) => {
        s.rotation.z = 0.05 * sin(t * 1.25 + i)
      })
    }
  }
}

export function createSanctuaryButterflies(stage: T.Group) {
  const flutter = butterflies(stage)
  return (p: number, t: number, night: number) => {
    const morning = 1 - ease(p, 0.25, 0.85)
    const prayer = night * 0.78
    const visibility = Math.max(morning, prayer)
    if (visibility < 0.01) {
      flutter(1.95, t)
      return
    }
    flutter((1 - visibility) * 1.95, t)
  }
}
