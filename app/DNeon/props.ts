import * as T from 'three'
import { batch } from '../batch'
import { group, type models } from '../models'
import { MOOD_ORB_COLORS } from './constants'
import { paintJournalSpread } from './keepsake'

type Kit = ReturnType<typeof models>
const { PI, sin, cos } = Math
const tau = PI * 2
const ease = T.MathUtils.smoothstep

// Live 3D open gratitude journal whose right page updates in real time as the visitor types,
// with curved pages that physically turn during the scroll transition from Opening -> Gratitude.
export function liveGratitudeJournal(parent: T.Group, kit: Kit, glow: T.Texture, refresh: () => void) {
  const holder = group(parent)
  const book = group(holder)
  const { box, star } = kit

  // Warm linen cover & stacked cream paper block
  const coverColor = '#285e52'
  box(book, coverColor, 0, -0.18, 0, 3.24, 0.14, 2.38, 0.06)
  box(book, '#fff0d3', 0, 0.02, 0, 3.08, 0.28, 2.24, 0.06)
  box(book, coverColor, -1.56, 0.02, 0, 0.2, 0.46, 2.38, 0.08)

  // Left hinged cover & left spread page
  const leftCover = group(book, -1.56, 0.18, 0)
  box(leftCover, coverColor, 1.56, 0, 0, 3.24, 0.12, 2.38, 0.06)
  box(leftCover, '#fce9c4', 1.56, -0.068, 0, 3.02, 0.032, 2.16, 0.014)
  const coverStar = star(leftCover, 1.56, 0.09, 0, 0.34)
  coverStar.rotation.x = -PI / 2
  coverStar.scale.z = 0.14
  batch(leftCover)

  // Bookmark ribbon draped out the bottom
  const ribbonMesh = new T.Mesh(
    new T.PlaneGeometry(0.18, 0.92),
    new T.MeshStandardMaterial({ color: '#e69b2d', side: T.DoubleSide, roughness: 0.65 })
  )
  ribbonMesh.rotation.x = -PI / 2 + 0.18
  ribbonMesh.position.set(0.38, 0.15, 1.38)
  book.add(ribbonMesh)

  // Live right page canvas showing real-time user handwriting
  const pageTile = document.createElement('canvas')
  const pageMap = new T.CanvasTexture(pageTile)
  pageMap.colorSpace = T.SRGBColorSpace
  pageMap.anisotropy = 4
  const livePage = new T.Mesh(
    new T.PlaneGeometry(2.96, 2.14),
    new T.MeshBasicMaterial({ map: pageMap })
  )
  livePage.rotation.x = -PI / 2
  livePage.position.set(0.02, 0.168, 0)
  book.add(livePage)

  // Two thin curved turning leaves that flip open as you scroll into Chapter 1
  const segs = 20
  const turningLeaves = Array.from({ length: 2 }, (_, i) => {
    const geo = new T.PlaneGeometry(2.94, 2.12, segs, 1)
    const mat = new T.MeshStandardMaterial({
      color: i === 0 ? '#fff6e2' : '#fffdf6',
      side: T.DoubleSide,
      roughness: 0.85
    })
    const leaf = new T.Mesh(geo, mat)
    leaf.frustumCulled = false
    leaf.position.set(-1.46, 0.175 + i * 0.008, 0)
    book.add(leaf)
    return leaf
  })

  // Five floating luminous Mood Star-Orbs gently arcing above the journal
  const moodOrbs = MOOD_ORB_COLORS.map((hex, i) => {
    const orbGroup = group(holder)
    const orbMat = new T.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.35,
      roughness: 0.32
    })
    const bead = new T.Mesh(new T.SphereGeometry(0.115, 18, 14), orbMat)
    orbGroup.add(bead)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: hex,
        opacity: 0.4,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    halo.scale.setScalar(0.88)
    orbGroup.add(halo)
    return { orbGroup, orbMat, halo, index: i }
  })

  // Rising golden ink sparks triggered as draft grows
  const inkSparks = Array.from({ length: 5 }, (_, i) => {
    const g = group(holder)
    const s = star(g, 0, 0, 0, 0.075 + (i % 2) * 0.025)
    const h = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd46b',
        opacity: 0.55,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    h.scale.setScalar(0.75)
    g.add(h)
    return { g, s, h }
  })

  let lastSignature = ''
  document.fonts.ready.then(() => {
    lastSignature = ''
    refresh()
  })

  return {
    holder,
    book,
    update(p: number, t: number, note: string, moodIndex: number, moodName: string, draftEnergy: number) {
      const show = ease(p, 0.42, 0.96) * (1 - ease(p, 1.32, 1.78))
      holder.visible = show > 0.01
      if (!holder.visible) return

      const sig = `${note}::${moodName}`
      if (sig !== lastSignature) {
        paintJournalSpread(pageTile, note, moodName)
        pageMap.needsUpdate = true
        lastSignature = sig
      }

      const openProgress = ease(p, 0.46, 0.95)
      holder.position.set(
        0.96 + (1 - show) * 1.1,
        0.64 - (1 - show) * 2.1 + 0.045 * sin(t * 1.1),
        0.78
      )
      holder.scale.setScalar(0.28 + 0.36 * show)
      book.rotation.set(0.72 - 0.14 * openProgress, -0.24 + 0.08 * sin(t * 0.72), 0.04)
      leftCover.rotation.z = openProgress * 2.86

      turningLeaves.forEach((leaf, i) => {
        const f = ease(p, 0.56 + (1 - i) * 0.08, 0.92 + (1 - i) * 0.06)
        leaf.visible = f > 0.01 && f < 0.99
        if (!leaf.visible) return
        const pos = leaf.geometry.getAttribute('position')
        let x = 0
        let y = 0
        for (let j = 0; j <= segs; j++) {
          pos.setXYZ(j, x, y, -1.06)
          pos.setXYZ(j + segs + 1, x, y, 1.06)
          const a = f * 2.82 + (j / segs - 0.5) * 0.85 * sin(PI * f)
          x += (cos(a) * 2.94) / segs
          y += (sin(a) * 2.94) / segs
        }
        pos.needsUpdate = true
        leaf.geometry.computeVertexNormals()
      })

      moodOrbs.forEach(({ orbGroup, orbMat, halo, index }) => {
        const isActive = index === moodIndex
        const arc = (index - 2) * 0.44
        const lift = isActive ? 0.34 : 0
        orbGroup.position.set(
          sin(arc) * 2.15 + 0.06 * sin(t * 1.4 + index),
          1.32 + cos(arc) * 0.34 + lift + 0.08 * sin(t * 1.6 + index * 1.2),
          -0.45 + (isActive ? 0.32 : 0)
        )
        const s = isActive ? 1.38 : 0.82
        orbGroup.scale.setScalar(s * show)
        orbMat.emissiveIntensity = isActive ? 0.92 : 0.25
        halo.material.opacity = (isActive ? 0.82 : 0.24) * show
      })

      inkSparks.forEach(({ g, s, h }, i) => {
        const active = show * (0.28 + draftEnergy * 0.72)
        g.visible = active > 0.05
        if (!g.visible) return
        const cycle = (t * 0.42 + i * 0.21) % 1
        g.position.set(
          -0.3 + sin(i * 2.3 + t) * 0.85,
          0.25 + cycle * 1.75,
          0.2 + cos(i * 1.9 + t) * 0.42
        )
        const fade = sin(cycle * PI) * active
        g.scale.setScalar(Math.max(0.01, fade))
        s.rotation.y = t * 1.2 + i
        h.material.opacity = fade * 0.75
      })
    },
    dispose() {
      pageMap.dispose()
    }
  }
}

// 3D Orbiting Constellation of miniature cream gratitude envelopes swirling behind the Hero Memory Envelope
export function memoryCarouselRing(parent: T.Group, kit: Kit, glow: T.Texture) {
  const ringRoot = group(parent)
  const orbitGroup = group(ringRoot)
  const { box, star } = kit

  // Subtle dashed golden orbital arc framing the floating memory envelopes
  const arcPoints = Array.from({ length: 129 }, (_, i) => {
    const a = (tau * i) / 128
    return new T.Vector3(cos(a) * 2.75, sin(a) * 0.42, sin(a) * 1.85)
  })
  const arcLine = new T.Line(
    new T.BufferGeometry().setFromPoints(arcPoints),
    new T.LineDashedMaterial({
      color: '#e5a73a',
      transparent: true,
      opacity: 0.44,
      dashSize: 0.09,
      gapSize: 0.12,
      depthWrite: false
    })
  )
  arcLine.computeLineDistances()
  ringRoot.add(arcLine)

  // Six floating cream envelopes orbiting at varying depths & tilts
  const satellites = Array.from({ length: 6 }, (_, i) => {
    const env = group(orbitGroup)
    box(env, '#fbf0da', 0, 0, 0, 0.92, 0.58, 0.045, 0.02)
    box(env, '#f4dfc0', 0, 0.06, 0.026, 0.86, 0.34, 0.016, 0.01)
    batch(env)
    const seal = star(env, 0, -0.02, 0.045, 0.09)
    seal.scale.z = 0.25
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ffd276',
        opacity: 0.34,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    aura.scale.setScalar(1.1)
    aura.position.z = -0.08
    env.add(aura)
    return { env, baseAngle: (i * tau) / 6 }
  })

  return {
    ringRoot,
    update(p: number, t: number, carouselSpin: number) {
      const show = ease(p, 1.38, 1.92) * (1 - ease(p, 2.24, 2.72))
      ringRoot.visible = show > 0.01
      if (!ringRoot.visible) return

      ringRoot.position.set(0.18, 0.42, -0.45)
      ringRoot.scale.setScalar(0.55 + 0.45 * show)
      arcLine.rotation.y = t * 0.06 + carouselSpin * 0.35
      arcLine.rotation.z = 0.14
      arcLine.material.opacity = 0.42 * show

      satellites.forEach(({ env, baseAngle }, i) => {
        const a = baseAngle + t * 0.16 + carouselSpin
        const rx = 2.68 + 0.22 * sin(i * 1.7)
        const rz = 1.68
        const x = cos(a) * rx
        const z = sin(a) * rz - 0.55
        const y = sin(a * 1.5 + i) * 0.68 + 0.24 * sin(t * 1.1 + i)
        env.position.set(x, y, z)
        env.rotation.set(0.14 * sin(t + i), -a + PI / 2, 0.18 * cos(t * 0.8 + i))
        // Gently fade satellites passing right behind center hero envelope
        const depthScale = 0.72 + 0.28 * ((z + 2.2) / 3.9)
        env.scale.setScalar(depthScale * show)
      })
    }
  }
}

// Interactive pool of 8 luminous golden sky lanterns / prayer stars that physically launch out of
// the Prayer Basket toward the Crescent Moon whenever the visitor clicks "Đã cầu nguyện" or taps the basket!
export function skyLanternPool(parent: T.Group, glow: T.Texture) {
  const poolRoot = group(parent)

  const bodyGeo = new T.LatheGeometry(
    [
      [0.14, 0],
      [0.18, 0.06],
      [0.24, 0.42],
      [0.25, 0.54],
      [0.19, 0.59],
      [0, 0.61]
    ].map(([r, y]) => new T.Vector2(r, y)),
    12
  )
  const bodyMat = new T.ShaderMaterial({
    transparent: true,
    uniforms: {},
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec3 warm = mix(vec3(1.0, 0.96, 0.72), vec3(1.0, 0.64, 0.24), smoothstep(0.0, 0.72, vUv.y));
        warm = mix(warm, vec3(0.88, 0.36, 0.18), smoothstep(0.68, 1.0, vUv.y));
        warm += vec3(0.08, 0.06, 0.02) * cos(vUv.x * 37.7);
        gl_FragColor = vec4(warm, 0.95);
      }
    `
  })

  const slots = Array.from({ length: 8 }, () => {
    const lantern = group(poolRoot)
    const shell = new T.Mesh(bodyGeo, bodyMat)
    const haloMat = new T.SpriteMaterial({
      map: glow,
      color: '#ffba52',
      opacity: 0.75,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
    const halo = new T.Sprite(haloMat)
    halo.scale.setScalar(2.1)
    halo.position.set(0, 0.22, -0.15)
    lantern.add(shell, halo)
    lantern.visible = false
    return {
      lantern,
      haloMat,
      bornAt: -100,
      originX: 0,
      originY: 0,
      originZ: 0,
      driftX: 0,
      driftZ: 0
    }
  })

  let cursor = 0

  return {
    poolRoot,
    launch(now: number, x: number, y: number, z: number) {
      const slot = slots[cursor % slots.length]
      cursor++
      slot.bornAt = now
      slot.originX = x
      slot.originY = y
      slot.originZ = z
      slot.driftX = ((cursor % 3) - 1) * 0.55 + (Math.random() - 0.5) * 0.35
      slot.driftZ = (Math.random() - 0.5) * 0.4
    },
    update(t: number, night: number) {
      slots.forEach((slot, i) => {
        const age = (t - slot.bornAt) / 4.2
        const alive = age >= 0 && age < 1
        slot.lantern.visible = alive
        if (!alive) return

        const rise = ease(age, 0, 0.95)
        const fade = ease(age, 0, 0.14) * (1 - ease(age, 0.74, 1))
        slot.lantern.position.set(
          slot.originX + slot.driftX * rise + sin(t * 1.4 + i) * 0.18 * rise,
          slot.originY + 0.55 + rise * 3.85,
          slot.originZ + slot.driftZ * rise - rise * 1.15
        )
        slot.lantern.rotation.set(0.12 * sin(t + i), t * 0.45 + i, 0.1 * cos(t * 1.1 + i))
        slot.lantern.scale.setScalar(Math.max(0.01, (0.55 + 0.45 * fade) * (0.82 + 0.25 * night)))
        slot.haloMat.opacity = fade * (0.55 + 0.35 * night)
      })
    }
  }
}
