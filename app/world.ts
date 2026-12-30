import { seatShadow } from './binding'
import { butterflies } from './butterflies'
import { letter, leaves } from './stationery'
import { meadow } from './meadow'
import { batch } from './batch'
import { softLight } from './finish'
import * as T from 'three'
import { group, models } from './models'
import { screens, steps, memories, type Screen } from './content'
import type { Selection } from './Journey'

const smooth = T.MathUtils.smoothstep
const tau = 2 * Math.PI

export function mount(canvas: HTMLCanvasElement, story: HTMLElement, root: HTMLElement, selection: () => Selection) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const world = new T.Scene()
  const camera = new T.PerspectiveCamera(35, 1, 0.1, 65)
  world.add(camera)
  const landscape = meadow(camera)
  const sun = new T.DirectionalLight(0xfff2df, 1.98)
  sun.position.set(-4, 7, 5)
  const edge = new T.DirectionalLight(0xffeed6, 1.56)
  edge.position.set(4, 3, -5)
  world.add(sun, edge, new T.HemisphereLight(0xfffaf6, 0xffd6cc, 1.72))
  const kit = models()
  const { fibers, journal, star, box, ball, lamb, daisy, cord } = kit
  const stage = group(world)
  const { book, lid, stamp } = journal(stage)
  const flutter = butterflies(stage)
  const paper = leaves(book)
  const finale = letter(stage, kit)
  const animal = group(stage)
  const pose = lamb(animal)
  const glowMap = softLight()
  function halo(parent: T.Object3D, color: number, opacity: number, size: number) {
    const light = new T.Sprite(
      new T.SpriteMaterial({ map: glowMap, color, opacity, depthWrite: false, transparent: true })
    )
    light.scale.set(size, size, 1)
    parent.add(light)
    return light
  }
  const contact = new T.Mesh(
    new T.PlaneGeometry(4.38, 3.32),
    new T.MeshBasicMaterial({ map: seatShadow(), transparent: true, opacity: 0.95, color: 0x0b1b19, depthWrite: false })
  )
  contact.position.set(2.34, 0.102, 0)
  contact.rotation.x = -Math.PI / 2
  lid.add(contact)
  const heartGlow = halo(animal, 0xffc955, 0.22, 2.1)
  heartGlow.position.set(0, -0.33, 1.29)
  let moodBefore = -1,
    glint = 0
  const orbs = Array.from({ length: 7 }, (_, i) => {
    const s = star(world, 0, 0, 0, [0.32, 0.112, 0.22, 0.14, 0.36, 0.12, 0.19][i])
    s.castShadow = false
    halo(s, 0xffcf62, 0.62, 4.3)
    return s
  })
  const clouds = [group(world, -3, -1, -2), group(world, 2.6, 1.63, -2), group(world, 3, -2.31, -1)]
  clouds.forEach((c, i) => {
    c.scale.setScalar([0.77, 0.55, 0.49][i])
    for (const [x, y, r] of [
      [-0.8, 0.02, 0.55],
      [0, 0.28, 0.79],
      [0.74, 0, 0.58],
      [0.08, -0.18, 0.68]
    ]) {
      const puff = ball(c, '#fff9e8', x, y, 0, r, r * 0.82, r * 0.89)
      puff.castShadow = false
    }
  })
  clouds.forEach((c) => batch(c))
  // A small illuminated arc behind the flowers as the daylight fades.
  const moonShape = new T.Shape()
  moonShape.moveTo(0.17, 0.52)
  moonShape.bezierCurveTo(-0.71, 0.73, -0.86, -0.57, -0.025, -0.57)
  moonShape.quadraticCurveTo(0.33, -0.57, 0.51, -0.22)
  moonShape.bezierCurveTo(-0.06, -0.42, -0.32, 0.24, 0.17, 0.52)
  const moon = new T.Mesh(
    new T.ExtrudeGeometry(moonShape, {
      depth: 0.065,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 32
    }),
    new T.MeshStandardMaterial({ color: '#ffdf83', emissive: '#ffbb46', emissiveIntensity: 0.46 })
  )
  world.add(moon)
  halo(moon, 0xffc65f, 0.64, 3.2).position.z = -0.24
  const garden = group(world, 0, -3, -0.76)
  const bank = group(garden, 0, -0.14, 0.19)
  for (let i = -5; i <= 5; i++) {
    const puff = ball(
      bank,
      '#879cc9',
      i * 0.51,
      0.11 * Math.sin(i * 2),
      0.1 * Math.cos(i),
      0.69,
      0.4 + 0.12 * Math.cos(i),
      0.63
    )
    puff.castShadow = false
  }
  batch(bank)
  const blooms = Array.from({ length: 8 }, (_, i) => {
    const direction = i % 2 ? 1 : -1
    const h = [1.28, 2.31, 1.72, 1.14, 0.77, 1.63, 2.16, 0.86][i]
    const x = direction * (1.24 + Math.floor(i / 2) * 0.37)
    const stem = group(garden, x, 0, Math.cos(i) * 0.35)
    cord(
      stem,
      '#9b9752',
      [
        [0, 0, 0],
        [0.08 * direction, h * 0.46, 0],
        [0.34 * direction, h, 0]
      ],
      0.019
    )
    ball(stem, '#739372', -0.025 * direction, h * 0.4, 0, 0.106, 0.37, 0.057).rotation.z = direction * 0.61
    ball(stem, '#adc28d', 0.28 * direction, h * 0.5, 0, 0.104, 0.37, 0.058).rotation.z = -direction * 0.86
    const bud = daisy(stem, 0.34 * direction, h, 0, 0.25 + 0.11 * Math.cos(i * 3.8))
    bud.rotation.set(-0.4, -direction * 0.47, i)
    batch(stem)
    return stem
  })
  const particles = new T.BufferGeometry()
  const pos = Array.from({ length: 900 }, (_, i) => (T.MathUtils.seededRandom(200 + i) - 0.5) * (i % 3 === 2 ? 12 : 23))
  particles.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      color: 0xffc155,
      size: 0.17,
      map: glowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.84
    })
  )
  world.add(dust)
  dust.position.z = -11
  const ring = new T.Mesh(
    new T.TorusGeometry(4.13, 0.008, 5, 128),
    new T.MeshBasicMaterial({ color: 0xffcc77, transparent: true, opacity: 0.7 })
  )
  ring.position.z = -6.2
  world.add(ring)
  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const ctx = shade.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#8d45066e')
  gradient.addColorStop(1, '#8d450600')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const shadow = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(shade), depthWrite: false }))
  shadow.scale.set(6.4, 1.14, 1)
  shadow.position.set(0, -2.95, 0)
  world.add(shadow)

  const loader = new T.TextureLoader()
  const textures = new Map<Screen, T.Texture>()
  function texture(id: Screen) {
    if (!textures.has(id)) {
      const map = loader.load(screens[id].image.src, () => {
        dirty = true
      })
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      textures.set(id, map)
    }
    return textures.get(id)!
  }
  // Extrude a rounded rectangle so the bezel follows the corners of the display.
  function shell(w: number, h: number, r: number, depth: number, color: string) {
    const path = new T.Shape()
    path.moveTo(-w + r, -h)
    path.lineTo(w - r, -h)
    path.quadraticCurveTo(w, -h, w, -h + r)
    path.lineTo(w, h - r)
    path.quadraticCurveTo(w, h, w - r, h)
    path.lineTo(-w + r, h)
    path.quadraticCurveTo(-w, h, -w, h - r)
    path.lineTo(-w, -h + r)
    path.quadraticCurveTo(-w, -h, -w + r, -h)
    const geo = new T.ExtrudeGeometry(path, { depth, bevelSegments: 4, bevelThickness: 0.035, bevelSize: 0.031 })
    return new T.Mesh(geo, new T.MeshStandardMaterial({ color, metalness: 0.28, roughness: 0.31 }))
  }
  function device() {
    const g = group(stage)
    const frame = shell(1.21, 2.55, 0.325, 0.19, '#d8ac74')
    frame.position.z = -0.098
    const bezel = shell(1.18, 2.522, 0.29, 0.048, '#241e1b')
    bezel.position.z = 0.09
    g.add(frame, bezel)
    box(g, '#e7ae6a', 1.25, 0.68, 0, 0.048, 0.6, 0.105, 0.02)
    const logo = star(g, 0, 0, -0.15, 0.47)
    logo.scale.z = 0.11
    box(g, '#563c33', 0.7, 2.05, -0.14, 0.72, 0.78, 0.1, 0.05)
    for (const y of [1.88, 2.22]) ball(g, '#141622', 0.7, y, -0.21, 0.14, 0.14, 0.05)
    batch(g, [frame, bezel])
    const shape = new T.Shape()
    const w = 1.145,
      h = 2.478,
      r = 0.23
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
    const v = geo.getAttribute('position')
    for (let i = 0; i < v.count; i++)
      geo.getAttribute('uv').setXY(i, 0.5 + v.getX(i) / (2 * w), 0.5 + v.getY(i) / (2 * h))
    const mat = new T.MeshBasicMaterial()
    const face = new T.Mesh(geo, mat)
    face.position.z = 0.176
    g.add(face)
    const overlay = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
    overlay.position.z = 0.18
    overlay.visible = false
    g.add(overlay)
    return { g, mat, face, overlay }
  }
  const phones = [device(), device(), device()]
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0,
    height = 0,
    mobile = false,
    stops: number[] = []
  let dirty = true,
    visible = false,
    frame = 0,
    last = 0,
    time = 0,
    previous = '',
    pointer = 0,
    pitch = 0,
    drag = 0,
    down: number | null = null
  let memory = 1,
    progress: number | undefined,
    lookX = 0,
    lookY = 0
  const frameElement = canvas.parentElement!
  const links = Array.from(frameElement.querySelectorAll('.waypoints a'))
  let current = -1
  const dialog = root.querySelector('dialog')!
  const chapters = Array.from(story.querySelectorAll<HTMLElement>('.chapter'))
  story.dataset.world = 'true'
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    mobile = innerWidth <= 800
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio, mobile ? 1.8 : 1.5, Math.sqrt(1850000 / (width * height)))
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio))
      renderer.setDrawingBufferSize(width, height, ratio)
    stops = chapters.map(
      (c) => c.getBoundingClientRect().top + root.scrollTop - (mobile ? frameElement.clientHeight : 0)
    )
    stops[0] = 0
    if (!mobile) {
      stops[1] -= height * 0.07
      stops[2] -= height * 0.07
    }
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  chapters.forEach((c) => observer.observe(c))
  resize()
  const sky = new T.Color()
  const colors = ['#fffaf0', '#fff9ec', '#fff0e6', '#101931'].map((c) => new T.Color(c))

  let previousColor = ''
  let activeUntil = 0
  let pausedAt: number | undefined
  let pausedScroll = 0
  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    const dt = Math.min(0.1, (now - last) / 1000)
    if (!width || !height || !visible || document.hidden || dialog.open) return
    const { note, mood, memory: chosen, step, journal: page } = selection()
    const still = motion.matches || frameElement.dataset.still === 'true'
    const scroll = root.scrollTop
    const key = [mood, chosen, step, page, scroll, still, note].join()
    if (still && !dirty && previous === key) return
    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const distance = Math.max(1, stops[i + 1] - stops[i])
      const a = T.MathUtils.clamp((scroll - stops[i]) / distance, 0, 1)
      // Keep most of the range linear so a slow drag can inspect the turn.
      target += a * 0.63 + smooth(a, 0.045, 0.955) * 0.37
    }
    // Keep input feedback, mood changes and texture fades at display refresh rate.
    // Once settled, the sky and breathing only need 30 frames per second.
    if (previous !== key || dirty || down !== null) activeUntil = now + 850
    if (now > activeUntil && dt < 0.031 && Math.abs(pointer - lookX) < 0.002 && Math.abs(pitch - lookY) < 0.002) return
    previous = key
    last = now
    dirty = false
    if (!still) time += Math.min(dt, 0.05)
    const t = time
    // Native scrolling owns the document. Ease the camera only and cap the lag on a fast swipe.
    if (still) {
      // Pause exactly on the current pose. Navigation remains available in still mode.
      if (pausedAt === undefined) {
        pausedAt = motion.matches ? Math.round(target) : (progress ?? target)
        pausedScroll = scroll
      }
      progress = scroll === pausedScroll ? pausedAt : Math.round(target)
    } else {
      pausedAt = undefined
      progress = T.MathUtils.damp(T.MathUtils.clamp(progress ?? target, target - 0.26, target + 0.26), target, 15, dt)
      if (Math.abs(progress - target) < 0.0001) progress = target
    }
    const p = progress
    const blend = still ? 1 : 1 - Math.exp(-10 * dt)
    if (!still) {
      lookX += (pointer - lookX) * blend
      lookY += (pitch - lookY) * blend
      if (down === null) drag = T.MathUtils.damp(drag, 0, 8, dt)
    }
    if (current !== Math.round(p)) {
      current = Math.round(p)
      links.forEach((link, i) => link.setAttribute('aria-current', current === i ? 'step' : 'false'))
      frameElement.dataset.chapter = String(current)
    }
    const night = smooth(p, 2.18, 2.76) * (1 - smooth(p, 3.24, 3.82))
    const chapter = Math.min(2, Math.floor(p))
    sky.copy(colors[chapter]).lerp(colors[chapter + 1], chapter === 2 ? night : p - chapter)
    if (p > 3) sky.lerp(colors[0], smooth(p, 3, 4) * (1 - night))
    const color = sky.getHexString()
    if (previousColor !== color) {
      previousColor = color
      story.classList.toggle('after-dark', night > 0.79)
      story.style.setProperty('--sky', '#' + color)
    }
    if (p > 0.04) texture(page)
    if (p > 1) memories.forEach(([id]) => texture(id))
    if (p > 2) steps.forEach(([id]) => texture(id))
    const exit = smooth(p, 3.04, 3.58)
    flutter(p, t)
    paper.turn(p)
    finale.animate(p, t, note)
    const open = smooth(p, 0.18, 0.618)
    const spread = smooth(p, 1.06, 1.91) * (1 - smooth(p, 2.07, 2.86))
    const orbit = 0.17 * Math.sin(p * Math.PI)
    const yaw = orbit + lookX * 0.18 + drag
    const elevation = 0.243 + 0.372 * open - 0.576 * smooth(p, 0.57, 0.936) + lookY * 0.085
    const field = Math.max(mobile ? 8.48 : 8, ((mobile ? 7.6 : 15.2) * height) / width)
    const distance = field / (2 * Math.tan((Math.PI * 35) / 360)) + 1.5 * Math.sin(Math.PI * open) - 0.48 * spread
    camera.position
      .set(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, 0, 0)
    const center = mobile ? 0.5 : Math.min(0.733, 0.5 + 334 / width)
    camera.setViewOffset(
      width,
      height,
      width * (0.5 - center),
      mobile ? 7 - Math.max(0, 28 - scroll * 0.36) : -height * 0.008,
      width,
      height
    )
    stage.position.y = Math.sin(t * 1.1) * 0.052
    const leave = smooth(p, 0.79, 1)
    book.rotation.y = -0.31 + 0.31 * open
    book.position.y = -1.69 - 0.18 * open - 8 * leave
    book.position.x = 1.22 * open
    book.scale.setScalar(1 - 0.31 * open)
    lid.rotation.z = 3.05 * open
    book.visible = leave < 1
    // The lamb travels with the camera and settles on the right-hand cloud.
    const fly = smooth(p, 0.015, 0.48)
    const perch = 1.14 + spread * 0.99 + exit * 0.84 + Math.sin(t * 0.77 + 1) * 0.085
    animal.position.set((2.38 + 0.25 * exit) * fly, fly * (perch + 0.67) + 0.66 * Math.sin(fly * Math.PI), -1.45 * fly)
    animal.scale.setScalar(1 - fly * (0.71 + spread * 0.083))
    animal.rotation.y = -0.14 - 0.39 * fly
    animal.rotation.z = -0.14 * Math.sin(fly * Math.PI)
    if (moodBefore !== mood) {
      glint = t
      moodBefore = mood
    }
    const pulse = motion.matches ? 0 : Math.sin(Math.PI * Math.min(1, (t - glint) * 1.18))
    heartGlow.material.opacity = 0.096 + 0.35 * pulse
    animal.rotation.y += 0.09 * pulse
    pose(t, mood, blend, lookX, lookY, pulse)
    shadow.material.opacity = (1 - night) * (0.73 - 0.45 * open)
    shadow.scale.x = 6.25 - 2.8 * open + 2.3 * spread
    clouds.forEach((c, i) => {
      c.position.y = [-0.74, 1.57, -1.85][i] + Math.sin(t * 0.77 + i) * 0.12
      c.rotation.y = 0.23 * Math.sin(t * 0.29 + i)
      if (i === 1) {
        c.position.x = 2.86 - 0.48 * fly + 0.25 * exit
        c.position.y = T.MathUtils.lerp(c.position.y, perch + 0.18 + spread * 0.09, fly)
      } else c.position.y -= night * 6
    })
    contact.material.opacity = 0.995 * (1 - fly)
    landscape(p, t, lookX, night, center, width / height, mood / 4)
    edge.color.setRGB(1 - 0.56 * night, 0.87 - 0.27 * night, 0.68 + 0.32 * night)
    moon.visible = night > 0
    moon.position.set(-2.44, 1.96 + 0.08 * Math.sin(t * 0.83) + 3.6 * (1 - night), -1.6)
    moon.rotation.z = 0.18 + 0.12 * Math.sin(t * 0.52)
    garden.visible = night > 0
    garden.position.y = -2.98 - (1 - night) * 3.6
    blooms.forEach((stem, i) => {
      stem.rotation.z = 0.073 * Math.sin(t * 1.2 + i)
    })
    dust.rotation.set(p * 0.18, t * 0.033 + p * 0.4, t * 0.012)
    dust.material.color.set(night > 0.45 ? 0xffecad : 0xe7a040)
    ring.rotation.set(1.19, 0.12, 0.3)
    ring.rotation.order = 'ZXY'
    ring.material.opacity = 0.16 + night * 0.24
    orbs.forEach((s, i) => {
      const a = t * 0.044 + (i * tau) / orbs.length + p * 0.55
      s.position.set(Math.cos(a) * (2.96 + 0.25 * Math.sin(i)), Math.sin(a) * 3.02, Math.sin(a * 2) * 0.75 - 2.4)
      s.rotation.set(0.35 * Math.sin(t + i), 0.54 * Math.cos(t + i) + orbit, 0.55 * Math.sin(t * 0.7 + i))
    })
    memory = still ? chosen : T.MathUtils.damp(memory, chosen, 7, dt)
    phones.forEach(({ g, mat, overlay }, i) => {
      const side = i - 1
      const rise = smooth(p, 0.638, 0.98)
      g.visible = side ? spread > 0.005 : rise > 0
      if (exit === 1) g.visible = false
      if (!g.visible) return
      const id = side ? memories[i][0] : p > 2.48 ? steps[step][0] : p > 1.43 ? memories[1][0] : page
      const map = texture(id)
      if (mat.map !== map && map.image) {
        if (mat.map && !still) {
          overlay.material.map = mat.map
          overlay.material.opacity = 1
          overlay.material.needsUpdate = true
          overlay.visible = true
        }
        mat.map = map
        mat.needsUpdate = true
        g.userData.screen = id
      }
      if (overlay.visible) {
        overlay.material.opacity = Math.max(0, overlay.material.opacity - dt * 4.6)
        overlay.visible = overlay.material.opacity > 0 && !still
      }
      if (!mat.map) {
        g.visible = false
        return
      }
      const front = Math.max(0, 1 - Math.abs(memory - i)) * smooth(spread, 0.54, 1)
      const size = (0.36 + 0.64 * rise) * (1 - 0.25 * spread + 0.035 * front) * smooth(p, 0.648, 0.742)
      const tilt = (-Math.PI / 2) * (1 - rise)
      const startY = -1.69 - 0.18 * open + 0.38 + Math.cos(tilt) * size * 2.58

      g.position.set(
        side * 1.96 * spread + book.position.x * (1 - rise),
        startY * (1 - rise) + spread * (front * 0.48 - 0.22) + exit * 7.8,
        (side ? -0.84 : 0) + front * 0.85
      )
      g.rotation.set(
        tilt - 0.58 * exit,
        rise *
          (-0.115 +
            0.21 * night -
            side * 0.27 * spread +
            0.045 * Math.sin(t * 0.83) +
            0.12 * Math.sin(Math.PI * spread)),
        rise * (-0.065 + 0.13 * night - side * 0.145 * spread)
      )
      g.scale.setScalar(size)
    })
    renderer.render(world, camera)
  }
  function move(e: PointerEvent) {
    if (motion.matches || frameElement.dataset.still === 'true') return
    if (down !== null) drag = Math.tanh((e.clientX - down) * (mobile ? 0.009 : 0.005)) * 1.22
    if (e.pointerType === 'mouse') {
      pointer = e.clientX / width - 0.5
      pitch = T.MathUtils.clamp(e.clientY / height - 0.5, -0.5, 0.5)
    }
  }
  const ray = new T.Raycaster()
  function tap(e: PointerEvent) {
    if (down === null || Math.hypot(e.clientX - down, e.clientY - downY) > 6) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - rect.left)) / width - 1, 1 - (2 * (e.clientY - rect.top)) / height),
      camera
    )
    const hit = ray.intersectObjects(
      phones.filter(({ g }) => g.visible).map(({ face }) => face),
      false
    )[0]
    if (hit) selection().show(hit.object.parent!.userData.screen)
    else if (animal.visible && ray.intersectObject(animal).length) {
      glint = time
      activeUntil = performance.now() + 1050
    } else if (book.visible && ray.intersectObject(book).length) chapters[1].scrollIntoView({ block: 'start' })
    else if (finale.mail.visible && ray.intersectObject(finale.mail).length)
      root.querySelector<HTMLTextAreaElement>('#tomorrow-note')?.focus({ preventScroll: true })
  }
  let downY = 0
  function start(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    downY = e.clientY
    down = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  function release() {
    down = null
  }

  function resetLook() {
    pointer = 0
    pitch = 0
  }
  function contextLost() {
    story.removeAttribute('data-world')
  }
  function contextRestored() {
    story.dataset.world = 'true'
    resize()
  }
  canvas.addEventListener('webglcontextlost', contextLost)
  canvas.addEventListener('webglcontextrestored', contextRestored)
  root.addEventListener('pointerleave', resetLook)
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      dirty = true
    },
    { root }
  )
  io.observe(canvas)
  root.addEventListener('pointermove', move)
  canvas.addEventListener('pointerdown', start)
  canvas.addEventListener('pointerup', tap)
  canvas.addEventListener('lostpointercapture', release)
  frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    io.disconnect()
    canvas.removeEventListener('webglcontextlost', contextLost)
    canvas.removeEventListener('webglcontextrestored', contextRestored)
    root.removeEventListener('pointermove', move)
    root.removeEventListener('pointerleave', resetLook)
    canvas.removeEventListener('pointerdown', start)
    canvas.removeEventListener('pointerup', tap)
    canvas.removeEventListener('lostpointercapture', release)
    const resources = new Set<T.Material | T.BufferGeometry>()
    world.traverse((node) => {
      if (node instanceof T.Mesh || node instanceof T.Sprite || node instanceof T.Points || node instanceof T.Line) {
        resources.add(node.geometry)
        resources.add(node.material)
      }
    })
    resources.forEach((resource) => resource.dispose())
    finale.map.dispose()
    paper.map.dispose()
    stamp.dispose()
    contact.material.map?.dispose()
    fibers.dispose()
    glowMap.dispose()
    shadow.material.map?.dispose()
    textures.forEach((m) => m.dispose())

    renderer.dispose()
  }
}
