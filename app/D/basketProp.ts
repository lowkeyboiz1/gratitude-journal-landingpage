import * as T from 'three'
import { batch } from '../batch'
import { group, type models } from '../models'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const ease = T.MathUtils.smoothstep

function basketWallProfile(v: number): { y: number; r: number } {
  const y = -0.74 + v * 1.16
  const r = 0.74 + 0.57 * sin(v * PI * 0.54) + 0.04 * v
  return { y, r }
}

function createWovenBowl() {
  const uSeg = 96
  const vSeg = 34
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  const lightHoney = new T.Color('#e49f54')
  const midRattan = new T.Color('#c37835')
  const darkCrevice = new T.Color('#7f4519')
  const innerLinen = new T.Color('#faedd4')
  const col = new T.Color()

  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const { y, r } = basketWallProfile(v)
    const rowBand = Math.floor(v * 11)
    const rowPhase = (v * 11 - rowBand) * PI
    const isRim = v > 0.89

    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const angle = u * tau
      const weave = sin(angle * 20 + rowBand * PI) * sin(rowPhase)
      const rimRoll = isRim ? 0.056 * sin(((v - 0.89) / 0.11) * PI) : 0
      const relief = isRim ? 0.013 * cos(angle * 24 + v * 42) : 0.025 * weave
      const rad = r + relief + rimRoll

      positions.push(cos(angle) * rad, y, sin(angle) * rad)

      if (isRim) {
        const braid = 0.5 + 0.5 * cos(angle * 24 + v * 42)
        col.copy(midRattan).lerp(lightHoney, 0.48 + 0.52 * braid)
      } else {
        const ao = 0.5 + 0.5 * weave
        const shade = 0.72 + 0.28 * v
        col.copy(darkCrevice).lerp(midRattan, ao * 0.65).lerp(lightHoney, Math.max(0, ao - 0.34) * 0.85)
        col.multiplyScalar(shade)
      }
      colors.push(col.r, col.g, col.b)
    }
  }

  const innerSeg = 12
  for (let j = 0; j <= innerSeg; j++) {
    const v = 1 - j / innerSeg
    const { y, r } = basketWallProfile(v)
    const rad = Math.max(0, r - 0.085) * (j === innerSeg ? 0 : 1)
    const innerY = j === innerSeg ? -0.58 : y - 0.015
    for (let i = 0; i <= uSeg; i++) {
      const angle = (i / uSeg) * tau
      positions.push(cos(angle) * rad, innerY, sin(angle) * rad)
      col.copy(innerLinen).multiplyScalar(0.84 + 0.16 * v)
      colors.push(col.r, col.g, col.b)
    }
  }

  const stride = uSeg + 1
  const totalRows = vSeg + 1 + innerSeg
  for (let j = 0; j < totalRows; j++) {
    if (j === vSeg) continue
    for (let i = 0; i < uSeg; i++) {
      const a = j * stride + i
      const b = a + stride
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  for (let i = 0; i < uSeg; i++) {
    const a = vSeg * stride + i
    const b = (vSeg + 1) * stride + i
    indices.push(a, a + 1, b, a + 1, b + 1, b)
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      side: T.DoubleSide
    })
  )
}

function createTwistedHandle() {
  const handleGroup = new T.Group()
  const archSteps = 44
  const ringSeg = 10
  const light = new T.Color('#e49f54')
  const dark = new T.Color('#9a5822')
  const c = new T.Color()

  for (let strand = 0; strand < 2; strand++) {
    const positions: number[] = []
    const colors: number[] = []
    const indices: number[] = []

    for (let j = 0; j <= archSteps; j++) {
      const t = j / archSteps
      const a = t * PI
      const cx = cos(a) * 1.27
      const cy = 0.4 + sin(a) * 1.5
      const tx = -sin(a) * 1.27
      const ty = cos(a) * 1.5
      const len = Math.hypot(tx, ty)
      const nx = -ty / len
      const ny = tx / len

      const twist = t * PI * 7 + strand * PI
      const ox = nx * cos(twist) * 0.036
      const oy = ny * cos(twist) * 0.036
      const oz = sin(twist) * 0.036

      for (let i = 0; i <= ringSeg; i++) {
        const u = (i / ringSeg) * tau
        positions.push(
          cx + ox + nx * cos(u) * 0.045,
          cy + oy + ny * cos(u) * 0.045,
          oz + sin(u) * 0.045
        )
        c.copy(dark).lerp(light, 0.46 + 0.54 * (0.5 + 0.5 * sin(u + twist)))
        colors.push(c.r, c.g, c.b)
      }
    }

    const stride = ringSeg + 1
    for (let j = 0; j < archSteps; j++) {
      for (let i = 0; i < ringSeg; i++) {
        const a = j * stride + i
        const b = a + stride
        indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }

    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    handleGroup.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })))
  }

  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const collar = new T.Mesh(
        new T.TorusGeometry(0.09, 0.022, 8, 22),
        new T.MeshStandardMaterial({ color: k % 2 ? '#b46a2c' : '#d99249', roughness: 0.72 })
      )
      collar.position.set(side * 1.265, 0.43 + k * 0.042, 0)
      collar.rotation.set(PI / 2, side * 0.14, 0)
      handleGroup.add(collar)
    }
  }

  return handleGroup
}

function createGinghamTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const step = 32
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const gx = (x / step) % 2 === 0
      const gy = (y / step) % 2 === 0
      ctx.fillStyle = gx && gy ? '#f6ba3c' : gx || gy ? '#fce093' : '#fffdf7'
      ctx.fillRect(x, y, step, step)
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2.2, 2.2)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function createGinghamCloth(texture: T.Texture) {
  const uSteps = 28
  const vSteps = 26
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= vSteps; j++) {
    const v = j / vSteps
    for (let i = 0; i <= uSteps; i++) {
      const u = i / uSteps
      const taper = 1 - 0.44 * Math.max(0, (v - 0.36) / 0.64)
      const angle = 0.28 + (u - 0.5) * 0.94 * taper

      let radius: number
      let dropY: number
      if (v < 0.32) {
        const t = v / 0.32
        radius = 0.88 + t * 0.54
        dropY = 0.28 + sin(t * PI * 0.5) * 0.27
      } else {
        const t = (v - 0.32) / 0.68
        const wall = basketWallProfile(1 - t * 0.72)
        radius = wall.r + 0.088 + 0.036 * sin(t * PI)
        dropY = 0.55 - t * 0.85
      }

      const pleat = 0.025 * sin(u * 13 + v * 3.6) * Math.max(0, v - 0.18)
      const rFinal = radius + pleat
      positions.push(sin(angle) * rFinal, dropY, cos(angle) * rFinal)
      uvs.push(u * 1.15, v * 1.15)
      if (i > 0 && j > 0) {
        const a = j * (uSteps + 1) + i
        const b = a - (uSteps + 1)
        indices.push(a - 1, b, a, a - 1, b - 1, b)
      }
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map: texture,
      side: T.DoubleSide,
      roughness: 0.86
    })
  )
}

interface ActiveBurstStar {
  pivot: T.Group
  mesh: T.Mesh
  aura: T.Sprite
  trail: T.Sprite
  active: boolean
  startedAt: number
  mode: 'drop' | 'wish'
  sideDir: number
}

/**
 * Grati Memo's iconic 3D Giỏ Cảm Tạ & Giỏ Cầu Nguyện:
 * - Woven rattan basket, twisted handle, gingham cloth, 3 plump golden stars, chamomile daisies, tucked cream cards
 * - Dynamic internal warm golden PointLight that illuminates wicker & petals
 * - Interactive star-burst launcher (daytime star-drop burst + nighttime spiral wish-star comet!)
 */
export function createGratitudeBasket(parent: T.Group, kit: Kit, glow: T.Texture) {
  const root = group(parent)
  const basket = group(root)
  const { ball, box, daisy, star } = kit

  const ginghamTex = createGinghamTexture()
  basket.add(createWovenBowl(), createTwistedHandle(), createGinghamCloth(ginghamTex))

  // Soft interior linen cushion
  ball(basket, '#eed6ae', 0, 0.18, 0, 1.0, 0.28, 0.96)

  // Warm golden PointLight radiating from the 3 stars inside the basket
  const coreLight = new T.PointLight('#ffc857', 0.9, 5.2, 1.8)
  coreLight.position.set(0, 0.92, 0.24)
  basket.add(coreLight)

  // Three plump golden stars nestled prominently inside the basket
  const starSpecs = [
    { x: 0, y: 0.7, z: 0.06, s: 0.58, rz: -0.04, ry: 0.05 },
    { x: -0.58, y: 0.58, z: 0.2, s: 0.42, rz: 0.24, ry: -0.22 },
    { x: 0.57, y: 0.57, z: 0.14, s: 0.41, rz: -0.24, ry: 0.22 }
  ]
  const stars = starSpecs.map(({ x, y, z, s, rz, ry }) => {
    const pivot = group(basket, x, y, z)
    const mesh = star(pivot, 0, 0, 0, s)
    mesh.rotation.set(-0.08, ry, rz)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffc84e',
        opacity: 0.36,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(s * 3.8)
    aura.position.z = -0.15
    pivot.add(aura)
    return { pivot, mesh, aura, baseY: y }
  })

  // Chamomile daisies & leaves tucked along the inner basket rim
  const blooms: T.Group[] = []
  const flowerSpots: [number, number, number, number, number, number][] = [
    [-0.98, 0.58, 0.44, 0.22, -0.35, -0.45],
    [-0.74, 0.62, 0.76, 0.19, -0.18, -0.22],
    [-0.31, 0.55, 0.98, 0.18, 0.08, -0.08],
    [0.21, 0.55, 0.96, 0.19, -0.1, 0.06],
    [0.84, 0.6, 0.54, 0.21, 0.32, 0.38],
    [1.0, 0.56, -0.14, 0.18, 0.4, 0.52],
    [-0.96, 0.59, -0.32, 0.18, -0.4, -0.52],
    [0.35, 0.64, -0.8, 0.18, 0.16, 0.18]
  ]
  for (const [x, y, z, size, tiltX, tiltY] of flowerSpots) {
    const sprig = group(basket, x, y, z)
    for (const side of [-1, 1]) {
      const leaf = ball(sprig, '#699457', side * 0.11, -0.04, 0.02, 0.13, 0.05, 0.065)
      leaf.rotation.z = side * 0.55
    }
    const bloom = daisy(sprig, 0, 0.07, 0.04, size)
    bloom.rotation.set(-0.36 + tiltX * 0.3, tiltY, tiltX * 0.45)
    blooms.push(sprig)
  }

  // Three cream gratitude cards tucked softly behind the golden stars
  const tuckedCards = group(basket, -0.1, 0.66, -0.44)
  for (const [x, rz, ry] of [
    [-0.32, 0.2, -0.14],
    [0.08, -0.04, 0.04],
    [0.44, -0.22, 0.16]
  ]) {
    const card = box(tuckedCards, '#fff6e3', x, 0, 0, 0.68, 0.56, 0.048, 0.024)
    card.rotation.set(-0.16, ry, rz)
  }
  batch(tuckedCards)

  // Expanding golden halo ring on tap / star impact
  const haloRingMat = new T.MeshBasicMaterial({
    color: '#f2b844',
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false
  })
  const haloRing = new T.Mesh(new T.RingGeometry(1.18, 1.32, 48), haloRingMat)
  haloRing.rotation.x = -PI / 2
  haloRing.position.set(0, 0.44, 0)
  root.add(haloRing)

  // Pool of 6 launchable 3D stars (daytime starbursts & nighttime spiral wish-star comets)
  const burstPool: ActiveBurstStar[] = Array.from({ length: 6 }, () => {
    const pivot = group(root)
    const mesh = star(pivot, 0, 0, 0, 0.24)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd96e',
        opacity: 0.8,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.8)
    const trail = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffbe44',
        opacity: 0.5,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    trail.position.set(0, -0.34, -0.05)
    trail.scale.set(0.85, 1.6, 1)
    pivot.add(aura, trail)
    pivot.visible = false
    return { pivot, mesh, aura, trail, active: false, startedAt: -10, mode: 'drop', sideDir: 1 }
  })
  let poolCursor = 0

  function launchStarBurst(nowTime: number, mode: 'drop' | 'wish') {
    const slot = burstPool[poolCursor % burstPool.length]
    poolCursor += 1
    slot.active = true
    slot.startedAt = nowTime
    slot.mode = mode
    slot.sideDir = poolCursor % 2 === 0 ? 1 : -1
    slot.pivot.visible = true
  }

  // 4 Prayer Step orbiting star orbs
  const prayerOrbs = Array.from({ length: 4 }, (_, i) => {
    const pivot = group(root)
    const mesh = star(pivot, 0, 0, 0, 0.21)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd56c',
        opacity: 0.72,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.85)
    pivot.add(aura)
    pivot.visible = false
    return { pivot, mesh, aura, index: i }
  })

  // Ambient rising wish stars inside Night Prayer chapter
  const wishStars = Array.from({ length: 8 }, (_, i) => {
    const g = group(root)
    const mesh = star(g, 0, 0, 0, 0.11 + (i % 3) * 0.035)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd26b',
        opacity: 0.65,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.18)
    g.add(aura)
    g.visible = false
    return { g, mesh, aura }
  })

  return {
    root,
    basket,
    launchStarBurst,
    update(t: number, tapProgress: number, night: number, prayerStep: number) {
      const pulse = tapProgress > 0 && tapProgress < 1 ? sin(PI * tapProgress) : 0
      const wobble = pulse * sin(tapProgress * PI * 5) * 0.11
      basket.rotation.z = wobble + 0.018 * sin(t * 1.05)
      basket.position.y = pulse * 0.12 + 0.024 * sin(t * 1.35)
      const squash = 1 + pulse * 0.068 * sin(tapProgress * PI * 4)
      basket.scale.set(squash, 1 / Math.sqrt(squash), squash)

      // Dynamic internal golden glow onto wicker rim
      const answeredBoost = night * (prayerStep === 3 ? 1.45 : 0)
      coreLight.intensity = 0.75 + night * 2.2 + pulse * 2.4 + answeredBoost

      haloRing.visible = tapProgress > 0.01 && tapProgress < 0.99
      if (haloRing.visible) {
        haloRing.scale.setScalar(0.84 + tapProgress * 1.2)
        haloRingMat.opacity = (1 - tapProgress) * 0.78
      }

      // Update active launched 3D stars
      for (const item of burstPool) {
        if (!item.active) continue
        const duration = item.mode === 'wish' ? 1.65 : 0.95
        const u = (t - item.startedAt) / duration
        if (u < 0 || u >= 1) {
          item.active = false
          item.pivot.visible = false
          continue
        }
        if (item.mode === 'wish') {
          const spiral = u * PI * 2.2
          const radius = 0.25 + u * 1.35
          item.pivot.position.set(
            cos(spiral) * radius * item.sideDir,
            0.78 + ease(u, 0, 0.92) * 3.15,
            sin(spiral) * radius * 0.55 + 0.2
          )
          const fade = sin(u * PI)
          item.pivot.scale.setScalar(0.45 + fade * 0.85)
          item.mesh.rotation.set(u * PI, u * tau * 1.4, u * PI * 0.5)
          item.aura.material.opacity = fade * 0.92
          item.trail.material.opacity = fade * 0.65
        } else {
          // Joyful celebratory golden star popping up and twinkling out above the basket
          const arcY = 0.88 + sin(u * PI) * 1.78
          item.pivot.position.set(item.sideDir * u * 0.72, arcY, 0.28 + sin(u * PI) * 0.35)
          const fade = sin(u * PI)
          item.pivot.scale.setScalar(0.4 + fade * 0.85)
          item.mesh.rotation.y = u * tau * 1.5
          item.aura.material.opacity = fade * 0.9
          item.trail.material.opacity = fade * 0.45
        }
      }

      // Main 3 stars inside basket
      const starGlowExtra = night * (prayerStep === 3 ? 0.35 : 0)
      stars.forEach(({ pivot, mesh, aura, baseY }, i) => {
        const lift = pulse * (0.26 + i * 0.05) + night * 0.14 + starGlowExtra * 0.26
        pivot.position.y = baseY + lift + 0.036 * sin(t * 1.5 + i * 1.65)
        mesh.rotation.y = (i === 1 ? -0.22 : i === 2 ? 0.22 : 0.05) + 0.18 * sin(t * 0.7 + i)
        aura.material.opacity = 0.28 + night * 0.48 + pulse * 0.38 + starGlowExtra
      })

      blooms.forEach((sprig, i) => {
        sprig.rotation.z = 0.04 * sin(t * 1.4 + i)
      })

      prayerOrbs.forEach(({ pivot, mesh, aura, index }) => {
        const unlocked = index <= prayerStep
        pivot.visible = night > 0.04
        if (!pivot.visible) return
        const a = t * 0.46 + (index * tau) / 4
        const radius = 1.92 + 0.14 * sin(t * 0.9 + index)
        pivot.position.set(cos(a) * radius, 0.8 + 0.32 * sin(a * 1.5 + index) + index * 0.14, sin(a) * 0.9)
        pivot.scale.setScalar(night * (unlocked ? 1.1 : 0.42))
        mesh.rotation.set(0.2 * sin(t + index), t * 0.8 + index, 0.18 * cos(t + index))
        aura.material.opacity = night * (unlocked ? 0.82 : 0.16)
      })

      wishStars.forEach(({ g, mesh, aura }, i) => {
        g.visible = night > 0.04
        if (!g.visible) return
        const cycle = (t * (0.28 + prayerStep * 0.04) + i * 0.125) % 1
        const spread = 0.34 + cycle * 0.88
        g.position.set(sin(i * 2.2 + t * 0.8) * spread, 0.6 + cycle * 2.65, cos(i * 1.7 + t * 0.65) * 0.42)
        const fade = sin(cycle * PI)
        g.scale.setScalar(night * fade * (0.88 + prayerStep * 0.1))
        mesh.rotation.set(0.2 * sin(t + i), t * 0.9 + i, 0.15 * cos(t + i))
        aura.material.opacity = night * fade * 0.82
      })
    },
    dispose() {
      ginghamTex.dispose()
    }
  }
}

/**
 * Midnight botanical chamomile/cosmos flowers + crescent moon + glowing golden Prayer Constellation (Stop 3).
 */
export function createNightGardenRing(parent: T.Group, kit: Kit, glow: T.Texture) {
  const garden = group(parent)
  const { cord, ball, daisy, star } = kit

  // Sculpted golden crescent moon
  const moonShape = new T.Shape()
  moonShape.moveTo(0.18, 0.56)
  moonShape.bezierCurveTo(-0.74, 0.76, -0.88, -0.58, -0.02, -0.58)
  moonShape.quadraticCurveTo(0.35, -0.58, 0.54, -0.22)
  moonShape.bezierCurveTo(-0.06, -0.44, -0.34, 0.25, 0.18, 0.56)
  const moon = new T.Mesh(
    new T.ExtrudeGeometry(moonShape, {
      depth: 0.07,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 32
    }),
    new T.MeshStandardMaterial({ color: '#ffe38d', emissive: '#ffbc47', emissiveIntensity: 0.52, roughness: 0.34 })
  )
  const moonPivot = group(garden, -2.08, 2.02, -1.1)
  moonPivot.add(moon)
  const moonHalo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffcb63',
      opacity: 0.62,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  moonHalo.scale.setScalar(3.6)
  moonHalo.position.z = -0.22
  moonPivot.add(moonHalo)

  // Glowing golden Prayer Constellation curving gently overhead
  const constellationGroup = group(garden, 0, 0.25, -1.15)
  const nodeCoords: [number, number, number][] = [
    [-1.45, 2.48, -0.15],
    [-0.56, 2.94, 0.08],
    [0.42, 3.06, 0.12],
    [1.36, 2.74, 0.02],
    [2.08, 2.18, -0.14]
  ]
  const linePoints = nodeCoords.map(([x, y, z]) => new T.Vector3(x, y, z))
  const lineMat = new T.LineBasicMaterial({ color: '#ffe099', transparent: true, opacity: 0.35 })
  const constellationLine = new T.Line(new T.BufferGeometry().setFromPoints(linePoints), lineMat)
  constellationGroup.add(constellationLine)

  const constellationNodes = nodeCoords.map(([x, y, z], idx) => {
    const pivot = group(constellationGroup, x, y, z)
    const mesh = star(pivot, 0, 0, 0, idx === 2 ? 0.18 : 0.125)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd573',
        opacity: 0.5,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    halo.scale.setScalar(1.3)
    pivot.add(halo)
    return { pivot, mesh, halo }
  })

  // Luminous chamomile / cosmos flower stems framing left and right sides
  const stems: T.Group[] = []
  const flowerLayout: [number, number, number, number, number][] = [
    [-2.24, -1.65, -0.35, 1.68, 0.28],
    [-1.8, -1.72, 0.14, 1.28, 0.22],
    [-2.62, -1.78, -0.6, 1.15, 0.21],
    [2.2, -1.62, -0.22, 1.78, 0.29],
    [1.78, -1.7, 0.22, 1.34, 0.23],
    [2.6, -1.76, -0.58, 1.2, 0.2]
  ]

  for (let i = 0; i < flowerLayout.length; i++) {
    const [x, y, z, h, size] = flowerLayout[i]
    const dir = Math.sign(x)
    const stem = group(garden, x, y, z)
    cord(
      stem,
      '#8ea286',
      [
        [0, 0, 0],
        [dir * 0.12, h * 0.52, 0.04],
        [dir * 0.3, h, 0.08]
      ],
      0.017
    )
    ball(stem, '#6d8d78', dir * 0.02, h * 0.44, 0.03, 0.09, 0.28, 0.045).rotation.z = dir * 0.65
    ball(stem, '#9fb07f', dir * 0.24, h * 0.54, 0.04, 0.08, 0.24, 0.042).rotation.z = -dir * 0.78
    batch(stem)

    const bloom = daisy(stem, dir * 0.3, h, 0.08, size)
    bloom.rotation.set(-0.34, -dir * 0.42, i * 0.5)
    const bloomGlow = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffe099',
        opacity: 0.46,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    bloomGlow.scale.setScalar(size * 5.4)
    bloomGlow.position.set(dir * 0.3, h, 0.02)
    stem.add(bloomGlow)
    stems.push(stem)
  }

  return {
    garden,
    update(t: number, night: number, prayerStep: number, wishCount: number) {
      garden.visible = night > 0.01
      if (!garden.visible) return
      const lift = ease(night, 0.04, 0.96)
      garden.position.y = -(1 - lift) * 2.8
      moonPivot.position.y = 2.02 + 0.08 * sin(t * 0.85) + (1 - lift) * 3.4
      moonPivot.rotation.z = 0.14 + 0.1 * sin(t * 0.55)

      const litCount = Math.min(constellationNodes.length, prayerStep + 2 + Math.min(2, wishCount))
      lineMat.opacity = night * (0.22 + (litCount / constellationNodes.length) * 0.48)
      constellationNodes.forEach(({ pivot, mesh, halo }, idx) => {
        const bright = idx < litCount
        const s = bright ? 1.15 + 0.14 * sin(t * 2.1 + idx) : 0.45
        pivot.scale.setScalar(night * s)
        mesh.rotation.y = t * 0.7 + idx
        halo.material.opacity = night * (bright ? 0.78 : 0.14)
      })

      stems.forEach((stem, i) => {
        stem.rotation.z = 0.065 * sin(t * 1.15 + i * 1.2)
      })
    }
  }
}
