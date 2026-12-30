import * as T from 'three'
import { group, type models } from '../models'
import { stargazer } from './stargazer'
import { cushion } from './cloud'
import { batch } from '../batch'

type Kit = ReturnType<typeof models>
const tau = Math.PI * 2
const ease = T.MathUtils.smoothstep

// Rounded cross sections follow an asymmetric arc. The tapered tips and
// broad belly give the moon a seat for the lamb at its lowest point.
function crescent() {
  const pts = [],
    indices = [],
    uv = []
  const rings = 144,
    steps = 32
  for (let i = 0; i <= rings; i++) {
    const u = i / rings,
      a = 1.52 + 4.47 * u
    const r = 0.014 + 0.695 * Math.pow(Math.sin(Math.PI * u), 0.8)
    for (let j = 0; j <= steps; j++) {
      const b = (tau * j) / steps
      const d = 2.328 + r * (Math.cos(b) - 0.205)
      pts.push(d * Math.cos(a), d * Math.sin(a), r * Math.sin(b) * 1.09)
      uv.push(u, j / steps)
      const k = i * (steps + 1) + j
      if (i && j) indices.push(k - steps - 2, k - 1, k, k - steps - 2, k, k - steps - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const surface = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 n;varying vec2 st;
      void main(){n=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      varying vec3 n;varying vec2 st;
      void main(){
        vec3 normal=normalize(n);
        float light=clamp(dot(normal,normalize(vec3(.67,.91,.38)))*.55+.54,0.,1.);
        vec3 color=mix(vec3(.905,.445,.16),vec3(1.,.81,.39),light);
        color=mix(color,vec3(1.,.985,.807),smoothstep(.23,.95,light));
        float edge=pow(1.-abs(normal.z),3.);
        color+=vec3(.19,.118,.048)*edge;
        color+=vec3(.041,.082,.16)*pow(abs(st.x*2.-1.),3.);
        gl_FragColor=vec4(color,1.);
      }`
  })
  return new T.Mesh(geometry, surface)
}

export function moonGarden(stage: T.Group, kit: Kit, glow: T.Texture) {
  const { star, ball, daisy, cord, lamb } = kit
  const bed = group(stage, -0.22, 0.07, -0.45)
  const moon = crescent()
  moon.position.set(0.21, 0.23, -0.05)
  bed.add(moon)
  const glowMat = new T.SpriteMaterial({
    map: glow,
    color: 0xffaa48,
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const aura = new T.Sprite(glowMat)
  aura.position.set(-0.93, 0.15, -0.85)
  aura.scale.set(8.8, 8.8, 1)
  bed.add(aura)
  const animal = group(stage, 0.244, -0.377, 0.116)
  animal.scale.setScalar(0.84)
  const pose = lamb(animal, (head, body) => stargazer(head, body, kit))
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.9, 1.76),
    new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.68, color: 0x602e35 })
  )
  shadow.rotation.x = -Math.PI * 0.5
  shadow.position.set(0.24, -1.422, 0.104)
  stage.add(shadow)
  const charms = [
    [-2.425, 0.035, 0.92, 0.137],
    [-2.081, -0.89, 0.61, 0.091],
    [1.983, -0.74, 0.522, 0.141]
  ].map(([x, y, len, r]) => {
    const string = group(bed, x, y, 0.02)
    cord(
      string,
      '#eac077',
      [
        [0, 0, 0],
        [0, -len, 0]
      ],
      0.009
    )
    ball(string, '#ffd885', 0, -len + 0.124, 0, 0.045)
    star(string, 0, -len, 0, r)
    return string
  })
  const mounds = group(stage, -0.1, -2.115, 0.02)
  const mist = cushion()
  mounds.add(mist)
  const sprigs: T.Group[] = []
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const stem = group(mounds, side * (1.03 + j * 0.282), -0.018, 0.744 - 0.21 * (j % 2))
      const h = [0.855, 1.16, 1.05, 0.766][j]
      const x = side * 0.294
      cord(
        stem,
        '#abc2b2',
        [
          [0, 0, 0],
          [x * 0.26, h * 0.63, 0],
          [x, h, 0]
        ],
        0.012
      )
      for (let k = 0; k < 2; k++) {
        const sign = (k % 2 ? 1 : -1) * side
        const y = 0.483 + k * 0.175
        const leaf = ball(stem, k === 1 ? '#b4b887' : '#72988d', sign * 0.11 + x * y * y, h * y, 0, 0.065, 0.192, 0.044)
        leaf.rotation.z = -sign * 0.81
      }
      batch(stem)
      const bloom = daisy(stem, x, h, 0, 0.142 + 0.041 * (j % 3))
      bloom.rotation.set(-0.29, -side * 0.44, j * 0.56)
      sprigs.push(stem)
    }
  }
  return (t: number, dawn: number, x: number, y: number, pulse: number) => {
    mist.material.uniforms.sunrise.value = dawn
    pose(t, dawn > 0.45 ? 0 : 1, 0.23, x, y, pulse)
    animal.rotation.y = -0.139 + x * 0.15
    animal.position.y = -0.377 + 0.027 * Math.sin(t * 1.4) + 0.069 * pulse
    bed.position.y = 0.07 + 5.44 * dawn
    bed.visible = dawn < 0.99
    charms.forEach((s, i) => {
      s.rotation.z = Math.sin(t * 0.86 + i) * 0.076
    })
    sprigs.forEach((s, i) => {
      s.rotation.z = Math.sin(t * 1.36 + i) * 0.082
    })
  }
}

export function orbit(stage: T.Group, kit: Kit, glow: T.Texture) {
  const sparks: { pivot: T.Group; gem: T.Mesh }[] = []
  const positions = [
    [-3.1, 0.72, -0.08, 0.158],
    [0.125, 2.978, -0.36, 0.238],
    [1.96, 1.948, 0.01, 0.159],
    [2.52, 0.646, 0.15, 0.241],
    [2.97, -0.188, -0.68, 0.108],
    [-2.8, 1.84, -0.31, 0.093],
    [-0.91, 2.945, -0.28, 0.104]
  ]
  for (const [x, y, z, r] of positions) {
    const pivot = group(stage, x, y, z)
    const gem = kit.star(pivot, 0, 0, 0, r)
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: 0xffbb43,
        opacity: 0.48,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    )
    halo.scale.setScalar(r * 6)
    pivot.add(halo)
    sparks.push({ pivot, gem })
  }
  const arc = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 181 }, (_, i) => {
      const a = (tau * i) / 180
      return new T.Vector3(3.47 * Math.cos(a), 1.032 * Math.sin(a), 2.13 * Math.sin(a))
    })
  )
  const band = new T.Line(
    arc,
    new T.LineDashedMaterial({
      color: 0xffdb84,
      transparent: true,
      opacity: 0.47,
      dashSize: 0.048,
      gapSize: 0.084,
      depthWrite: false
    })
  )
  band.computeLineDistances()
  band.rotation.set(0.05, 0.36, 0.54)
  stage.add(band)
  return (p: number, t: number) => {
    sparks.forEach(({ pivot, gem }, i) => {
      const [x, y, z] = positions[i]
      const a = p * 1.74 + 0.078 * Math.sin(t * 0.59 + i)
      pivot.position.set(
        x * Math.cos(a) - y * Math.sin(a),
        y * Math.cos(a) + x * Math.sin(a),
        z + 0.43 * Math.sin(t * 0.71 + i)
      )
      gem.rotation.set(Math.cos(t * 0.62 + i) * 0.212, Math.sin(t * 0.869 + i) * 0.51, 0.32 * Math.sin(t * 0.51 + i))
    })
    const quiet = ease(p, 0.4, 0.932) * (1 - ease(p, 2.06, 2.57))
    sparks.forEach(({ pivot }, i) => {
      pivot.visible = i % 3 === 0 || quiet < 0.93
      pivot.scale.setScalar(1 - quiet * (i % 3 === 0 ? 0.26 : 1))
    })
    band.rotation.x = 0.07 + 0.14 * Math.cos(t * 0.43) + p * 0.87
    band.material.opacity = 0.17 + 0.23 * Math.sin(Math.min(1, p / 4) * Math.PI)
  }
}
