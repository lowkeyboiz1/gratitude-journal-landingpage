import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from '../batch'
import { screens, type Screen } from '../content'
import { group, type models } from '../models'
import { type KeepsakeThemeId, type SealMotifId } from './constants'
import { paintKeepsakeBack, paintKeepsakeFront, paintMemoryCard } from './keepsake'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const ease = T.MathUtils.smoothstep

function basketWallRadius(v: number): { y: number; r: number } {
  const y = -0.72 + v * 1.14
  const r = 0.72 + 0.56 * sin(v * PI * 0.54) + 0.04 * v
  return { y, r }
}

function makeWovenBasketMesh() {
  const uSeg = 96
  const vSeg = 34
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  const lightHoney = new T.Color('#e39e55')
  const midRattan = new T.Color('#c27634')
  const darkCrevice = new T.Color('#7c4218')
  const innerLinen = new T.Color('#f7e8cb')
  const c = new T.Color()

  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const { y, r } = basketWallRadius(v)
    const rowWave = Math.floor(v * 11)
    const rowPhase = (v * 11 - rowWave) * PI
    const isRim = v > 0.89

    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const angle = u * tau
      const weave = sin(angle * 20 + rowWave * PI) * sin(rowPhase)
      const rimRoll = isRim ? 0.055 * sin(((v - 0.89) / 0.11) * PI) : 0
      const relief = isRim ? 0.012 * cos(angle * 24 + v * 40) : 0.024 * weave
      const rad = r + relief + rimRoll

      positions.push(cos(angle) * rad, y, sin(angle) * rad)

      if (isRim) {
        const braid = 0.5 + 0.5 * cos(angle * 24 + v * 40)
        c.copy(midRattan).lerp(lightHoney, 0.45 + 0.55 * braid)
      } else {
        const ao = 0.5 + 0.5 * weave
        const heightShade = 0.72 + 0.28 * v
        c.copy(darkCrevice)
          .lerp(midRattan, ao * 0.65)
          .lerp(lightHoney, Math.max(0, ao - 0.35) * 0.85)
        c.multiplyScalar(heightShade)
      }
      colors.push(c.r, c.g, c.b)
    }
  }

  const innerSeg = 12
  for (let j = 0; j <= innerSeg; j++) {
    const v = 1 - j / innerSeg
    const { y, r } = basketWallRadius(v)
    const rad = Math.max(0, r - 0.085) * (j === innerSeg ? 0 : 1)
    const innerY = j === innerSeg ? -0.58 : y - 0.015
    for (let i = 0; i <= uSeg; i++) {
      const angle = (i / uSeg) * tau
      positions.push(cos(angle) * rad, innerY, sin(angle) * rad)
      c.copy(innerLinen).multiplyScalar(0.84 + 0.16 * v)
      colors.push(c.r, c.g, c.b)
    }
  }

  const totalRows = vSeg + 1 + innerSeg
  const stride = uSeg + 1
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

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      side: T.DoubleSide
    })
  )
}

function makeTwistedHandle() {
  const handleGroup = new T.Group()
  const archSteps = 44
  const ringSeg = 10

  for (let s = 0; s < 2; s++) {
    const positions: number[] = []
    const colors: number[] = []
    const indices: number[] = []
    const cLight = new T.Color('#e39e55')
    const cDark = new T.Color('#9a5822')
    const c = new T.Color()

    for (let j = 0; j <= archSteps; j++) {
      const t = j / archSteps
      const a = t * PI
      const cx = cos(a) * 1.25
      const cy = 0.39 + sin(a) * 1.48
      const tx = -sin(a) * 1.25
      const ty = cos(a) * 1.48
      const len = Math.hypot(tx, ty)
      const nx = -ty / len
      const ny = tx / len

      const twistAngle = t * PI * 7 + s * PI
      const offsetX = nx * cos(twistAngle) * 0.036
      const offsetY = ny * cos(twistAngle) * 0.036
      const offsetZ = sin(twistAngle) * 0.036

      for (let i = 0; i <= ringSeg; i++) {
        const u = (i / ringSeg) * tau
        const rx = nx * cos(u) * 0.044
        const ry = ny * cos(u) * 0.044
        const rz = sin(u) * 0.044
        positions.push(cx + offsetX + rx, cy + offsetY + ry, offsetZ + rz)
        c.copy(cDark).lerp(cLight, 0.45 + 0.55 * (0.5 + 0.5 * sin(u + twistAngle)))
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
      const wrap = new T.Mesh(
        new T.TorusGeometry(0.088, 0.022, 8, 22),
        new T.MeshStandardMaterial({ color: k % 2 ? '#b46a2c' : '#d68f47', roughness: 0.72 })
      )
      wrap.position.set(side * 1.245, 0.42 + k * 0.042, 0)
      wrap.rotation.x = PI / 2
      wrap.rotation.y = side * 0.14
      handleGroup.add(wrap)
    }
  }

  return handleGroup
}

function makeGinghamTexture() {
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
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(2.2, 2.2)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function makeGinghamCloth(texture: T.Texture) {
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
        radius = 0.86 + t * 0.54
        dropY = 0.28 + sin(t * PI * 0.5) * 0.26
      } else {
        const t = (v - 0.32) / 0.68
        const wall = basketWallRadius(1 - t * 0.72)
        radius = wall.r + 0.088 + 0.035 * sin(t * PI)
        dropY = 0.54 - t * 0.84
      }

      const pleat = 0.024 * sin(u * 13 + v * 3.5) * Math.max(0, v - 0.18)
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

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      map: texture,
      side: T.DoubleSide,
      roughness: 0.86
    })
  )
}

export function gratitudeBasket(parent: T.Group, kit: Kit, glow: T.Texture) {
  const root = group(parent)
  const basket = group(root)
  const { ball, daisy, star, box } = kit

  const wovenBowl = makeWovenBasketMesh()
  const handle = makeTwistedHandle()
  const ginghamTexture = makeGinghamTexture()
  const cloth = makeGinghamCloth(ginghamTexture)
  basket.add(wovenBowl, handle, cloth)

  ball(basket, '#eed6ae', 0, 0.16, 0, 0.98, 0.28, 0.94)

  // Warm interior lantern glow visible especially in Night Garden
  const innerLantern = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffbe49',
      opacity: 0.26,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  innerLantern.position.set(0, 0.65, 0)
  innerLantern.scale.setScalar(3.6)
  basket.add(innerLantern)

  const starSpecs = [
    { x: 0, y: 0.68, z: 0.06, s: 0.58, rz: -0.04, ry: 0.05 },
    { x: -0.57, y: 0.56, z: 0.2, s: 0.42, rz: 0.24, ry: -0.22 },
    { x: 0.56, y: 0.55, z: 0.14, s: 0.41, rz: -0.24, ry: 0.22 }
  ]
  const stars = starSpecs.map(({ x, y, z, s, rz, ry }) => {
    const pivot = group(basket, x, y, z)
    const mesh = star(pivot, 0, 0, 0, s)
    mesh.rotation.set(-0.08, ry, rz)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffc954',
        opacity: 0.38,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(s * 3.8)
    aura.position.z = -0.14
    pivot.add(aura)
    return { pivot, mesh, aura, baseY: y }
  })

  const blooms: T.Group[] = []
  const flowerSpots: [number, number, number, number, number, number][] = [
    [-0.96, 0.56, 0.44, 0.21, -0.35, -0.45],
    [-0.72, 0.61, 0.74, 0.18, -0.18, -0.22],
    [-0.3, 0.53, 0.96, 0.17, 0.08, -0.08],
    [0.2, 0.54, 0.94, 0.18, -0.1, 0.06],
    [0.82, 0.58, 0.52, 0.2, 0.32, 0.38],
    [0.98, 0.54, -0.14, 0.17, 0.4, 0.52],
    [-0.94, 0.57, -0.3, 0.18, -0.4, -0.52],
    [0.34, 0.62, -0.78, 0.18, 0.16, 0.18]
  ]
  for (const [x, y, z, size, tiltX, tiltY] of flowerSpots) {
    const sprig = group(basket, x, y, z)
    for (const side of [-1, 1]) {
      const leaf = ball(sprig, '#6b9459', side * 0.11, -0.04, 0.02, 0.13, 0.05, 0.065)
      leaf.rotation.z = side * 0.55
    }
    const bloom = daisy(sprig, 0, 0.07, 0.04, size)
    bloom.rotation.set(-0.36 + tiltX * 0.3, tiltY, tiltX * 0.45)
    blooms.push(sprig)
  }

  const tuckedCards = group(basket, -0.06, 0.66, -0.42)
  for (const [x, rz, ry] of [
    [-0.34, 0.18, -0.14],
    [0.08, -0.04, 0.04],
    [0.44, -0.2, 0.16]
  ]) {
    const card = box(tuckedCards, '#fff5e0', x, 0, 0, 0.66, 0.54, 0.044, 0.02)
    card.rotation.set(-0.16, ry, rz)
  }
  batch(tuckedCards)

  // Expanding golden halo ring matching Grati Memo's basket tap feedback
  const pulseRingMat = new T.MeshBasicMaterial({
    color: '#ffd26a',
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false
  })
  const pulseRing = new T.Mesh(new T.RingGeometry(1.18, 1.33, 48), pulseRingMat)
  pulseRing.rotation.x = -PI / 2
  pulseRing.position.y = 0.48
  root.add(pulseRing)

  // Parabolic burst stars + chamomile petals on basket tap
  const burstStars = Array.from({ length: 6 }, (_, i) => {
    const g = group(root)
    const m = i % 3 === 2 ? daisy(g, 0, 0, 0, 0.14) : star(g, 0, 0, 0, 0.13 + (i % 2) * 0.04)
    const a = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd76f',
        opacity: 0,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    a.scale.setScalar(1.05)
    g.add(a)
    g.visible = false
    return { g, m, a }
  })

  const prayerStars = Array.from({ length: 7 }, (_, i) => {
    const g = group(root)
    const mesh = star(g, 0, 0, 0, 0.14 + (i % 3) * 0.035)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd26a',
        opacity: 0.62,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.35)
    g.add(aura)
    return { g, mesh, aura }
  })

  return {
    root,
    basket,
    update(p: number, t: number, pulseAge: number, night: number, draftEnergy: number) {
      const hasPulse = pulseAge >= 0 && pulseAge < 1
      const pulseCurve = hasPulse ? sin(pulseAge * PI) : 0
      const wobble = hasPulse ? (1 - pulseAge) * sin(pulseAge * PI * 4) * 0.075 : 0

      basket.rotation.z = wobble + 0.018 * sin(t * 1.1)
      basket.position.y = pulseCurve * 0.11 + 0.022 * sin(t * 1.35)
      innerLantern.material.opacity = 0.22 + night * 0.54 + pulseCurve * 0.34 + draftEnergy * 0.22

      pulseRing.visible = hasPulse
      if (hasPulse) {
        pulseRing.scale.setScalar(0.86 + pulseAge * 0.78)
        pulseRing.position.y = 0.46 + pulseAge * 0.36
        pulseRingMat.opacity = (1 - pulseAge) * 0.76
      }

      burstStars.forEach(({ g, m, a }, i) => {
        g.visible = hasPulse
        if (!hasPulse) return
        const angle = (i - 2.5) * 0.56
        const rise = ease(pulseAge, 0, 0.94)
        const arcY = 0.74 + rise * (1.72 + (i % 2) * 0.36) - rise * rise * 0.42
        g.position.set(sin(angle) * (0.32 + rise * 0.88), arcY, cos(angle) * 0.28)
        const fade = sin(pulseAge * PI)
        g.scale.setScalar(Math.max(0.01, fade * 1.04))
        m.rotation.set(0.22, pulseAge * 3.4 + i, 0.24 * sin(i + pulseAge * 4))
        a.material.opacity = fade * 0.78
      })

      stars.forEach(({ pivot, mesh, aura, baseY }, i) => {
        const lift = pulseCurve * (0.24 + i * 0.05) + draftEnergy * (i === 0 ? 0.25 : 0.1) + night * 0.15
        pivot.position.y = baseY + lift + 0.032 * sin(t * 1.5 + i * 1.7)
        mesh.rotation.y = (i === 0 ? 0.05 : i === 1 ? -0.22 : 0.22) + 0.2 * sin(t * 0.9 + i)
        aura.material.opacity = 0.26 + night * 0.54 + pulseCurve * 0.38 + draftEnergy * 0.28
      })

      blooms.forEach((sprig, i) => {
        sprig.rotation.z = 0.038 * sin(t * 1.4 + i)
      })

      const prayerVisible = ease(p, 2.42, 2.88) * (1 - ease(p, 3.24, 3.68))
      prayerStars.forEach(({ g, mesh, aura }, i) => {
        g.visible = prayerVisible > 0.01
        if (!g.visible) return
        const cycle = (t * 0.32 + i * 0.155) % 1
        g.position.set(
          sin(i * 2.1 + t * 0.85) * (0.36 + cycle * 0.86),
          0.56 + cycle * 2.52,
          cos(i * 1.7 + t * 0.65) * 0.38
        )
        const s = prayerVisible * sin(cycle * PI) * 1.06
        g.scale.setScalar(Math.max(0.001, s))
        mesh.rotation.set(0.2 * sin(t + i), t * 0.85 + i, 0.15 * cos(t + i))
        aura.material.opacity = prayerVisible * sin(cycle * PI) * 0.82
      })
    },
    dispose() {
      ginghamTexture.dispose()
    }
  }
}

export function memoryEnvelope(parent: T.Group, kit: Kit, refresh: () => void) {
  const holder = group(parent)
  const envelope = group(holder)
  const { box, star, daisy, ball } = kit

  box(envelope, '#f8ecd4', 0, 0, -0.05, 3.68, 2.34, 0.095, 0.048)

  const flapShape = new T.Shape()
  flapShape.moveTo(-1.81, 0)
  flapShape.lineTo(1.81, 0)
  flapShape.lineTo(0.14, -1.22)
  flapShape.quadraticCurveTo(0, -1.3, -0.14, -1.22)
  flapShape.closePath()
  const flapGeo = new T.ExtrudeGeometry(flapShape, {
    depth: 0.024,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2
  })
  const hinge = group(envelope, 0, 1.15, 0.02)
  const flap = new T.Mesh(flapGeo, new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.76 }))
  hinge.add(flap)

  const pocketShape = new T.Shape()
  pocketShape.moveTo(-1.81, -1.15)
  pocketShape.lineTo(1.81, -1.15)
  pocketShape.lineTo(1.81, 0.18)
  pocketShape.lineTo(0, -0.34)
  pocketShape.lineTo(-1.81, 0.18)
  pocketShape.closePath()
  const pocket = new T.Mesh(
    new T.ExtrudeGeometry(pocketShape, {
      depth: 0.026,
      bevelThickness: 0.016,
      bevelSize: 0.015,
      bevelSegments: 2
    }),
    new T.MeshStandardMaterial({ color: '#fbedd5', roughness: 0.78 })
  )
  pocket.position.z = 0.048
  envelope.add(pocket)

  // Embossed botanical sprig matching gratitude-envelope.webp
  const sprig = group(envelope, 0, -0.68, 0.1)
  ball(sprig, '#c7a476', 0, 0, 0, 0.022, 0.22, 0.015)
  ball(sprig, '#c7a476', -0.09, 0.08, 0, 0.075, 0.036, 0.015).rotation.z = -0.62
  ball(sprig, '#c7a476', 0.095, 0.01, 0, 0.075, 0.036, 0.015).rotation.z = 0.62
  ball(sprig, '#c7a476', -0.08, -0.08, 0, 0.068, 0.032, 0.015).rotation.z = -0.62
  batch(sprig)

  const seal = group(envelope, 0, -0.16, 0.12)
  const disk = new T.Mesh(
    new T.CylinderGeometry(0.28, 0.28, 0.075, 36),
    new T.MeshStandardMaterial({ color: '#d79634', roughness: 0.36 })
  )
  disk.rotation.x = PI / 2
  seal.add(disk)
  star(seal, 0, 0, 0.065, 0.19).rotation.z = 0.1

  const cardGroup = group(envelope, 0, 0, 0.028)
  box(cardGroup, '#fffdf7', 0, 0, -0.024, 3.34, 2.22, 0.042, 0.03)
  const tile = document.createElement('canvas')
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(new T.PlaneGeometry(3.28, 2.18), new T.MeshBasicMaterial({ map }))
  face.position.z = 0.008
  cardGroup.add(face)

  const cornerDaisy = daisy(cardGroup, -1.48, 0.88, 0.04, 0.14)
  cornerDaisy.rotation.z = 0.22
  ball(cardGroup, '#6c955a', -1.34, 0.8, 0.03, 0.09, 0.034, 0.022).rotation.z = -0.4

  let lastSignature = ''
  document.fonts.ready.then(() => {
    lastSignature = ''
    refresh()
  })

  return {
    holder,
    envelope,
    update(
      p: number,
      t: number,
      quote: string,
      dateLabel: string,
      moodName: string,
      favorited: boolean,
      shuffleAge: number
    ) {
      const sig = `${quote}::${dateLabel}::${moodName}::${favorited}`
      if (sig !== lastSignature) {
        paintMemoryCard(tile, quote, dateLabel, moodName, favorited)
        map.needsUpdate = true
        lastSignature = sig
      }

      const show = ease(p, 1.44, 1.92) * (1 - ease(p, 2.24, 2.66))
      holder.visible = show > 0.01
      if (!holder.visible) return

      const unfold = ease(p, 1.66, 2.0) * (1 - ease(p, 2.22, 2.58))
      const baseSlide = ease(p, 1.72, 2.05) * (1 - ease(p, 2.22, 2.58))
      const shuffling = shuffleAge >= 0 && shuffleAge < 1
      const drawOffset = shuffling ? -1.02 * sin(shuffleAge * PI) : 0
      const drawTilt = shuffling ? 0.09 * sin(shuffleAge * PI) : 0

      holder.position.set(0.24, -1.14 + 1.56 * show + 0.05 * sin(t * 1.08), 0.72)
      holder.scale.setScalar(0.32 + 0.52 * show)
      envelope.rotation.set(
        -0.06 + 0.036 * sin(t * 0.9),
        -0.08 + 0.08 * sin(t * 0.72),
        0.02 + 0.022 * cos(t)
      )

      hinge.rotation.x = PI * 0.94 * unfold
      hinge.position.z = 0.02 - 0.11 * unfold
      seal.position.y = -0.16 - 0.22 * unfold
      seal.scale.setScalar(1 - 0.36 * unfold)

      cardGroup.visible = unfold > 0.04
      cardGroup.position.set(0, Math.max(0.15, 1.46 * baseSlide + drawOffset), 0.035 * unfold)
      cardGroup.rotation.z = -0.032 * baseSlide + drawTilt
    },
    dispose() {
      map.dispose()
    }
  }
}

export function keepsakeCard3D(parent: T.Group, kit: Kit, refresh: () => void) {
  const holder = group(parent)
  const card = group(holder)

  // Metallic champagne-gold beveled keepsake frame
  const frame = new T.Mesh(
    new RoundedBoxGeometry(4.2, 2.78, 0.086, 4, 0.04),
    new T.MeshStandardMaterial({ color: '#e5be79', roughness: 0.32, metalness: 0.42 })
  )
  card.add(frame)

  // Tactile 3D daisy pinned to top-right frame corner
  const pinDaisy = kit.daisy(card, 1.96, 1.24, 0.068, 0.19)
  pinDaisy.rotation.z = -0.24
  kit.ball(card, '#6f965d', 1.82, 1.14, 0.056, 0.11, 0.042, 0.024).rotation.z = 0.52

  const frontTile = document.createElement('canvas')
  const frontMap = new T.CanvasTexture(frontTile)
  frontMap.colorSpace = T.SRGBColorSpace
  frontMap.anisotropy = 4
  const frontFace = new T.Mesh(new T.PlaneGeometry(4.12, 2.7), new T.MeshBasicMaterial({ map: frontMap }))
  frontFace.position.z = 0.046
  card.add(frontFace)

  const backTile = document.createElement('canvas')
  const backMap = new T.CanvasTexture(backTile)
  backMap.colorSpace = T.SRGBColorSpace
  backMap.anisotropy = 4
  const backFace = new T.Mesh(new T.PlaneGeometry(4.12, 2.7), new T.MeshBasicMaterial({ map: backMap }))
  backFace.position.z = -0.046
  backFace.rotation.y = PI
  card.add(backFace)

  let lastFrontSig = ''
  let lastBackSig = ''
  document.fonts.ready.then(() => {
    lastFrontSig = ''
    lastBackSig = ''
    refresh()
  })

  return {
    holder,
    card,
    update(
      p: number,
      t: number,
      message: string,
      moodName: string,
      themeId: KeepsakeThemeId,
      sealMotif: SealMotifId,
      flipTurn: number,
      lookX: number,
      lookY: number
    ) {
      const frontSig = `${message}::${moodName}::${themeId}::${sealMotif}`
      if (frontSig !== lastFrontSig) {
        paintKeepsakeFront(frontTile, message, moodName, themeId, sealMotif)
        frontMap.needsUpdate = true
        lastFrontSig = frontSig
      }
      const backSig = `${themeId}::${sealMotif}`
      if (backSig !== lastBackSig) {
        paintKeepsakeBack(backTile, themeId, sealMotif)
        backMap.needsUpdate = true
        lastBackSig = backSig
      }

      const show = ease(p, 3.3, 3.84)
      holder.visible = show > 0.01
      if (!holder.visible) return

      holder.position.set(-0.08, 1.32 - (1 - show) * 2.1 + 0.055 * sin(t * 1.05), 0.92)
      holder.scale.setScalar(0.34 + 0.52 * show)
      card.rotation.set(
        -0.05 + 0.04 * cos(t * 0.85) + lookY * 0.16,
        0.12 + 0.08 * sin(t * 0.72) + flipTurn * PI - (1 - show) * 0.85 + lookX * 0.22,
        -0.025 + 0.02 * sin(t)
      )
    },
    dispose() {
      frontMap.dispose()
      backMap.dispose()
    }
  }
}

function phoneScreenGeometry() {
  const w = 1.14
  const h = 2.46
  const r = 0.22
  const shape = new T.Shape()
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h)
  shape.quadraticCurveTo(w, -h, w, -h + r)
  shape.lineTo(w, h - r)
  shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h)
  shape.quadraticCurveTo(-w, h, -w, h - r)
  shape.lineTo(-w, -h + r)
  shape.quadraticCurveTo(-w, -h, -w + r, -h)

  const geo = new T.ShapeGeometry(shape)
  const attr = geo.getAttribute('position')
  for (let i = 0; i < attr.count; i++) {
    geo.getAttribute('uv').setXY(i, 0.5 + attr.getX(i) / (2 * w), 0.5 + attr.getY(i) / (2 * h))
  }
  return geo
}

export function appPhone(parent: T.Group, kit: Kit, refresh: () => void) {
  const phone = group(parent)
  const shell = new T.Mesh(
    new RoundedBoxGeometry(2.44, 5.08, 0.54, 5, 0.28),
    new T.MeshStandardMaterial({ color: '#e8c790', roughness: 0.34, metalness: 0.36 })
  )
  shell.scale.z = 0.45
  phone.add(shell)

  const bezel = new T.Mesh(
    new RoundedBoxGeometry(2.36, 5.01, 0.52, 5, 0.26),
    new T.MeshStandardMaterial({ color: '#241810', roughness: 0.5 })
  )
  bezel.scale.z = 0.14
  bezel.position.z = 0.12
  phone.add(bezel)

  kit.box(phone, '#d8aa6e', 1.24, 0.66, 0, 0.04, 0.62, 0.09, 0.02)
  kit.star(phone, 0, 0, -0.15, 0.34).scale.z = 0.15

  const loader = new T.TextureLoader()
  const bank = new Map<Screen, T.Texture>()
  const geo = phoneScreenGeometry()
  const face = new T.Mesh(geo, new T.MeshBasicMaterial())
  const previous = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  face.position.z = 0.162
  previous.position.z = 0.17
  previous.visible = false
  phone.add(face, previous)

  function getTexture(id: Screen) {
    if (!bank.has(id)) {
      const map = loader.load(screens[id].image.src, refresh)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      bank.set(id, map)
    }
    return bank.get(id)!
  }

  return {
    phone,
    face,
    update(p: number, t: number, screen: Screen, dt: number, still: boolean) {
      if (p > 0.35) getTexture(screen)

      const ch1 = ease(p, 0.58, 1.02) * (1 - ease(p, 1.32, 1.72))
      const ch3 = ease(p, 2.46, 2.88) * (1 - ease(p, 3.22, 3.64))
      const show = Math.max(ch1, ch3)

      phone.visible = show > 0.01
      if (!phone.visible) return

      const map = getTexture(screen)
      if (face.material.map !== map && map.image) {
        if (face.material.map && !still) {
          previous.material.map = face.material.map
          previous.material.opacity = 1
          previous.material.needsUpdate = true
          previous.visible = true
        }
        face.material.map = map
        face.material.needsUpdate = true
        phone.userData.screen = screen
      }

      if (previous.visible) {
        previous.material.opacity = Math.max(0, previous.material.opacity - dt * 4.8)
        previous.visible = previous.material.opacity > 0 && !still
      }

      if (!face.material.map) {
        phone.visible = false
        return
      }

      phone.position.set(
        -1.26 - (1 - show) * 1.4,
        0.72 + 0.055 * sin(t * 0.92) - (1 - show) * 3.1,
        0.58
      )
      phone.rotation.set(0.16 * (1 - show), 0.24 + 0.048 * cos(t * 0.72), -0.04)
      phone.scale.setScalar(0.74 * (0.48 + 0.52 * show))
    },
    dispose() {
      bank.forEach((m) => m.dispose())
    }
  }
}
