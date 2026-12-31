import * as T from 'three'
import type { SkyAtmosphereConfig } from '@landingpage/app/DHelium5/constants'

const { PI, sin, cos, random } = Math
const TAU = PI * 2

export interface SkyDomeController {
  readonly mesh: T.Mesh
  readonly update: (time: number, sky: SkyAtmosphereConfig, dt: number) => void
  readonly dispose: () => void
}

export const createSkyDome = (initial: SkyAtmosphereConfig): SkyDomeController => {
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new T.Color(initial.skyZenith) },
    uMid: { value: new T.Color(initial.skyMid) },
    uHorizon: { value: new T.Color(initial.skyHorizon) },
    uNadir: { value: new T.Color(initial.skyNadir) },
    uSunColor: { value: new T.Color(initial.sunColor) },
    uSunDir: { value: new T.Vector3(...initial.sunDirection).normalize() },
    uSunGlow: { value: initial.sunGlowStrength },
    uStarStrength: { value: initial.starStrength },
    uAuroraStrength: { value: initial.auroraStrength }
  }

  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uNadir;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunGlow;
      uniform float uStarStrength;
      uniform float uAuroraStrength;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;

        vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uZenith, smoothstep(0.24, 0.85, h));
        sky = mix(uNadir, sky, smoothstep(-0.26, 0.04, h));

        // Soft Mie forward-scattering solar halo & subtle disk
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float wideGlow = pow(sunDot, 5.0) * 0.36;
        float coreGlow = pow(sunDot, 48.0) * 0.58;
        float disk = smoothstep(0.9965, 0.9992, sunDot) * 1.15;
        sky += uSunColor * (wideGlow + coreGlow + disk) * uSunGlow;

        // Crisp twinkling celestial stars visible in dusk/night sky
        if (uStarStrength > 0.01 && h > -0.05) {
          vec2 uv = vec2(atan(d.z, d.x) * 42.0, asin(clamp(d.y, -1.0, 1.0)) * 54.0);
          vec2 cell = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float rnd = hash(cell);
          if (rnd > 0.925) {
            float dist = length(f);
            float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 50.0);
            float star = smoothstep(0.14, 0.01, dist) * twinkle;
            vec3 starTint = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.94, 0.78), fract(rnd * 13.7));
            sky += starTint * star * uStarStrength * smoothstep(-0.02, 0.22, h) * 1.35;
          }
        }

        // Flowing GLSL silk aurora curtains sweeping dramatically across Chapter 04 twilight
        if (uAuroraStrength > 0.01 && h > 0.02) {
          float ang = atan(d.z, d.x);
          float w1 = sin(ang * 3.0 + uTime * 0.22 + h * 5.2) * 0.5 + 0.5;
          float w2 = cos(ang * 5.0 - uTime * 0.18 + h * 7.4) * 0.5 + 0.5;
          float waveShift = sin(ang * 2.0 + uTime * 0.12) * 0.06;
          float band1 = smoothstep(0.06 + waveShift, 0.20 + waveShift, h) * (1.0 - smoothstep(0.28 + waveShift, 0.56 + waveShift, h));
          float band2 = smoothstep(0.18 - waveShift, 0.30 - waveShift, h) * (1.0 - smoothstep(0.36 - waveShift, 0.64 - waveShift, h));
          float ribbon1 = pow(w1 * 0.72 + w2 * 0.28, 2.1) * band1;
          float ribbon2 = pow(w2 * 0.78 + w1 * 0.22, 2.4) * band2;
          vec3 aTeal = vec3(0.14, 0.96, 0.78);
          vec3 aCyan = vec3(0.22, 0.74, 1.0);
          vec3 aGold = vec3(1.0, 0.80, 0.36);
          vec3 col1 = mix(aTeal, aGold, smoothstep(0.42, 0.82, w2) * 0.48);
          vec3 col2 = mix(aCyan, aTeal, w1);
          sky += (col1 * ribbon1 * 1.15 + col2 * ribbon2 * 0.72) * uAuroraStrength;
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  })

  const geo = new T.SphereGeometry(165, 48, 32)
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  const targetSunDir = new T.Vector3()

  return {
    mesh,
    update: (time: number, sky: SkyAtmosphereConfig, dt: number) => {
      const k = 1 - Math.exp(-3.2 * Math.min(dt, 0.05))
      uniforms.uTime.value = time
      uniforms.uZenith.value.lerp(new T.Color(sky.skyZenith), k)
      uniforms.uMid.value.lerp(new T.Color(sky.skyMid), k)
      uniforms.uHorizon.value.lerp(new T.Color(sky.skyHorizon), k)
      uniforms.uNadir.value.lerp(new T.Color(sky.skyNadir), k)
      uniforms.uSunColor.value.lerp(new T.Color(sky.sunColor), k)
      targetSunDir.set(...sky.sunDirection).normalize()
      uniforms.uSunDir.value.lerp(targetSunDir, k).normalize()
      uniforms.uSunGlow.value = T.MathUtils.lerp(uniforms.uSunGlow.value, sky.sunGlowStrength, k)
      uniforms.uStarStrength.value = T.MathUtils.lerp(uniforms.uStarStrength.value, sky.starStrength, k)
      uniforms.uAuroraStrength.value = T.MathUtils.lerp(uniforms.uAuroraStrength.value, sky.auroraStrength, k)
    },
    dispose: () => {
      geo.dispose()
      mat.dispose()
    }
  }
}

export interface CloudSeaController {
  readonly group: T.Group
  readonly update: (time: number, sky: SkyAtmosphereConfig, dt: number) => void
  readonly dispose: () => void
}

export const createCloudSea = (initial: SkyAtmosphereConfig): CloudSeaController => {
  const group = new T.Group()
  group.name = 'volumetric_cloud_sea'

  // Custom shaded cloud puff material: sunlit creamy tops + tinted lavender/indigo undersides
  const uniforms = {
    uTopColor: { value: new T.Color(initial.cloudTop) },
    uBottomColor: { value: new T.Color(initial.cloudBottom) },
    uSunDir: { value: new T.Vector3(...initial.sunDirection).normalize() }
  }
  const cloudMat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vNormalW;
      void main() {
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      varying vec3 vNormalW;
      void main() {
        vec3 n = normalize(vNormalW);
        float up = n.y * 0.5 + 0.5;
        float sunWrap = clamp(dot(n, normalize(uSunDir)) * 0.45 + 0.55, 0.0, 1.0);
        vec3 base = mix(uBottomColor, uTopColor, smoothstep(0.18, 0.86, up));
        vec3 col = base * (0.86 + 0.24 * sunWrap);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  })

  const puffGeo = new T.IcosahedronGeometry(1, 2)
  const bankCount = 96
  const inst = new T.InstancedMesh(puffGeo, cloudMat, bankCount)
  const dummy = new T.Object3D()

  interface PuffData {
    x: number
    y: number
    z: number
    sx: number
    sy: number
    sz: number
    speed: number
    phase: number
  }

  const puffs: PuffData[] = []
  for (let i = 0; i < bankCount; i++) {
    const isFloor = i < 72
    if (isFloor) {
      // Sea of clouds strictly BELOW basket (tops stay below y = -4.2)
      const angle = (i * 2.39996) % TAU
      const radius = 3.5 + (i / 72) * 62
      const baseScale = 4.6 + (i % 6) * 1.4
      const sy = baseScale * 0.42
      const y = -9.6 - (i % 5) * 0.85 - sy * 0.4
      puffs.push({
        x: cos(angle) * radius,
        y,
        z: sin(angle) * radius - 8,
        sx: baseScale * (1.28 + (i % 3) * 0.18),
        sy,
        sz: baseScale * (0.95 + (i % 4) * 0.14),
        speed: 0.16 + (i % 5) * 0.04,
        phase: i * 0.72
      })
    } else {
      // Horizon background cloud banks strictly BEHIND balloon & islands (z <= -18)
      const idx = i - 72
      const spanX = -56 + (idx / 23) * 112
      const baseScale = 2.8 + (idx % 4) * 0.95
      puffs.push({
        x: spanX,
        y: -2.4 + (idx % 4) * 2.6,
        z: -22 - (idx % 5) * 7.5,
        sx: baseScale * (1.42 + (idx % 3) * 0.2),
        sy: baseScale * 0.42,
        sz: baseScale * 0.88,
        speed: 0.18 + (idx % 4) * 0.05,
        phase: i * 0.83
      })
    }
  }

  const applyPuffs = (time: number) => {
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i]
      const span = 140
      const shifted = (((p.x + time * p.speed + span * 0.5) % span) + span) % span - span * 0.5
      dummy.position.set(shifted, p.y + sin(time * 0.32 + p.phase) * 0.22, p.z)
      dummy.scale.set(p.sx, p.sy, p.sz)
      dummy.rotation.set(0, p.phase * 0.3, 0)
      dummy.updateMatrix()
      inst.setMatrixAt(i, dummy.matrix)
    }
    inst.instanceMatrix.needsUpdate = true
  }
  applyPuffs(0)
  group.add(inst)

  const targetSunDir = new T.Vector3()
  return {
    group,
    update: (time: number, sky: SkyAtmosphereConfig, dt: number) => {
      const k = 1 - Math.exp(-3.2 * Math.min(dt, 0.05))
      uniforms.uTopColor.value.lerp(new T.Color(sky.cloudTop), k)
      uniforms.uBottomColor.value.lerp(new T.Color(sky.cloudBottom), k)
      targetSunDir.set(...sky.sunDirection).normalize()
      uniforms.uSunDir.value.lerp(targetSunDir, k).normalize()
      applyPuffs(time)
    },
    dispose: () => {
      puffGeo.dispose()
      cloudMat.dispose()
    }
  }
}

export interface SkyIslandsController {
  readonly group: T.Group
  readonly update: (time: number, nightFactor?: number) => void
  readonly dispose: () => void
}

export const createSkyIslands = (): SkyIslandsController => {
  const group = new T.Group()
  group.name = 'floating_sky_islands'

  const rockMat = new T.MeshStandardMaterial({ color: '#a58c79', roughness: 0.92, flatShading: true })
  const mossMat = new T.MeshStandardMaterial({ color: '#7cab89', roughness: 0.86, flatShading: true })
  const plasterMat = new T.MeshStandardMaterial({ color: '#fbf1dd', roughness: 0.72 })
  const roofMat = new T.MeshStandardMaterial({ color: '#c97655', roughness: 0.68 })
  const sailMat = new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.78, side: T.DoubleSide })
  const mistMat = new T.MeshBasicMaterial({
    color: '#dff4f5',
    transparent: true,
    opacity: 0.42,
    side: T.DoubleSide,
    depthWrite: false
  })
  const treeColors = ['#66997a', '#87b88d', '#d9a48d'] as const
  const treeMats = treeColors.map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.84, flatShading: true }))

  const islandConfigs: readonly {
    pos: readonly [number, number, number]
    scale: number
    hasWindmill: boolean
    hasWaterfall: boolean
  }[] = [
    { pos: [-16, -2.5, -24], scale: 1.45, hasWindmill: true, hasWaterfall: true },
    { pos: [19, -4.0, -30], scale: 1.75, hasWindmill: false, hasWaterfall: true },
    { pos: [-26, 2.2, -38], scale: 1.15, hasWindmill: false, hasWaterfall: false },
    { pos: [28, 3.6, -42], scale: 1.25, hasWindmill: true, hasWaterfall: false }
  ]

  const rotors: T.Group[] = []
  const islands: { mesh: T.Group; baseY: number; phase: number }[] = []

  islandConfigs.forEach((cfg, idx) => {
    const island = new T.Group()
    island.position.set(...cfg.pos)
    island.scale.setScalar(cfg.scale)

    // Faceted tapered underside rock
    const rockGeo = new T.ConeGeometry(2.6, 3.8, 9, 2)
    rockGeo.rotateX(PI)
    const rPos = rockGeo.attributes.position
    for (let i = 0; i < rPos.count; i++) {
      const y = rPos.getY(i)
      if (y < 1.8) {
        rPos.setX(i, rPos.getX(i) * (0.86 + 0.24 * sin(i * 3.1 + idx)))
        rPos.setZ(i, rPos.getZ(i) * (0.86 + 0.24 * cos(i * 2.7 + idx)))
      }
    }
    rockGeo.computeVertexNormals()
    const rock = new T.Mesh(rockGeo, rockMat)
    rock.position.y = -1.9
    island.add(rock)

    // Lush domed meadow top
    const topGeo = new T.CylinderGeometry(2.52, 2.75, 0.55, 10)
    const top = new T.Mesh(topGeo, mossMat)
    top.position.y = 0.22
    island.add(top)

    // Stylized trees
    const treeGeo = new T.IcosahedronGeometry(0.58, 1)
    for (let t = 0; t < 4; t++) {
      const a = t * 1.55 + idx * 0.7
      const r = 1.15 + (t % 2) * 0.45
      const crown = new T.Mesh(treeGeo, treeMats[(t + idx) % treeMats.length])
      crown.position.set(cos(a) * r, 0.92 + (t % 2) * 0.22, sin(a) * r)
      crown.scale.set(1, 1.25, 1)
      island.add(crown)
    }

    // Miniature windmill cottage (secular European sky-island charm!)
    if (cfg.hasWindmill) {
      const tower = new T.Mesh(new T.CylinderGeometry(0.45, 0.68, 1.85, 8), plasterMat)
      tower.position.set(0, 1.38, 0)
      island.add(tower)
      const cap = new T.Mesh(new T.ConeGeometry(0.62, 0.68, 8), roofMat)
      cap.position.set(0, 2.58, 0)
      island.add(cap)

      const rotor = new T.Group()
      rotor.position.set(0, 1.98, 0.58)
      for (let b = 0; b < 4; b++) {
        const blade = new T.Mesh(new T.PlaneGeometry(0.24, 1.18), sailMat)
        blade.position.set(cos((b * PI) / 2) * 0.62, sin((b * PI) / 2) * 0.62, 0)
        blade.rotation.z = (b * PI) / 2 + PI / 2
        rotor.add(blade)
      }
      island.add(rotor)
      rotors.push(rotor)
    }

    // Shimmering ribbon waterfall of mist
    if (cfg.hasWaterfall) {
      const fall = new T.Mesh(new T.PlaneGeometry(0.62, 5.2), mistMat)
      fall.position.set(1.65, -2.2, 1.65)
      fall.rotation.y = PI / 4
      island.add(fall)
    }

    group.add(island)
    islands.push({ mesh: island, baseY: cfg.pos[1], phase: idx * 1.9 })
  })

  const dayTreeColors = ['#5f9473', '#7cae83', '#cf967c'] as const
  const nightTreeColors = ['#1f3a3e', '#26444b', '#3b374d'] as const
  const dayMoss = new T.Color('#70a17d')
  const nightMoss = new T.Color('#233a44')
  const dayRock = new T.Color('#9a806c')
  const nightRock = new T.Color('#272b42')
  const dayPlaster = new T.Color('#f5e8ce')
  const nightPlaster = new T.Color('#4a5575')
  const daySail = new T.Color('#f7eed8')
  const nightSail = new T.Color('#6a7696')
  const targetCol = new T.Color()

  return {
    group,
    update: (time: number, nightFactor = 0) => {
      for (const r of rotors) r.rotation.z = time * 0.65
      for (const isl of islands) {
        isl.mesh.position.y = isl.baseY + sin(time * 0.42 + isl.phase) * 0.35
      }
      mossMat.color.copy(dayMoss).lerp(nightMoss, nightFactor)
      rockMat.color.copy(dayRock).lerp(nightRock, nightFactor)
      plasterMat.color.copy(dayPlaster).lerp(nightPlaster, nightFactor)
      sailMat.color.copy(daySail).lerp(nightSail, nightFactor)
      treeMats.forEach((m, i) => {
        m.color.set(dayTreeColors[i]).lerp(targetCol.set(nightTreeColors[i]), nightFactor)
      })
    },
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
    }
  }
}

interface WishLanternEntry {
  readonly group: T.Group
  readonly paperMat: T.MeshStandardMaterial
  readonly flameMat: T.MeshBasicMaterial
  readonly halo: T.Sprite
  x: number
  y: number
  z: number
  speed: number
  phase: number
  active: boolean
  userLaunched: boolean
}

export interface WishLanternPool {
  readonly group: T.Group
  readonly launchOne: () => void
  readonly update: (time: number, dt: number, ambientVisibility: number) => void
  readonly dispose: () => void
}

export const createWishLanternPool = (glowTex: T.CanvasTexture): WishLanternPool => {
  const group = new T.Group()
  group.name = 'sky_wish_lanterns'

  const paperGeo = new T.CylinderGeometry(0.16, 0.11, 0.38, 6, 1, true)
  const rimGeo = new T.TorusGeometry(0.11, 0.012, 6, 18)
  rimGeo.rotateX(PI / 2)
  const rimMat = new T.MeshStandardMaterial({ color: '#7a4b26', roughness: 0.7 })

  const lanterns: WishLanternEntry[] = Array.from({ length: 18 }, (_, i) => {
    const g = new T.Group()
    const paperMat = new T.MeshStandardMaterial({
      color: '#ffecd0',
      emissive: new T.Color('#ff9b38'),
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.9,
      roughness: 0.65,
      side: T.DoubleSide
    })
    const body = new T.Mesh(paperGeo, paperMat)
    g.add(body)
    const rim = new T.Mesh(rimGeo, rimMat)
    rim.position.y = -0.19
    g.add(rim)
    const flameMat = new T.MeshBasicMaterial({ color: '#fff3c4' })
    const flame = new T.Mesh(new T.SphereGeometry(0.055, 8, 8), flameMat)
    flame.position.y = -0.09
    g.add(flame)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color: '#ffb758',
        opacity: 0.56,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    halo.scale.setScalar(1.35)
    g.add(halo)

    // Keep radius strictly outside balloon & basket clearance (r >= 3.2)
    const angle = (i / 18) * TAU
    const rad = 3.6 + (i % 4) * 1.9
    const y = -2 + (i % 6) * 2.2
    g.position.set(cos(angle) * rad, y, sin(angle) * rad - 2.4)
    g.visible = false
    group.add(g)

    return {
      group: g,
      paperMat,
      flameMat,
      halo,
      x: cos(angle) * rad,
      y,
      z: sin(angle) * rad - 2.4,
      speed: 0.42 + (i % 5) * 0.14,
      phase: i * 1.13,
      active: i < 12,
      userLaunched: false
    }
  })

  const launchOne = () => {
    const slot = lanterns.find((l) => !l.userLaunched) ?? lanterns[0]
    const side = random() > 0.5 ? 1 : -1
    slot.x = side * (1.55 + random() * 0.9)
    slot.y = 0.85
    slot.z = 0.9 + random() * 0.8
    slot.speed = 1.05 + random() * 0.35
    slot.active = true
    slot.userLaunched = true
    slot.group.position.set(slot.x, slot.y, slot.z)
    slot.group.visible = true
  }

  return {
    group,
    launchOne,
    update: (time: number, dt: number, ambientVisibility: number) => {
      const safeDt = Math.min(dt, 0.05)
      for (const l of lanterns) {
        const show = l.userLaunched || ambientVisibility > 0.04
        if (!show) {
          l.group.visible = false
          continue
        }
        l.group.visible = true
        l.y += l.speed * safeDt
        if (l.y > 12.5) {
          if (l.userLaunched) {
            l.userLaunched = false
            l.y = -2.0
            l.speed = 0.45 + random() * 0.18
            const a = random() * TAU
            l.x = cos(a) * (3.8 + random() * 4.2)
            l.z = sin(a) * (3.8 + random() * 4.2) - 2.2
          } else {
            l.y = -3.2
          }
        }
        const swayX = sin(time * 0.65 + l.phase) * 0.28
        const swayZ = cos(time * 0.55 + l.phase) * 0.22
        l.group.position.set(l.x + swayX, l.y, l.z + swayZ)
        l.group.rotation.y = time * 0.2 + l.phase

        const fadeIn = T.MathUtils.smoothstep(l.y, -3.2, -0.5)
        const fadeOut = 1 - T.MathUtils.smoothstep(l.y, 9.2, 12.5)
        const alpha = (l.userLaunched ? 1.0 : ambientVisibility) * fadeIn * fadeOut
        l.paperMat.opacity = alpha * 0.92
        l.paperMat.emissiveIntensity = 0.85 + 0.35 * sin(time * 6 + l.phase)
        l.halo.material.opacity = alpha * 0.56
      }
    },
    dispose: () => {
      paperGeo.dispose()
      rimGeo.dispose()
      rimMat.dispose()
      for (const l of lanterns) {
        l.paperMat.dispose()
        l.flameMat.dispose()
        l.halo.material.dispose()
      }
    }
  }
}

export interface WeatherAtmosphereController {
  readonly group: T.Group
  readonly update: (time: number, dt: number, sky: SkyAtmosphereConfig) => void
  readonly dispose: () => void
}

export const createWeatherAtmosphere = (glowTex: T.CanvasTexture, petalTex: T.CanvasTexture): WeatherAtmosphereController => {
  const group = new T.Group()
  group.name = 'weather_and_wildlife'

  // 1. Floating daisy petals
  const petalCount = 54
  const petalGeo = new T.PlaneGeometry(0.18, 0.24)
  const petalMat = new T.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    opacity: 0.85,
    side: T.DoubleSide,
    depthWrite: false
  })
  const petalsInst = new T.InstancedMesh(petalGeo, petalMat, petalCount)
  const petalData = Array.from({ length: petalCount }, (_, i) => ({
    x: (random() - 0.5) * 18,
    y: (random() - 0.5) * 11 + 1.5,
    z: -1.5 - random() * 9.5,
    spd: 0.45 + random() * 0.5,
    phase: i * 0.85
  }))
  group.add(petalsInst)

  // 2. Silky diagonal rain streaks ("Buồn" mood)
  const rainCount = 240
  const rainPositions = new Float32Array(rainCount * 6)
  for (let i = 0; i < rainCount; i++) {
    const rx = (random() - 0.5) * 20
    const ry = (random() - 0.5) * 14 + 2
    const rz = (random() - 0.5) * 14
    rainPositions[i * 6] = rx
    rainPositions[i * 6 + 1] = ry
    rainPositions[i * 6 + 2] = rz
    rainPositions[i * 6 + 3] = rx - 0.14
    rainPositions[i * 6 + 4] = ry - 0.72
    rainPositions[i * 6 + 5] = rz
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(rainPositions, 3))
  const rainMat = new T.LineBasicMaterial({
    color: '#cde4f5',
    transparent: true,
    opacity: 0
  })
  const rainLines = new T.LineSegments(rainGeo, rainMat)
  group.add(rainLines)

  // 3. Dusk & Night glowing golden firefly orbs
  const flyCount = 48
  const flyPos = new Float32Array(flyCount * 3)
  const flyBase = Array.from({ length: flyCount }, (_, i) => ({
    x: (random() - 0.5) * 16,
    y: (random() - 0.5) * 9 + 2,
    z: (random() - 0.5) * 12,
    phase: i * 1.17
  }))
  const flyGeo = new T.BufferGeometry()
  flyGeo.setAttribute('position', new T.BufferAttribute(flyPos, 3))
  const flyMat = new T.PointsMaterial({
    map: glowTex,
    color: '#ffe088',
    size: 0.36,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  const flies = new T.Points(flyGeo, flyMat)
  group.add(flies)

  // 4. Stylized origami gliding paper birds circling gracefully in the horizon
  const birdMat = new T.MeshStandardMaterial({ color: '#fff9ee', roughness: 0.65, side: T.DoubleSide })
  const wingGeo = new T.BufferGeometry()
  wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.18, 0.32, 0.04, -0.06, 0, 0, -0.18], 3))
  wingGeo.computeVertexNormals()
  const birds = Array.from({ length: 7 }, (_, i) => {
    const bird = new T.Group()
    const leftWing = new T.Mesh(wingGeo, birdMat)
    const rightWing = new T.Mesh(wingGeo, birdMat)
    rightWing.scale.x = -1
    bird.add(leftWing, rightWing)
    group.add(bird)
    return {
      bird,
      leftWing,
      rightWing,
      radius: 9.5 + (i % 3) * 3.8,
      height: 1.8 + (i % 4) * 1.35,
      speed: 0.19 + (i % 3) * 0.04,
      offset: (i / 7) * TAU
    }
  })

  const dummy = new T.Object3D()

  return {
    group,
    update: (time: number, dt: number, sky: SkyAtmosphereConfig) => {
      const safeDt = Math.min(dt, 0.05)

      // Update petals
      petalMat.opacity = T.MathUtils.damp(petalMat.opacity, sky.petalStrength * 0.85, 3.0, safeDt)
      petalsInst.visible = petalMat.opacity > 0.02
      if (petalsInst.visible) {
        for (let i = 0; i < petalCount; i++) {
          const p = petalData[i]
          p.x += (0.5 + 0.25 * sin(time + p.phase)) * safeDt
          p.y -= p.spd * safeDt * 0.65
          if (p.x > 10) p.x = -10
          if (p.y < -4.5) p.y = 7.5
          dummy.position.set(p.x, p.y, p.z + sin(time * 0.9 + p.phase) * 0.6)
          dummy.rotation.set(time * 1.1 + p.phase, time * 0.8 + p.phase, p.phase)
          dummy.scale.setScalar(0.85 + (i % 3) * 0.15)
          dummy.updateMatrix()
          petalsInst.setMatrixAt(i, dummy.matrix)
        }
        petalsInst.instanceMatrix.needsUpdate = true
      }

      // Update silky rain streaks
      rainMat.opacity = T.MathUtils.damp(rainMat.opacity, sky.rainStrength * 0.36, 3.0, safeDt)
      rainLines.visible = rainMat.opacity > 0.01
      if (rainLines.visible) {
        const arr = rainGeo.attributes.position.array as Float32Array
        for (let i = 0; i < rainCount; i++) {
          let y = arr[i * 6 + 1] - 11.5 * safeDt
          let x = arr[i * 6] - 1.8 * safeDt
          if (y < -5.5) {
            y = 8.5
            x = (random() - 0.5) * 20
          }
          arr[i * 6] = x
          arr[i * 6 + 1] = y
          arr[i * 6 + 3] = x - 0.14
          arr[i * 6 + 4] = y - 0.72
        }
        rainGeo.attributes.position.needsUpdate = true
      }

      // Update fireflies
      flyMat.opacity = T.MathUtils.damp(flyMat.opacity, sky.fireflyStrength * 0.86, 2.8, safeDt)
      flies.visible = flyMat.opacity > 0.02
      if (flies.visible) {
        const arr = flyGeo.attributes.position.array as Float32Array
        for (let i = 0; i < flyCount; i++) {
          const b = flyBase[i]
          arr[i * 3] = b.x + sin(time * 0.48 + b.phase) * 1.1
          arr[i * 3 + 1] = b.y + cos(time * 0.62 + b.phase) * 0.75
          arr[i * 3 + 2] = b.z + sin(time * 0.38 + b.phase * 1.3) * 0.9
        }
        flyGeo.attributes.position.needsUpdate = true
      }

      // Update origami gliding birds
      for (const b of birds) {
        const a = time * b.speed + b.offset
        b.bird.position.set(cos(a) * b.radius, b.height + sin(time * 0.9 + b.offset) * 0.45, sin(a) * b.radius - 3)
        b.bird.rotation.y = -a
        const flap = sin(time * 4.8 + b.offset * 3) * 0.48
        b.leftWing.rotation.z = flap
        b.rightWing.rotation.z = -flap
      }
    },
    dispose: () => {
      petalGeo.dispose()
      petalMat.dispose()
      rainGeo.dispose()
      rainMat.dispose()
      flyGeo.dispose()
      flyMat.dispose()
      wingGeo.dispose()
      birdMat.dispose()
    }
  }
}
