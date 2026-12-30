import * as T from 'three'
import { group, type models } from './models'
import { drawNote } from './postcard'

const ease = T.MathUtils.smoothstep
type Kit = ReturnType<typeof models>

// Integrate the paper's tangent from the spine out so a turn never stretches the sheet.
export function leaves(book: T.Group) {
  const tile = document.createElement('canvas')
  tile.width = 640
  tile.height = 460
  const ctx = tile.getContext('2d')!
  ctx.fillStyle = '#fff3d9'
  ctx.fillRect(0, 0, 640, 460)
  ctx.fillStyle = '#decaae'
  for (let i = 0; i < 8; i++) ctx.fillRect(46, 84 + i * 46, 550, 1.7)
  ctx.fillStyle = '#d89f81'
  ctx.fillRect(100, 30, 1, 400)
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  const segments = 28
  const sheets = Array.from({ length: 3 }, (_, i) => {
    const geometry = new T.PlaneGeometry(4.46, 3.18, segments, 1)
    const material = new T.MeshStandardMaterial({
      map,
      side: T.DoubleSide,
      color: ['#ffe8c9', '#fff8e9', '#fffef6'][i]
    })
    const sheet = new T.Mesh(geometry, material)
    sheet.frustumCulled = false
    sheet.position.set(-2.22, 0.286 + i * 0.007, 0)
    book.add(sheet)
    return sheet
  })
  function turn(p: number) {
    sheets.forEach(({ geometry }, i) => {
      const sheet = sheets[i]
      const f = ease(p, 0.362 + (2 - i) * 0.043, 0.715 + (2 - i) * 0.032)
      sheet.visible = f > 0 && p < 1
      if (!sheet.visible) return
      const positions = geometry.getAttribute('position')
      let x = 0,
        y = 0
      for (let j = 0; j <= segments; j++) {
        positions.setXYZ(j, x, y, -1.59)
        positions.setXYZ(j + segments + 1, x, y, 1.59)
        const a = f * (2.967 + i * 0.016) + (j / segments - 0.5) * 0.93 * Math.sin(Math.PI * f)
        x += (Math.cos(a) * 4.46) / segments
        y += (Math.sin(a) * 4.46) / segments
      }
      positions.needsUpdate = true
      geometry.computeVertexNormals()
    })
  }
  return { map, turn }
}

export function letter(parent: T.Group, kit: Kit) {
  const mail = group(parent)
  const { star, daisy, box, cord, ball } = kit
  const w = 2.29,
    h = 1.32
  // Each folded piece has its own depth and bevel, including the hinged flap.
  function fold(parent: T.Group, points: number[][], z: number, color: string) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const panel = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: 0.036, bevelSize: 0.024, bevelThickness: 0.022, bevelSegments: 3 }),
      new T.MeshStandardMaterial({ color, roughness: 0.8 })
    )
    parent.add(panel)
    panel.position.z = z
    return panel
  }
  box(mail, '#bb5838', 0, 0, -0.094, 4.64, 2.72, 0.11, 0.05)
  const flap = group(mail, 0, h, -0.025)
  fold(
    flap,
    [
      [-w, 0],
      [w, 0],
      [0.1, -1.64],
      [-0.1, -1.64]
    ],
    0,
    '#ec8c5b'
  )
  cord(
    flap,
    '#ffd68a',
    [
      [-2.19, -0.03, 0],
      [0, -1.55, 0],
      [2.19, -0.03, 0]
    ],
    0.013
  )
  fold(
    mail,
    [
      [-w, h],
      [-w, -h],
      [w, -h],
      [w, h],
      [0, -0.24]
    ],
    0.162,
    '#ffb47c'
  )
  fold(
    mail,
    [
      [-w, -h],
      [0, 0.178],
      [w, -h]
    ],
    0.219,
    '#f59160'
  )
  const seal = group(mail, 0, -0.18, 0.29)
  const disk = new T.Mesh(
    new T.CylinderGeometry(0.436, 0.436, 0.139, 48),
    new T.MeshStandardMaterial({ color: '#ac422f' })
  )
  disk.rotation.x = Math.PI / 2
  seal.add(disk)
  const border = new T.Mesh(new T.TorusGeometry(0.39, 0.018, 6, 48), new T.MeshBasicMaterial({ color: '#ffb045' }))
  border.position.z = 0.079
  seal.add(border)
  star(seal, 0, 0, 0.13, 0.32).rotation.z = 0.13
  const note = group(mail, 0, 0, 0.058)
  box(note, '#fff5de', 0, 0, 0, 4.18, 2.6, 0.07, 0.04)
  const tile = document.createElement('canvas')
  tile.width = 1024
  tile.height = 640
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  const text = new T.Mesh(new T.PlaneGeometry(4.13, 2.55), new T.MeshBasicMaterial({ map }))
  text.position.z = 0.042
  note.add(text)
  const blossom = daisy(note, -1.84, 1.06, 0.077, 0.31)
  blossom.rotation.z = 0.29
  for (const side of [-1, 1]) {
    const leaf = ball(note, '#6e9370', -1.81 + side * 0.26, 0.89, 0.082, 0.186, 0.063, 0.04)
    leaf.rotation.z = -side * 0.34
  }
  let last = ''
  function animate(p: number, t: number, message: string) {
    const arrival = ease(p, 3.08, 3.68)
    mail.visible = arrival > 0
    if (!mail.visible) return
    if (message !== last) {
      drawNote(tile, message)
      map.needsUpdate = true
      last = message
    }
    const unfold = ease(p, 3.47, 3.82)
    const slide = ease(p, 3.7, 3.99)
    mail.position.set(-0.18, -6.4 + 6.34 * arrival - 0.77 * slide, 0.38)
    mail.rotation.set(-0.55 * (1 - arrival), -0.18 + 0.13 * Math.sin(0.72 * t), -0.38 * (1 - arrival) + 0.086)
    flap.rotation.x = -Math.PI * unfold
    flap.position.z = 0.239 - 0.293 * unfold
    note.position.y = 2.09 * slide
    note.rotation.z = -0.118 * slide
    seal.rotation.z = 0.13 * Math.sin(t)
  }
  return { map, animate, mail }
}
