import * as T from 'three'
import { cushion } from '../A/cloud'
import { batch } from '../batch'
import { butterflies } from '../butterflies'
import { meadow } from '../meadow'
import { group, type models } from '../models'

const ease = T.MathUtils.smoothstep

export function gardenAtmosphere(scene: T.Scene, camera: T.PerspectiveCamera, glow: T.Texture) {
  const beforeCount = camera.children.length
  const drawLandscape = meadow(camera)

  // Keep sky dome & 5 meadow ridges strictly behind the reading veil so 3D props stay crisp
  const meadowChildren = camera.children.slice(beforeCount)
  meadowChildren.forEach((child, idx) => {
    if (!(child instanceof T.Mesh)) return
    const mat = child.material as T.ShaderMaterial
    child.renderOrder = idx === 0 ? -100 : -30 + idx
    mat.depthTest = false
    mat.depthWrite = false
  })

  // Soft volumetric god-rays / sun shafts angled gently across the sanctuary
  const rayUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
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
        uniform float uTime, uNight, uCenter;
        void main() {
          vec2 p = vec2(vUv.x - uCenter, vUv.y - 1.05);
          float diag = p.x * 0.88 - p.y * 0.42;
          float beam1 = exp(-pow((diag + 0.08 + sin(uTime * 0.25) * 0.03) * 6.5, 2.0));
          float beam2 = exp(-pow((diag - 0.16 + cos(uTime * 0.21) * 0.04) * 8.2, 2.0));
          float beam3 = exp(-pow((diag + 0.34 + sin(uTime * 0.18 + 1.4) * 0.03) * 9.5, 2.0));
          float verticalFade = smoothstep(-0.15, 0.95, vUv.y);
          float strength = (beam1 * 0.55 + beam2 * 0.35 + beam3 * 0.28) * verticalFade;
          vec3 dayColor = vec3(1.0, 0.91, 0.68);
          vec3 nightColor = vec3(0.45, 0.62, 0.95);
          vec3 col = mix(dayColor, nightColor, uNight);
          float alpha = strength * mix(0.14, 0.075, uNight);
          gl_FragColor = vec4(col, alpha);
        }
      `
    })
  )
  rays.frustumCulled = false
  rays.renderOrder = -15
  camera.add(rays)

  // Translucent reading veil softens ONLY the sky & hills behind the active text column
  const veilUniforms = {
    center: { value: 0.72 },
    night: { value: 0 },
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
        uniform float center, night, mobile;
        void main() {
          float side = smoothstep(0.06, 0.52, abs(st.x - center));
          float mask = mix(side, 0.14, mobile);
          vec3 dayTint = vec3(1.0, 0.98, 0.945);
          vec3 nightTint = vec3(0.024, 0.055, 0.13);
          vec3 tint = mix(dayTint, nightTint, night);
          float strength = mix(0.76, 0.56, night);
          gl_FragColor = vec4(tint, mask * strength);
        }
      `
    })
  )
  veil.frustumCulled = false
  veil.renderOrder = -10
  camera.add(veil)

  // Twinkling 3D starfield illuminating the Night Garden sky
  const starCount = 210
  const seed = (n: number) => T.MathUtils.seededRandom(910 + n)
  const starPos = new Float32Array(starCount * 3)
  const starSize = new Float32Array(starCount)
  const starPhase = new Float32Array(starCount)
  for (let i = 0; i < starCount; i++) {
    const theta = (seed(i * 4) - 0.5) * Math.PI * 1.15
    const phi = 0.06 + seed(i * 4 + 1) * 0.72
    const r = 16 + seed(i * 4 + 2) * 14
    starPos[i * 3] = Math.sin(theta) * Math.cos(phi) * r
    starPos[i * 3 + 1] = Math.sin(phi) * r * 0.8 + 0.6
    starPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r
    starSize[i] = 10 + seed(i * 4 + 3) * 18
    starPhase[i] = seed(i * 5 + 1) * Math.PI * 2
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
          vTwinkle = 0.55 + 0.45 * sin(uTime * 1.85 + aPhase);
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
          vec3 col = mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.9, 0.62), vTwinkle);
          gl_FragColor = vec4(col, tex.a * uNight * (0.35 + 0.65 * vTwinkle));
        }
      `
    })
  )
  scene.add(starField)

  // Gentle diagonal shooting star streak in Night Garden
  const shootGeo = new T.PlaneGeometry(3.2, 0.05)
  const shootMat = new T.MeshBasicMaterial({
    color: '#ffebb0',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const shootingStar = new T.Mesh(shootGeo, shootMat)
  shootingStar.rotation.z = -0.36
  scene.add(shootingStar)

  // Volumetric layered 3D cloud banks (opaque soft-lit spheres avoid double-blend seams)
  const cloudBanks: { mesh: T.Group; baseX: number; baseY: number; baseZ: number; speed: number }[] = []
  const bankMat = new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.96, metalness: 0 })
  const bankSpecs: readonly [number, number, number, number][] = [
    [-6.2, -2.4, -7.2, 1.4],
    [5.8, -1.8, -8.8, 1.65],
    [-4.8, 2.3, -9.5, 1.15],
    [6.4, 2.9, -11.2, 1.35],
    [0.6, -3.5, -6.4, 1.55]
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
    cloudBanks.push({ mesh: bank, baseX: bx, baseY: by, baseZ: bz, speed: 0.16 + (i % 3) * 0.06 })
  }

  // Sweeping golden stardust spline ribbon guiding the eye around the sanctuary
  const ribbonCurve = new T.CatmullRomCurve3([
    new T.Vector3(-4.2, -0.4, -2.2),
    new T.Vector3(-2.4, 1.5, -1.4),
    new T.Vector3(0.0, 2.1, -2.8),
    new T.Vector3(2.8, 0.8, -1.5),
    new T.Vector3(4.1, -1.0, -2.4)
  ])
  const ribbonGeo = new T.TubeGeometry(ribbonCurve, 90, 0.014, 6, false)
  const ribbonMat = new T.MeshBasicMaterial({
    color: '#ffcf6b',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const stardustRibbon = new T.Mesh(ribbonGeo, ribbonMat)
  scene.add(stardustRibbon)

  // Midground drifting golden pollen motes & fireflies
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
    size: 0.2,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.38
  })
  const motes = new T.Points(moteGeo, moteMat)
  scene.add(motes)

  // Subtle out-of-focus foreground bokeh dust drifting gently past the lens
  const bokehCount = 16
  const bokehPos = new Float32Array(bokehCount * 3)
  for (let i = 0; i < bokehCount; i++) {
    bokehPos[i * 3] = (seed(i * 6 + 60) - 0.5) * 9.5
    bokehPos[i * 3 + 1] = (seed(i * 6 + 61) - 0.5) * 5.2
    bokehPos[i * 3 + 2] = 2.1 + seed(i * 6 + 62) * 2.2
  }
  const bokehGeo = new T.BufferGeometry()
  bokehGeo.setAttribute('position', new T.BufferAttribute(bokehPos, 3))
  const bokehMat = new T.PointsMaterial({
    color: '#ffe8a8',
    size: 0.62,
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.16
  })
  const bokeh = new T.Points(bokehGeo, bokehMat)
  scene.add(bokeh)

  const dayCloudColor = new T.Color('#fff8ea')
  const duskCloudColor = new T.Color('#ffd3bc')
  const nightCloudColor = new T.Color('#132648')

  return (
    p: number,
    t: number,
    lookX: number,
    night: number,
    center: number,
    aspect: number,
    mood: number,
    isMobile: boolean
  ) => {
    drawLandscape(p, t, lookX, night, center, aspect, mood / 4)
    rayUniforms.uTime.value = t
    rayUniforms.uNight.value = night
    rayUniforms.uCenter.value = center
    veilUniforms.center.value = center
    veilUniforms.night.value = night
    veilUniforms.mobile.value = isMobile ? 1 : 0

    starUniforms.uTime.value = t
    starUniforms.uNight.value = night

    // Subtle shooting star cycling across the upper right sky every ~7 seconds during Night Garden
    const cycle = (t * 0.16) % 1
    if (night > 0.35 && cycle < 0.14) {
      const u = cycle / 0.14
      shootingStar.visible = true
      shootingStar.position.set(4.5 - u * 8.5, 4.2 - u * 3.1, -9.5)
      shootMat.opacity = night * Math.sin(u * Math.PI) * 0.72
    } else {
      shootingStar.visible = false
    }

    const duskFactor = ease(p, 1.15, 2.25) * (1 - ease(p, 2.45, 3.0))
    bankMat.color.copy(dayCloudColor).lerp(duskCloudColor, duskFactor).lerp(nightCloudColor, night)
    cloudBanks.forEach(({ mesh, baseX, baseY, baseZ, speed }, i) => {
      mesh.position.set(
        baseX + Math.sin(t * speed + i * 1.4) * 0.45 - (p - 2) * 0.22 * (i % 2 ? 1 : -1),
        baseY + Math.cos(t * speed * 0.7 + i) * 0.16,
        baseZ
      )
    })

    stardustRibbon.rotation.y = Math.sin(t * 0.14 + p * 0.6) * 0.16
    stardustRibbon.position.y = Math.sin(t * 0.25) * 0.15
    ribbonMat.opacity = 0.2 + night * 0.32
    ribbonMat.color.set(night > 0.45 ? '#ffe399' : '#f7ba40')

    motes.rotation.y = t * 0.022 + p * 0.15
    motes.position.y = Math.sin(t * 0.45) * 0.12
    moteMat.opacity = 0.28 + night * 0.6
    moteMat.size = 0.18 + night * 0.15
    moteMat.color.set(night > 0.45 ? '#ffe79f' : '#f7ba42')

    bokeh.position.x = lookX * 0.55 + Math.sin(t * 0.18) * 0.35
    bokeh.position.y = Math.cos(t * 0.22) * 0.18
    bokehMat.opacity = 0.12 + night * 0.14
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

  // Daytime daisy clusters anchored directly inside the cloud terrace
  const daySprigs: T.Group[] = []
  const spots: readonly [number, number, number, number, number][] = [
    [-2.08, 0.24, 0.62, 0.17, -0.34],
    [-1.72, 0.64, 0.52, 0.15, -0.22],
    [1.98, -0.38, 0.66, 0.16, 0.3],
    [-1.4, -0.58, 0.72, 0.17, -0.25],
    [1.52, 0.72, 0.48, 0.14, 0.28],
    [-0.18, 0.84, 0.42, 0.13, 0.08]
  ]
  for (const [x, z, h, size, lean] of spots) {
    const dir = Math.sign(x) || 1
    const stem = group(pedestal, x, -0.1, z)
    cord(
      stem,
      '#84a36d',
      [
        [0, 0, 0],
        [dir * 0.06, h * 0.54, 0.03],
        [dir * 0.14, h, 0.05]
      ],
      0.015
    )
    ball(stem, '#6d945c', dir * 0.02, h * 0.42, 0.03, 0.11, 0.044, 0.05).rotation.z = dir * 0.58
    batch(stem)
    const bloom = daisy(stem, dir * 0.14, h, 0.05, size)
    bloom.rotation.set(-0.32, -dir * 0.28, lean)
    daySprigs.push(stem)
  }

  // Luminous Night Garden cosmos daisy ring blooming around the cloud in Chapter 3
  const nightBlooms = group(pedestal)
  const cosmosSpecs: readonly [number, number, number, number][] = [
    [-2.22, 0.44, 1.08, 0.23],
    [-1.86, 0.72, 0.82, 0.19],
    [2.18, 0.38, 1.12, 0.24],
    [1.8, -0.46, 0.92, 0.2],
    [-1.6, -0.56, 1.0, 0.2],
    [0.14, -0.82, 0.86, 0.18],
    [1.22, 0.78, 0.74, 0.17],
    [-1.08, 0.82, 0.72, 0.16]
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
    aura.scale.setScalar(size * 4.9)
    stem.add(aura)
    return { stem, aura }
  })

  // Ground shadow under pedestal
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6.4, 3.9),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.3, color: '#8f5f24', depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -0.92, 0)
  pedestal.add(shadow)

  const basketShadow = new T.Mesh(
    new T.PlaneGeometry(2.4, 1.6),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.28, color: '#6b4218', depthWrite: false })
  )
  basketShadow.rotation.x = -Math.PI / 2
  basketShadow.position.set(-0.46, 0.56, 0.02)
  pedestal.add(basketShadow)

  const lambShadow = new T.Mesh(
    new T.PlaneGeometry(1.5, 1.1),
    new T.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.25, color: '#6b4218', depthWrite: false })
  )
  lambShadow.rotation.x = -Math.PI / 2
  lambShadow.position.set(1.76, 0.56, 0.45)
  pedestal.add(lambShadow)

  return {
    pedestal,
    update(t: number, night: number, basketX: number, basketZ: number, lambX: number, lambZ: number) {
      mat.uniforms.sunrise.value = night
      daySprigs.forEach((s, i) => {
        s.rotation.z = 0.045 * Math.sin(t * 1.2 + i)
      })
      nightBlooms.visible = night > 0.02
      if (nightBlooms.visible) {
        cosmosNodes.forEach(({ stem, aura }, i) => {
          stem.scale.setScalar(0.35 + 0.65 * night)
          stem.rotation.z = 0.06 * Math.sin(t * 1.35 + i * 1.3)
          aura.material.opacity = night * (0.4 + 0.16 * Math.sin(t * 2.1 + i))
        })
      }
      mirrorPool.visible = night > 0.05
      mirrorPool.position.set(basketX - pedestal.position.x, 0.58, basketZ - pedestal.position.z)
      mirrorPool.material.opacity = night * (0.28 + 0.08 * Math.sin(t * 1.6))

      shadow.material.opacity = (1 - night * 0.72) * 0.28
      basketShadow.position.set(basketX - pedestal.position.x, 0.56, basketZ - pedestal.position.z)
      basketShadow.material.opacity = (1 - night * 0.55) * 0.26
      lambShadow.position.set(lambX - pedestal.position.x, 0.56, lambZ - pedestal.position.z)
      lambShadow.material.opacity = (1 - night * 0.55) * 0.24
    }
  }
}

export function gardenButterflies(stage: T.Group) {
  const flutter = butterflies(stage)
  return (p: number, t: number, night: number) => {
    const dayPhase = p < 2.2 ? ease(p, 0, 0.6) * 0.92 : ease(p, 3.25, 4.0)
    flutter(dayPhase * (1 - night * 0.8), t)
  }
}
