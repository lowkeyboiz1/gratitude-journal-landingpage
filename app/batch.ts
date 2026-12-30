import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Collapse rigid parts only, leaving hinges, facial controls and screens independent.
export function batch(group: T.Object3D, skip: T.Object3D[] = []) {
  const groups = new Map<T.Texture | null, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]>()
  for (const part of group.children) {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || skip.includes(part)) continue
    const map = part.material.bumpMap
    if (!groups.has(map)) groups.set(map, [])
    groups.get(map)!.push(part)
  }
  for (const parts of groups.values()) {
    if (parts.length < 2) continue
    const geometry = mergeGeometries(
      parts.map((part) => {
        part.updateMatrix()
        const geo = part.geometry.clone().applyMatrix4(part.matrix)
        const count = geo.getAttribute('position').count
        if (!geo.index)
          geo.setIndex(
            new T.BufferAttribute(
              Uint16Array.from({ length: count }, (_, i) => i),
              1
            )
          )
        const { r, g, b } = part.material.color
        const shade = geo.getAttribute('color')
        const tint = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
          tint[i * 3] = r * (shade ? shade.getX(i) : 1)
          tint[i * 3 + 1] = g * (shade ? shade.getY(i) : 1)
          tint[i * 3 + 2] = b * (shade ? shade.getZ(i) : 1)
        }
        geo.setAttribute('color', new T.BufferAttribute(tint, 3))
        return geo
      })
    )
    if (!geometry) continue
    group.remove(...parts)
    const material = parts[0].material.clone()
    material.color.set(0xffffff)
    material.vertexColors = true
    const mesh = new T.Mesh(geometry, material)
    group.add(mesh)
  }
}
