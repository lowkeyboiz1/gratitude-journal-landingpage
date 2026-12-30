import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, type models } from '../models'
import { screens, type Screen } from '../content'
import { batch } from '../batch'

type Kit = ReturnType<typeof models>
const tau = Math.PI * 2
const ease = T.MathUtils.smoothstep

export function guidingStar(parent: T.Group, kit: Kit, glow: T.Texture) {
  const pivot = group(parent)
  const star = kit.star(pivot, 0, 0, 0, 1)
  const halo = new T.Sprite(
    new T.SpriteMaterial({ map: glow, color: 0xffad36, blending: T.AdditiveBlending, depthWrite: false })
  )
  halo.position.z = -0.54
  halo.scale.setScalar(6.4)
  pivot.add(halo)
  const path = [
    [-2.62, 0.92, 0],
    [-1.22, 2.13, -0.13],
    [0.56, 2.61, 0.02],
    [2.55, 1.07, 0.16],
    [2.78, -0.51, -0.43],
    [1.425, -1.76, 0.27],
    [-0.47, -2.15, 0.12],
    [-2.48, -1.31, 0]
  ]
  const chart = group(parent)
  const points = path.map((v) => new T.Vector3(...v))
  const links = new T.Line(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({ color: '#ffe7ac', transparent: true, opacity: 0.35 })
  )
  chart.add(links)
  const nodes = points.map(({ x, y, z }, i) => kit.star(chart, x, y, z, i % 3 ? 0.128 : 0.214))
  let energy = 0
  return (p: number, t: number, chars: number, blend: number) => {
    energy += (Math.min(1, chars / 38) - energy) * blend
    const f = ease(p, 0.03, 0.81),
      leave = ease(p, 1.08, 1.92)
    const scale = (f * (1.46 + energy * 0.31) + 0.22) * (1 - 0.85 * leave)
    pivot.visible = p > 0.035 && p < 2.88
    pivot.position.set(
      0.246 * (1 - f) + 2.12 * leave,
      -0.625 * (1 - f) + 0.3 * Math.sin(f * Math.PI) + 1.85 * leave + Math.sin(t * 1.3) * 0.065,
      1.1 + Math.sin(f * Math.PI) * 1.15
    )
    pivot.scale.setScalar(scale)
    star.rotation.set(-0.12, 0.34 * Math.sin(t * 0.76) + tau * f + Math.PI * leave, 0.145 * Math.sin(t * 0.67) - 0.108)
    halo.material.opacity = 0.53 + 0.25 * energy + 0.11 * Math.sin(t * 1.13)
    chart.visible = p > 0.45 && p < 2.84
    chart.scale.setScalar(0.001 + ease(p, 0.45, 0.92) * (1 - ease(p, 2.23, 2.84)))
    chart.rotation.set(
      0.14 * Math.cos(0.51 * t),
      0.18 * Math.sin(0.62 * t),
      -0.78 * (1 - f) + 0.224 * leave + 0.04 * Math.sin(t)
    )
    nodes.forEach((node, i) => {
      node.rotation.y = 0.56 * Math.sin(i + t)
      node.rotation.z = 0.36 * Math.cos(t * 0.87 + i)
      node.scale.setScalar((i % 3 ? 0.127 : 0.184) + 0.11 * ease(energy, i * 0.1, i * 0.1 + 0.3))
    })
  }
}

function displayGeometry() {
  const w = 1.134,
    h = 2.453,
    r = 0.246
  const outline = new T.Shape()
  outline.moveTo(-w + r, -h)
  outline.lineTo(w - r, -h)
  outline.quadraticCurveTo(w, -h, w, -h + r)
  outline.lineTo(w, h - r)
  outline.quadraticCurveTo(w, h, w - r, h)
  outline.lineTo(-w + r, h)
  outline.quadraticCurveTo(-w, h, -w, h - r)
  outline.lineTo(-w, -h + r)
  outline.quadraticCurveTo(-w, -h, -w + r, -h)
  const geometry = new T.ShapeGeometry(outline)
  const attr = geometry.getAttribute('position')
  for (let i = 0; i < attr.count; i++)
    geometry.getAttribute('uv').setXY(i, 0.5 + attr.getX(i) / (2 * w), 0.5 + attr.getY(i) / (2 * h))
  return geometry
}

export function phone(parent: T.Group, kit: Kit, refresh: () => void) {
  const phone = group(parent)
  const shell = new T.Mesh(
    new RoundedBoxGeometry(2.426, 5.058, 0.575, 5, 0.284),
    new T.MeshStandardMaterial({ color: '#f4cda3', roughness: 0.34, metalness: 0.41 })
  )
  shell.scale.z = 0.47
  phone.add(shell)
  const front = new T.Mesh(
    new RoundedBoxGeometry(2.356, 5.012, 0.55, 5, 0.274),
    new T.MeshStandardMaterial({ color: '#0c1321' })
  )
  front.scale.z = 0.134
  front.position.z = 0.126
  phone.add(front)
  kit.box(phone, '#d9ae8f', 1.22, 0.665, 0, 0.037, 0.622, 0.092, 0.019)
  kit.star(phone, 0, 0, -0.15, 0.34)
  const loader = new T.TextureLoader()
  const bank = new Map<Screen, T.Texture>()
  const geo = displayGeometry()
  const face = new T.Mesh(geo, new T.MeshBasicMaterial())
  const old = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  face.position.z = 0.164
  old.position.z = 0.172
  old.visible = false
  phone.add(face, old)
  function image(id: Screen) {
    if (!bank.has(id)) {
      const map = loader.load(screens[id].image.src, refresh)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      bank.set(id, map)
    }
    return bank.get(id)!
  }
  function update(p: number, t: number, screen: Screen, wish: Screen, dt: number) {
    if (p > 1) image(screen)
    if (p > 2.15) image(wish)
    const arrive = ease(p, 1.24, 1.92),
      leave = ease(p, 3.11, 3.79),
      turn = ease(p, 2.16, 2.85)
    phone.visible = arrive > 0 && leave < 1
    if (!phone.visible) return
    const id = turn < 0.49 ? screen : wish
    const map = image(id)
    if (face.material.map !== map && map.image) {
      old.material.map = face.material.map
      old.visible = !!old.material.map
      old.material.needsUpdate = true
      old.material.opacity = 1
      face.material.map = map
      face.material.needsUpdate = true
      phone.userData.screen = id
    }
    if (!face.material.map) phone.visible = false
    if (old.visible) {
      old.material.opacity = Math.max(0, old.material.opacity - dt * 5.5)
      old.visible = old.material.opacity > 0
    }
    phone.position.set(
      0.18 - 0.29 * turn,
      -6.18 * (1 - arrive) + leave * 6 + 0.066 * Math.sin(t * 0.9),
      0.48 + 0.51 * Math.sin(turn * Math.PI)
    )
    phone.rotation.set(
      0.45 * (1 - arrive) - 0.34 * leave,
      -0.14 + 0.28 * turn + 0.093 * Math.cos(0.81 * t) + Math.PI * (1 - arrive) + tau * turn,
      0.081 - 0.156 * turn + 0.09 * (1 - arrive)
    )
    phone.scale.setScalar(0.943 - 0.135 * turn)
  }
  return { phone, update, dispose: () => bank.forEach((map) => map.dispose()) }
}

export function lanterns(parent: T.Group, kit: Kit, glow: T.Texture) {
  const fleet = group(parent)
  const geometry = new T.LatheGeometry(
    [
      [0.218, 0],
      [0.255, 0.066],
      [0.345, 0.603],
      [0.366, 0.742],
      [0.29, 0.799],
      [0, 0.818]
    ].map(([x, y]) => new T.Vector2(x, y)),
    9
  )
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
    void main(){
      vec3 c=mix(vec3(1.,.97,.656),vec3(1.,.54,.202),smoothstep(0.,.64,st.y));
      c=mix(c,vec3(.84,.225,.17),smoothstep(.51,.99,st.y));
      c+=vec3(.06,.075,.02)*cos(st.x*56.55);
      gl_FragColor=vec4(c,1.);
    }`
  })
  const glowMat = new T.SpriteMaterial({
    map: glow,
    color: '#ff994c',
    opacity: 0.55,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  const array = Array.from({ length: 15 }, (_, i) => {
    const lamp = group(fleet)
    const aura = new T.Sprite(glowMat)
    aura.scale.setScalar(3.2)
    aura.position.set(0, 0.22, -0.37)
    lamp.add(aura, new T.Mesh(geometry, mat))
    if (i < 4) {
      const rim = new T.Mesh(new T.TorusGeometry(0.231, 0.018, 6, 18), new T.MeshStandardMaterial({ color: '#d87d35' }))
      rim.rotation.x = Math.PI / 2
      lamp.add(rim)
      kit.ball(lamp, '#fffccd', 0, 0.025, 0, 0.129, 0.064, 0.129)
      batch(lamp)
    }
    lamp.scale.setScalar(i < 4 ? 1.06 - i * 0.134 : 0.37 + (i % 3) * 0.072)
    return lamp
  })
  return (p: number, t: number) => {
    fleet.visible = p > 2.22 && p < 3.99
    if (!fleet.visible) return
    array.forEach((lamp, i) => {
      const x = (i % 2 ? -1 : 1) * (1.921 + 0.237 * (i % 4) + 0.32 * Math.cos(0.58 * t + i))
      const y = i < 4 ? [-1.5, 0.71, 1.281, -1.92][i] + 0.188 * Math.sin(0.8 * t + i) : ((i * 4.7 + t * 0.24) % 9) - 4.5
      lamp.position.set(
        x,
        y - 6 * (1 - ease(p, 2.26, 2.91)) + 6 * ease(p, 3.08, 3.98),
        i < 4 ? 0.162 : -2.23 - i * 0.27
      )
      lamp.rotation.set(0.16, t * 0.11 + i, 0.115 * Math.sin(i + t * 0.7))
    })
  }
}
