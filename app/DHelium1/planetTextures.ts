import * as T from 'three'

const { PI, sin, cos, sqrt } = Math

export type BiomeKind = 'meadow' | 'botanical' | 'rose' | 'spring' | 'ocean' | 'marble'

interface BiomePalette {
  readonly base: string
  readonly mid: string
  readonly accent: string
  readonly patch: string
  readonly highlight: string
}

const BIOME_PALETTES: Record<BiomeKind, BiomePalette> = {
  meadow: { base: '#79b968', mid: '#92cb78', accent: '#62a457', patch: '#d7e89b', highlight: '#a2dce2' },
  botanical: { base: '#6eb284', mid: '#86c496', accent: '#4e8f66', patch: '#d7ecc6', highlight: '#f2e8c9' },
  rose: { base: '#d99aa6', mid: '#e8b3bc', accent: '#c47c8e', patch: '#f6d8cc', highlight: '#ffe8d8' },
  spring: { base: '#71b98c', mid: '#8fd1a6', accent: '#529b76', patch: '#bce6fa', highlight: '#e7f8ff' },
  ocean: { base: '#0e2249', mid: '#173468', accent: '#091733', patch: '#2d579c', highlight: '#ffd984' },
  marble: { base: '#f3eadb', mid: '#fff8ec', accent: '#e2d2ba', patch: '#f8e6c6', highlight: '#e6c278' }
}

/**
 * Painted equirectangular biome albedo texture so every 3D planet feels
 * lovingly hand-illustrated like a Pixar / Little Prince globe!
 */
export function makeBiomeTexture(kind: BiomeKind, seedOffset = 0): T.CanvasTexture {
  const w = 512
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const p = BIOME_PALETTES[kind]

  // Soft latitudinal gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, p.mid)
  grad.addColorStop(0.35, p.base)
  grad.addColorStop(0.75, p.accent)
  grad.addColorStop(1, kind === 'ocean' ? '#071226' : p.accent)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Organic painterly continents / soft radial brush blotches (silky gouache blend, wrapped in X)
  const rand = (n: number) => T.MathUtils.seededRandom(4100 + seedOffset * 97 + n)
  const count = kind === 'marble' ? 24 : 38
  for (let i = 0; i < count; i++) {
    const cx = rand(i * 4) * w
    const cy = h * 0.14 + rand(i * 4 + 1) * h * 0.72
    const rx = 28 + rand(i * 4 + 2) * (kind === 'ocean' ? 76 : 58)
    const ry = rx * (0.48 + rand(i * 4 + 3) * 0.36)
    const col = new T.Color(i % 3 === 0 ? p.patch : i % 3 === 1 ? p.mid : p.accent)
    const alpha = kind === 'marble' ? 0.22 : 0.34
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`
    for (const shift of [-w, 0, w]) {
      ctx.save()
      ctx.translate(cx + shift, cy)
      ctx.rotate((rand(i + 9) - 0.5) * 0.7)
      ctx.scale(1, ry / rx)
      const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx)
      g.addColorStop(0, `rgba(${rgb},${alpha})`)
      g.addColorStop(0.65, `rgba(${rgb},${(alpha * 0.45).toFixed(3)})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, rx, 0, PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  // Signature detail layer per planet biome
  if (kind === 'ocean') {
    // Shimmering soft golden coastal dust & moonlit cloud bands
    ctx.globalAlpha = 0.28
    ctx.strokeStyle = p.highlight
    ctx.lineWidth = 2.2
    for (let i = 0; i < 9; i++) {
      const y = h * 0.18 + i * (h * 0.08)
      ctx.beginPath()
      for (let x = 0; x <= w; x += 16) {
        const yy = y + sin((x / w) * PI * 4 + i * 1.4) * 5
        if (x === 0) ctx.moveTo(x, yy)
        else ctx.lineTo(x, yy)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 0.55
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fff5d4' : '#b7d5ff'
      ctx.beginPath()
      ctx.arc(rand(i * 5 + 300) * w, rand(i * 5 + 301) * h, 0.8 + rand(i + 500) * 1.8, 0, PI * 2)
      ctx.fill()
    }
  } else if (kind === 'marble') {
    // Delicate gold-leaf veining curving gracefully across the heirloom marble globe
    ctx.globalAlpha = 0.32
    ctx.strokeStyle = p.highlight
    for (let i = 0; i < 8; i++) {
      ctx.lineWidth = 1.2 + rand(i + 80) * 1.8
      const startY = rand(i * 3 + 20) * h
      ctx.beginPath()
      for (let x = 0; x <= w; x += 12) {
        const yy = startY + sin((x / w) * PI * 2 + i) * 28 + cos((x / w) * PI * 6 + i * 2) * 8
        if (x === 0) ctx.moveTo(x, yy)
        else ctx.lineTo(x, yy)
      }
      ctx.stroke()
    }
  } else {
    // Soft painted meadow wildflowers / botanical speckles
    ctx.globalAlpha = 0.42
    const dots = ['#fffdf4', '#ffe285', '#ffcfc7', p.highlight]
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = dots[i % dots.length]
      ctx.beginPath()
      ctx.arc(rand(i * 3 + 600) * w, h * 0.1 + rand(i * 3 + 601) * h * 0.8, 1.2 + rand(i + 900) * 2.1, 0, PI * 2)
      ctx.fill()
    }
  }

  ctx.globalAlpha = 1
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

/** Tactile low-frequency relief bump map so directional sunlight sculpts each planet */
export function makeBumpTexture(seedOffset = 0): T.CanvasTexture {
  const w = 256
  const h = 128
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, w, h)
  const rand = (n: number) => T.MathUtils.seededRandom(7300 + seedOffset * 41 + n)
  for (let i = 0; i < 160; i++) {
    const x = rand(i * 3) * w
    const y = rand(i * 3 + 1) * h
    const r = 4 + rand(i * 3 + 2) * 16
    const shade = i % 2 === 0 ? 155 : 102
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(${shade},${shade},${shade},0.35)`)
    g.addColorStop(1, 'rgba(128,128,128,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, PI * 2)
    ctx.fill()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

/** Delicate translucent Saturn-style radial dust-band texture with subtle gaps */
export function makeRingTexture(primary: string, soft: string): T.CanvasTexture {
  const s = 256
  const canvas = document.createElement('canvas')
  canvas.width = s
  canvas.height = 16
  const ctx = canvas.getContext('2d')!
  const c1 = new T.Color(primary)
  const c2 = new T.Color(soft)
  const col = new T.Color()

  for (let x = 0; x < s; x++) {
    const u = x / (s - 1)
    const edgeFade = Math.sin(u * PI) ** 0.72
    const gap = Math.abs(u - 0.56) < 0.045 ? 0.14 : 1.0
    const wave = 0.55 + 0.45 * sin(u * PI * 22) * cos(u * PI * 7)
    const alpha = Math.max(0, Math.min(1, edgeFade * gap * (0.3 + 0.7 * wave)))
    col.copy(c2).lerp(c1, u * 0.65 + 0.25 * wave)
    ctx.fillStyle = `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},${alpha.toFixed(3)})`
    ctx.fillRect(x, 0, 1, 16)
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * True optical atmospheric corona (BackSide shell fading strictly to 0.0 at its outer edge!).
 * Eliminates hard white/blue "sticker" outlines and blooms softly around the planet limb.
 */
export function createAtmosphereShell(radius: number, hexColor: string, intensity = 0.72) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(hexColor) },
      uIntensity: { value: intensity }
    },
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 vN, vV;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vN, vV;
      uniform vec3 uColor;
      uniform float uIntensity;
      void main() {
        // On BackSide sphere, dot(vN, vV) is 0.0 at the exact outer silhouette edge
        // and negative toward the planet limb -> nDotV fades smoothly to ZERO at the rim!
        float nDotV = max(0.0, -dot(normalize(vN), normalize(vV)));
        float halo = pow(clamp(nDotV / 0.62, 0.0, 1.0), 3.6);
        gl_FragColor = vec4(uColor, halo * uIntensity);
      }
    `
  })
  return {
    mesh: new T.Mesh(new T.SphereGeometry(radius, 40, 28), mat),
    material: mat
  }
}

/** Delicate FrontSide inner Fresnel atmospheric rim kiss hugging the lit planet curve */
export function createInnerRimShell(radius: number, hexColor: string, intensity = 0.42) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      uColor: { value: new T.Color(hexColor) },
      uIntensity: { value: intensity }
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 vN, vV;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vN, vV;
      uniform vec3 uColor;
      uniform float uIntensity;
      void main() {
        float fresnel = pow(1.0 - max(0.0, dot(normalize(vN), normalize(vV))), 3.1);
        gl_FragColor = vec4(uColor, fresnel * uIntensity);
      }
    `
  })
  return {
    mesh: new T.Mesh(new T.SphereGeometry(radius, 40, 28), mat),
    material: mat
  }
}

/** Radial Saturn-style planetary dust ring mapped strictly from innerR -> outerR */
export function createPlanetaryRing(innerR: number, outerR: number, ringTex: T.CanvasTexture, opacity = 0.72) {
  const geo = new T.RingGeometry(innerR, outerR, 88, 1)
  const pos = geo.getAttribute('position')
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const r = sqrt(x * x + y * y)
    uv.setXY(i, (r - innerR) / Math.max(0.0001, outerR - innerR), 0.5)
  }
  const mat = new T.MeshBasicMaterial({
    map: ringTex,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.rotation.x = PI / 2
  return { mesh, geo, mat }
}

const UP_VEC = new T.Vector3(0, 1, 0)

/**
 * Seats any 3D prop (tree, flower, lantern, shrine, basket, lamb) flush on a
 * spherical planet surface oriented cleanly along the local surface normal!
 */
export function placeOnPlanet(
  parent: T.Object3D,
  child: T.Object3D,
  radius: number,
  polarRad: number,
  azimuthRad: number,
  sinkOffset = 0
) {
  const sinP = sin(polarRad)
  const dir = new T.Vector3(sinP * cos(azimuthRad), cos(polarRad), sinP * sin(azimuthRad)).normalize()
  child.position.copy(dir).multiplyScalar(radius - sinkOffset)
  child.quaternion.setFromUnitVectors(UP_VEC, dir)
  parent.add(child)
  return child
}
