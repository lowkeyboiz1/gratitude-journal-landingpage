import * as T from 'three'
import { GARDEN_TIERS, RIBBON_THEME_MAP, type RibbonTheme } from './constants'

const clamp = T.MathUtils.clamp
const ease = T.MathUtils.smoothstep

/**
 * Infinite Planetary Cosmos Environment:
 * - 360° pastel-to-velvet-indigo living nebula sky dome (zero ground-plane seams!)
 * - Subtle diagonal Milky Way aurora + distant soft volumetric cloud wisps
 * - 460 twinkling stars visible subtly in dawn/rose and blazing in Night Planet
 * - Diagonal comet streak + floating golden stardust motes
 */
export function buildWorldEnvironment(scene: T.Scene, glow: T.Texture) {
  const disposables: (T.BufferGeometry | T.Material | T.Texture)[] = []
  const track = <X extends T.BufferGeometry | T.Material | T.Texture>(x: X): X => (disposables.push(x), x)

  const fog = new T.FogExp2('#1b2442', 0.008)
  scene.fog = fog

  // ── 1. Spherical 360° Living Nebula Sky Dome ──
  const skyUniforms = {
    uW0: { value: 1 },
    uW1: { value: 0 },
    uW2: { value: 0 },
    uW3: { value: 0 },
    uW4: { value: 0 },
    uW5: { value: 0 },
    uMood: { value: 0.25 },
    uTierTop: { value: new T.Color(GARDEN_TIERS[1].skyTopHex) },
    uTierHor: { value: new T.Color(GARDEN_TIERS[1].skyHorizonHex) },
    uKeepTint: { value: new T.Color(RIBBON_THEME_MAP.honey.skyTintHex) },
    uTime: { value: 0 }
  }

  const skyGeo = track(new T.SphereGeometry(128, 44, 28))
  const skyMat = track(
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uW0, uW1, uW2, uW3, uW4, uW5, uMood, uTime;
        uniform vec3 uTierTop, uTierHor, uKeepTint;

        void main() {
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          float elev = smoothstep(-0.18, 0.85, vDir.y);

          // Keepsake sky keeps luminous champagne warmth while echoing active ribbon hue
          vec3 keepTop = mix(vec3(0.42, 0.62, 0.84), mix(vec3(0.42, 0.62, 0.84), uKeepTint, 0.34), 0.72);
          vec3 keepHor = mix(vec3(1.0, 0.91, 0.76), uKeepTint, 0.26);

          vec3 top =
            uW0 * vec3(0.28, 0.56, 0.82) +
            uW1 * mix(vec3(0.26, 0.58, 0.74), vec3(0.44, 0.62, 0.82), uMood * 0.45) +
            uW2 * vec3(0.46, 0.29, 0.56) +
            uW3 * mix(vec3(0.24, 0.58, 0.86), uTierTop, 0.75) +
            uW4 * vec3(0.012, 0.028, 0.098) +
            uW5 * keepTop;

          vec3 mid =
            uW0 * vec3(0.68, 0.84, 0.94) +
            uW1 * mix(vec3(0.64, 0.84, 0.80), vec3(0.84, 0.82, 0.76), uMood * 0.4) +
            uW2 * vec3(0.88, 0.60, 0.64) +
            uW3 * mix(vec3(0.64, 0.86, 0.98), uTierHor, 0.7) +
            uW4 * vec3(0.065, 0.125, 0.30) +
            uW5 * vec3(0.94, 0.84, 0.74);

          vec3 low =
            uW0 * vec3(0.98, 0.88, 0.74) +
            uW1 * vec3(0.92, 0.88, 0.76) +
            uW2 * vec3(0.95, 0.74, 0.68) +
            uW3 * mix(uTierHor, vec3(0.88, 0.95, 1.0), 0.38) +
            uW4 * vec3(0.024, 0.048, 0.135) +
            uW5 * keepHor;

          vec3 col = mix(low, mid, smoothstep(0.14, 0.54, h));
          col = mix(col, top, elev);

          // Soft organic nebula wisps floating subtly behind every planet
          float wispA = sin(vDir.x * 3.1 + vDir.y * 2.4 + uTime * 0.08) * cos(vDir.z * 2.8 - vDir.x * 1.6);
          float wispB = sin(vDir.y * 4.5 - vDir.z * 2.2 + uTime * 0.05);
          float nebula = smoothstep(0.12, 0.82, wispA * 0.6 + wispB * 0.4);

          vec3 nebTint =
            uW0 * vec3(1.0, 0.92, 0.78) +
            uW1 * vec3(0.76, 0.98, 0.88) +
            uW2 * vec3(1.0, 0.78, 0.84) +
            uW3 * vec3(0.80, 0.94, 1.0) +
            uW4 * vec3(0.16, 0.30, 0.62) +
            uW5 * vec3(1.0, 0.90, 0.68);
          col += nebTint * nebula * mix(0.085, 0.18, uW4);

          // Sweeping diagonal Milky Way ribbon & aurora glow in Night Planet
          float bandCoord = vDir.y - 0.18 - vDir.x * 0.42 + sin(vDir.x * 3.2 + uTime * 0.12) * 0.09;
          float milky = exp(-pow(bandCoord * 4.2, 2.0));
          col += uW4 * milky * vec3(0.12, 0.26, 0.54) * 0.82;
          col += uW4 * exp(-pow((bandCoord + 0.08) * 10.0, 2.0)) * vec3(0.32, 0.44, 0.78) * 0.28;

          // Subtle pastel dawn/sunset sun glow behind the hero planet half
          vec3 sunDir = normalize(vec3(0.36 - uW1 * 0.72 - uW3 * 0.68 - uW5 * 0.7, 0.32, -0.78));
          float sunDot = max(0.0, dot(vDir, sunDir));
          float day = 1.0 - uW4;
          col += day * vec3(1.0, 0.88, 0.64) * pow(sunDot, 9.0) * 0.36;
          col += day * vec3(1.0, 0.97, 0.88) * pow(sunDot, 72.0) * 0.52;

          // Anti-banding dither (replaces slow SVG feTurbulence overlay)
          float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(col + dither, 1.0);
        }
      `
    })
  )
  const skyDome = new T.Mesh(skyGeo, skyMat)
  scene.add(skyDome)

  // ── 2. Pure Gossamer Space Atmosphere (no chunky blob clouds colliding with UI or planets!) ──

  // ── 3. 360° Deep-Space Twinkling Starfield (460 multi-size stars) ──
  const starCount = 460
  const seed = (n: number) => T.MathUtils.seededRandom(2900 + n)
  const sPos = new Float32Array(starCount * 3)
  const sSize = new Float32Array(starCount)
  const sPhase = new Float32Array(starCount)
  for (let i = 0; i < starCount; i++) {
    const theta = seed(i * 4) * Math.PI * 2
    const phi = -0.35 + seed(i * 4 + 1) * 1.35
    const r = 68 + seed(i * 4 + 2) * 34
    sPos[i * 3] = Math.sin(theta) * Math.cos(phi) * r
    sPos[i * 3 + 1] = Math.sin(phi) * r
    sPos[i * 3 + 2] = Math.cos(theta) * Math.cos(phi) * r
    sSize[i] = 9 + Math.pow(seed(i * 4 + 3), 2.1) * 28
    sPhase[i] = seed(i * 5 + 2) * Math.PI * 2
  }
  const starGeo = track(new T.BufferGeometry())
  starGeo.setAttribute('position', new T.BufferAttribute(sPos, 3))
  starGeo.setAttribute('aSize', new T.BufferAttribute(sSize, 1))
  starGeo.setAttribute('aPhase', new T.BufferAttribute(sPhase, 1))
  const starUniforms = { uTime: { value: 0 }, uShow: { value: 0.32 }, uMap: { value: glow } }
  const starPoints = new T.Points(
    starGeo,
    track(
      new T.ShaderMaterial({
        uniforms: starUniforms,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: T.AdditiveBlending,
        vertexShader: `
          attribute float aSize, aPhase;
          varying float vTwinkle;
          uniform float uTime;
          void main() {
            vTwinkle = 0.5 + 0.5 * sin(uTime * 1.9 + aPhase);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * (0.62 + 0.58 * vTwinkle) * (32.0 / max(10.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uShow;
          varying float vTwinkle;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            vec3 col = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.93, 0.68), vTwinkle);
            gl_FragColor = vec4(col, tex.a * uShow * (0.36 + 0.64 * vTwinkle));
          }
        `
      })
    )
  )
  scene.add(starPoints)

  // Diagonal comet streak soaring softly across the Night Planet sky
  const shootMat = track(
    new T.MeshBasicMaterial({
      color: '#fff2be',
      transparent: true,
      opacity: 0,
      fog: false,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  )
  const shootMesh = new T.Mesh(track(new T.PlaneGeometry(5.6, 0.08)), shootMat)
  shootMesh.rotation.z = -0.34
  scene.add(shootMesh)

  // Drifting golden stardust motes floating gently around the planet viewport
  const moteCount = 110
  const mPos = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    mPos[i * 3] = (seed(i * 7 + 1) - 0.5) * 32
    mPos[i * 3 + 1] = -4.5 + seed(i * 7 + 3) * 11
    mPos[i * 3 + 2] = -14 + seed(i * 7 + 2) * 24
  }
  const moteGeo = track(new T.BufferGeometry())
  moteGeo.setAttribute('position', new T.BufferAttribute(mPos, 3))
  const moteMat = track(
    new T.PointsMaterial({
      color: '#ffe088',
      size: 0.25,
      map: glow,
      transparent: true,
      opacity: 0.48,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  )
  const motes = new T.Points(moteGeo, moteMat)
  scene.add(motes)

  const tierTopTarget = new T.Color(GARDEN_TIERS[1].skyTopHex)
  const tierHorTarget = new T.Color(GARDEN_TIERS[1].skyHorizonHex)
  const keepTintTarget = new T.Color(RIBBON_THEME_MAP.honey.skyTintHex)
  const dayFogCol = new T.Color('#dce9f2')
  const roseFogCol = new T.Color('#ecc2c4')
  const garFogCol = new T.Color('#d2ebfa')
  const nitFogCol = new T.Color('#091632')
  const keepFogCol = new T.Color('#f4e6d0')

  return {
    update(
      p: number,
      t: number,
      cameraPos: T.Vector3,
      moodNorm: number,
      tierIdx: number,
      ribbonTheme: RibbonTheme,
      dt: number,
      still: boolean
    ) {
      const w0 = 1 - ease(p, 0.25, 0.85)
      const w1 = ease(p, 0.25, 0.85) * (1 - ease(p, 1.25, 1.85))
      const w2 = ease(p, 1.25, 1.85) * (1 - ease(p, 2.22, 2.82))
      const w3 = ease(p, 2.22, 2.82) * (1 - ease(p, 3.18, 3.78))
      const w4 = ease(p, 3.18, 3.78) * (1 - ease(p, 4.22, 4.82))
      const w5 = ease(p, 4.22, 4.82)
      const sum = Math.max(0.0001, w0 + w1 + w2 + w3 + w4 + w5)

      skyUniforms.uW0.value = w0 / sum
      skyUniforms.uW1.value = w1 / sum
      skyUniforms.uW2.value = w2 / sum
      skyUniforms.uW3.value = w3 / sum
      skyUniforms.uW4.value = w4 / sum
      skyUniforms.uW5.value = w5 / sum
      skyUniforms.uMood.value = moodNorm
      skyUniforms.uTime.value = t

      const tier = GARDEN_TIERS[clamp(tierIdx, 0, GARDEN_TIERS.length - 1)]
      tierTopTarget.set(tier.skyTopHex)
      tierHorTarget.set(tier.skyHorizonHex)
      keepTintTarget.set(RIBBON_THEME_MAP[ribbonTheme].skyTintHex)
      const step = still ? 1 : clamp(dt * 4.5, 0, 1)
      skyUniforms.uTierTop.value.lerp(tierTopTarget, step)
      skyUniforms.uTierHor.value.lerp(tierHorTarget, step)
      skyUniforms.uKeepTint.value.lerp(keepTintTarget, step)

      const nightMix = w4 / sum
      const sunsetMix = w2 / sum
      const gardenMix = w3 / sum
      const keepMix = w5 / sum

      skyDome.position.copy(cameraPos)
      starPoints.position.copy(cameraPos)
      motes.position.set(cameraPos.x, cameraPos.y - 0.8, cameraPos.z - 12)

      fog.color
        .copy(dayFogCol)
        .lerp(roseFogCol, sunsetMix)
        .lerp(garFogCol, gardenMix)
        .lerp(keepFogCol, keepMix)
        .lerp(nitFogCol, nightMix)

      starUniforms.uTime.value = t
      // Softly twinkling stars even in pastel dawn/sunset planets, blazing full brightness in Night Planet!
      starUniforms.uShow.value = clamp(0.24 + sunsetMix * 0.4 + keepMix * 0.16 + nightMix * 0.92, 0, 1)

      const cycle = (t * 0.14) % 1
      if (nightMix > 0.25 && cycle < 0.14) {
        const u = cycle / 0.14
        shootMesh.visible = true
        shootMesh.position.set(cameraPos.x + 15 - u * 30, cameraPos.y + 12 - u * 9, cameraPos.z - 36)
        shootMesh.lookAt(cameraPos)
        shootMat.opacity = nightMix * Math.sin(u * Math.PI) * 0.88
      } else {
        shootMesh.visible = false
      }

      moteMat.opacity = 0.36 + nightMix * 0.48 + keepMix * 0.12
      moteMat.color.set(nightMix > 0.45 ? '#ffe99f' : '#ffd878')

      return { nightMix, gardenMix, sunsetMix }
    },
    dispose() {
      disposables.forEach((d) => d.dispose())
    }
  }
}
