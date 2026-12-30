import * as T from 'three'
import { group, models } from '../models'
import { softLight } from '../finish'
import { moonGarden, orbit } from './celestial'
import { sky } from './sky'
import { phone, lanterns, guidingStar } from './voyage'
import type { NightState } from './Night'

const { damp, clamp, smoothstep: ease } = T.MathUtils

export function launch(root: HTMLElement, canvas: HTMLCanvasElement, state: () => NightState) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 70)
  const kit = models(),
    glow = softLight()
  const stage = group(scene)
  const drawSky = sky(scene, kit.fibers)
  const key = new T.DirectionalLight(0xffecd6, 2.4)
  const edge = new T.DirectionalLight(0xffdaab, 2.18)
  key.position.set(-4, 6, 5)
  edge.position.set(5, 3, -4)
  scene.add(key, edge, new T.HemisphereLight(0xfff7ff, 0x9c8ac8, 1.71))
  const garden = group(stage)
  const pose = moonGarden(garden, kit, glow)
  const sparkle = orbit(stage, kit, glow)
  const star = guidingStar(stage, kit, glow)
  const fleet = lanterns(stage, kit, glow)
  let dirty = true
  const phoneModel = phone(stage, kit, () => {
    dirty = true
  })
  const dialog = root.querySelector('dialog')!
  const sections = Array.from(root.querySelectorAll<HTMLElement>('main section'))
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>('.na-track a,nav a'))
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let stops: number[] = []
  let heights: number[] = []
  let viewport = 0
  let w = 0,
    h = 0,
    mobile = false,
    ratio = 1
  function measure() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!h || !w) return
    mobile = matchMedia('(max-width:800px)').matches
    ratio = Math.min(devicePixelRatio, mobile ? 1.8 : 1.5, Math.sqrt(1780000 / (w * h)))
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setDrawingBufferSize(w, h, ratio)
    viewport = root.clientHeight
    heights = sections.map((el) => el.offsetHeight)
    const top = root.getBoundingClientRect().top
    stops = sections.map((section) => section.getBoundingClientRect().top - top + root.scrollTop - (mobile ? h : 0))
    stops[0] = 0
    dirty = true
  }
  const observer = new ResizeObserver(measure)
  observer.observe(canvas)
  sections.forEach((el) => observer.observe(el))
  measure()

  let pointer = 0,
    pitch = 0,
    drag = 0,
    angle = 0,
    x = 0,
    y = 0
  let down: { x: number; y: number } | undefined
  const ray = new T.Raycaster()
  function press(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    down = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (reduce.matches || state().paused) return
    if (down) drag = Math.tanh((e.clientX - down.x) * (mobile ? 0.009 : 0.004)) * 1.14
    if (e.pointerType === 'mouse') {
      pointer = e.clientX / w - 0.5
      pitch = clamp(e.clientY / h - 0.5, -0.5, 0.5)
    }
  }
  function release() {
    down = undefined
    drag = 0
  }
  function reset() {
    pointer = 0
    pitch = 0
  }
  function tap(e: PointerEvent) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
    const bounds = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(((e.clientX - bounds.x) / w) * 2 - 1, 1 - ((e.clientY - bounds.y) / h) * 2), camera)
    const { phone } = phoneModel
    if (phone.visible && ray.intersectObject(phone).length) state().show(phone.userData.screen)
    else if (current === 1) root.querySelector<HTMLTextAreaElement>('#na-draft')?.focus({ preventScroll: true })
    else {
      tapped = time
      activeUntil = performance.now() + 1200
    }
  }
  let frame = 0,
    last = 0,
    time = 0,
    activeUntil = 0,
    tapped = -10,
    current = -1,
    previous = ''
  let visible = true,
    pos: number | undefined
  let lastScroll = -1,
    previousStill = false
  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    if (document.hidden || !visible || !w || !h || dialog.open) return
    const { paused, screen, wish, light } = state()
    const still = paused || reduce.matches
    const scroll = root.scrollTop
    const id = [scroll, still, screen, wish, light].join()
    const dt = Math.min(0.075, (now - last) / 1000)
    if (id !== previous || dirty || down) activeUntil = now + 820
    else if (still || (now > activeUntil && dt < 0.031 && Math.abs(pointer - x) < 0.002 && Math.abs(pitch - y) < 0.002))
      return
    previous = id
    last = now
    let target = 0
    for (let i = 0; i < stops.length - 1; i++) {
      const u = clamp((scroll - stops[i]) / Math.max(1, stops[i + 1] - stops[i]), 0, 1)
      target += ease(u, 0.065, 0.93)
    }
    if (scroll !== lastScroll || dirty || previousStill !== still) {
      previousStill = still
      sections.forEach((section, i) => {
        const upcoming = stops[i] - scroll
        const distance = upcoming > 0 ? upcoming : Math.min(0, upcoming + heights[i] - viewport)
        const k = mobile ? 0 : clamp(distance / viewport, -1, 1)
        section.style.setProperty('--fade', String(1 - ease(Math.abs(k), 0.17, 0.477)))
        section.style.setProperty('--shift', still ? '0px' : -k * 0.385 * viewport + 'px')
        section.style.setProperty('--events', Math.abs(k) > 0.45 ? 'none' : 'auto')
      })
    }
    if (still) {
      if (lastScroll !== scroll || pos === undefined || reduce.matches) pos = Math.round(target)
    } else {
      time += Math.min(dt, 0.05)
      x = damp(x, pointer, 8, dt)
      y = damp(y, pitch, 8, dt)
      angle = damp(angle, drag, down ? 20 : 7, dt)
      pos = damp(clamp(pos ?? target, target - 0.22, target + 0.22), target, 16, dt)
    }
    dirty = false
    lastScroll = scroll
    const p = pos ?? 0
    if (Math.round(p) !== current) {
      current = Math.round(p)
      for (const a of anchors) a.setAttribute('aria-current', a.hash === '#' + sections[current].id ? 'step' : 'false')
    }
    const dawn = ease(p, 3.13, 4)
    const small = w / h
    const focus = mobile ? 0.5 : 0.5 + Math.min(0.223, 373 / w) * Math.cos(Math.PI * p)
    const field = mobile ? Math.max(7.88, (7.77 * h) / w) : Math.max(8.2, (14.32 * h) / w)
    const travel = Math.sin(p * Math.PI)
    const distance = field / (2 * Math.tan((17 * Math.PI) / 180)) - 0.86 * travel * travel
    const yaw = 0.235 * travel + angle + x * 0.14
    const elevation = 0.074 + 0.121 * travel + y * 0.092
    camera.position
      .set(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation))
      .multiplyScalar(distance)
    camera.lookAt(0, 0, 0)
    camera.setViewOffset(w, h, w * (0.5 - focus), mobile ? -18 : -h * 0.006, w, h)
    stage.rotation.z = travel * 0.064
    drawSky(p, time, small, focus, dawn, ratio)
    const depart = ease(p, 0.028, 0.758)
    const land = ease(p, 3.32, 3.986)
    garden.visible = depart < 1 || land > 0
    if (garden.visible) {
      const offset = mobile ? 0 : ((0.5 + Math.min(0.223, 373 / w) - focus) * field * w) / h
      garden.position.set(
        offset,
        -0.071 + Math.sin(time * 0.78) * 0.072 + 8.61 * depart * (1 - land),
        -depart * 3.67 * (1 - land)
      )
      garden.rotation.y = -0.14 + 0.966 * depart * (1 - land)
      const pulse = still ? 0 : Math.sin(Math.PI * clamp((time - tapped) * 1.17, 0, 1))
      pose(time, dawn, x, y, pulse)
    }
    sparkle(p, time)
    star(p, time, light, still ? 1 : 1 - Math.exp(-9 * dt))
    phoneModel.update(p, time, screen, wish, still ? 1 : dt)
    fleet(p, time)
    renderer.render(scene, camera)
  }
  const onView = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      dirty = true
    },
    { root }
  )
  onView.observe(canvas)
  function lost() {
    root.dataset.sky = 'static'
  }
  function restored() {
    root.dataset.sky = 'live'
    measure()
  }
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', reset)
  canvas.addEventListener('pointerdown', press)
  canvas.addEventListener('pointerup', tap)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    onView.disconnect()
    root.removeEventListener('pointermove', move)
    root.removeEventListener('pointerleave', reset)
    canvas.removeEventListener('pointerdown', press)
    canvas.removeEventListener('pointerup', tap)
    canvas.removeEventListener('lostpointercapture', release)
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    const all = new Set<T.BufferGeometry | T.Material>()
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Line || obj instanceof T.Points || obj instanceof T.Sprite) {
        all.add(obj.material)
        all.add(obj.geometry)
      }
    })
    all.forEach((resource) => resource.dispose())
    phoneModel.dispose()
    glow.dispose()
    kit.fibers.dispose()
    renderer.dispose()
  }
}
