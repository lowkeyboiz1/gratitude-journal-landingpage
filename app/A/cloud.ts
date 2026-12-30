import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'

// Blend ellipsoids into one continuous cloud once at mount. Only the compact
// surface is retained, so the render loop never has to visit the density grid.
export function cushion() {
  const material = new T.ShaderMaterial({
    uniforms: { sunrise: { value: 0 } },
    vertexShader: `
      varying vec3 N,P,V;
      void main(){
        N=normalMatrix*normal;P=position;
        vec4 p=modelViewMatrix*vec4(position,1.);
        V=-p.xyz;gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec3 N,P,V;
      uniform float sunrise;
      void main(){
        vec3 n=normalize(N);
        float edge=pow(1.-max(0.,dot(normalize(V),n)),2.3);
        float a=.61*dot(n,normalize(vec3(-.32,.83,.47)))+.38+P.y*.3;
        vec3 base=mix(vec3(.192,.196,.436),vec3(.369,.247,.499),sunrise);
        vec3 sky=mix(vec3(.611,.666,.934),vec3(.892,.676,.794),sunrise);
        vec3 color=mix(base,sky,smoothstep(-.28,.842,a));
        color=mix(color,vec3(1.,.878,.754),smoothstep(.58,1.09,a)*.88);
        color+=edge*vec3(.188,.152,.095);
        vec3 seat=P-vec3(0.,.655,.423);
        color*=1.-.42*exp(-dot(seat*vec3(.92,2.76,1.6),seat*vec3(.92,2.76,1.6)));
        gl_FragColor=vec4(color,1.);
      }
    `
  })
  const n = 50
  const grid = new MarchingCubes(n, material, false, false, 34000)
  grid.isolation = 0
  grid.field.fill(-10)
  const sx = 3.47,
    sy = 1.46,
    sz = 2.02
  function puff(x: number, y: number, z: number, w: number, h: number, d: number) {
    const lo = (v: number, r: number, s: number) => Math.max(0, Math.floor(n * 0.5 * (1 + (v - r * 1.4) / s)))
    const hi = (v: number, r: number, s: number) => Math.min(n, Math.ceil(n * 0.5 * (1 + (v + r * 1.4) / s)))
    const xEnd = hi(x, w, sx),
      yEnd = hi(y, h, sy),
      zEnd = hi(z, d, sz)
    for (let k = lo(z, d, sz); k < zEnd; k++)
      for (let j = lo(y, h, sy); j < yEnd; j++)
        for (let i = lo(x, w, sx); i < xEnd; i++) {
          const idx = (k * n + j) * n + i
          const a = grid.field[idx]
          const b =
            1 -
            ((((2 * i) / n - 1) * sx - x) / w) ** 2 -
            ((((2 * j) / n - 1) * sy - y) / h) ** 2 -
            ((((2 * k) / n - 1) * sz - z) / d) ** 2
          const blend = Math.max(0, 0.37 - Math.abs(a - b))
          grid.field[idx] = Math.max(a, b) + (blend * blend) / (4 * 0.37)
        }
  }
  puff(0, 0.04, 0, 2.1, 0.62, 1.01)
  for (const sign of [-1, 1]) {
    puff(2.33 * sign, -0.04, 0.054, 0.516, 0.378, 0.594)
    puff(1.89 * sign, 0.078, -0.21, 0.54, 0.56, 0.62)
    puff(1.46 * sign, -0.03, 0.452, 0.632, 0.498, 0.65)
    puff(1.045 * sign, -0.129, 1.113, 0.43, 0.435, 0.447)
    puff(1.77 * sign, -0.117, 0.975, 0.49, 0.427, 0.446)
    puff(2.35 * sign, -0.179, 0.641, 0.396, 0.301, 0.351)
    puff(0.6 * sign, 0.025, 0.643, 0.698, 0.653, 0.686)
  }
  puff(-0.142, -0.121, 1.13, 0.682, 0.594, 0.603)
  puff(0.526, -0.182, 1.304, 0.409, 0.375, 0.357)
  grid.update()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(grid.positionArray.slice(0, grid.count * 3), 3))
  geo.setAttribute('normal', new T.BufferAttribute(grid.normalArray.slice(0, grid.count * 3), 3))
  geo.scale(sx, sy, sz)
  grid.geometry.dispose()
  return new T.Mesh(geo, material)
}
