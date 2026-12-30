import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Geometry is baked in the local space of each moving joint. Soft occlusion
// therefore stays on the seams as the head tilts, with no screen-space pass.
type Part = { geometry: T.BufferGeometry; center: T.Vector3; radii: T.Vector3; shade: boolean }
type Paint = (point: T.Vector3, tint: T.Color) => void
const tau = Math.PI * 2
const smooth = T.MathUtils.smoothstep

function velvet(fibers: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: { fibers: { value: fibers } },
    vertexColors: true,
    vertexShader: `
      varying vec3 tint, N, P, V;
      void main(){
        tint=color;
        P=position;
        N=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D fibers;
      varying vec3 tint, N, P, V;
      void main(){
        vec3 n=normalize(N), v=normalize(V);
        // Two crossing grains break up specular highlights on the brushed surface.
        vec2 uv=vec2(P.x+.47*P.z,P.y-.67*P.z);
        float grain=texture2D(fibers,uv*.86).r-.5;
        float fleck=texture2D(fibers,vec2(P.y+.54*P.x,P.z-.32*P.y)*.28).r-.5;
        float lit=dot(n,normalize(vec3(-.48,.78,.61)));
        float wrap=smoothstep(-.85,.93,lit+grain*.11);
        float rim=pow(1.-max(0.,dot(n,v)),2.65);
        vec3 diffuse=mix(vec3(.59,.42,.37),vec3(1.16,1.1,1.04),wrap);
        float back=max(0.,dot(n,normalize(vec3(.76,.65,-.13))));
        diffuse+=vec3(.46,.39,.22)*pow(back,3.);
        vec3 fabric=tint*diffuse*(1.+grain*.103+fleck*.062);
        fabric+=rim*vec3(.23,.154,.105)*(.36+.64*wrap);
        vec3 c=linearToOutputTexel(vec4(fabric,1.)).rgb;
        gl_FragColor=vec4(c,1.);
      }`
  })
}

function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

function workshop(material: T.ShaderMaterial) {
  const parts: Part[] = []
  function piece(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint?: Paint,
    segments = 18,
    shade = true
  ) {
    const geo = new T.SphereGeometry(1, segments, Math.ceil(segments * 0.72))
    const pos = geo.getAttribute('position')
    const normal = new T.Vector3()
    const base = new T.Color(color),
      tint = new T.Color()
    const attribute = new T.BufferAttribute(new Float32Array(3 * pos.count), 3)
    for (let i = 0; i < pos.count; i++) {
      normal.fromBufferAttribute(pos, i)
      tint.copy(base)
      paint?.(normal, tint)
      pos.setXYZ(i, normal.x * w + x, normal.y * h + y, normal.z * d + z)
      attribute.setXYZ(i, tint.r, tint.g, tint.b)
    }
    geo.setAttribute('color', attribute)
    if (paint) geo.computeVertexNormals()
    else geo.getAttribute('normal').applyNormalMatrix(new T.Matrix3().set(1 / w, 0, 0, 0, 1 / h, 0, 0, 0, 1 / d))
    parts.push({ geometry: geo, center: new T.Vector3(x, y, z), radii: new T.Vector3(w, h, d), shade })
  }
  function bake(parent: T.Group) {
    const pt = new T.Vector3(),
      dir = new T.Vector3()
    for (const part of parts) {
      const position = part.geometry.getAttribute('position')
      const rgb = part.geometry.getAttribute('color')
      const neighbors = parts.filter(
        (other) =>
          other !== part &&
          other.shade &&
          Math.abs(other.center.x - part.center.x) < other.radii.x + part.radii.x + 0.42 &&
          Math.abs(other.center.y - part.center.y) < other.radii.y + part.radii.y + 0.42 &&
          Math.abs(other.center.z - part.center.z) < other.radii.z + part.radii.z + 0.42
      )
      for (let i = 0; i < position.count; i++) {
        pt.fromBufferAttribute(position, i)
        let ambient = 1
        for (const other of neighbors) {
          const r = other.radii
          dir.subVectors(pt, other.center).divide(r)
          const dist = dir.lengthSq()
          if (dist > 5) continue
          const gap = Math.max(0, Math.sqrt(dist) - 1) * Math.min(r.x, r.y, r.z)
          ambient *= 1 - 0.47 * Math.exp(-gap * 11)
        }
        const a = Math.max(0.31, ambient)
        rgb.setXYZ(i, rgb.getX(i) * (0.13 + 0.87 * a), rgb.getY(i) * a, rgb.getZ(i) * a ** 1.24)
      }
    }
    const merged = mergeGeometries(parts.map((part) => part.geometry))
    parts.forEach((part) => part.geometry.dispose())
    parts.length = 0
    const mesh = new T.Mesh(merged, material)
    parent.add(mesh)
    return mesh
  }
  return { piece, bake }
}

const cream = '#fff2dd'
const peach = new T.Color('#ffac83')
const blush = new T.Color('#f27a67')
const cocoa = '#643a29'
const softTuft: Paint = (pt, c) => {
  const { x, y, z } = pt
  pt.multiplyScalar(
    1 + 0.035 * Math.sin(4 * x + z) * Math.cos(4 * y - z) + 0.012 * Math.sin(y * 8 + z * 6) * Math.sin(x * 6 + z)
  )
  c.lerp(peach, 0.055 * (1 - y))
}
const toe: Paint = (p, c) => {
  const cleft = Math.exp(-p.x * p.x * 62) * Math.max(0, p.z - p.y * 0.55)
  p.z -= 0.11 * cleft
  c.multiplyScalar(1 - 0.43 * cleft)
}

function faceDepth(x: number, y: number) {
  const v = (y + 0.075) / 0.96,
    u = x / (1.14 * (1 - 0.112 * v + 0.09 * v * v))
  return 0.305 + 0.992 * Math.sqrt(Math.max(0, 1 - u * u - v * v)) * (1 + 0.27 * (u * u + v * v))
}
const face: Paint = (p, c) => {
  const { x, y } = p
  p.x *= 1 - 0.112 * y + 0.09 * y * y
  p.z *= 1 + 0.27 * (x * x + y * y)
  const dist = (u: number, v: number, w: number, h: number) =>
    Math.exp(-(((Math.abs(x) - u) / w) ** 2 + ((y - v) / h) ** 2))
  c.lerp(blush, 0.66 * dist(0.63, -0.22, 0.226, 0.182))
  c.lerp(peach, 0.24 * dist(0.18, -0.35, 0.45, 0.34))
  c.multiplyScalar(1 - 0.24 * dist(0.413, 0.06, 0.168, 0.202) - 0.19 * dist(0, -0.116, 0.157, 0.092))
}

// Fold the front half of the ear back in on itself. The inner ear, rim and
// back are one surface, including when viewed from the side during a drag.
function earSurface(side: number): Paint {
  const coral = new T.Color('#ed9276')
  return (p, c) => {
    const u = p.x * side,
      z = p.z
    p.y = p.y * (1 + 0.32 * u) + 0.25 * u * u - 0.16 * u
    p.z = z > 0 ? z - 1.27 * z ** 4 : z * 0.74
    p.z += 0.28 * u * u
    c.lerp(coral, smooth(z, 0.54, 0.79)).multiplyScalar(1 - 0.38 * smooth(z, 0.76, 1))
  }
}

export function plushLamb(
  parent: T.Group,
  fibers: T.Texture,
  star: (p: T.Object3D, x: number, y: number, z: number, size: number) => T.Mesh,
  dress?: (head: T.Group, body: T.Group) => void
) {
  const material = velvet(fibers)
  const { piece, bake } = workshop(material)
  const base = joint(parent, 0, -1.255, 0)
  const head = joint(base, 0, 2.38, 0.025)
  // A continuous peach mask is tucked into a hood of irregular curls.
  piece('#ffce9e', 0, -0.075, 0.305, 1.14, 0.96, 0.992, face, 68)
  piece(cream, 0, 0.084, -0.245, 1.308, 1.208, 1.039, softTuft, 32)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const r = 0.38 + 0.036 * Math.cos(i * 2.26)
    piece(cream, 1.05 * Math.sin(a), 0.215 + 0.992 * Math.cos(a), -0.235, r, r * 1.05, r * 1.34, softTuft)
  }
  for (const side of [-1, 1]) {
    piece(cream, 1.085 * side, -0.243, 0.312, 0.338, 0.389, 0.366, softTuft)
    piece(cream, 0.982 * side, -0.554, 0.273, 0.313, 0.321, 0.352, softTuft)
    piece(cream, 1.093 * side, 0.104, 0.44, 0.29, 0.36, 0.331, softTuft)
    piece(cream, 0.975 * side, 0.53, 0.613, 0.355, 0.366, 0.383, softTuft)
    piece(cream, 0.74 * side, 0.886, 0.367, 0.48, 0.515, 0.528, softTuft)
    piece(cream, 0.534 * side, 0.762, 0.88, 0.422, 0.404, 0.397, softTuft, 24)
  }
  piece(cream, 0.032, 1.189, 0.306, 0.541, 0.507, 0.545, softTuft, 24)
  piece(cream, 0.136, 0.995, 0.731, 0.449, 0.442, 0.486, softTuft, 22)
  piece(cream, -0.11, 0.696, 1.013, 0.458, 0.402, 0.383, softTuft, 26)
  bake(head)

  const ears = [-1, 1].map((side) => {
    const pivot = joint(head, side * 1.084, 0.226, 0.144)
    piece(cream, side * 0.508, 0, 0, 0.702, 0.399, 0.406, earSurface(side), 44)
    bake(pivot)
    return pivot
  })
  // Two little glints on each glass eye stay bright as the pupils look around.
  const dark = new T.MeshStandardMaterial({ color: '#382017', roughness: 0.54 })
  const shine = new T.MeshBasicMaterial({ color: '#fffbee' })
  const brown = new T.MeshStandardMaterial({ color: '#4e2b1c', roughness: 0.33 })
  const ivory = new T.MeshStandardMaterial({ color: '#fff7e8' })
  const sphere = new T.SphereGeometry(1, 24, 18)
  const bead = (parent: T.Object3D, mat: T.Material, x: number, y: number, z: number, w: number, h = w, d = w) => {
    const m = new T.Mesh(sphere, mat)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  function stitch(parent: T.Group, points: number[][], radius: number, mat: T.Material) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, faceDepth(x, y) + 0.014)))
    const seam = new T.Mesh(new T.TubeGeometry(curve, 22, radius, 8), mat)
    parent.add(seam)
    for (const v of [curve.points[0], curve.points[curve.points.length - 1]]) bead(parent, mat, v.x, v.y, v.z, radius)
  }
  const eyes = [-1, 1].map((side) => {
    const x = side * 0.486,
      y = -0.053
    const socket = joint(head, x, y, faceDepth(x, y) - 0.012)
    socket.rotation.y = side * 0.265
    const lid = joint(socket)
    bead(lid, ivory, 0, 0, 0, 0.206, 0.233, 0.101)
    const pupil = joint(lid, -side * 0.018, 0, 0.013)
    bead(pupil, brown, 0, 0.005, 0, 0.184, 0.222, 0.117)
    bead(pupil, dark, 0, 0.04, 0.039, 0.166, 0.179, 0.1)
    bead(pupil, shine, -0.056, 0.107, 0.14, 0.047, 0.053, 0.024)
    bead(pupil, shine, 0.069, -0.065, 0.116, 0.019)
    const closed = joint(head)
    stitch(
      closed,
      [-1, -0.78, -0.36, 0, 0.36, 0.78, 1].map((u) => [x + u * 0.176, y - 0.029 + 0.105 * u * u]),
      0.035,
      dark
    )
    const happy = joint(head)
    stitch(
      happy,
      [-1, -0.7, 0, 0.7, 1].map((u) => [x + u * 0.164, y + 0.097 - 0.121 * u * u]),
      0.035,
      dark
    )
    return { lid, pupil, closed, happy }
  })
  piece(
    '#5a3023',
    0,
    -0.177,
    1.298,
    0.145,
    0.091,
    0.092,
    (p, c) => {
      p.x *= 1 + 0.29 * p.y
      c.multiplyScalar(1 + 0.32 * p.y)
    },
    28
  )
  bake(head)
  const mouth = joint(head)
  const thread = new T.MeshStandardMaterial({ color: '#914c33' })
  stitch(
    mouth,
    [
      [0, -0.209],
      [0, -0.33]
    ],
    0.013,
    thread
  )
  for (const side of [-1, 1])
    stitch(
      mouth,
      [
        [0, -0.33],
        [0.059 * side, -0.383],
        [0.145 * side, -0.39],
        [0.213 * side, -0.326]
      ],
      0.018,
      thread
    )
  const frown = joint(head)
  stitch(
    frown,
    [
      [-0.134, -0.413],
      [0, -0.35],
      [0.134, -0.413]
    ],
    0.021,
    thread
  )
  const laugh = joint(head, 0, -0.392, faceDepth(0, -0.392))
  bead(laugh, new T.MeshStandardMaterial({ color: '#7c2919' }), 0, 0, 0, 0.211, 0.161, 0.035)
  bead(laugh, new T.MeshStandardMaterial({ color: '#fa9079' }), 0, -0.079, 0.019, 0.13, 0.073, 0.028)
  const tear = joint(head, 0.578, -0.259, faceDepth(0.578, -0.259))
  bead(tear, new T.MeshStandardMaterial({ color: '#85cddc', roughness: 0.22 }), 0, 0, 0, 0.068, 0.111, 0.063)
  bead(tear, shine, -0.015, 0.035, 0.058, 0.016)
  if (dress) dress(head, base)
  else {
    const blossom = joint(head, 0.949, 0.761, 1.125)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      piece('#fffdf2', Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.028, 0.102, 0.095, 0.057, softTuft, 12)
    }
    piece('#ffb632', 0, 0, 0.082, 0.124, 0.124, 0.076, undefined, 16)
    piece('#739668', 0.214, 0.159, -0.052, 0.167, 0.079, 0.046, softTuft, 12)
    piece('#538273', 0.254, 0.036, -0.047, 0.16, 0.071, 0.042, softTuft, 12)
    bake(blossom)
    blossom.rotation.set(-0.252, 0.405, 0.24)
  }

  // Compact seated silhouette. Tufts carry on around the back of the toy.
  piece(cream, 0, 0.814, -0.115, 0.947, 0.934, 0.785, softTuft, 24)
  for (let i = 0; i < 11; i++) {
    const a = (i * tau) / 11
    piece(
      cream,
      Math.sin(a) * 0.77,
      0.671 + 0.05 * Math.sin(a * 2),
      Math.cos(a) * 0.606 - 0.083,
      0.33,
      0.37,
      0.338,
      softTuft,
      16
    )
    piece(cream, Math.sin(a) * 0.72, 1.114, Math.cos(a) * 0.594 - 0.092, 0.32, 0.33, 0.326, softTuft, 16)
  }
  piece(cream, 0, 0.466, -0.945, 0.354, 0.341, 0.362, softTuft)
  for (const side of [-1, 1]) {
    piece(cream, side * 0.707, 0.394, 0.356, 0.515, 0.413, 0.538, softTuft)
    piece(cream, side * 0.558, 0.354, 0.687, 0.431, 0.365, 0.415, softTuft)
    piece(cocoa, side * 0.47, 0.277, 1.04, 0.339, 0.286, 0.329, toe, 26)
    piece(cream, side * 0.821, 1.089, 0.466, 0.322, 0.36, 0.351, softTuft)
    piece(cream, side * 0.697, 1.012, 0.736, 0.312, 0.318, 0.332, softTuft)
    piece(cocoa, side * 0.501, 0.999, 0.986, 0.236, 0.238, 0.212, toe, 22)
  }
  const body = bake(base)
  const local = body.geometry.getAttribute('position')
  const colors = body.geometry.getAttribute('color')
  for (let i = 0; i < local.count; i++) {
    const y = local.getY(i)
    const light = (1 - 0.58 * smooth(y, 1.04, 1.49)) * (0.57 + 0.43 * smooth(y, 0, 0.26))
    colors.setXYZ(i, colors.getX(i) * light, colors.getY(i) * light, colors.getZ(i) * light)
  }
  const charm = star(base, 0, 0.922, 1.17, 0.565)

  let tilt = 0,
    drop = 0,
    nod = 0
  return (t: number, mood: number, blend: number, lookX: number, lookY: number, bob: number) => {
    tilt += ([0.14, -0.082, 0, -0.172, 0.13][mood] - tilt) * blend
    drop += ([0.37, -0.22, -0.114, -0.598, -0.508][mood] - drop) * blend
    nod += ([-0.05, 0, 0, 0.145, 0.108][mood] - nod) * blend
    head.rotation.set(
      -0.195 + 0.033 * Math.sin(t * 1.47) + nod + lookY * 0.104 - bob * 0.102,
      0.06 + lookX * 0.205 + 0.033 * Math.sin(t * 0.82),
      tilt + 0.028 * Math.sin(t * 1.24)
    )
    head.position.y = 2.38 + 0.023 * Math.sin(t * 1.78) + bob * 0.075
    const blink = Math.pow(Math.max(0, Math.cos(t * 1.48 + 1)), 88)
    const rest = mood === 1 ? smooth(Math.cos(t * 0.81 + 2.24), 0.73, 0.92) : 0
    const shut = Math.max(blink, rest)
    eyes.forEach(({ lid, pupil, closed, happy }, i) => {
      const side = i * 2 - 1
      happy.visible = mood === 0
      closed.visible = mood !== 0 && shut > 0.7
      lid.visible = !happy.visible && !closed.visible
      lid.scale.y = (1 - 0.83 * shut) * (mood === 3 ? 0.58 : 1)
      lid.rotation.z = side * (mood === 4 ? 0.185 : 0)
      pupil.position.x = -side * 0.018 + lookX * 0.058
      pupil.position.y = -lookY * 0.055
      ears[i].rotation.z = side * (drop + 0.041 * Math.sin(t * 2 + i) + 0.194 * bob)
      ears[i].rotation.y = side * (0.034 + 0.061 * Math.sin(t * 1.7 + i))
    })
    laugh.visible = mood === 0
    mouth.visible = mood === 1 || mood === 2
    frown.visible = mood >= 3
    tear.visible = mood === 4
    charm.rotation.y = 0.14 * Math.sin(t * 1.43)
    charm.rotation.z = -0.131 + 0.043 * Math.sin(t)
  }
}
