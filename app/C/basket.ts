import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from '../batch'
import { screens, type Screen } from '../content'
import { group, type models } from '../models'
import { KEEPSAKE_THEME, type KeepsakeTheme } from './constants'
import { paintJournalPage, paintLetterSurface } from './keepsake'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const ease = T.MathUtils.smoothstep

function basketWallRadius(v: number): { y: number; r: number } {
  const y = -0.72 + v * 1.14
  const r = 0.72 + 0.56 * Math.sin(v * PI * 0.54) + 0.04 * v
  return { y, r }
}

function makeWovenBasketMesh() {
  const uSeg = 96
  const vSeg = 34
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  const lightHoney = new T.Color('#df9951')
  const midRattan = new T.Color('#c27634')
  const darkCrevice = new T.Color('#7f4419')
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
      const colWave = angle * 20
      const weave = sin(colWave + rowWave * PI) * sin(rowPhase)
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
        c.copy(darkCrevice).lerp(midRattan, ao * 0.65).lerp(lightHoney, Math.max(0, ao - 0.35) * 0.85)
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
  const groupHandle = new T.Group()
  const strands = 2
  const archSteps = 44
  const ringSeg = 10

  for (let s = 0; s < strands; s++) {
    const positions: number[] = []
    const colors: number[] = []
    const indices: number[] = []
    const cLight = new T.Color('#df9951')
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
    groupHandle.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })))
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
      groupHandle.add(wrap)
    }
  }

  return groupHandle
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
        dropY = 0.28 + Math.sin(t * PI * 0.5) * 0.26
      } else {
        const t = (v - 0.32) / 0.68
        const wall = basketWallRadius(1 - t * 0.72)
        radius = wall.r + 0.085 + 0.035 * Math.sin(t * PI)
        dropY = 0.54 - t * 0.84
      }

      const pleat = 0.025 * Math.sin(u * 13 + v * 3.5) * Math.max(0, v - 0.18)
      const rFinal = radius + pleat
      positions.push(Math.sin(angle) * rFinal, dropY, Math.cos(angle) * rFinal)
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
  const { ball, daisy, star } = kit

  const wovenBowl = makeWovenBasketMesh()
  const handle = makeTwistedHandle()
  const ginghamTexture = makeGinghamTexture()
  const cloth = makeGinghamCloth(ginghamTexture)
  basket.add(wovenBowl, handle, cloth)

  ball(basket, '#eed6ae', 0, 0.16, 0, 0.98, 0.28, 0.94)

  const starSpecs = [
    { x: 0, y: 0.68, z: 0.06, s: 0.56, rz: -0.04, ry: 0.05 },
    { x: -0.56, y: 0.56, z: 0.2, s: 0.41, rz: 0.24, ry: -0.22 },
    { x: 0.55, y: 0.55, z: 0.14, s: 0.4, rz: -0.24, ry: 0.22 }
  ]
  const stars = starSpecs.map(({ x, y, z, s, rz, ry }) => {
    const pivot = group(basket, x, y, z)
    const mesh = star(pivot, 0, 0, 0, s)
    mesh.rotation.set(-0.08, ry, rz)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffc954',
        opacity: 0.36,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(s * 3.5)
    aura.position.z = -0.15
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

  const tuckedCards = group(basket, -0.12, 0.64, -0.42)
  for (const [x, rz, ry] of [
    [-0.28, 0.18, -0.14],
    [0.12, -0.06, 0.05],
    [0.42, -0.22, 0.16]
  ]) {
    const card = kit.box(tuckedCards, '#fff6e3', x, 0, 0, 0.66, 0.54, 0.048, 0.022)
    card.rotation.set(-0.16, ry, rz)
  }
  batch(tuckedCards)

  // Golden halo ring that bursts outward when a star lands in the basket
  const haloRing = new T.Mesh(
    new T.TorusGeometry(1.38, 0.032, 8, 48),
    new T.MeshBasicMaterial({ color: '#ffcf58', transparent: true, opacity: 0, depthWrite: false })
  )
  haloRing.rotation.x = PI / 2
  haloRing.position.y = 0.48
  haloRing.visible = false
  root.add(haloRing)

  // Parabolic star-drop projectile for interactive "+1 into basket" actions
  const dropStarGroup = group(root)
  const dropStarMesh = star(dropStarGroup, 0, 0, 0, 0.36)
  const dropStarAura = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffdb74',
      opacity: 0.85,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  dropStarAura.scale.setScalar(1.8)
  dropStarGroup.add(dropStarAura)
  dropStarGroup.visible = false

  // Rising golden wish stars for the Night Garden Prayer chapter
  const wishStars = Array.from({ length: 6 }, (_, i) => {
    const g = group(root)
    const mesh = star(g, 0, 0, 0, 0.15 + (i % 2) * 0.06)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd26a',
        opacity: 0.65,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.3)
    g.add(aura)
    return { g, mesh, aura }
  })

  return {
    root,
    basket,
    update(p: number, t: number, pulse: number, dropProgress: number, night: number, draftEnergy: number) {
      const wobble = pulse * sin(t * 24) * 0.095
      basket.rotation.z = wobble + 0.02 * sin(t * 1.1)
      basket.position.y = Math.abs(pulse) * 0.14 + 0.025 * sin(t * 1.4)
      const squash = 1 + pulse * 0.075 * sin(t * 18)
      basket.scale.set(squash, 1 / Math.sqrt(squash), squash)

      if (dropProgress > 0 && dropProgress < 1) {
        dropStarGroup.visible = true
        const u = dropProgress
        dropStarGroup.position.set(-1.35 * (1 - u), 2.8 * sin(u * PI) + (1 - u) * 0.4 + 0.48, 0.42 * (1 - u))
        dropStarGroup.scale.setScalar(0.55 + 0.65 * sin(u * PI))
        dropStarMesh.rotation.set(u * 4, u * 6, 0)
      } else {
        dropStarGroup.visible = false
      }

      if (pulse > 0.02) {
        haloRing.visible = true
        const rScale = 1 + (1 - pulse) * 0.48
        haloRing.scale.setScalar(rScale)
        haloRing.material.opacity = pulse * 0.78
      } else {
        haloRing.visible = false
      }

      stars.forEach(({ pivot, mesh, aura, baseY }, i) => {
        const lift = pulse * (0.26 + i * 0.06) + draftEnergy * 0.1 + night * 0.15
        pivot.position.y = baseY + lift + 0.036 * sin(t * 1.55 + i * 1.7)
        mesh.rotation.y += 0.006 * (i === 0 ? 1 : -1)
        aura.material.opacity = 0.24 + night * 0.52 + pulse * 0.34 + draftEnergy * 0.2
      })

      blooms.forEach((sprig, i) => {
        sprig.rotation.z = 0.04 * sin(t * 1.45 + i)
      })

      wishStars.forEach(({ g, mesh, aura }, i) => {
        const active = ease(p, 2.45, 2.9) * (1 - ease(p, 3.38, 3.85))
        g.visible = active > 0.01
        if (!g.visible) return
        const cycle = (t * 0.34 + i * 0.18) % 1
        g.position.set(
          sin(i * 2.1 + t * 0.9) * (0.38 + cycle * 0.78),
          0.55 + cycle * 2.35,
          cos(i * 1.7 + t * 0.7) * 0.38
        )
        g.scale.setScalar(active * sin(cycle * PI) * 1.08)
        mesh.rotation.set(0.2 * sin(t + i), t * 0.9 + i, 0.15 * cos(t + i))
        aura.material.opacity = active * sin(cycle * PI) * 0.8
      })
    },
    dispose() {
      ginghamTexture.dispose()
    }
  }
}

// Open Hardcover Journal Desk + Live Writing Page + Warm Tea Mug (for Chapter 1: Cảm tạ!)
export function openJournalDesk(parent: T.Group, kit: Kit) {
  const desk = group(parent)
  const { book, lid, stamp } = kit.journal(desk)
  book.position.set(-0.6, -0.35, 0)
  lid.rotation.z = 3.04

  // Live handwritten canvas page mounted cleanly onto the right open page
  const tile = document.createElement('canvas')
  const pageMap = new T.CanvasTexture(tile)
  pageMap.colorSpace = T.SRGBColorSpace
  pageMap.anisotropy = 4
  const livePage = new T.Mesh(
    new T.PlaneGeometry(4.42, 3.12),
    new T.MeshBasicMaterial({ map: pageMap })
  )
  livePage.rotation.x = -PI / 2
  livePage.position.set(0, 0.278, 0)
  book.add(livePage)

  // Warm cream ceramic tea mug with sage leaf accent beside the open journal (echoing desk.webp)
  const mug = group(desk, -1.95, 0.08, -2.25)
  const cupProfile = [
    [0, 0],
    [0.34, 0],
    [0.38, 0.12],
    [0.42, 0.52],
    [0.4, 0.56],
    [0.35, 0.56],
    [0.33, 0.12],
    [0, 0.1]
  ].map(([r, y]) => new T.Vector2(r, y))
  mug.add(
    new T.Mesh(
      new T.LatheGeometry(cupProfile, 32),
      new T.MeshStandardMaterial({ color: '#f4e6cc', roughness: 0.55 })
    )
  )
  const tea = new T.Mesh(
    new T.CylinderGeometry(0.35, 0.35, 0.04, 28),
    new T.MeshStandardMaterial({ color: '#8f5223', roughness: 0.25 })
  )
  tea.position.y = 0.48
  mug.add(tea)
  const handleTorus = new T.Mesh(
    new T.TorusGeometry(0.18, 0.042, 10, 22, PI),
    new T.MeshStandardMaterial({ color: '#f4e6cc', roughness: 0.55 })
  )
  handleTorus.position.set(-0.38, 0.3, 0)
  handleTorus.rotation.z = PI / 2
  mug.add(handleTorus)
  kit.ball(mug, '#6c955a', 0.05, 0.28, 0.4, 0.09, 0.045, 0.03).rotation.z = 0.4
  batch(mug)

  let lastSig = ''

  return {
    desk,
    book,
    update(p: number, t: number, message: string, moodLabel: string) {
      const sig = `${message}::${moodLabel}`
      if (sig !== lastSig) {
        paintJournalPage(tile, message, moodLabel)
        pageMap.needsUpdate = true
        lastSig = sig
      }

      const show = ease(p, 0.52, 0.96) * (1 - ease(p, 1.32, 1.74))
      desk.visible = show > 0.01
      if (!desk.visible) return

      desk.position.set(-0.32 - (1 - show) * 1.1, -0.14 - (1 - show) * 3.1 + 0.04 * sin(t * 1.1), 0.35)
      desk.rotation.set(0.34, 0.24 + 0.06 * sin(t * 0.7), -0.04)
      desk.scale.setScalar(0.49 * (0.52 + 0.48 * show))
    },
    dispose() {
      pageMap.dispose()
      stamp.dispose()
    }
  }
}

export function gratitudeEnvelope(parent: T.Group, kit: Kit) {
  const holder = group(parent)
  const envelope = group(holder)
  const { box, star, daisy, ball } = kit

  box(envelope, '#f8ebd2', 0, 0, -0.05, 3.68, 2.32, 0.095, 0.048)

  const flapShape = new T.Shape()
  flapShape.moveTo(-1.81, 0)
  flapShape.lineTo(1.81, 0)
  flapShape.lineTo(0.14, -1.24)
  flapShape.quadraticCurveTo(0, -1.32, -0.14, -1.24)
  flapShape.closePath()
  const flapGeo = new T.ExtrudeGeometry(flapShape, {
    depth: 0.024,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2
  })
  const hinge = group(envelope, 0, 1.14, 0.02)
  const flap = new T.Mesh(flapGeo, new T.MeshStandardMaterial({ color: '#fff7e7', roughness: 0.76 }))
  hinge.add(flap)

  const pocketShape = new T.Shape()
  pocketShape.moveTo(-1.81, -1.14)
  pocketShape.lineTo(1.81, -1.14)
  pocketShape.lineTo(1.81, 0.16)
  pocketShape.lineTo(0, -0.34)
  pocketShape.lineTo(-1.81, 0.16)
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
  const disk = new T.Mesh(
    new T.CylinderGeometry(0.3, 0.3, 0.08, 36),
    new T.MeshStandardMaterial({ color: '#d79634', roughness: 0.36 })
  )
  disk.rotation.x = PI / 2
  seal.add(disk)
  star(seal, 0, 0, 0.07, 0.2).rotation.z = 0.1

  const letterGroup = group(envelope, 0, 0, 0.025)
  box(letterGroup, '#fffdf7', 0, 0, -0.024, 3.32, 2.2, 0.042, 0.03)
  const tile = document.createElement('canvas')
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(new T.PlaneGeometry(3.26, 2.16), new T.MeshBasicMaterial({ map }))
  face.position.z = 0.008
  letterGroup.add(face)

  const flower = daisy(letterGroup, -1.46, 0.88, 0.04, 0.15)
  flower.rotation.z = 0.2
  ball(letterGroup, '#6c955a', -1.33, 0.8, 0.03, 0.095, 0.036, 0.024).rotation.z = -0.4

  // Miniature sealed envelopes spiraling gracefully around the basket in Memories chapter
  const swarm = Array.from({ length: 4 }, (_, i) => {
    const mini = group(parent)
    box(mini, '#fff5e2', 0, 0, 0, 0.86, 0.56, 0.04, 0.015)
    star(mini, 0, -0.03, 0.032, 0.085)
    return { mini, angleOffset: (i * tau) / 4 }
  })

  let lastSignature = ''

  return {
    holder,
    envelope,
    update(
      p: number,
      t: number,
      message: string,
      moodLabel: string,
      tagLabel: string,
      theme: KeepsakeTheme = KEEPSAKE_THEME.PAPER_INK,
      shufflePulse = 0
    ) {
      const sig = `${message}::${moodLabel}::${tagLabel}::${theme}`
      if (sig !== lastSignature) {
        paintLetterSurface(tile, message, moodLabel, tagLabel, theme)
        map.needsUpdate = true
        lastSignature = sig
      }

      const memIn = ease(p, 1.48, 1.94) * (1 - ease(p, 2.24, 2.66))
      const keepIn = ease(p, 3.35, 3.84)
      const show = Math.max(memIn, keepIn)

      swarm.forEach(({ mini, angleOffset }, i) => {
        mini.visible = memIn > 0.04
        if (!mini.visible) return
        const a = t * 0.48 + angleOffset + p * 0.8
        const r = 1.95 + 0.25 * sin(t + i)
        mini.position.set(cos(a) * r, -0.3 + sin(a * 1.3 + i) * 0.95, sin(a) * 1.15 - 0.35)
        mini.rotation.set(0.2 * sin(t + i), -a + PI * 0.5, 0.14 * cos(t + i))
        mini.scale.setScalar((0.58 + 0.12 * sin(t + i)) * memIn)
      })

      holder.visible = show > 0.01
      if (!holder.visible) return

      const unfold = Math.max(ease(p, 1.72, 2.02) * (1 - ease(p, 2.22, 2.6)), ease(p, 3.52, 3.86))
      const slide = Math.max(ease(p, 1.78, 2.06) * (1 - ease(p, 2.22, 2.6)), ease(p, 3.6, 3.96))

      holder.position.set(keepIn > memIn ? -0.78 : 0.04, -1.35 + 1.56 * show + 0.055 * sin(t * 1.1) + shufflePulse * 0.22, 0.65)
      holder.scale.setScalar(0.32 + (keepIn > memIn ? 0.52 : 0.56) * show)
      envelope.rotation.set(
        -0.06 + 0.04 * sin(t * 0.9),
        (keepIn > memIn ? 0.14 : -0.06) + 0.08 * sin(t * 0.72) + shufflePulse * tau,
        (keepIn > memIn ? -0.03 : 0.02) + 0.025 * cos(t)
      )

      hinge.rotation.x = PI * 0.94 * unfold
      hinge.position.z = 0.02 - 0.11 * unfold
      seal.position.y = -0.18 - 0.22 * unfold
      seal.scale.setScalar(1 - 0.35 * unfold)

      letterGroup.visible = unfold > 0.04
      letterGroup.position.set(0, 1.48 * slide, 0.035 * unfold)
      letterGroup.rotation.z = -0.035 * slide
    },
    dispose() {
      map.dispose()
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
    new T.MeshStandardMaterial({ color: '#e9c893', roughness: 0.34, metalness: 0.35 })
  )
  shell.scale.z = 0.45
  phone.add(shell)

  const bezel = new T.Mesh(
    new RoundedBoxGeometry(2.36, 5.01, 0.52, 5, 0.26),
    new T.MeshStandardMaterial({ color: '#241810', roughness: 0.52 })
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
      if (p > 2.0) getTexture(screen)

      // Spotlight ONLY in Chapter 3 (Pray) cleanly next to the Glowing Prayer Basket & Arch
      const show = ease(p, 2.48, 2.9) * (1 - ease(p, 3.24, 3.68))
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

      phone.position.set(-1.18 - (1 - show) * 1.4, 0.48 + 0.06 * sin(t * 0.95) - (1 - show) * 3.2, 0.56)
      phone.rotation.set(0.18 * (1 - show), 0.22 + 0.05 * cos(t * 0.72), -0.04)
      phone.scale.setScalar(0.76 * (0.48 + 0.52 * show))
    },
    dispose() {
      bank.forEach((m) => m.dispose())
    }
  }
}
