import { BufferGeometry, Float32BufferAttribute, ShaderMaterial, Shape, Vector2 } from 'three'
const tau = 2 * Math.PI
// Sweep a rounded five-point outline from one pole to the other, like a stuffed cushion.
export function starGeometry() {
  const outline = new Shape()
  const corners = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + (i * tau) / 10
    return new Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(i % 2 ? 0.51 : 1.12)
  })
  corners.forEach((point, i) => {
    const radius = i % 2 ? 0.22 : 0.26
    const a = point.clone().lerp(corners[(i + 9) % 10], radius)
    const b = point.clone().lerp(corners[(i + 1) % 10], radius)
    if (!i) outline.moveTo(a.x, a.y)
    else outline.lineTo(a.x, a.y)
    outline.quadraticCurveTo(point.x, point.y, b.x, b.y)
  })
  outline.closePath()

  const count = 60
  const rim = outline.getSpacedPoints(count).slice(0, count)
  const vertices: number[] = []
  const indices: number[] = []
  for (let row = 0; row <= 14; row++) {
    const angle = (row * Math.PI) / 14
    const r = Math.sin(angle)
    rim.forEach((p, i) => {
      const depth = 0.43 + (p.length() - 0.75) * r * r * 0.32
      vertices.push(p.x * r, p.y * r, depth * Math.cos(angle))
      if (row === 0) return
      const a = row * count + i
      const b = row * count + ((i + 1) % count)
      indices.push(a - count, a, b, a - count, b, b - count)
    })
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// Warm reflected light and a softbox highlight without an environment map.
export function goldMaterial() {
  return new ShaderMaterial({
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      void main() {
        vec3 n = normalize(vNormal);
        float light = dot(n, normalize(vec3(-.55, .82, .45)));
        vec3 gold = mix(vec3(.77,.33,.025), vec3(1.,.72,.105), smoothstep(-.63,.28,light));
        gold = mix(gold, vec3(1.,.91,.52), smoothstep(.27,1.,light));
        float shine = pow(max(0., dot(n, normalize(vec3(-.38,.56,1.)))), 32.);
        gold = mix(gold, vec3(1.,1.,.94), shine);
        gold += vec3(.33,.23,.1) * pow(1. - max(n.z,0.), 3.);
        gold += vec3(.35,.33,.23) * pow(max(0., dot(n, normalize(vec3(.8,-.25,.55)))), 15.);
        gl_FragColor = vec4(gold, 1.);
      }`
  })
}
