import * as T from 'three'
import { group } from './models'

// A curved, two-lobed wing around a local hinge. Both sides share one mesh.
export function butterflies(parent: T.Object3D) {
  const wing = new T.Shape()
  wing.moveTo(0, 0)
  wing.bezierCurveTo(0.12, 0.33, 0.42, 0.39, 0.44, 0.31)
  wing.bezierCurveTo(0.44, 0.14, 0.38, 0.02, 0.25, -0.02)
  wing.bezierCurveTo(0.41, -0.14, 0.23, -0.37, 0.11, -0.26)
  wing.quadraticCurveTo(0, -0.16, 0, 0)
  const geometry = new T.ShapeGeometry(wing, 9)
  const pos = geometry.getAttribute('position')
  const colors = []
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j)
    pos.setZ(j, x * x * 0.58 + y * y * 0.35)
    const color = new T.Color('#c45026').lerp(new T.Color('#ffcd45'), x * 2.2)
    if (y < -0.04) color.lerp(new T.Color('#e66732'), 0.42)
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const silk = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.62,
    emissive: 0x642305
  })
  silk.forceSinglePass = true
  const bodies = [-1, 1].map((side) => {
    const insect = group(parent)
    const body = new T.Mesh(new T.SphereGeometry(1, 8, 7), new T.MeshStandardMaterial({ color: '#703720' }))
    body.scale.set(0.026, 0.164, 0.026)
    insect.add(body)
    const wings = [-1, 1].map((sign) => {
      const flap = new T.Mesh(geometry, silk)
      flap.scale.x = sign
      insect.add(flap)
      return flap
    })
    return { side, insect, wings }
  })
  return (p: number, t: number) => {
    const arc = T.MathUtils.smoothstep(p, 0.025, 0.96)
    const returnHome = T.MathUtils.smoothstep(p, 3.35, 4)
    const size = 1 - T.MathUtils.smoothstep(p, 1.22, 1.95) + returnHome
    for (const { side, insect, wings } of bodies) {
      insect.visible = size > 0
      if (!insect.visible) continue
      const phase = t * 0.78 + side * 2.3 + p * 2.2
      const flap = 0.58 + 0.51 * Math.sin(t * 12.7 + side * 1.5 + 0.47 * Math.sin(phase))
      wings[0].rotation.y = flap
      wings[1].rotation.y = -flap
      const travel = arc - returnHome
      insect.position.set(
        side * (2.66 - 0.65 * travel + 0.2 * Math.sin(phase)),
        (side < 0 ? -0.8 : -1.46) +
          0.65 * returnHome +
          travel * (side < 0 ? 2.29 : 0.54) +
          0.23 * Math.sin(phase * 1.77),
        1.28 + 0.41 * Math.cos(phase) + 0.31 * Math.sin(p * 3)
      )
      insect.rotation.set(-0.25 + 0.26 * Math.cos(phase), side * 0.52, side * 0.54 + 0.37 * Math.sin(phase * 1.39))
      insect.scale.setScalar((side < 0 ? 0.72 : 0.52) * size)
    }
  }
}
