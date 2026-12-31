import * as T from 'three'

const { PI, sin, cos } = Math
const TAU = PI * 2

export interface SkyDomeRig {
  readonly mesh: T.Mesh
  readonly uniforms: {
    readonly uZenith: { value: T.Color }
    readonly uMid: { value: T.Color }
    readonly uHorizon: { value: T.Color }
    readonly uNadir: { value: T.Color }
    readonly uSunColor: { value: T.Color }
    readonly uSunDir: { value: T.Vector3 }
    readonly uStarOpacity: { value: number }
    readonly uTime: { value: number }
  }
}

export function createSkyDome(): SkyDomeRig {
  const uniforms = {
    uZenith: { value: new T.Color('#3b8fb8') },
    uMid: { value: new T.Color('#8ad3dc') },
    uHorizon: { value: new T.Color('#fff1d6') },
    uNadir: { value: new T.Color('#5fb6ba') },
    uSunColor: { value: new T.Color('#fff5d8') },
    uSunDir: { value: new T.Vector3(-0.54, 0.56, -0.63).normalize() },
    uStarOpacity: { value: 0 },
    uTime: { value: 0 }
  }

  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uNadir;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uStarOpacity;
      uniform float uTime;
      varying vec3 vDir;

      void main() {
        vec3 d = normalize(vDir);
        float y = d.y;

        vec3 sky = mix(uNadir, uHorizon, smoothstep(-0.22, 0.02, y));
        sky = mix(sky, uMid, smoothstep(0.0, 0.28, y));
        sky = mix(sky, uZenith, smoothstep(0.24, 0.86, y));

        // Atmospheric Mie scatter & crisp solar/lunar corona
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunDot, 7.0) * 0.22;
        sky += uSunColor * pow(sunDot, 42.0) * 0.42;
        sky += uSunColor * pow(sunDot, 360.0) * 0.95;

        // Soft glowing Milky Way nebula ribbon at night
        if (uStarOpacity > 0.01) {
          float bandCoord = d.y * 0.62 - d.x * 0.55 + d.z * 0.28;
          float band = exp(-bandCoord * bandCoord * 14.0);
          float shimmer = 0.72 + 0.28 * sin(d.x * 16.0 + d.z * 12.0 + uTime * 0.25);
          vec3 nebula = mix(vec3(0.16, 0.34, 0.62), vec3(0.42, 0.68, 0.88), shimmer);
          sky += nebula * band * uStarOpacity * 0.28 * smoothstep(0.0, 0.24, y);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  })

  const mesh = new T.Mesh(new T.SphereGeometry(62, 40, 28), material)
  return { mesh, uniforms }
}

export interface JadeLagoonRig {
  readonly mesh: T.Mesh
  readonly uniforms: {
    readonly uTime: { value: number }
    readonly uShallow: { value: T.Color }
    readonly uDeep: { value: T.Color }
    readonly uSpecular: { value: T.Color }
    readonly uFogColor: { value: T.Color }
    readonly uSunDir: { value: T.Vector3 }
    readonly uNightMix: { value: number }
    readonly uRipples: { value: T.Vector4[] }
  }
  readonly triggerRipple: (worldX: number, worldZ: number, nowTime: number, strength?: number) => void
}

/**
 * Custom GLSL Jade-Turquoise Mirror Lagoon Shader with animated caustics,
 * island shore foam, specular sun/moon glitter path, and 4 simultaneous interactive click ripples!
 */
export function createJadeLagoonWater(): JadeLagoonRig {
  const ripples = [
    new T.Vector4(0, 0, -99, 0),
    new T.Vector4(0, 0, -99, 0),
    new T.Vector4(0, 0, -99, 0),
    new T.Vector4(0, 0, -99, 0)
  ]
  let rippleCursor = 0

  const uniforms = {
    uTime: { value: 0 },
    uShallow: { value: new T.Color('#48c6bd') },
    uDeep: { value: new T.Color('#0d6f7b') },
    uSpecular: { value: new T.Color('#fff6da') },
    uFogColor: { value: new T.Color('#cde8e7') },
    uSunDir: { value: new T.Vector3(-0.54, 0.56, -0.63).normalize() },
    uNightMix: { value: 0 },
    uRipples: { value: ripples }
  }

  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float swell = sin(wp.x * 0.45 + uTime * 0.9) * cos(wp.z * 0.42 - uTime * 0.75) * 0.035;
        wp.y += swell;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSpecular;
      uniform vec3 uFogColor;
      uniform vec3 uSunDir;
      uniform float uNightMix;
      uniform vec4 uRipples[4];
      varying vec3 vWorldPos;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 1.15 + p.y * 0.65 + t * 1.35) * 0.42;
        w += sin(p.x * -0.82 + p.y * 1.38 - t * 1.12) * 0.34;
        w += cos(p.x * 2.15 - p.y * 1.85 + t * 1.95) * 0.16;
        w += sin(length(p) * 1.65 - t * 1.45) * 0.08;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float distFromCenter = length(p);

        // Compute multi-octave analytical surface normal
        float eps = 0.14;
        float hC = waveHeight(p, uTime);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime);

        // Add interactive expanding ripple waves from basket taps / star splashes
        float rippleFoam = 0.0;
        vec2 rippleSlope = vec2(0.0);
        for (int i = 0; i < 4; i++) {
          vec4 rp = uRipples[i];
          float age = uTime - rp.z;
          if (age > 0.0 && age < 4.6 && rp.w > 0.01) {
            vec2 delta = p - rp.xy;
            float rDist = length(delta);
            float waveRadius = age * 4.4;
            float band = exp(-pow((rDist - waveRadius) * 1.15, 2.0));
            float decay = (1.0 - smoothstep(0.4, 4.5, age)) * rp.w;
            float osc = sin((rDist - waveRadius) * 4.8);
            rippleSlope += normalize(delta + vec2(0.0001)) * osc * band * decay * 0.42;
            rippleFoam += max(0.0, cos((rDist - waveRadius) * 4.2)) * band * decay;
          }
        }

        vec3 N = normalize(vec3((hC - hX) * 0.24 - rippleSlope.x, 1.0, (hC - hZ) * 0.24 - rippleSlope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Shallow turquoise lagoon around the floating island fading into rich emerald-indigo sea
        float shallowFactor = 1.0 - smoothstep(6.2, 19.5, distFromCenter);
        vec3 waterCol = mix(uDeep, uShallow, shallowFactor);

        // Animated sparkling crystal caustics in shallow water
        float c1 = sin(p.x * 2.4 + uTime * 1.3 + sin(p.y * 1.8 - uTime)) * 0.5 + 0.5;
        float c2 = cos(p.y * 2.6 - uTime * 1.1 + cos(p.x * 1.9 + uTime * 0.9)) * 0.5 + 0.5;
        float caustics = pow(c1 * c2, 3.0) * shallowFactor;
        waterCol += mix(vec3(0.45, 0.96, 0.92), vec3(0.32, 0.78, 1.0), uNightMix) * caustics * 0.36;

        // Fresnel sky mirror reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 skyReflect = mix(uFogColor, uSpecular, 0.22);
        waterCol = mix(waterCol, skyReflect, fresnel * 0.64);

        // Sun / Moon specular glitter path
        vec3 H = normalize(L + V);
        float specBroad = pow(max(dot(N, H), 0.0), 42.0) * 0.38;
        float specGlint = pow(max(dot(N, H), 0.0), 260.0) * 1.35;
        waterCol += uSpecular * (specBroad + specGlint);

        // Soft animated shore foam lapping around the central island cliff & waterfall splash
        float shoreRing = exp(-pow((distFromCenter - 7.35 + sin(atan(p.y, p.x) * 6.0 + uTime * 0.8) * 0.26) * 2.4, 2.0));
        float splashDist = length(p - vec2(5.75, 1.5));
        float splashRing = exp(-pow((splashDist - 1.35 - mod(uTime * 0.85, 1.4)) * 2.4, 2.0)) * 0.65;
        float foam = clamp(shoreRing * 0.62 + splashRing + rippleFoam * 0.85, 0.0, 1.0);
        vec3 foamColor = mix(vec3(0.95, 0.99, 0.98), vec3(1.0, 0.88, 0.62), uNightMix * 0.75 + rippleFoam * 0.55);
        waterCol = mix(waterCol, foamColor, foam * 0.68);

        // Seamless horizon fog dissolve
        float horizonFade = smoothstep(20.0, 52.0, distFromCenter);
        waterCol = mix(waterCol, uFogColor, horizonFade);

        gl_FragColor = vec4(waterCol, 1.0);
      }
    `
  })

  const geo = new T.CircleGeometry(56, 112)
  geo.rotateX(-PI / 2)
  const mesh = new T.Mesh(geo, material)
  mesh.position.y = 0
  mesh.receiveShadow = true

  return {
    mesh,
    uniforms,
    triggerRipple(worldX: number, worldZ: number, nowTime: number, strength = 1.0) {
      ripples[rippleCursor % 4].set(worldX, worldZ, nowTime, strength)
      rippleCursor += 1
    }
  }
}

export interface WaterfallMaterialRig {
  readonly material: T.ShaderMaterial
  readonly uniforms: {
    readonly uTime: { value: number }
    readonly uNightMix: { value: number }
    readonly uBoost: { value: number }
  }
}

/**
 * Animated cascading luminous waterfall shader for the 3-tiered botanical terrace
 */
export function createWaterfallMaterial(): WaterfallMaterialRig {
  const uniforms = {
    uTime: { value: 0 },
    uNightMix: { value: 0 },
    uBoost: { value: 0 }
  }

  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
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
      uniform float uTime;
      uniform float uNightMix;
      uniform float uBoost;
      varying vec2 vUv;

      void main() {
        float flow = vUv.y + uTime * (1.55 + uBoost * 0.9);
        float ribbonA = sin(vUv.x * 24.0 + sin(flow * 6.0) * 1.1) * 0.5 + 0.5;
        float ribbonB = sin(vUv.x * 42.0 - flow * 9.5) * 0.5 + 0.5;
        float streaks = pow(ribbonA * 0.65 + ribbonB * 0.35, 2.2);

        float edgeFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float topCrest = smoothstep(0.84, 1.0, vUv.y) * 0.55;
        float bottomSplash = smoothstep(0.24, 0.0, vUv.y) * 0.72;

        vec3 dayBase = vec3(0.42, 0.88, 0.86);
        vec3 nightBase = vec3(0.24, 0.74, 0.96);
        vec3 col = mix(dayBase, nightBase, uNightMix);
        vec3 foam = mix(vec3(0.98, 1.0, 1.0), vec3(1.0, 0.92, 0.72), uNightMix * 0.5 + uBoost * 0.45);
        col = mix(col, foam, clamp(streaks * 0.65 + topCrest + bottomSplash, 0.0, 1.0));

        float alpha = edgeFade * (0.64 + streaks * 0.28 + bottomSplash * 0.25);
        gl_FragColor = vec4(col, alpha);
      }
    `
  })

  return { material, uniforms }
}

export interface GodRaysRig {
  readonly group: T.Group
  readonly setOpacity: (opacity: number, tint: T.Color) => void
}

/**
 * Soft volumetric diagonal sunbeams floating gently over the sunlit sanctuary
 */
export function createGodRays(): GodRaysRig {
  const grp = new T.Group()
  const materials: T.ShaderMaterial[] = []

  const raySpecs = [
    { x: -1.6, y: 5.8, z: -0.6, rTop: 0.7, rBot: 2.3, h: 12.5, rotZ: -0.34, rotX: 0.14 },
    { x: 1.8, y: 6.2, z: -1.8, rTop: 0.6, rBot: 2.1, h: 13.0, rotZ: -0.31, rotX: 0.12 },
    { x: -4.2, y: 5.4, z: 1.2, rTop: 0.5, rBot: 1.8, h: 11.5, rotZ: -0.36, rotX: 0.16 }
  ]

  for (const spec of raySpecs) {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: {
        uColor: { value: new T.Color('#fff1ca') },
        uOpacity: { value: 0.24 }
      },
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
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float fresnel = pow(abs(dot(vNormal, vView)), 1.9);
          float vertical = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
          float a = fresnel * vertical * uOpacity * 0.42;
          gl_FragColor = vec4(uColor, a);
        }
      `
    })
    materials.push(mat)
    const cone = new T.Mesh(new T.CylinderGeometry(spec.rTop, spec.rBot, spec.h, 24, 1, true), mat)
    cone.position.set(spec.x, spec.y, spec.z)
    cone.rotation.set(spec.rotX, 0, spec.rotZ)
    grp.add(cone)
  }

  return {
    group: grp,
    setOpacity(opacity: number, tint: T.Color) {
      grp.visible = opacity > 0.01
      for (const mat of materials) {
        mat.uniforms.uOpacity.value = opacity
        mat.uniforms.uColor.value.copy(tint)
      }
    }
  }
}

export interface CelestialParticlesRig {
  readonly stars: T.Points
  readonly fireflies: T.Points
  readonly update: (time: number, starOpacity: number, fireflyOpacity: number, dpr: number) => void
}

/**
 * Overhead twinkling starfield dome + glowing golden fireflies / pollen drifting above the island
 */
export function createStarfieldAndFireflies(): CelestialParticlesRig {
  // Deterministic PRNG so hydration / scene renders stay crisp & artifact-free
  let seed = 88421
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  // 1. Twinkling overhead starfield
  const starCount = 620
  const starPositions = new Float32Array(starCount * 3)
  const starPhases = new Float32Array(starCount)
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * TAU
    const phi = rand() * PI * 0.47
    const r = 46 + rand() * 8
    starPositions[i * 3] = sin(phi) * cos(theta) * r
    starPositions[i * 3 + 1] = cos(phi) * r
    starPositions[i * 3 + 2] = sin(phi) * sin(theta) * r
    starPhases[i] = rand() * 12
  }
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute('position', new T.BufferAttribute(starPositions, 3))
  starGeo.setAttribute('aPhase', new T.BufferAttribute(starPhases, 1))

  const starMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 }
    },
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vTwinkle;
      void main() {
        vTwinkle = 0.5 + 0.5 * sin(uTime * 1.85 + aPhase * 3.14);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (2.2 + mod(aPhase, 2.2)) * uPixelRatio * (44.0 / max(12.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vTwinkle * uOpacity;
        gl_FragColor = vec4(1.0, 0.96, 0.85, a);
      }
    `
  })
  const stars = new T.Points(starGeo, starMat)

  // 2. Drifting luminous fireflies / golden sanctuary motes
  const flyCount = 130
  const flyPositions = new Float32Array(flyCount * 3)
  const flySeeds = new Float32Array(flyCount)
  for (let i = 0; i < flyCount; i++) {
    const a = rand() * TAU
    const r = 1.4 + rand() * 11.5
    flyPositions[i * 3] = cos(a) * r
    flyPositions[i * 3 + 1] = 0.5 + rand() * 4.4
    flyPositions[i * 3 + 2] = sin(a) * r
    flySeeds[i] = rand() * 20
  }
  const flyGeo = new T.BufferGeometry()
  flyGeo.setAttribute('position', new T.BufferAttribute(flyPositions, 3))
  flyGeo.setAttribute('aSeed', new T.BufferAttribute(flySeeds, 1))

  const flyMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.35 },
      uPixelRatio: { value: 1 }
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vPulse;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.55 + aSeed) * 0.42;
        p.y += sin(uTime * 0.85 + aSeed * 1.4) * 0.28;
        p.z += cos(uTime * 0.48 + aSeed * 0.8) * 0.42;
        vPulse = 0.45 + 0.55 * sin(uTime * 2.4 + aSeed * 2.7);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (6.5 + mod(aSeed, 4.5)) * uPixelRatio * (12.0 / max(3.5, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vPulse;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float core = smoothstep(0.5, 0.04, d);
        vec3 col = mix(vec3(1.0, 0.82, 0.35), vec3(0.75, 1.0, 0.94), vPulse * 0.28);
        gl_FragColor = vec4(col, core * vPulse * uOpacity);
      }
    `
  })
  const fireflies = new T.Points(flyGeo, flyMat)

  return {
    stars,
    fireflies,
    update(time: number, starOpacity: number, fireflyOpacity: number, dpr: number) {
      stars.visible = starOpacity > 0.01
      starMat.uniforms.uTime.value = time
      starMat.uniforms.uOpacity.value = starOpacity
      starMat.uniforms.uPixelRatio.value = dpr

      fireflies.visible = fireflyOpacity > 0.01
      flyMat.uniforms.uTime.value = time
      flyMat.uniforms.uOpacity.value = fireflyOpacity
      flyMat.uniforms.uPixelRatio.value = dpr
    }
  }
}
