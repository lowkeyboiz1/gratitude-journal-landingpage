import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from '@landingpage/app/batch'
import { screens, type Screen } from '@landingpage/app/content'
import { group, type models } from '@landingpage/app/models'
import { leaves } from '@landingpage/app/stationery'
import {
  paintKeepsakeBackSurface,
  paintKeepsakeFrontSurface,
  paintMemorySlipSurface
} from '@landingpage/app/DCarbon/cardPainter'
import {
  CARD_SEAL_KIND,
  CARD_THEME_OPTIONS,
  type CardSealKind,
  type CardThemeId
} from '@landingpage/app/DCarbon/constants'
import { makeFourLeafClover } from '@landingpage/app/DCarbon/sanctuary'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const { clamp } = T.MathUtils

function basketProfile(v: number): { y: number; r: number } {
  const y = -0.72 + v * 1.15
  const r = 0.73 + 0.56 * sin(v * PI * 0.54) + 0.04 * v
  return { y, r }
}

function buildWovenRattanBowl() {
  const uSeg = 96
  const vSeg = 34
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  const honeyLight = new T.Color('#e29c53')
  const rattanMid = new T.Color('#c37735')
  const rattanShadow = new T.Color('#7d4318')
  const creamLining = new T.Color('#f9ecd2')
  const tint = new T.Color()

  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg
    const { y, r } = basketProfile(v)
    const band = Math.floor(v * 11)
    const bandPhase = (v * 11 - band) * PI
    const isRim = v > 0.885

    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg
      const angle = u * tau
      const weave = sin(angle * 20 + band * PI) * sin(bandPhase)
      const rimRoll = isRim ? 0.058 * sin(((v - 0.885) / 0.115) * PI) : 0
      const relief = isRim ? 0.013 * cos(angle * 24 + v * 38) : 0.025 * weave
      const rad = r + relief + rimRoll

      positions.push(cos(angle) * rad, y, sin(angle) * rad)

      if (isRim) {
        const braid = 0.5 + 0.5 * cos(angle * 24 + v * 38)
        tint.copy(rattanMid).lerp(honeyLight, 0.46 + 0.54 * braid)
      } else {
        const ao = 0.5 + 0.5 * weave
        const lift = 0.72 + 0.28 * v
        tint.copy(rattanShadow).lerp(rattanMid, ao * 0.66).lerp(honeyLight, Math.max(0, ao - 0.34) * 0.86)
        tint.multiplyScalar(lift)
      }
      colors.push(tint.r, tint.g, tint.b)
    }
  }

  const innerRows = 12
  for (let j = 0; j <= innerRows; j++) {
    const v = 1 - j / innerRows
    const { y, r } = basketProfile(v)
    const rad = Math.max(0, r - 0.086) * (j === innerRows ? 0 : 1)
    const innerY = j === innerRows ? -0.58 : y - 0.015
    for (let i = 0; i <= uSeg; i++) {
      const angle = (i / uSeg) * tau
      positions.push(cos(angle) * rad, innerY, sin(angle) * rad)
      tint.copy(creamLining).multiplyScalar(0.85 + 0.15 * v)
      colors.push(tint.r, tint.g, tint.b)
    }
  }

  const totalRows = vSeg + 1 + innerRows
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

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.71,
      side: T.DoubleSide
    })
  )
}

function buildBraidedHandle() {
  const handleGroup = new T.Group()
  const archSteps = 44
  const ringSeg = 10

  for (let strand = 0; strand < 2; strand++) {
    const positions: number[] = []
    const colors: number[] = []
    const indices: number[] = []
    const cLight = new T.Color('#e29d55')
    const cDark = new T.Color('#975520')
    const c = new T.Color()

    for (let j = 0; j <= archSteps; j++) {
      const t = j / archSteps
      const a = t * PI
      const cx = cos(a) * 1.26
      const cy = 0.4 + sin(a) * 1.49
      const tx = -sin(a) * 1.26
      const ty = cos(a) * 1.49
      const len = Math.hypot(tx, ty)
      const nx = -ty / len
      const ny = tx / len

      const twist = t * PI * 7 + strand * PI
      const ox = nx * cos(twist) * 0.036
      const oy = ny * cos(twist) * 0.036
      const oz = sin(twist) * 0.036

      for (let i = 0; i <= ringSeg; i++) {
        const u = (i / ringSeg) * tau
        positions.push(cx + ox + nx * cos(u) * 0.044, cy + oy + ny * cos(u) * 0.044, oz + sin(u) * 0.044)
        c.copy(cDark).lerp(cLight, 0.45 + 0.55 * (0.5 + 0.5 * sin(u + twist)))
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
    handleGroup.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.69 })))
  }

  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const collar = new T.Mesh(
        new T.TorusGeometry(0.089, 0.022, 8, 22),
        new T.MeshStandardMaterial({ color: k % 2 ? '#b4692b' : '#d89149', roughness: 0.72 })
      )
      collar.position.set(side * 1.255, 0.42 + k * 0.042, 0)
      collar.rotation.x = PI / 2
      collar.rotation.y = side * 0.14
      handleGroup.add(collar)
    }
  }

  return handleGroup
}

function createHoneyGinghamTexture() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const ctx = tile.getContext('2d')!
  const step = 32
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const gx = (x / step) % 2 === 0
      const gy = (y / step) % 2 === 0
      ctx.fillStyle = gx && gy ? '#f5b83d' : gx || gy ? '#fbe199' : '#fffef9'
      ctx.fillRect(x, y, step, step)
    }
  }
  const map = new T.CanvasTexture(tile)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2.2, 2.2)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function buildGinghamCloth(texture: T.Texture) {
  const uSteps = 28
  const vSteps = 26
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= vSteps; j++) {
    const v = j / vSteps
    for (let i = 0; i <= uSteps; i++) {
      const u = i / uSteps
      const taper = 1 - 0.43 * Math.max(0, (v - 0.36) / 0.64)
      const angle = 0.24 + (u - 0.5) * 0.96 * taper

      let radius: number
      let dropY: number
      if (v < 0.32) {
        const t = v / 0.32
        radius = 0.86 + t * 0.55
        dropY = 0.29 + sin(t * PI * 0.5) * 0.26
      } else {
        const t = (v - 0.32) / 0.68
        const wall = basketProfile(1 - t * 0.72)
        radius = wall.r + 0.088 + 0.036 * sin(t * PI)
        dropY = 0.55 - t * 0.84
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
      roughness: 0.85
    })
  )
}

function makeDropStarParcel(parent: T.Object3D, kit: Kit, glow: T.Texture) {
  const parcel = group(parent)
  kit.box(parcel, '#fff9eb', 0, 0, -0.02, 0.68, 0.46, 0.044, 0.02)
  const star = kit.star(parcel, 0, 0.04, 0.05, 0.24)
  const aura = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd264',
      opacity: 0.78,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  aura.scale.setScalar(1.55)
  parcel.add(aura)
  parcel.visible = false
  return { parcel, star }
}

export function createGratitudeBasket(
  parent: T.Group,
  kit: Kit,
  glow: T.Texture,
  withNightOrbs = false
) {
  const root = group(parent)
  const basket = group(root)
  const { ball, daisy, star, box } = kit

  const ginghamMap = createHoneyGinghamTexture()
  basket.add(buildWovenRattanBowl(), buildBraidedHandle(), buildGinghamCloth(ginghamMap))

  ball(basket, '#f1dab4', 0, 0.17, 0, 0.99, 0.29, 0.95)

  const starSpecs: readonly { x: number; y: number; z: number; s: number; rz: number; ry: number }[] = [
    { x: 0, y: 0.7, z: 0.08, s: 0.56, rz: -0.04, ry: 0.05 },
    { x: -0.56, y: 0.57, z: 0.22, s: 0.41, rz: 0.24, ry: -0.22 },
    { x: 0.55, y: 0.56, z: 0.16, s: 0.4, rz: -0.24, ry: 0.22 },
    { x: -0.26, y: 0.54, z: -0.28, s: 0.31, rz: 0.14, ry: 0.16 },
    { x: 0.3, y: 0.55, z: -0.26, s: 0.3, rz: -0.15, ry: -0.14 }
  ]

  const stars = starSpecs.map(({ x, y, z, s, rz, ry }) => {
    const pivot = group(basket, x, y, z)
    const mesh = star(pivot, 0, 0, 0, s)
    mesh.rotation.set(-0.08, ry, rz)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffc952',
        opacity: 0.36,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(s * 3.6)
    aura.position.z = -0.14
    pivot.add(aura)
    return { pivot, mesh, aura, baseY: y }
  })

  const rimFlora: T.Group[] = []
  const flowerSpots: readonly [number, number, number, number, number, number][] = [
    [-0.96, 0.56, 0.44, 0.21, -0.35, -0.45],
    [-0.7, 0.61, 0.75, 0.18, -0.18, -0.22],
    [-0.28, 0.54, 0.96, 0.17, 0.08, -0.08],
    [0.22, 0.54, 0.95, 0.18, -0.1, 0.06],
    [0.82, 0.58, 0.52, 0.2, 0.32, 0.38],
    [0.98, 0.54, -0.14, 0.17, 0.4, 0.52],
    [-0.94, 0.57, -0.3, 0.18, -0.4, -0.52],
    [0.34, 0.62, -0.78, 0.18, 0.16, 0.18]
  ]
  for (const [x, y, z, size, tx, ty] of flowerSpots) {
    const sprig = group(basket, x, y, z)
    for (const side of [-1, 1]) {
      ball(sprig, '#699458', side * 0.11, -0.04, 0.02, 0.13, 0.05, 0.065).rotation.z = side * 0.55
    }
    const bloom = daisy(sprig, 0, 0.07, 0.04, size)
    bloom.rotation.set(-0.36 + tx * 0.3, ty, tx * 0.45)
    rimFlora.push(sprig)
  }

  for (const [cx, cy, cz, ry] of [
    [-0.5, 0.6, 0.86, 0.2],
    [0.54, 0.59, 0.82, -0.24]
  ]) {
    const clover = makeFourLeafClover(basket, kit, cx, cy, cz, 0.44)
    clover.rotation.set(-0.42, ry, ry * 0.6)
    rimFlora.push(clover)
  }

  const tuckedLetters = group(basket, -0.06, 0.64, -0.48)
  for (const [x, rz, ry] of [
    [-0.36, 0.19, -0.14],
    [0.04, -0.04, 0.05],
    [0.42, -0.2, 0.16]
  ]) {
    const card = box(tuckedLetters, '#fff7e5', x, 0, 0, 0.66, 0.54, 0.048, 0.022)
    card.rotation.set(-0.16, ry, rz)
  }
  batch(tuckedLetters)

  // Expanding golden halo ring around basket rim (mirroring HeroSection's animate-prayer-basket-halo!)
  const haloMat = new T.MeshBasicMaterial({
    color: '#f5b841',
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
  const haloRing = new T.Mesh(new T.TorusGeometry(1.38, 0.032, 8, 64), haloMat)
  haloRing.rotation.x = PI / 2
  haloRing.position.y = 0.46
  basket.add(haloRing)

  // Interactive 3D Star-Parcel Drop into the basket!
  const dropParcel = makeDropStarParcel(root, kit, glow)

  const prayerOrbs = withNightOrbs
    ? Array.from({ length: 8 }, (_, i) => {
        const orb = group(root)
        const mesh = star(orb, 0, 0, 0, 0.15 + (i % 3) * 0.045)
        const aura = new T.Sprite(
          new T.SpriteMaterial({
            map: glow,
            color: '#ffd46e',
            opacity: 0.7,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending
          })
        )
        aura.scale.setScalar(1.38)
        orb.add(aura)
        return { orb, mesh, aura }
      })
    : []

  return {
    root,
    basket,
    update(t: number, pulse: number, night: number, extraGlow: number, dropProgress: number) {
      // Animate live 3D star-note arcing from above straight into the basket!
      dropParcel.parcel.visible = dropProgress > 0.01 && dropProgress < 0.99
      if (dropParcel.parcel.visible) {
        const u = dropProgress
        const arcX = -1.35 * (1 - u)
        const arcY = 2.45 * (1 - u) + sin(u * PI) * 0.92 + 0.54
        const arcZ = 0.85 * (1 - u) + 0.1
        dropParcel.parcel.position.set(arcX, arcY, arcZ)
        dropParcel.parcel.rotation.set(-0.35 * (1 - u), (1 - u) * 1.4, -0.48 * (1 - u))
        dropParcel.parcel.scale.setScalar(sin(clamp(u * 1.15, 0.16, 1) * PI * 0.82) * 1.15)
        dropParcel.star.rotation.z = t * 3.2
      }

      const landImpact = dropProgress > 0.72 ? sin(((dropProgress - 0.72) / 0.28) * PI) * 0.85 : 0
      const activePulse = Math.max(pulse, landImpact)

      basket.rotation.z = activePulse * sin(t * 22) * 0.09 + 0.018 * sin(t * 1.1)
      basket.position.y = Math.abs(activePulse) * 0.14 + 0.025 * sin(t * 1.38)
      const squash = 1 + activePulse * 0.072 * sin(t * 18)
      basket.scale.set(squash, 1 / Math.sqrt(squash), squash)

      if (activePulse > 0.02) {
        haloRing.visible = true
        haloRing.scale.setScalar(1 + (1 - activePulse) * 0.48)
        haloMat.opacity = activePulse * 0.78
      } else {
        haloRing.visible = false
      }

      stars.forEach(({ pivot, mesh, aura, baseY }, i) => {
        const lift = activePulse * (0.25 + i * 0.045) + extraGlow * 0.14 + night * 0.14
        pivot.position.y = baseY + lift + 0.035 * sin(t * 1.5 + i * 1.6)
        mesh.rotation.y += 0.006 * (i % 2 === 0 ? 1 : -1)
        aura.material.opacity = 0.26 + night * 0.48 + activePulse * 0.36 + extraGlow * 0.25
      })

      rimFlora.forEach((sprig, i) => {
        sprig.rotation.z = 0.038 * sin(t * 1.4 + i)
      })

      prayerOrbs.forEach(({ orb, mesh, aura }, i) => {
        const speed = 0.28 + extraGlow * 0.16
        const cycle = (t * speed + i * 0.13) % 1
        const radius = (0.34 + cycle * 0.82) * (1 + extraGlow * 0.22)
        orb.position.set(
          sin(i * 2.1 + t * 0.9) * radius,
          0.55 + cycle * (2.35 + extraGlow * 0.55),
          cos(i * 1.7 + t * 0.75) * (0.34 + cycle * 0.38)
        )
        orb.scale.setScalar(sin(cycle * PI) * (1.02 + extraGlow * 0.28))
        mesh.rotation.set(0.2 * sin(t + i), t * 0.9 + i, 0.15 * cos(t + i))
        aura.material.opacity = sin(cycle * PI) * (0.76 + extraGlow * 0.22)
      })
    },
    dispose() {
      ginghamMap.dispose()
      haloMat.dispose()
    }
  }
}

// Handcrafted 3D Wooden & Gold Fountain Pen that hovers and writes on the Open Journal!
function makeFountainPen(parent: T.Object3D, kit: Kit) {
  const penPivot = group(parent)
  const pen = group(penPivot)
  pen.rotation.set(0.35, -0.25, -0.58)

  const barrel = new T.Mesh(
    new T.CylinderGeometry(0.085, 0.072, 1.48, 20),
    new T.MeshStandardMaterial({ color: '#7a4421', roughness: 0.42 })
  )
  barrel.position.y = 0.88
  pen.add(barrel)

  const goldBand = new T.Mesh(
    new T.CylinderGeometry(0.09, 0.09, 0.08, 20),
    new T.MeshStandardMaterial({ color: '#f0b643', roughness: 0.3, metalness: 0.45 })
  )
  goldBand.position.y = 0.46
  pen.add(goldBand)

  const grip = new T.Mesh(
    new T.CylinderGeometry(0.07, 0.045, 0.32, 18),
    new T.MeshStandardMaterial({ color: '#2b1c13', roughness: 0.5 })
  )
  grip.position.y = 0.28
  pen.add(grip)

  const nib = new T.Mesh(
    new T.ConeGeometry(0.042, 0.22, 12),
    new T.MeshStandardMaterial({ color: '#f4c052', roughness: 0.28, metalness: 0.55 })
  )
  nib.rotation.x = PI
  nib.position.y = 0.06
  pen.add(nib)

  kit.star(pen, 0, 1.66, 0, 0.1)
  return penPivot
}

export function createOpenJournalStation(parent: T.Group, kit: Kit) {
  const holder = group(parent)
  const { book, lid, stamp } = kit.journal(holder)
  book.position.set(0, 0, 0)
  const paperLeaves = leaves(book)
  const pen = makeFountainPen(holder, kit)

  return {
    holder,
    book,
    update(localProgress: number, t: number, typingImpulse: number) {
      const openAmount = clamp(localProgress, 0, 1)
      lid.rotation.z = 2.94 * openAmount
      const leafPhase = 0.38 + openAmount * 0.42
      paperLeaves.turn(leafPhase)

      holder.rotation.set(0.32, -0.24 + 0.04 * sin(t * 0.72), -0.05)

      // Pen glides across the open cream page, pulsing actively when typing!
      const writeSpeed = 1.6 + typingImpulse * 5.2
      const strokeX = 0.45 + 0.48 * sin(t * writeSpeed)
      const strokeZ = -0.15 + 0.28 * cos(t * writeSpeed * 0.7)
      const lift = (1 - openAmount) * 1.4 + 0.04 * Math.abs(sin(t * writeSpeed * 2))
      pen.visible = openAmount > 0.35
      pen.position.set(strokeX, 0.34 + lift, strokeZ)
      pen.rotation.z = 0.08 * sin(t * writeSpeed) + typingImpulse * 0.14 * sin(t * 16)
    },
    dispose() {
      stamp.dispose()
      paperLeaves.map.dispose()
    }
  }
}

export function createMemoryEnvelopeStation(parent: T.Group, kit: Kit) {
  const holder = group(parent)
  const envelope = group(holder)
  const { box, star, daisy, ball } = kit

  box(envelope, '#f8ebd2', 0, 0, -0.05, 3.64, 2.28, 0.095, 0.048)

  const flapShape = new T.Shape()
  flapShape.moveTo(-1.79, 0)
  flapShape.lineTo(1.79, 0)
  flapShape.lineTo(0.14, -1.22)
  flapShape.quadraticCurveTo(0, -1.3, -0.14, -1.22)
  flapShape.closePath()

  const hinge = group(envelope, 0, 1.12, 0.02)
  hinge.add(
    new T.Mesh(
      new T.ExtrudeGeometry(flapShape, {
        depth: 0.024,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2
      }),
      new T.MeshStandardMaterial({ color: '#fff8e8', roughness: 0.76 })
    )
  )

  const pocketShape = new T.Shape()
  pocketShape.moveTo(-1.79, -1.12)
  pocketShape.lineTo(1.79, -1.12)
  pocketShape.lineTo(1.79, 0.16)
  pocketShape.lineTo(0, -0.34)
  pocketShape.lineTo(-1.79, 0.16)
  pocketShape.closePath()

  const pocket = new T.Mesh(
    new T.ExtrudeGeometry(pocketShape, {
      depth: 0.026,
      bevelThickness: 0.016,
      bevelSize: 0.015,
      bevelSegments: 2
    }),
    new T.MeshStandardMaterial({ color: '#fcedd4', roughness: 0.78 })
  )
  pocket.position.z = 0.048
  envelope.add(pocket)

  const seal = group(envelope, 0, -0.18, 0.12)
  const waxDisk = new T.Mesh(
    new T.CylinderGeometry(0.29, 0.29, 0.08, 36),
    new T.MeshStandardMaterial({ color: '#d89632', roughness: 0.36 })
  )
  waxDisk.rotation.x = PI / 2
  seal.add(waxDisk)
  star(seal, 0, 0, 0.07, 0.19).rotation.z = 0.1

  const slipGroup = group(envelope, 0, 0, 0.025)
  box(slipGroup, '#fffdf7', 0, 0, -0.024, 3.28, 2.16, 0.042, 0.03)
  const tile = document.createElement('canvas')
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(new T.PlaneGeometry(3.22, 2.12), new T.MeshBasicMaterial({ map }))
  face.position.z = 0.008
  slipGroup.add(face)

  daisy(slipGroup, -1.44, 0.86, 0.04, 0.15).rotation.z = 0.2
  ball(slipGroup, '#6c955a', -1.31, 0.78, 0.03, 0.095, 0.036, 0.024).rotation.z = -0.4

  let prevSig = ''

  return {
    holder,
    envelope,
    update(
      unfoldAmount: number,
      shuffleDip: number,
      t: number,
      quote: string,
      dateBadge: string,
      moodBadge: string,
      liked: boolean
    ) {
      const sig = `${quote}::${dateBadge}::${moodBadge}::${liked}`
      if (sig !== prevSig) {
        paintMemorySlipSurface(tile, quote, dateBadge, moodBadge, liked)
        map.needsUpdate = true
        prevSig = sig
      }

      const unfold = clamp(unfoldAmount, 0, 1)
      const slide = clamp((unfold - 0.15) / 0.85, 0, 1) * (1 - shuffleDip * 0.82)

      envelope.rotation.set(
        -0.05 + 0.035 * sin(t * 0.88),
        0.08 + 0.075 * sin(t * 0.7),
        0.02 + 0.02 * cos(t) + shuffleDip * 0.08
      )

      hinge.rotation.x = PI * 0.94 * unfold
      hinge.position.z = 0.02 - 0.11 * unfold
      seal.position.y = -0.18 - 0.22 * unfold
      seal.scale.setScalar(1 - 0.35 * unfold)

      slipGroup.visible = unfold > 0.04
      slipGroup.position.set(shuffleDip * 0.18, 1.44 * slide, 0.035 * unfold)
      slipGroup.rotation.z = -0.032 * slide + shuffleDip * 0.06
    },
    dispose() {
      map.dispose()
    }
  }
}

export function createFlippableKeepsakeCard(parent: T.Group, kit: Kit, glow: T.Texture, refresh: () => void) {
  const holder = group(parent)
  const card = group(holder)

  const frameMat = new T.MeshStandardMaterial({
    color: '#ecd2a6',
    roughness: 0.46,
    metalness: 0.18
  })
  const frameMesh = new T.Mesh(new RoundedBoxGeometry(3.84, 2.6, 0.082, 3, 0.04), frameMat)
  card.add(frameMesh)

  const frontCanvas = document.createElement('canvas')
  const backCanvas = document.createElement('canvas')
  const frontMap = new T.CanvasTexture(frontCanvas)
  const backMap = new T.CanvasTexture(backCanvas)
  frontMap.colorSpace = T.SRGBColorSpace
  backMap.colorSpace = T.SRGBColorSpace
  frontMap.anisotropy = 4
  backMap.anisotropy = 4

  const frontFace = new T.Mesh(new T.PlaneGeometry(3.78, 2.54), new T.MeshBasicMaterial({ map: frontMap }))
  frontFace.position.z = 0.044
  const backFace = new T.Mesh(new T.PlaneGeometry(3.78, 2.54), new T.MeshBasicMaterial({ map: backMap }))
  backFace.position.z = -0.044
  backFace.rotation.y = PI
  card.add(frontFace, backFace)

  // Raised 3D botanical/star seal badge on top-right corner of the front face
  const sealAnchor = group(card, 1.39, 0.81, 0.06)
  const starSealMesh = kit.star(sealAnchor, 0, 0, 0, 0.145)
  const cloverSealGroup = makeFourLeafClover(sealAnchor, kit, 0, -0.02, 0, 0.43)
  const daisySealGroup = kit.daisy(sealAnchor, 0, 0, 0, 0.145)

  // Orbiting celebratory golden stars around the Keepsake Summit
  const summitStars = Array.from({ length: 5 }, (_, i) => {
    const pivot = group(holder)
    const size = [0.18, 0.12, 0.15, 0.11, 0.14][i]
    const gem = kit.star(pivot, 0, 0, 0, size)
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd068',
        opacity: 0.44,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    sprite.scale.setScalar(size * 5.6)
    pivot.add(sprite)
    return { pivot, gem }
  })

  let lastSig = ''
  document.fonts.ready.then(() => {
    lastSig = ''
    refresh()
  })

  return {
    holder,
    card,
    update(
      t: number,
      message: string,
      moodName: string,
      seal: CardSealKind,
      themeId: CardThemeId,
      flipProgress: number
    ) {
      const sig = `${message}::${moodName}::${seal}::${themeId}`
      if (sig !== lastSig) {
        paintKeepsakeFrontSurface(frontCanvas, message, moodName, seal, themeId)
        paintKeepsakeBackSurface(backCanvas, moodName, seal, themeId)
        frontMap.needsUpdate = true
        backMap.needsUpdate = true
        const themeOption = CARD_THEME_OPTIONS.find((item) => item.id === themeId)
        if (themeOption) frameMat.color.set(themeOption.frameHex)
        lastSig = sig
      }

      starSealMesh.visible = seal === CARD_SEAL_KIND.STAR
      cloverSealGroup.visible = seal === CARD_SEAL_KIND.CLOVER
      daisySealGroup.visible = seal === CARD_SEAL_KIND.DAISY
      sealAnchor.rotation.z = 0.08 * sin(t * 1.4)

      holder.position.y = 0.36 + 0.055 * sin(t * 1.05)
      card.rotation.set(
        0.04 * cos(t * 0.86),
        0.15 + 0.075 * sin(t * 0.72) + flipProgress * PI,
        -0.024 + 0.02 * sin(t * 0.95)
      )

      summitStars.forEach(({ pivot, gem }, i) => {
        const a = t * 0.32 + (i * tau) / summitStars.length
        pivot.position.set(cos(a) * 2.38, sin(a * 1.3 + i) * 1.38 + 0.12, sin(a) * 0.65 - 0.35)
        gem.rotation.set(0.2 * sin(t + i), t * 0.8 + i, 0.2 * cos(t + i))
      })
    },
    dispose() {
      frontMap.dispose()
      backMap.dispose()
      frameGeoDispose(frameMesh, frameMat)
    }
  }
}

function frameGeoDispose(mesh: T.Mesh, mat: T.Material) {
  mesh.geometry.dispose()
  mat.dispose()
}

function makePhoneDisplayGeometry() {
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
  const pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    geo.getAttribute('uv').setXY(i, 0.5 + pos.getX(i) / (2 * w), 0.5 + pos.getY(i) / (2 * h))
  }
  return geo
}

export function createStationPhone(parent: T.Group, kit: Kit, refresh: () => void) {
  const phone = group(parent)
  const shell = new T.Mesh(
    new RoundedBoxGeometry(2.44, 5.08, 0.54, 5, 0.28),
    new T.MeshStandardMaterial({ color: '#e8c792', roughness: 0.34, metalness: 0.34 })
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
  const cache = new Map<Screen, T.Texture>()
  const geo = makePhoneDisplayGeometry()
  const face = new T.Mesh(geo, new T.MeshBasicMaterial())
  const previous = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  face.position.z = 0.162
  previous.position.z = 0.17
  previous.visible = false
  phone.add(face, previous)

  function loadScreen(id: Screen) {
    if (!cache.has(id)) {
      const map = loader.load(screens[id].image.src, refresh)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      cache.set(id, map)
    }
    return cache.get(id)!
  }

  return {
    phone,
    face,
    preload(id: Screen) {
      loadScreen(id)
    },
    update(t: number, screen: Screen, dt: number, still: boolean) {
      const map = loadScreen(screen)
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
        previous.material.opacity = Math.max(0, previous.material.opacity - dt * 5.0)
        previous.visible = previous.material.opacity > 0 && !still
      }

      phone.visible = Boolean(face.material.map)
      phone.position.y = 0.54 + 0.055 * sin(t * 0.94)
      phone.rotation.set(0.02 * sin(t * 0.8), 0.22 + 0.048 * cos(t * 0.72), -0.036)
    },
    dispose() {
      cache.forEach((m) => m.dispose())
    }
  }
}
