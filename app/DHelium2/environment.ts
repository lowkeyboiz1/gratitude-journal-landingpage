import * as T from 'three'
import { ATMOSPHERE_MAP, type AtmosphereMode } from '@landingpage/app/DHelium2/constants'

const clamp = T.MathUtils.clamp

export interface WaterRippleState {
  origin: T.Vector2
  age: number
  strength: number
}

export function buildObservatoryEnvironment(scene: T.Scene, glowTex: T.Texture) {
  const disposables: (T.BufferGeometry | T.Material)[] = []
  const trackG = <G extends T.BufferGeometry>(g: G): G => (disposables.push(g), g)
  const trackM = <M extends T.Material>(m: M): M => (disposables.push(m), m)

  // ── 1. 360° Atmospheric Twilight Dome (Linear RGB for EffectComposer + OutputPass!) ──
  const initialAtmo = ATMOSPHERE_MAP.amber_dusk
  const skyUniforms = {
    uZenith: { value: new T.Color(initialAtmo.skyZenith) },
    uHorizon: { value: new T.Color(initialAtmo.skyHorizon) },
    uNadir: { value: new T.Color(initialAtmo.skyNadir) },
    uSunGlow: { value: new T.Color(initialAtmo.sunGlow) },
    uSunDir: { value: new T.Vector3(-0.32, 0.24, -0.92).normalize() },
    uAurora: { value: initialAtmo.auroraStrength },
    uTime: { value: 0 },
    uNightBoost: { value: 0 }
  }

  const skyDome = new T.Mesh(
    trackG(new T.SphereGeometry(120, 48, 32)),
    trackM(
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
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
          uniform vec3 uZenith, uHorizon, uNadir, uSunGlow, uSunDir;
          uniform float uAurora, uTime, uNightBoost;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            float y = vDir.y;
            vec3 col = mix(uNadir, uHorizon, smoothstep(-0.34, 0.03, y));
            col = mix(col, uZenith, smoothstep(0.01, 0.52, y));

            // Tight molten amber horizon scatter ribbon (keeps upper sky deep royal indigo!)
            float bandGlow = exp(-pow((y + 0.02) * 11.5, 2.0));
            col += uSunGlow * bandGlow * (0.28 - uNightBoost * 0.14);

            // Soft directional celestial glow behind the sanctuary
            float sunDot = max(0.0, dot(vDir, normalize(uSunDir)));
            col += uSunGlow * pow(sunDot, 10.0) * 0.18;
            col += mix(uSunGlow, vec3(1.0, 0.96, 0.88), 0.72) * pow(sunDot, 72.0) * 0.22;

            // Shimmering polar aurora curtains in upper sky
            float aWave = noise(vec2(vDir.x * 2.8 + uTime * 0.055, vDir.z * 2.4 - uTime * 0.035));
            float aWave2 = noise(vec2(vDir.x * 5.2 - uTime * 0.04, vDir.z * 4.5 + uTime * 0.03));
            float ribbon = exp(-pow((y - 0.36 + (aWave - 0.5) * 0.28) * 5.8, 2.0));
            float curtain = smoothstep(0.28, 0.86, aWave2);
            vec3 auroraCol = mix(vec3(0.08, 0.62, 0.52), vec3(0.32, 0.24, 0.76), aWave);
            float aFactor = clamp(uAurora + uNightBoost * 0.65, 0.0, 1.0);
            col += auroraCol * ribbon * curtain * aFactor * 0.55;

            // Subtle Milky Way nebula diagonal band
            float mw = exp(-pow((vDir.x * 0.55 + vDir.y * 0.72 - 0.22) * 3.8, 2.0));
            float mwNoise = noise(vDir.xz * 7.5 + vDir.y * 3.0);
            col += vec3(0.18, 0.22, 0.48) * mw * mwNoise * (0.28 + uNightBoost * 0.55);

            // Fine screen-space dither kills 8-bit banding cleanly
            float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
            gl_FragColor = vec4(max(col + dither, vec3(0.0)), 1.0);
          }
        `
      })
    )
  )
  scene.add(skyDome)

  // ── 2. Endless Obsidian Mirror Lake with Live Golden Caustics & Shockwave Ripples ──
  const rippleVecs = [
    new T.Vector4(0, 0, 10, 0),
    new T.Vector4(0, 0, 10, 0),
    new T.Vector4(0, 0, 10, 0),
    new T.Vector4(0, 0, 10, 0)
  ]
  const waterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new T.Color(initialAtmo.waterDeep) },
    uGlow: { value: new T.Color(initialAtmo.waterGlow) },
    uSunDir: { value: new T.Vector3(-0.32, 0.24, -0.92).normalize() },
    uRipples: { value: rippleVecs },
    uMoonBoost: { value: 0 }
  }
  const lake = new T.Mesh(
    trackG(new T.CircleGeometry(74, 80)),
    trackM(
      new T.ShaderMaterial({
        uniforms: waterUniforms,
        transparent: true,
        depthWrite: true,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vWorldPos;
          uniform float uTime, uMoonBoost;
          uniform vec3 uDeep, uGlow, uSunDir;
          uniform vec4 uRipples[4];

          float wave(vec2 p) {
            // Non-harmonic rotated wave octaves for silky liquid water (zero grid striping!)
            float w = 0.0;
            vec2 p1 = vec2(p.x * 0.82 - p.y * 0.57, p.x * 0.57 + p.y * 0.82);
            vec2 p2 = vec2(p.x * 0.34 + p.y * 0.94, -p.x * 0.94 + p.y * 0.34);
            w += sin(p1.x * 0.42 + uTime * 0.55) * cos(p1.y * 0.31 - uTime * 0.42) * 0.32;
            w += sin(p2.x * 0.73 - uTime * 0.68 + sin(p1.y * 0.5)) * 0.22;
            w += sin(length(p * 0.38 + vec2(1.4, -0.9)) - uTime * 0.82) * 0.18;
            w += cos(p.x * 1.15 - p2.y * 0.88 + uTime * 0.95) * 0.08;
            return w;
          }

          void main() {
            vec2 p = vWorldPos.xz;
            float dist = length(p);
            float e = 0.14;
            float h = wave(p);
            float hx = wave(p + vec2(e, 0.0));
            float hz = wave(p + vec2(0.0, e));

            // Add interactive expanding concentric shockwaves
            float rippleGlow = 0.0;
            for (int i = 0; i < 4; i++) {
              vec4 rp = uRipples[i];
              float age = rp.z;
              if (age < 4.5 && rp.w > 0.01) {
                float d = length(p - rp.xy);
                float radius = age * 4.4;
                float ring = exp(-pow((d - radius) * 1.45, 2.0)) * exp(-age * 0.72) * rp.w;
                float inner = exp(-pow((d - max(0.0, radius - 1.35)) * 1.9, 2.0)) * exp(-age * 0.85) * rp.w * 0.45;
                rippleGlow += ring + inner;
                h += (ring + inner) * 0.35;
              }
            }

            float distFade = exp(-dist * 0.048);
            vec3 N = normalize(vec3((h - hx) * (0.72 * distFade), 1.0, (h - hz) * (0.72 * distFade)));
            vec3 V = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);

            // Sanctuary warm center bounce light right beneath the floating pedestal
            float pedestalGlow = exp(-dist * 0.13);
            float ringCaustic = smoothstep(0.62, 0.98, 0.5 + 0.5 * sin(dist * 1.65 - uTime * 1.25));

            // Moonlight/sun specular path shimmer across distant lake
            vec3 L = normalize(vec3(uSunDir.x, max(0.18, uSunDir.y), uSunDir.z));
            vec3 H = normalize(L + V);
            float spec = pow(max(dot(N, H), 0.0), 68.0);
            float specBroad = pow(max(dot(N, H), 0.0), 14.0);

            vec3 col = mix(uDeep, uGlow * 0.55, fresnel * 0.52 + pedestalGlow * 0.42);
            col += uGlow * ringCaustic * pedestalGlow * 0.28;
            col += mix(uGlow, vec3(1.0, 0.96, 0.86), 0.55) * (spec * 0.85 + specBroad * 0.14);
            col += vec3(0.75, 0.88, 1.0) * spec * uMoonBoost * 0.35;
            col += vec3(1.0, 0.84, 0.48) * rippleGlow * 1.15;

            float fade = 1.0 - smoothstep(28.0, 72.0, dist);
            gl_FragColor = vec4(col, fade * 0.96);
          }
        `
      })
    )
  )
  lake.rotation.x = -Math.PI / 2
  lake.position.y = -2.35
  scene.add(lake)

  // ── 3. Layered 360° Twinkling Starfield (with subtle colored stars!) ──
  const starCount = 920
  const sPos = new Float32Array(starCount * 3)
  const sCol = new Float32Array(starCount * 3)
  const sSize = new Float32Array(starCount)
  const sPhase = new Float32Array(starCount)
  const rng = (i: number) => T.MathUtils.seededRandom(8421 + i)
  const palette = [
    new T.Color('#fff7e2'),
    new T.Color('#ffdca3'),
    new T.Color('#c8e4ff'),
    new T.Color('#e0d0ff'),
    new T.Color('#b6ffec')
  ]
  for (let i = 0; i < starCount; i++) {
    const theta = rng(i * 4) * Math.PI * 2
    const phi = -0.05 + Math.pow(rng(i * 4 + 1), 0.82) * 1.38
    const r = 68 + rng(i * 4 + 2) * 34
    sPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r
    sPos[i * 3 + 1] = Math.sin(phi) * r
    sPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r
    const c = palette[Math.floor(rng(i * 5 + 3) * palette.length)]
    sCol[i * 3] = c.r
    sCol[i * 3 + 1] = c.g
    sCol[i * 3 + 2] = c.b
    sSize[i] = i < 90 ? 18 + rng(i * 7) * 26 : 6 + rng(i * 7) * 14
    sPhase[i] = rng(i * 6 + 1) * Math.PI * 2
  }
  const starGeo = trackG(new T.BufferGeometry())
  starGeo.setAttribute('position', new T.BufferAttribute(sPos, 3))
  starGeo.setAttribute('color', new T.BufferAttribute(sCol, 3))
  starGeo.setAttribute('aSize', new T.BufferAttribute(sSize, 1))
  starGeo.setAttribute('aPhase', new T.BufferAttribute(sPhase, 1))
  const starUniforms = {
    uTime: { value: 0 },
    uVis: { value: initialAtmo.starVisibility },
    uMap: { value: glowTex }
  }
  const starField = new T.Points(
    starGeo,
    trackM(
      new T.ShaderMaterial({
        uniforms: starUniforms,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
          attribute float aSize, aPhase;
          varying float vTwinkle;
          varying vec3 vColor;
          uniform float uTime;
          void main() {
            vColor = color;
            vTwinkle = 0.48 + 0.52 * sin(uTime * (1.2 + mod(aPhase, 1.4)) + aPhase);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * (0.65 + 0.55 * vTwinkle) * (34.0 / max(18.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uVis;
          varying float vTwinkle;
          varying vec3 vColor;
          void main() {
            vec4 tex = texture2D(uMap, gl_PointCoord);
            gl_FragColor = vec4(vColor * (0.9 + vTwinkle * 0.6), tex.a * uVis * (0.3 + 0.7 * vTwinkle));
          }
        `
      })
    )
  )
  scene.add(starField)

  // ── 4. Floating Volumetric Stardust / Firefly Cloud surrounding the Orrery ──
  const dustCount = 280
  const dPos = new Float32Array(dustCount * 3)
  const dBase = new Float32Array(dustCount * 3)
  const dPhase = new Float32Array(dustCount)
  for (let i = 0; i < dustCount; i++) {
    const a = rng(1200 + i * 3) * Math.PI * 2
    const rad = 2.4 + rng(1200 + i * 3 + 1) * 18.5
    const y = -1.8 + rng(1200 + i * 3 + 2) * 11.2
    dBase[i * 3] = dPos[i * 3] = Math.cos(a) * rad
    dBase[i * 3 + 1] = dPos[i * 3 + 1] = y
    dBase[i * 3 + 2] = dPos[i * 3 + 2] = Math.sin(a) * rad
    dPhase[i] = rng(1900 + i) * Math.PI * 2
  }
  const dustGeo = trackG(new T.BufferGeometry())
  dustGeo.setAttribute('position', new T.BufferAttribute(dPos, 3))
  const dustMat = trackM(
    new T.PointsMaterial({
      color: '#ffdf92',
      size: 0.26,
      map: glowTex,
      transparent: true,
      opacity: 0.78,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  )
  const dustPoints = new T.Points(dustGeo, dustMat)
  scene.add(dustPoints)

  // ── 5. Soft Volumetric God-Ray Cones streaming down over the Sanctuary Dome ──
  const rayUniforms = {
    uColor: { value: new T.Color('#ffd082') },
    uOpacity: { value: 0.055 },
    uTime: { value: 0 }
  }
  const godRayMat = trackM(
    new T.ShaderMaterial({
      uniforms: rayUniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vView;
        uniform vec3 uColor;
        uniform float uOpacity, uTime;
        void main() {
          float edge = pow(abs(dot(vNormal, vView)), 1.65);
          float vert = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float streak = 0.7 + 0.3 * sin(vUv.x * 24.0 + uTime * 0.4);
          gl_FragColor = vec4(uColor, edge * vert * streak * uOpacity);
        }
      `
    })
  )
  const rayGroup = new T.Group()
  const rayConfigs = [
    { x: -0.9, y: 7.4, z: -0.6, rTop: 1.0, rBot: 5.4, h: 15, rz: -0.18, rx: 0.08 },
    { x: 0.8, y: 7.2, z: -1.1, rTop: 0.7, rBot: 3.8, h: 14, rz: 0.14, rx: -0.06 }
  ]
  rayConfigs.forEach((cfg) => {
    const shaft = new T.Mesh(trackG(new T.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.h, 32, 1, true)), godRayMat)
    shaft.position.set(cfg.x, cfg.y, cfg.z)
    shaft.rotation.set(cfg.rx, 0, cfg.rz)
    rayGroup.add(shaft)
  })
  scene.add(rayGroup)

  // ── 6. Two Diagonal Shooting Star Comets ──
  const shootingComets = [0, 1].map((idx) => {
    const mat = trackM(
      new T.MeshBasicMaterial({
        color: idx === 0 ? '#ffe9b2' : '#bdeeff',
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    const mesh = new T.Mesh(trackG(new T.PlaneGeometry(7.2, 0.09)), mat)
    mesh.rotation.z = idx === 0 ? -0.34 : -0.26
    scene.add(mesh)
    return { mesh, mat, offset: idx * 0.48, speed: 0.11 + idx * 0.03 }
  })

  // ── 7. Soft Mist Ring Horizon Clouds (delicate atmospheric ribbons, zero chunky balls!) ──
  const mistGroup = new T.Group()
  const mistMat = trackM(
    new T.MeshBasicMaterial({
      color: '#5f6996',
      map: glowTex,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: T.DoubleSide
    })
  )
  const mistGeo = trackG(new T.PlaneGeometry(22, 6.2))
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const r = 34 + rng(400 + i) * 14
    const p = new T.Mesh(mistGeo, mistMat)
    p.position.set(Math.cos(a) * r, -1.6 + rng(500 + i) * 2.2, Math.sin(a) * r)
    p.lookAt(0, p.position.y, 0)
    mistGroup.add(p)
  }
  scene.add(mistGroup)

  // Ripple ring buffer
  const ripples: WaterRippleState[] = [
    { origin: new T.Vector2(0, 0), age: 10, strength: 0 },
    { origin: new T.Vector2(0, 0), age: 10, strength: 0 },
    { origin: new T.Vector2(0, 0), age: 10, strength: 0 },
    { origin: new T.Vector2(0, 0), age: 10, strength: 0 }
  ]
  let rippleCursor = 0

  const spawnRipple = (x: number, z: number, strength = 1.0) => {
    const r = ripples[rippleCursor]
    r.origin.set(x, z)
    r.age = 0
    r.strength = strength
    rippleCursor = (rippleCursor + 1) % ripples.length
  }

  // Reusable color targets
  const cZenith = new T.Color()
  const cHorizon = new T.Color()
  const cNadir = new T.Color()
  const cSunGlow = new T.Color()
  const cWaterDeep = new T.Color()
  const cWaterGlow = new T.Color()
  const cFog = new T.Color()
  const nightZenith = new T.Color('#020612')
  const nightHor = new T.Color('#0f2344')
  const nightDeep = new T.Color('#030a1a')
  const vSunDir = new T.Vector3()

  return {
    spawnRipple,
    update(
      t: number,
      dt: number,
      cameraPos: T.Vector3,
      mode: AtmosphereMode,
      nightActMix: number,
      still: boolean
    ) {
      const preset = ATMOSPHERE_MAP[mode]
      const lerpAmt = still ? 1 : clamp(dt * 3.2, 0, 1)

      cZenith.set(preset.skyZenith).lerp(nightZenith, nightActMix * 0.72)
      cHorizon.set(preset.skyHorizon).lerp(nightHor, nightActMix * 0.65)
      cNadir.set(preset.skyNadir)
      cSunGlow.set(preset.sunGlow)
      cWaterDeep.set(preset.waterDeep).lerp(nightDeep, nightActMix * 0.75)
      cWaterGlow.set(preset.waterGlow)
      cFog.set(preset.fogColor).lerp(nightDeep, nightActMix * 0.6)

      skyUniforms.uZenith.value.lerp(cZenith, lerpAmt)
      skyUniforms.uHorizon.value.lerp(cHorizon, lerpAmt)
      skyUniforms.uNadir.value.lerp(cNadir, lerpAmt)
      skyUniforms.uSunGlow.value.lerp(cSunGlow, lerpAmt)
      skyUniforms.uAurora.value = T.MathUtils.lerp(skyUniforms.uAurora.value, preset.auroraStrength, lerpAmt)
      skyUniforms.uNightBoost.value = T.MathUtils.lerp(skyUniforms.uNightBoost.value, nightActMix, lerpAmt)
      skyUniforms.uTime.value = t

      vSunDir.set(preset.keyPos[0] * 0.04, preset.keyPos[1] * 0.025, -0.92).normalize()
      skyUniforms.uSunDir.value.lerp(vSunDir, lerpAmt)
      waterUniforms.uSunDir.value.copy(skyUniforms.uSunDir.value)

      waterUniforms.uTime.value = t
      waterUniforms.uDeep.value.lerp(cWaterDeep, lerpAmt)
      waterUniforms.uGlow.value.lerp(cWaterGlow, lerpAmt)
      waterUniforms.uMoonBoost.value = T.MathUtils.lerp(waterUniforms.uMoonBoost.value, nightActMix, lerpAmt)

      for (let i = 0; i < ripples.length; i++) {
        if (!still) ripples[i].age += dt
        rippleVecs[i].set(ripples[i].origin.x, ripples[i].origin.y, ripples[i].age, ripples[i].strength)
      }

      // Keep sky dome & starfield centered around moving camera
      skyDome.position.copy(cameraPos)
      starField.position.copy(cameraPos)
      starUniforms.uTime.value = t
      starUniforms.uVis.value = T.MathUtils.lerp(
        starUniforms.uVis.value,
        clamp(preset.starVisibility + nightActMix * 0.45, 0, 1),
        lerpAmt
      )

      // Update gentle firefly drift
      if (!still) {
        const attr = dustGeo.getAttribute('position') as T.BufferAttribute
        const arr = attr.array as Float32Array
        for (let i = 0; i < dustCount; i++) {
          const ph = dPhase[i]
          arr[i * 3] = dBase[i * 3] + Math.sin(t * 0.35 + ph) * 0.55
          arr[i * 3 + 1] = dBase[i * 3 + 1] + Math.cos(t * 0.48 + ph * 1.3) * 0.42
          arr[i * 3 + 2] = dBase[i * 3 + 2] + Math.sin(t * 0.3 + ph * 0.8) * 0.55
        }
        attr.needsUpdate = true
      }

      rayUniforms.uTime.value = t
      rayUniforms.uColor.value.lerp(cSunGlow, lerpAmt)
      rayUniforms.uOpacity.value = T.MathUtils.lerp(
        rayUniforms.uOpacity.value,
        mode === 'aurora_night' ? 0.04 : 0.062 - nightActMix * 0.03,
        lerpAmt
      )

      mistMat.color.lerp(cHorizon, lerpAmt)
      mistGroup.rotation.y = t * 0.009

      // Comets across upper twilight sky
      shootingComets.forEach((c) => {
        const u = (t * c.speed + c.offset) % 1
        if (u < 0.11 && (nightActMix > 0.2 || preset.starVisibility > 0.5)) {
          const p = u / 0.11
          c.mesh.visible = true
          c.mesh.position.set(cameraPos.x + 28 - p * 56, cameraPos.y + 19 - p * 12, cameraPos.z - 46)
          c.mesh.lookAt(cameraPos)
          c.mat.opacity = Math.sin(p * Math.PI) * 0.72
        } else {
          c.mesh.visible = false
        }
      })

      if (scene.fog instanceof T.FogExp2) {
        scene.fog.color.lerp(cFog, lerpAmt)
        scene.fog.density = T.MathUtils.lerp(scene.fog.density, preset.fogDensity, lerpAmt)
      }
    },
    dispose() {
      disposables.forEach((d) => d.dispose())
    }
  }
}
