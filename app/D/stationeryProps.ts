import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from '../batch'
import { screens, type Screen } from '../content'
import { group, type models } from '../models'
import { MEMORY_SLIPS, type CardPaperTone, type SealThemeId } from './storyConstants'
import { paintKeepsakeBack, paintKeepsakeFront, paintMemorySlip, paintStationeryCard } from './cardPainter'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const ease = T.MathUtils.smoothstep

/**
 * Stop 1 Hero: Morning Writing Nook — Star-clipped cream stationery sheets,
 * sculpted wooden fountain pen reacting to typing, and steaming ceramic chamomile teacup (desk.webp motif).
 */
export function createWritingNook(parent: T.Group, kit: Kit, glow: T.Texture) {
  const holder = group(parent)
  const { box, star, daisy, ball, cord } = kit

  // Back fanned stationery sheet
  const backSheet = box(holder, '#f9eed9', -0.46, 0.06, -0.14, 3.06, 3.64, 0.055, 0.04)
  backSheet.rotation.z = 0.085

  // Front live stationery sheet
  const frontCard = group(holder, 0.08, 0, 0.04)
  box(frontCard, '#fffaf0', 0, 0, -0.025, 3.16, 3.74, 0.065, 0.04)

  const tile = document.createElement('canvas')
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(new T.PlaneGeometry(3.04, 3.6), new T.MeshBasicMaterial({ map }))
  face.position.z = 0.015
  frontCard.add(face)

  // Signature 3D plump golden star pinned at top center
  const pinStar = star(frontCard, 0, 1.82, 0.14, 0.43)
  pinStar.scale.z = 0.36
  const pinAura = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: '#ffca54',
      opacity: 0.38,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  pinAura.scale.setScalar(1.9)
  pinAura.position.set(0, 1.82, 0.05)
  frontCard.add(pinAura)

  // Sculpted chamomile floral sprig along bottom-left corner
  const sprig = group(frontCard, -1.52, -1.48, 0.12)
  cord(
    sprig,
    '#7c9c64',
    [
      [0, -0.25, 0],
      [0.08, 0.34, 0.04],
      [0.24, 0.92, 0.06]
    ],
    0.022
  )
  ball(sprig, '#698d55', -0.08, 0.25, 0.03, 0.15, 0.065, 0.035).rotation.z = 0.55
  ball(sprig, '#83a56a', 0.24, 0.48, 0.04, 0.15, 0.06, 0.035).rotation.z = -0.52
  batch(sprig)
  const mainDaisy = daisy(sprig, 0.24, 0.92, 0.07, 0.27)
  mainDaisy.rotation.set(-0.18, 0.2, 0.12)
  const smallDaisy = daisy(sprig, 0.02, 0.44, 0.08, 0.18)
  smallDaisy.rotation.set(-0.16, -0.18, -0.22)

  // Sculpted 3D Walnut & Brass Fountain Pen perched cleanly at upper-right of the stationery
  const pen = group(holder, 1.82, 0.94, 0.34)
  const barrel = new T.Mesh(
    new T.CylinderGeometry(0.065, 0.082, 1.48, 20),
    new T.MeshStandardMaterial({ color: '#7a4928', roughness: 0.42 })
  )
  barrel.position.y = 0.24
  const goldBand = new T.Mesh(
    new T.CylinderGeometry(0.086, 0.086, 0.09, 20),
    new T.MeshStandardMaterial({ color: '#f1be53', roughness: 0.28, metalness: 0.55 })
  )
  goldBand.position.y = -0.34
  const grip = new T.Mesh(
    new T.CylinderGeometry(0.078, 0.048, 0.34, 18),
    new T.MeshStandardMaterial({ color: '#472a18', roughness: 0.46 })
  )
  grip.position.y = -0.54
  const nib = new T.Mesh(
    new T.ConeGeometry(0.044, 0.28, 12),
    new T.MeshStandardMaterial({ color: '#f5c75c', roughness: 0.22, metalness: 0.65 })
  )
  nib.rotation.x = PI
  nib.position.y = -0.84
  const capTip = new T.Mesh(
    new T.SphereGeometry(0.066, 16, 12),
    new T.MeshStandardMaterial({ color: '#f1be53', roughness: 0.28, metalness: 0.55 })
  )
  capTip.position.y = 0.98
  pen.add(barrel, goldBand, grip, nib, capTip)
  pen.rotation.set(0.14, -0.22, -0.38)

  // Cozy 3D Ceramic Chamomile Teacup with rising animated steam wisps (desk.webp motif)
  const teacup = group(holder, -2.02, -1.24, 0.48)
  const cupMat = new T.MeshStandardMaterial({ color: '#fbf1de', roughness: 0.52 })
  const saucer = new T.Mesh(new T.CylinderGeometry(0.56, 0.38, 0.08, 32), cupMat)
  saucer.position.y = -0.34
  const cupBody = new T.Mesh(new T.CylinderGeometry(0.39, 0.3, 0.58, 32), cupMat)
  cupBody.position.y = -0.02
  const teaSurface = new T.Mesh(
    new T.CylinderGeometry(0.345, 0.345, 0.04, 28),
    new T.MeshStandardMaterial({ color: '#c47a2c', roughness: 0.22 })
  )
  teaSurface.position.y = 0.24
  const cupHandle = new T.Mesh(new T.TorusGeometry(0.19, 0.045, 10, 22, PI * 1.15), cupMat)
  cupHandle.position.set(-0.36, -0.02, 0)
  cupHandle.rotation.z = PI * 0.44
  teacup.add(saucer, cupBody, teaSurface, cupHandle)
  // Tiny sage leaf accent on front of teacup
  ball(teacup, '#749860', 0, -0.04, 0.35, 0.08, 0.14, 0.02).rotation.z = 0.22
  ball(teacup, '#88ab72', 0.07, 0.04, 0.35, 0.06, 0.11, 0.02).rotation.z = -0.45

  // 3 Soft animated translucent steam wisps curling up from the hot tea
  const steamWisps = Array.from({ length: 3 }, (_, i) => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#fffbf0',
        opacity: 0.32,
        transparent: true,
        depthWrite: false
      })
    )
    sprite.scale.set(0.38 + i * 0.08, 0.54 + i * 0.08, 1)
    teacup.add(sprite)
    return sprite
  })

  // Subtle floating mini stars reacting to typing energy
  const inkStars = Array.from({ length: 3 }, (_, i) => {
    const pivot = group(frontCard)
    const mesh = star(pivot, 0, 0, 0, [0.13, 0.095, 0.115][i])
    return { pivot, mesh }
  })

  let lastSig = ''
  let lastDraftLen = -1
  let penWritePulse = 0
  let energy = 0

  return {
    holder,
    frontCard,
    update(
      p: number,
      t: number,
      message: string,
      moodLabel: string,
      draftLength: number,
      blend: number,
      fontTick: number,
      dt: number
    ) {
      const sig = `${message}::${moodLabel}::${fontTick}`
      if (sig !== lastSig) {
        paintStationeryCard(tile, message, moodLabel)
        map.needsUpdate = true
        lastSig = sig
      }
      if (lastDraftLen >= 0 && lastDraftLen !== draftLength) {
        penWritePulse = 1
      }
      lastDraftLen = draftLength
      penWritePulse = Math.max(0, penWritePulse - dt * 2.4)

      const arrive = ease(p, 0.32, 0.92)
      const leave = ease(p, 1.18, 1.72)
      const vis = arrive * (1 - leave)
      holder.visible = vis > 0.01
      if (!holder.visible) return

      energy += (Math.min(1, draftLength / 44) - energy) * blend

      holder.position.set(
        -0.54 - (1 - arrive) * 2.2 - leave * 2.1,
        0.18 + 0.052 * sin(t * 1.15) - (1 - arrive) * 3.4 + leave * 3.2,
        0.24 + 0.3 * sin(arrive * PI)
      )
      holder.rotation.set(
        0.22 * (1 - arrive) - 0.18 * leave,
        0.14 + 0.075 * sin(t * 0.72) - 0.52 * (1 - arrive) + 0.44 * leave,
        -0.04 + 0.018 * cos(t * 0.9)
      )
      holder.scale.setScalar(0.45 + 0.43 * vis)

      // Fountain pen sways like writing when user types
      pen.position.y = 0.94 + 0.08 * sin(t * 1.5) - penWritePulse * 0.18
      pen.rotation.z = -0.38 + 0.07 * sin(t * 1.2) + penWritePulse * 0.22 * sin(t * 20)
      pen.rotation.x = 0.14 + penWritePulse * 0.14

      // Teacup gentle float & curling steam wisps
      teacup.position.y = -1.24 + 0.04 * cos(t * 1.1)
      teacup.rotation.y = 0.3 + 0.06 * sin(t * 0.65)
      steamWisps.forEach((sprite, idx) => {
        const cycle = (t * 0.36 + idx * 0.333) % 1
        sprite.position.set(sin(cycle * PI * 2 + idx) * 0.11, 0.38 + cycle * 0.95, 0.05)
        const s = 0.45 + cycle * 0.7
        sprite.scale.set(0.32 * s, 0.52 * s, 1)
        sprite.material.opacity = sin(cycle * PI) * 0.34
      })

      pinStar.rotation.z = 0.08 * sin(t * 1.5)
      pinAura.material.opacity = 0.3 + energy * 0.36 + 0.08 * sin(t * 1.8)

      inkStars.forEach(({ pivot, mesh }, i) => {
        const lift = 0.18 * energy + 0.09 * sin(t * 1.4 + i * 2.1)
        pivot.position.set([1.56, 1.84, -1.62][i], [1.15, 0.42, 0.95][i] + lift, 0.16)
        pivot.scale.setScalar(0.75 + energy * 0.45)
        mesh.rotation.set(0.2 * sin(t + i), t * 0.8 + i, 0.16 * cos(t + i))
      })
    },
    dispose() {
      map.dispose()
    }
  }
}

function createRoundedScreenGeometry() {
  const w = 1.12
  const h = 2.42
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

function buildSingleEnvelope(parent: T.Group, kit: Kit) {
  const envelope = group(parent)
  const { box, star, ball, cord } = kit

  box(envelope, '#f8ecd5', 0, 0, -0.05, 3.24, 2.04, 0.088, 0.044)

  const flapShape = new T.Shape()
  flapShape.moveTo(-1.59, 0)
  flapShape.lineTo(1.59, 0)
  flapShape.lineTo(0.14, -1.1)
  flapShape.quadraticCurveTo(0, -1.18, -0.14, -1.1)
  flapShape.closePath()
  const hinge = group(envelope, 0, 1.0, 0.015)
  const flap = new T.Mesh(
    new T.ExtrudeGeometry(flapShape, { depth: 0.022, bevelThickness: 0.016, bevelSize: 0.015, bevelSegments: 2 }),
    new T.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.78 })
  )
  hinge.add(flap)

  const pocketShape = new T.Shape()
  pocketShape.moveTo(-1.59, -1.0)
  pocketShape.lineTo(1.59, -1.0)
  pocketShape.lineTo(1.59, 0.14)
  pocketShape.lineTo(0, -0.28)
  pocketShape.lineTo(-1.59, 0.14)
  pocketShape.closePath()
  const pocket = new T.Mesh(
    new T.ExtrudeGeometry(pocketShape, { depth: 0.024, bevelThickness: 0.016, bevelSize: 0.015, bevelSegments: 2 }),
    new T.MeshStandardMaterial({ color: '#fdedd3', roughness: 0.8 })
  )
  pocket.position.z = 0.045
  envelope.add(pocket)

  // Botanical golden leaf emblem on pocket center (gratitude-envelope.webp)
  const emblem = group(envelope, 0, -0.56, 0.095)
  cord(
    emblem,
    '#c69650',
    [
      [0, -0.16, 0],
      [0.02, 0.04, 0],
      [-0.01, 0.22, 0]
    ],
    0.014
  )
  ball(emblem, '#cda05c', -0.09, 0.02, 0.005, 0.055, 0.1, 0.015).rotation.z = 0.55
  ball(emblem, '#cda05c', 0.09, 0.08, 0.005, 0.055, 0.1, 0.015).rotation.z = -0.55
  batch(emblem)

  const seal = group(envelope, 0, -0.12, 0.11)
  const disk = new T.Mesh(
    new T.CylinderGeometry(0.23, 0.23, 0.058, 30),
    new T.MeshStandardMaterial({ color: '#d79634', roughness: 0.36 })
  )
  disk.rotation.x = PI / 2
  seal.add(disk)
  star(seal, 0, 0, 0.052, 0.155)

  const slipGroup = group(envelope, 0, 0, 0.02)
  box(slipGroup, '#fffdf7', 0, 0, -0.02, 2.92, 1.84, 0.038, 0.024)
  const slipTile = document.createElement('canvas')
  const slipMap = new T.CanvasTexture(slipTile)
  slipMap.colorSpace = T.SRGBColorSpace
  slipMap.anisotropy = 4
  const slipFace = new T.Mesh(new T.PlaneGeometry(2.86, 1.78), new T.MeshBasicMaterial({ map: slipMap }))
  slipFace.position.z = 0.008
  slipGroup.add(slipFace)

  return { envelope, hinge, seal, slipGroup, slipTile, slipMap }
}

/**
 * Stop 2 Hero: Rotating 3D Spiral Carousel of 3 Cream Gratitude Envelopes + Champagne-Gold 3D App Phone!
 * Switching memories smoothly spins the carousel in 3D so the active envelope glides forward and unfolds its slip.
 */
export function createMemorySpiral(parent: T.Group, kit: Kit, refresh: () => void) {
  const root = group(parent)
  const { box, star } = kit

  // ── 3D Champagne-Gold App Phone ──
  const phone = group(root)
  const shell = new T.Mesh(
    new RoundedBoxGeometry(2.4, 5.0, 0.52, 5, 0.28),
    new T.MeshStandardMaterial({ color: '#e6c289', roughness: 0.32, metalness: 0.38 })
  )
  shell.scale.z = 0.44
  phone.add(shell)

  const bezel = new T.Mesh(
    new RoundedBoxGeometry(2.32, 4.92, 0.5, 5, 0.26),
    new T.MeshStandardMaterial({ color: '#241810', roughness: 0.5 })
  )
  bezel.scale.z = 0.14
  bezel.position.z = 0.12
  phone.add(bezel)

  box(phone, '#d8aa6e', 1.22, 0.64, 0, 0.04, 0.6, 0.09, 0.02)
  star(phone, 0, 0, -0.145, 0.34).scale.z = 0.15

  const loader = new T.TextureLoader()
  const bank = new Map<Screen, T.Texture>()
  const screenGeo = createRoundedScreenGeometry()
  const phoneFace = new T.Mesh(screenGeo, new T.MeshBasicMaterial())
  const oldFace = new T.Mesh(screenGeo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  phoneFace.position.z = 0.162
  oldFace.position.z = 0.17
  oldFace.visible = false
  phone.add(phoneFace, oldFace)

  function getScreenTexture(id: Screen) {
    if (!bank.has(id)) {
      const tex = loader.load(screens[id].image.src, refresh)
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 4
      bank.set(id, tex)
    }
    return bank.get(id)!
  }

  // ── 3D Carousel of 3 Gratitude Envelopes ──
  const carousel = group(root)
  const envelopes = MEMORY_SLIPS.map(() => buildSingleEnvelope(carousel, kit))

  let paintedFontTick = -1
  let smoothCarouselIndex = 0

  return {
    root,
    phone,
    phoneFace,
    carousel,
    update(
      p: number,
      t: number,
      screenId: Screen,
      memoryIndex: number,
      slipPop: number,
      dt: number,
      still: boolean,
      fontTick: number
    ) {
      if (p > 1.05) getScreenTexture(screenId)

      const arrive = ease(p, 1.32, 1.92)
      const leave = ease(p, 2.16, 2.74)
      const vis = arrive * (1 - leave)
      root.visible = vis > 0.01
      if (!root.visible) return

      if (paintedFontTick !== fontTick) {
        envelopes.forEach((env, idx) => {
          const slip = MEMORY_SLIPS[idx]
          paintMemorySlip(env.slipTile, slip.quote, slip.dateLabel, slip.moodLabel)
          env.slipMap.needsUpdate = true
        })
        paintedFontTick = fontTick
      }

      // Shortest-path smooth spin across the 3-envelope ring
      const count = envelopes.length
      if (still) {
        smoothCarouselIndex = memoryIndex
      } else {
        const diff = ((((memoryIndex - smoothCarouselIndex) % count) + count + count * 0.5) % count) - count * 0.5
        smoothCarouselIndex += diff * (1 - Math.exp(-7.5 * dt))
      }

      // Phone texture crossfade
      const tex = getScreenTexture(screenId)
      if (phoneFace.material.map !== tex && tex.image) {
        if (phoneFace.material.map && !still) {
          oldFace.material.map = phoneFace.material.map
          oldFace.material.opacity = 1
          oldFace.material.needsUpdate = true
          oldFace.visible = true
        }
        phoneFace.material.map = tex
        phoneFace.material.needsUpdate = true
        phone.userData.screen = screenId
      }
      if (oldFace.visible) {
        oldFace.material.opacity = Math.max(0, oldFace.material.opacity - dt * 5.0)
        oldFace.visible = oldFace.material.opacity > 0 && !still
      }
      phone.visible = Boolean(phoneFace.material.map)

      phone.position.set(
        1.04 + (1 - arrive) * 2.2 + leave * 2.2,
        0.34 + 0.06 * sin(t * 0.92) - (1 - arrive) * 3.4 + leave * 3.6,
        -0.16
      )
      phone.rotation.set(
        0.16 * (1 - arrive) - 0.2 * leave,
        -0.24 + 0.055 * cos(t * 0.72) + 0.5 * (1 - arrive),
        0.045
      )
      phone.scale.setScalar(0.84 * (0.48 + 0.52 * vis))

      // Position carousel cleanly to the left-front of the phone
      carousel.position.set(
        -0.98 - (1 - arrive) * 2.0 - leave * 1.8,
        -0.98 - (1 - arrive) * 2.6 + leave * 2.8,
        0.62
      )
      carousel.scale.setScalar(0.45 + 0.55 * vis)

      const globalUnfold = ease(p, 1.56, 1.98) * (1 - ease(p, 2.18, 2.55))
      const bounce = sin(PI * slipPop)

      envelopes.forEach((env, idx) => {
        // Compute angular offset relative to active index (0 = front hero, ±2π/3 = orbiting behind)
        const rel = (idx - smoothCarouselIndex) * ((PI * 2) / count)
        const frontness = ease(cos(rel), 0.15, 0.98)

        const x = sin(rel) * 1.18
        const z = (cos(rel) - 1) * 0.78
        const y = -0.1 + (1 - frontness) * 0.36 + 0.045 * sin(t * 1.15 + idx * 1.7)

        env.envelope.position.set(x, y, z)
        env.envelope.rotation.set(
          -0.08 + (1 - frontness) * 0.08,
          0.22 - sin(rel) * 0.42 + 0.05 * sin(t * 0.78 + idx),
          0.03 - sin(rel) * 0.14 + 0.02 * cos(t + idx)
        )
        env.envelope.scale.setScalar(0.42 + frontness * 0.25)

        const openFactor = globalUnfold * frontness
        env.hinge.rotation.x = PI * 0.94 * openFactor
        env.hinge.position.z = 0.015 - 0.1 * openFactor
        env.seal.position.y = -0.12 - 0.2 * openFactor
        env.seal.scale.setScalar(1 - 0.36 * openFactor)

        env.slipGroup.visible = openFactor > 0.06
        env.slipGroup.position.set(0, 1.2 * openFactor + bounce * 0.32 * frontness, 0.032 * openFactor)
        env.slipGroup.rotation.z = -0.04 * openFactor + bounce * 0.05 * frontness
      })
    },
    dispose() {
      bank.forEach((m) => m.dispose())
      envelopes.forEach((env) => env.slipMap.dispose())
    }
  }
}

/**
 * Stop 4 Hero: Two-sided Flippable 3D Keepsake Card with custom metallic Gold-Foil rim shader
 * and smooth cursor-follow specular tilt (supporting both Day Cream & Night Botanical finishes).
 */
export function createKeepsakeStudioCard(parent: T.Group, kit: Kit) {
  const holder = group(parent)
  const card = group(holder)
  const { star, daisy } = kit

  // Custom metallic gold-foil beveled card core shader that catches light as you move your cursor
  const foilUniforms = {
    tilt: { value: new T.Vector2(0, 0) },
    time: { value: 0 }
  }
  const foilMat = new T.ShaderMaterial({
    uniforms: foilUniforms,
    vertexShader: `
      varying vec3 vNorm, vPos;
      void main() {
        vNorm = normalize(normalMatrix * normal);
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNorm, vPos;
      uniform vec2 tilt;
      uniform float time;
      void main() {
        vec3 lightDir = normalize(vec3(-0.35 + tilt.x * 1.4, 0.72 - tilt.y * 1.1, 0.85));
        float diff = clamp(dot(vNorm, lightDir) * 0.5 + 0.5, 0.0, 1.0);
        float sheen = pow(max(0.0, dot(vNorm, normalize(lightDir + vec3(0.0, 0.0, 1.0)))), 18.0);
        float sweep = 0.5 + 0.5 * sin(vPos.x * 1.8 - vPos.y * 1.1 + tilt.x * 6.0 + time * 0.7);
        vec3 goldLow = vec3(0.76, 0.52, 0.20);
        vec3 goldHigh = vec3(0.99, 0.85, 0.50);
        vec3 col = mix(goldLow, goldHigh, diff * 0.75 + sweep * 0.25);
        col += vec3(0.32, 0.27, 0.16) * sheen;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  })
  const foilCore = new T.Mesh(new RoundedBoxGeometry(4.96, 3.42, 0.105, 4, 0.05), foilMat)
  card.add(foilCore)

  const frontTile = document.createElement('canvas')
  const frontMap = new T.CanvasTexture(frontTile)
  frontMap.colorSpace = T.SRGBColorSpace
  frontMap.anisotropy = 4
  const frontMesh = new T.Mesh(new T.PlaneGeometry(4.84, 3.3), new T.MeshBasicMaterial({ map: frontMap }))
  frontMesh.position.z = 0.056
  card.add(frontMesh)

  const backTile = document.createElement('canvas')
  const backMap = new T.CanvasTexture(backTile)
  backMap.colorSpace = T.SRGBColorSpace
  backMap.anisotropy = 4
  const backMesh = new T.Mesh(new T.PlaneGeometry(4.84, 3.3), new T.MeshBasicMaterial({ map: backMap }))
  backMesh.position.z = -0.056
  backMesh.rotation.y = PI
  card.add(backMesh)

  // Floating decorative star & daisies gently framing the keepsake corners
  const topStar = star(holder, 2.38, 1.56, 0.24, 0.26)
  const cornerDaisy = daisy(holder, -2.32, -1.48, 0.24, 0.25)
  cornerDaisy.rotation.set(-0.2, 0.22, -0.22)

  let lastFrontSig = ''
  let lastBackSig = ''

  return {
    holder,
    card,
    update(
      p: number,
      t: number,
      message: string,
      moodLabel: string,
      sealId: SealThemeId,
      paperTone: CardPaperTone,
      flipTurn: number,
      lookX: number,
      lookY: number,
      fontTick: number
    ) {
      const frontSig = `${message}::${moodLabel}::${sealId}::${paperTone}::${fontTick}`
      if (frontSig !== lastFrontSig) {
        paintKeepsakeFront(frontTile, message, moodLabel, sealId, paperTone)
        frontMap.needsUpdate = true
        lastFrontSig = frontSig
      }
      const backSig = `${sealId}::${paperTone}::${fontTick}`
      if (backSig !== lastBackSig) {
        paintKeepsakeBack(backTile, sealId, paperTone)
        backMap.needsUpdate = true
        lastBackSig = backSig
      }

      const arrive = ease(p, 3.24, 3.88)
      holder.visible = arrive > 0.01
      if (!holder.visible) return

      foilUniforms.time.value = t
      foilUniforms.tilt.value.set(lookX, lookY)

      holder.position.set(
        -0.24 + (1 - arrive) * 1.4,
        0.24 + 0.072 * sin(t * 0.92) - (1 - arrive) * 3.8,
        0.34
      )
      holder.scale.setScalar(0.32 + 0.62 * arrive)

      card.rotation.set(
        0.045 * cos(t * 0.85) + 0.24 * (1 - arrive) + lookY * 0.22,
        -0.12 + 0.08 * sin(t * 0.72) + flipTurn * PI + 0.95 * (1 - arrive) + lookX * 0.34,
        0.025 * sin(t * 0.9) - 0.12 * (1 - arrive)
      )

      topStar.position.y = 1.56 + 0.08 * sin(t * 1.35)
      topStar.rotation.y = t * 0.7
      cornerDaisy.position.y = -1.48 + 0.06 * cos(t * 1.2)
    },
    dispose() {
      frontMap.dispose()
      backMap.dispose()
    }
  }
}
