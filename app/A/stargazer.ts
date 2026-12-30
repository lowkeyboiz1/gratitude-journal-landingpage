import * as T from 'three'
import { group, type models } from '../models'
import { batch } from '../batch'

// A tilted felt beret, made from a turned profile with an offset crown.
export function stargazer(head: T.Group, body: T.Group, kit: ReturnType<typeof models>) {
  const hat = group(head, 0.49, 1.39, 0.216)
  hat.rotation.set(0.22, 0.13, -0.365)
  const profile = [
    [0, -0.24],
    [0.66, -0.24],
    [0.77, -0.176],
    [0.815, -0.086],
    [0.96, 0.034],
    [1, 0.144],
    [0.96, 0.26],
    [0.81, 0.373],
    [0.6, 0.456],
    [0.36, 0.511],
    [0.15, 0.544],
    [0, 0.536]
  ]
  const felt = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    64
  )
  const pos = felt.getAttribute('position')
  const tint = []
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      x = pos.getX(i),
      z = pos.getZ(i)
    const a = Math.atan2(x, z)
    const fold = 0.018 * Math.cos(7 * a) + 0.012 * Math.sin(4 * a)
    pos.setXYZ(i, x * (1 + fold) + y * 0.286, y + fold * 0.518, z * (1 + fold))
    tint.push(...new T.Color(y < -0.08 ? '#293057' : '#435281').multiplyScalar(1 + fold * 6 + y * 0.54).toArray())
  }
  felt.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  felt.computeVertexNormals()
  hat.add(
    new T.Mesh(
      felt,
      new T.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.97,
        bumpMap: kit.fibers,
        bumpScale: 0.041,
        vertexColors: true
      })
    )
  )
  const hem = new T.Mesh(
    new T.TorusGeometry(0.85, 0.032, 8, 60),
    new T.MeshStandardMaterial({ color: '#f6c375', roughness: 0.44 })
  )
  hem.rotation.x = -Math.PI / 2
  hem.position.set(-0.024, -0.048, 0)
  hat.add(hem)
  kit.ball(hat, '#293057', 0.16, 0.552, 0.03, 0.123, 0.114, 0.128)
  kit.star(hat, -0.239, 0.19, 0.976, 0.209).rotation.z = 0.16
  for (const [x, y, z] of [
    [0.18, 0.29, 0.942],
    [0.348, 0.134, 0.98],
    [-0.589, 0.138, 0.81],
    [0.656, 0.233, 0.795],
    [0.306, 0.365, 0.78]
  ]) {
    kit.ball(hat, '#fdd991', x, y, z, 0.038)
  }
  batch(hat)
  const neck = group(body, 0, 1.377, 0.06)
  const scarf = new T.Mesh(
    new T.TorusGeometry(0.812, 0.152, 12, 48),
    new T.MeshStandardMaterial({ color: '#485685', roughness: 0.89 })
  )
  scarf.rotation.x = Math.PI / 2
  neck.add(scarf)
  kit.ball(neck, '#465989', 0.71, -0.03, 0.489, 0.248, 0.215, 0.234)
  kit.ball(neck, '#3a4879', 0.957, -0.18, 0.408, 0.38, 0.142, 0.125).rotation.z = -0.639
  kit.ball(neck, '#505f95', 1.047, -0.031, 0.348, 0.416, 0.121, 0.115).rotation.z = -0.13
  batch(neck)
}
