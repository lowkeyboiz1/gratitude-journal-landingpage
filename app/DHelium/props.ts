import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from '../batch'
import { screens, type Screen } from '../content'
import { group, type models } from '../models'
import { MEMORY_ORBIT_COUNT, RIBBON_THEME, RIBBON_THEME_MAP, type RibbonTheme } from './constants'
import { paintGinghamCanvas, paintKeepsakeBack, paintKeepsakeFront, paintLetterSurface } from './keepsake'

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

  const lightHoney = new T.Color('#e29d56')
  const midRattan = new T.Color('#c27634')
  const darkCrevice = new T.Color('#7a4016')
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
      const rimRoll = isRim ? 0.058 * sin(((v - 0.89) / 0.11) * PI) : 0
      const relief = isRim ? 0.014 * cos(angle * 24 + v * 40) : 0.026 * weave
      const rad = r + relief + rimRoll

      positions.push(cos(angle) * rad, y, sin(angle) * rad)

      if (isRim) {
        const braid = 0.5 + 0.5 * cos(angle * 24 + v * 40)
        c.copy(midRattan).lerp(lightHoney, 0.45 + 0.55 * braid)
      } else {
        const ao = 0.5 + 0.5 * weave
        const heightShade = 0.72 + 0.28 * v
        c.copy(darkCrevice).lerp(midRattan, ao * 0.65).lerp(lightHoney, Math.max(0, ao - 0.35) * 0.88)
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
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide })
  )
}

function makeTwistedHandle() {
  const handle = new T.Group()
  const archSteps = 44
  const ringSeg = 10

  for (let s = 0; s < 2; s++) {
    const positions: number[] = []
    const colors: number[] = []
    const indices: number[] = []
    const cLight = new T.Color('#e29d56')
    const cDark = new T.Color('#985520')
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
    handle.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })))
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
      handle.add(wrap)
    }
  }

  return handle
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
        radius = wall.r + 0.088 + 0.036 * sin(t * PI)
        dropY = 0.54 - t * 0.84
      }

      const pleat = 0.026 * sin(u * 13 + v * 3.5) * Math.max(0, v - 0.18)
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
    new T.MeshStandardMaterial({ map: texture, side: T.DoubleSide, roughness: 0.86 })
  )
}

function makeRibbonBow(parent: T.Group) {
  const bow = group(parent, -1.14, 0.95, 0.18)
  bow.rotation.set(0.08, 0.22, 0.36)
  const mat = new T.MeshStandardMaterial({ color: '#f5b73b', roughness: 0.56 })

  // Central knot
  const knot = new T.Mesh(new T.SphereGeometry(0.088, 14, 10), mat)
  knot.scale.set(1.05, 0.9, 0.78)
  bow.add(knot)

  // Two plump bow loops
  for (const side of [-1, 1]) {
    const loop = new T.Mesh(new T.TorusGeometry(0.14, 0.044, 10, 22), mat)
    loop.position.set(side * 0.15, 0.02, 0.01)
    loop.scale.set(1.12, 0.72, 0.65)
    loop.rotation.z = side * 0.38
    bow.add(loop)
  }

  // Two gently curving fluttering ribbon tails
  const tails = [-1, 1].map((side) => {
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(side * 0.03, -0.04, 0.01),
      new T.Vector3(side * 0.11, -0.22, 0.04),
      new T.Vector3(side * 0.19, -0.44, 0.02)
    ])
    const tail = new T.Mesh(new T.TubeGeometry(curve, 16, 0.028, 6, false), mat)
    tail.scale.z = 0.36
    bow.add(tail)
    return tail
  })

  return { bow, mat, tails }
}

export function gratitudeBasket(parent: T.Group, kit: Kit, glow: T.Texture) {
  const root = group(parent)
  const basket = group(root)
  const { ball, box, daisy, star } = kit

  const wovenBowl = makeWovenBasketMesh()
  const handle = makeTwistedHandle()

  const clothCanvas = document.createElement('canvas')
  paintGinghamCanvas(clothCanvas, RIBBON_THEME.HONEY)
  const ginghamTexture = new T.CanvasTexture(clothCanvas)
  ginghamTexture.wrapS = ginghamTexture.wrapT = T.RepeatWrapping
  ginghamTexture.repeat.set(2.2, 2.2)
  ginghamTexture.colorSpace = T.SRGBColorSpace
  const cloth = makeGinghamCloth(ginghamTexture)
  const bow = makeRibbonBow(basket)
  basket.add(wovenBowl, handle, cloth)

  // Soft interior filler cushion + warm inner hearth light sprite
  ball(basket, '#eed6ae', 0, 0.16, 0, 0.98, 0.28, 0.94)
  const hearth = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd46e',
      opacity: 0.34,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  hearth.position.set(0, 0.56, 0.04)
  hearth.scale.setScalar(2.6)
  basket.add(hearth)

  // Five plump golden stars layered richly inside the basket
  const starSpecs = [
    { x: 0, y: 0.69, z: 0.08, s: 0.56, rz: -0.04, ry: 0.05 },
    { x: -0.56, y: 0.56, z: 0.2, s: 0.41, rz: 0.24, ry: -0.22 },
    { x: 0.55, y: 0.55, z: 0.14, s: 0.4, rz: -0.24, ry: 0.22 },
    { x: -0.28, y: 0.84, z: -0.18, s: 0.24, rz: 0.16, ry: -0.14 },
    { x: 0.32, y: 0.82, z: -0.16, s: 0.22, rz: -0.18, ry: 0.16 }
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
    aura.scale.setScalar(s * 3.6)
    aura.position.z = -0.15
    pivot.add(aura)
    return { pivot, mesh, aura, baseY: y }
  })

  // Chamomile daisies framing the rim
  const blooms: T.Group[] = []
  const flowerSpots: readonly [number, number, number, number, number, number][] = [
    [-0.96, 0.56, 0.44, 0.21, -0.35, -0.45],
    [-0.72, 0.61, 0.74, 0.18, -0.18, -0.22],
    [-0.3, 0.53, 0.96, 0.17, 0.08, -0.08],
    [0.2, 0.54, 0.94, 0.18, -0.1, 0.06],
    [0.82, 0.58, 0.52, 0.2, 0.32, 0.38],
    [0.98, 0.54, -0.14, 0.17, 0.4, 0.52],
    [-0.94, 0.57, -0.3, 0.18, -0.4, -0.52],
    [0.34, 0.62, -0.78, 0.18, 0.16, 0.18],
    [-0.42, 0.64, -0.76, 0.17, -0.14, -0.2]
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

  // Tucked cream envelopes peeking out behind the stars
  const tuckedCards = group(basket, -0.12, 0.66, -0.42)
  for (const [x, rz, ry] of [
    [-0.3, 0.2, -0.16],
    [0.12, -0.06, 0.05],
    [0.44, -0.22, 0.16]
  ]) {
    const card = box(tuckedCards, '#fff6e3', x, 0, 0, 0.66, 0.54, 0.048, 0.022)
    card.rotation.set(-0.16, ry, rz)
  }
  batch(tuckedCards)

  // Floating golden gratitude slip that tumbles into the basket on drop
  const dropSlip = group(root)
  box(dropSlip, '#fff9eb', 0, 0, 0, 0.72, 0.48, 0.032, 0.02)
  star(dropSlip, 0, 0, 0.032, 0.17)
  const dropGlow = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd166',
      opacity: 0.7,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  dropGlow.scale.setScalar(1.55)
  dropSlip.add(dropGlow)
  dropSlip.visible = false

  // Expanding radial golden ripple ring triggered on note drop or prayer "+1"
  const ripple = new T.Mesh(
    new T.RingGeometry(0.68, 0.78, 48),
    new T.MeshBasicMaterial({
      color: '#ffd876',
      transparent: true,
      opacity: 0,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  ripple.rotation.x = -PI / 2
  ripple.position.y = 0.52
  root.add(ripple)

  // Ambient rising wish stars for Night Garden
  const wishStars = Array.from({ length: 7 }, (_, i) => {
    const g = group(root)
    const mesh = star(g, 0, 0, 0, 0.15 + (i % 2) * 0.05)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd26a',
        opacity: 0.7,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.28)
    g.add(aura)
    return { g, mesh, aura }
  })

  // Twin-helix comet stars launched upward on every "+ Cầu nguyện" click
  const prayerBurst = Array.from({ length: 6 }, (_, i) => {
    const g = group(root)
    const mesh = star(g, 0, 0, 0, i < 2 ? 0.23 : 0.14)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffe28e',
        opacity: 0.88,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(i < 2 ? 1.95 : 1.2)
    g.add(aura)
    g.visible = false
    return { g, mesh, aura }
  })

  let currentTheme: RibbonTheme = RIBBON_THEME.HONEY

  return {
    root,
    basket,
    update(
      p: number,
      t: number,
      pulse: number,
      night: number,
      draftEnergy: number,
      theme: RibbonTheme,
      dropAge: number,
      prayerBurstAge: number
    ) {
      if (theme !== currentTheme) {
        paintGinghamCanvas(clothCanvas, theme)
        ginghamTexture.needsUpdate = true
        bow.mat.color.set(RIBBON_THEME_MAP[theme].checkPrimary)
        currentTheme = theme
      }

      const wobble = pulse * sin(t * 20) * 0.075
      basket.rotation.z = wobble + 0.018 * sin(t * 1.1)
      basket.position.y = Math.abs(pulse) * 0.11 + 0.022 * sin(t * 1.35)
      bow.tails.forEach((tail, idx) => {
        tail.rotation.z = 0.1 * sin(t * 2.1 + idx * 1.4) + pulse * 0.24 * (idx ? 1 : -1)
      })
      hearth.material.opacity = 0.24 + night * 0.52 + draftEnergy * 0.22 + pulse * 0.26

      stars.forEach(({ pivot, mesh, aura, baseY }, i) => {
        const lift = pulse * (0.2 + i * 0.04) + draftEnergy * 0.09 + night * 0.14
        pivot.position.y = baseY + lift + 0.03 * sin(t * 1.5 + i * 1.7)
        mesh.rotation.y += 0.0055 * (i % 2 === 0 ? 1 : -1)
        aura.material.opacity = 0.24 + night * 0.52 + pulse * 0.34 + draftEnergy * 0.2
      })

      blooms.forEach((sprig, i) => {
        sprig.rotation.z = 0.038 * sin(t * 1.4 + i)
      })

      // Expanding ripple ring from either note drop impact or prayer burst
      const dropImpact = dropAge >= 0.65 && dropAge < 1.55 ? (dropAge - 0.65) / 0.9 : -1
      const prayWave = prayerBurstAge >= 0 && prayerBurstAge < 1.05 ? prayerBurstAge / 1.05 : -1
      const activeWave = prayWave >= 0 ? prayWave : dropImpact
      if (activeWave >= 0) {
        ripple.visible = true
        const scaleR = 1 + activeWave * 2.3
        ripple.scale.setScalar(scaleR)
        ripple.material.opacity = (1 - activeWave) * 0.72
      } else {
        ripple.visible = false
      }

      // Floating gratitude slip while typing, tumbling into basket when dropped (p=1 Gratitude)
      const inWriteChapter = ease(p, 0.56, 0.96) * (1 - ease(p, 1.32, 1.68))
      if (dropAge >= 0 && dropAge < 1.05) {
        const u = dropAge / 1.05
        dropSlip.visible = true
        dropSlip.position.set(0.28 * (1 - u), 1.98 - 1.56 * u * u + sin(u * PI) * 0.55, 0.18 * (1 - u))
        dropSlip.rotation.set(u * 1.1, u * 1.6, -0.18 + u * 0.35)
        dropSlip.scale.setScalar(Math.max(0.14, 1 - u * 0.65))
        dropGlow.material.opacity = (1 - u) * 0.92
      } else if (inWriteChapter > 0.05 && draftEnergy > 0.02) {
        dropSlip.visible = true
        dropSlip.position.set(0, 1.52 + 0.08 * sin(t * 2.1), 0.12)
        dropSlip.rotation.set(-0.08, 0.25 * sin(t * 1.1), 0.06 * cos(t * 1.4))
        dropSlip.scale.setScalar(inWriteChapter * (0.62 + 0.36 * draftEnergy))
        dropGlow.material.opacity = inWriteChapter * (0.35 + 0.4 * draftEnergy)
      } else {
        dropSlip.visible = false
      }

      // Ambient rising wish stars during Night Garden (p=4 Prayer)
      wishStars.forEach(({ g, mesh, aura }, i) => {
        const active = ease(p, 3.45, 3.92) * (1 - ease(p, 4.32, 4.78))
        g.visible = active > 0.01
        if (!g.visible) return
        const cycle = (t * 0.32 + i * 0.15) % 1
        g.position.set(
          sin(i * 2.1 + t * 0.9) * (0.36 + cycle * 0.78),
          0.55 + cycle * 2.45,
          cos(i * 1.7 + t * 0.7) * 0.36
        )
        g.scale.setScalar(active * sin(cycle * PI))
        mesh.rotation.set(0.2 * sin(t + i), t * 0.85 + i, 0.15 * cos(t + i))
        aura.material.opacity = active * sin(cycle * PI) * 0.84
      })

      // Twin-helix comet stars soaring upward on "+ Cầu nguyện" click
      prayerBurst.forEach(({ g, mesh, aura }, i) => {
        const delay = i * 0.075
        const localAge = prayerBurstAge - delay
        const active = localAge >= 0 && localAge < 1.5
        g.visible = active
        if (!active) return
        const u = localAge / 1.5
        const helixAngle = u * tau * 1.15 + (i % 2 === 0 ? 0 : PI) + i * 0.35
        const radius = (0.28 + u * 0.85) * (i < 2 ? 0.65 : 1.05)
        g.position.set(cos(helixAngle) * radius, 0.68 + u * 3.1, sin(helixAngle) * radius * 0.45)
        g.scale.setScalar(sin(u * PI) * (i < 2 ? 1.18 : 0.78))
        mesh.rotation.set(0.25, u * tau + i, 0.2)
        aura.material.opacity = (1 - u) * 0.92
      })
    },
    dispose() {
      ginghamTexture.dispose()
    }
  }
}

// 7-Envelope 3D Helical Memory Vortex + Hero Unfolding Letter!
export function memoryCarousel(parent: T.Group, kit: Kit) {
  const holder = group(parent)
  const { box, star, daisy, ball } = kit

  // Hero active envelope unfolding front-and-center in the Memory chapter
  const envelope = group(holder)
  box(envelope, '#f8ebd2', 0, 0, -0.05, 3.68, 2.32, 0.095, 0.048)

  const flapShape = new T.Shape()
  flapShape.moveTo(-1.81, 0)
  flapShape.lineTo(1.81, 0)
  flapShape.lineTo(0.14, -1.24)
  flapShape.quadraticCurveTo(0, -1.32, -0.14, -1.24)
  flapShape.closePath()
  const hinge = group(envelope, 0, 1.14, 0.02)
  const flap = new T.Mesh(
    new T.ExtrudeGeometry(flapShape, {
      depth: 0.024,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2
    }),
    new T.MeshStandardMaterial({ color: '#fff7e7', roughness: 0.76 })
  )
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

  // Miniature sealed envelopes orbiting in a sweeping 3D helical constellation around the hero envelope!
  const orbitGroup = group(holder)
  const orbiters = Array.from({ length: MEMORY_ORBIT_COUNT }, (_, i) => {
    const mini = group(orbitGroup)
    box(mini, i % 2 === 0 ? '#fff6e3' : '#f9e7c5', 0, 0, 0, 0.84, 0.56, 0.04, 0.025)
    star(mini, 0, -0.02, 0.032, 0.085)
    batch(mini)
    return mini
  })

  let lastSignature = ''

  return {
    holder,
    envelope,
    orbitGroup,
    update(p: number, t: number, message: string, moodLabel: string, tagLabel: string, drawAge: number, spinOffset: number) {
      const sig = `${message}::${moodLabel}::${tagLabel}`
      if (sig !== lastSignature) {
        paintLetterSurface(tile, message, moodLabel, tagLabel)
        map.needsUpdate = true
        lastSignature = sig
      }

      // Real 6-chapter range: ONLY active in Memory chapter (p=2), exits cleanly BEFORE Garden rises at p=2.52!
      const memShow = ease(p, 1.44, 1.88) * (1 - ease(p, 2.16, 2.48))
      holder.visible = memShow > 0.01
      if (!holder.visible) return

      const unfold = ease(p, 1.62, 1.94) * (1 - ease(p, 2.14, 2.44))
      const drawPulse = drawAge >= 0 && drawAge < 0.72 ? sin((drawAge / 0.72) * PI) : 0
      const slide = Math.max(0, ease(p, 1.68, 1.96) * (1 - ease(p, 2.14, 2.44)) - drawPulse * 0.6)

      envelope.position.set(0.84, -0.44 + 0.68 * memShow + 0.045 * sin(t * 1.1), 0.54)
      envelope.scale.setScalar(0.32 + 0.37 * memShow)
      envelope.rotation.set(
        -0.06 + 0.032 * sin(t * 0.9),
        -0.14 + 0.06 * sin(t * 0.7) + drawPulse * 0.18,
        0.015 + 0.016 * cos(t)
      )

      hinge.rotation.x = PI * 0.94 * unfold
      hinge.position.z = 0.02 - 0.11 * unfold
      seal.position.y = -0.18 - 0.22 * unfold
      seal.scale.setScalar(1 - 0.35 * unfold)

      letterGroup.visible = unfold > 0.04
      letterGroup.position.set(0, 1.38 * slide, 0.035 * unfold)
      letterGroup.rotation.z = -0.024 * slide

      // Outer rear-crescent envelope halo strictly BEHIND the open hero letter (zero clipping!)
      orbiters.forEach((mini, i) => {
        const angle = (i / orbiters.length) * tau + t * 0.22 + spinOffset * 0.6
        const rx = 2.65 + 0.2 * sin(i * 1.7 + t * 0.5)
        const ry = 0.95 + sin(angle * 2) * 0.42
        const rawZ = -0.78 + sin(angle) * 0.42
        const rz = Math.min(-0.42, rawZ)
        mini.position.set(0.28 + cos(angle) * rx, ry + 0.35 - (1 - memShow) * 1.25, rz)
        mini.rotation.set(0.22 * sin(t + i), -cos(angle) * 0.34, 0.24 * cos(angle + t * 0.5))
        mini.scale.setScalar(memShow * (0.68 + 0.14 * cos(angle * 2)))
      })
    },
    dispose() {
      map.dispose()
    }
  }
}

export function keepsakeCard(parent: T.Group, kit: Kit) {
  const holder = group(parent)
  const card = group(holder)

  const body = new T.Mesh(
    new RoundedBoxGeometry(3.04, 3.8, 0.14, 4, 0.18),
    new T.MeshStandardMaterial({ color: '#edd8b6', roughness: 0.62, metalness: 0.08 })
  )
  card.add(body)

  const frontCanvas = document.createElement('canvas')
  const frontMap = new T.CanvasTexture(frontCanvas)
  frontMap.colorSpace = T.SRGBColorSpace
  frontMap.anisotropy = 4
  const frontFace = new T.Mesh(new T.PlaneGeometry(2.94, 3.68), new T.MeshBasicMaterial({ map: frontMap }))
  frontFace.position.z = -0.074
  frontFace.rotation.y = PI
  card.add(frontFace)

  const backCanvas = document.createElement('canvas')
  const backMap = new T.CanvasTexture(backCanvas)
  backMap.colorSpace = T.SRGBColorSpace
  backMap.anisotropy = 4
  const backFace = new T.Mesh(new T.PlaneGeometry(2.94, 3.68), new T.MeshBasicMaterial({ map: backMap }))
  backFace.position.z = 0.074
  card.add(backFace)

  // Sculpted golden star charm pinned on top-right corner
  kit.star(card, 1.12, 1.48, 0.1, 0.15).rotation.z = -0.18

  // Delicate architectural orbital ring framing the keepsake card (Atelier centerpiece!)
  const ringMat = new T.MeshBasicMaterial({
    color: '#ffcf64',
    transparent: true,
    opacity: 0.48,
    depthWrite: false
  })
  const orbitalRing = new T.Mesh(new T.TorusGeometry(2.48, 0.016, 8, 96), ringMat)
  orbitalRing.rotation.set(1.18, 0.24, -0.32)
  holder.add(orbitalRing)

  let lastFrontSig = ''
  let lastBackSig = ''

  return {
    holder,
    card,
    update(p: number, t: number, message: string, moodLabel: string, theme: RibbonTheme, flipAngle: number) {
      // Real 6-chapter range: ONLY active in Keepsake chapter (p=5)
      const show = ease(p, 4.38, 4.86)
      holder.visible = show > 0.01
      if (!holder.visible) return

      ringMat.color.set(RIBBON_THEME_MAP[theme].haloHex)
      ringMat.opacity = show * 0.48

      const frontSig = `${theme}::${moodLabel}`
      if (frontSig !== lastFrontSig) {
        paintKeepsakeFront(frontCanvas, theme, moodLabel)
        frontMap.needsUpdate = true
        lastFrontSig = frontSig
      }

      const backSig = `${message}::${moodLabel}::${theme}`
      if (backSig !== lastBackSig) {
        paintKeepsakeBack(backCanvas, message, moodLabel, theme)
        backMap.needsUpdate = true
        lastBackSig = backSig
      }

      holder.position.set(-0.92, -0.48 + 1.1 * show + 0.045 * sin(t * 1.05), 0.58)
      holder.scale.setScalar(0.34 + 0.41 * show)
      card.rotation.set(
        -0.04 + 0.028 * cos(t * 0.85),
        0.16 + flipAngle * PI + 0.075 * sin(t * 0.72),
        -0.022 + 0.016 * sin(t * 0.9)
      )
      orbitalRing.rotation.z = -0.32 + t * 0.14
      orbitalRing.rotation.x = 1.18 + sin(t * 0.5) * 0.08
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

export function appPhone(parent: T.Group, kit: Kit, glow: T.Texture, refresh: () => void) {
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

  // Soft ambient backlight aura for Night Garden lantern look
  const backlight = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffd680',
      opacity: 0,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  backlight.position.z = -0.35
  backlight.scale.set(5.4, 7.6, 1)
  phone.add(backlight)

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
      map.anisotropy = 8
      map.minFilter = T.LinearMipmapLinearFilter
      map.magFilter = T.LinearFilter
      bank.set(id, map)
    }
    return bank.get(id)!
  }

  let wasVisible = false

  return {
    phone,
    face,
    update(p: number, t: number, screen: Screen, dt: number, still: boolean, night: number) {
      if (p > 0.35) getTexture(screen)

      // Real 6-chapter range: Gratitude (p=1) and Night Garden Prayer (p=4)
      const ch1 = ease(p, 0.56, 0.96) * (1 - ease(p, 1.32, 1.66))
      const ch4 = ease(p, 3.48, 3.92) * (1 - ease(p, 4.26, 4.64))
      const show = Math.max(ch1, ch4)

      const nowVisible = show > 0.01
      if (!nowVisible) {
        phone.visible = false
        previous.visible = false
        wasVisible = false
        return
      }
      phone.visible = true

      const map = getTexture(screen)
      if (face.material.map !== map && map.image) {
        // Only crossfade when switching screens while ALREADY visible (zero ghosting across chapters!)
        if (wasVisible && face.material.map && !still) {
          previous.material.map = face.material.map
          previous.material.opacity = 1
          previous.material.needsUpdate = true
          previous.visible = true
        } else {
          previous.visible = false
        }
        face.material.map = map
        face.material.needsUpdate = true
        phone.userData.screen = screen
      }

      if (previous.visible) {
        previous.material.opacity = Math.max(0, previous.material.opacity - dt * 5.2)
        previous.visible = previous.material.opacity > 0 && !still
      }

      if (!face.material.map) {
        phone.visible = false
        wasVisible = false
        return
      }

      wasVisible = true
      backlight.material.opacity = show * (0.14 + night * 0.3)
      const isPray = ch4 >= ch1
      const phoneX = isPray ? -1.32 - (1 - show) * 0.9 : -1.56 - (1 - show) * 0.85
      phone.position.set(phoneX, 0.94 + 0.05 * sin(t * 0.95) - (1 - show) * 1.9, 0.46)
      phone.rotation.set(0.12 * (1 - show), 0.2 + 0.04 * cos(t * 0.72), -0.03)
      phone.scale.setScalar((isPray ? 0.65 : 0.62) * (0.6 + 0.4 * show))
    },
    dispose() {
      bank.forEach((m) => m.dispose())
    }
  }
}

export function nightMoon(parent: T.Group, glow: T.Texture) {
  const moonShape = new T.Shape()
  moonShape.moveTo(0.24, 0.74)
  moonShape.bezierCurveTo(-0.98, 1.0, -1.18, -0.78, -0.04, -0.78)
  moonShape.quadraticCurveTo(0.46, -0.78, 0.72, -0.3)
  moonShape.bezierCurveTo(-0.08, -0.58, -0.45, 0.34, 0.24, 0.74)

  const holder = group(parent)
  const mesh = new T.Mesh(
    new T.ExtrudeGeometry(moonShape, {
      depth: 0.09,
      bevelThickness: 0.036,
      bevelSize: 0.03,
      bevelSegments: 4,
      curveSegments: 32
    }),
    new T.MeshStandardMaterial({ color: '#ffe18a', emissive: '#ffbc48', emissiveIntensity: 0.54 })
  )
  const aura = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffcf6e',
      opacity: 0.56,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  aura.position.z = -0.35
  aura.scale.setScalar(5.0)
  holder.add(mesh, aura)

  return (night: number, t: number) => {
    holder.visible = night > 0.02
    if (!holder.visible) return
    holder.position.set(1.78, 1.88 + 0.055 * sin(t * 0.78) + (1 - night) * 2.1, -2.1)
    holder.rotation.z = 0.16 + 0.07 * sin(t * 0.5)
    holder.scale.setScalar(0.56 + 0.38 * night)
    aura.material.opacity = night * 0.62
  }
}
