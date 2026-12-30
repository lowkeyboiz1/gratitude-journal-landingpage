import * as T from 'three'

const tau = Math.PI * 2
const ease = T.MathUtils.smoothstep

// The camera sees eight vertical units on each plane. Separate depths let the
// foreground grasses travel past the distant ridges as the camera climbs.
export function meadow(camera: T.PerspectiveCamera) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        phase: { value: 0 },
        dusk: { value: 0 },
        night: { value: 0 },
        aspect: { value: 1 },
        center: { value: 0.5 },
        warmth: { value: 0 }
      },
      vertexShader: `
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,.999,1.);}
    `,
      fragmentShader: `
      varying vec2 st;
      uniform float phase,dusk,night,aspect,center,warmth;
      void main(){
        vec2 pt=vec2((st.x-center)*aspect,st.y);
        vec3 top=mix(vec3(.57,.82,.88),vec3(.48,.75,.92),phase);
        top=mix(top,vec3(.81,.69,.87),dusk);
        top=mix(top,vec3(.036,.065,.17),night);
        vec3 horizon=mix(vec3(1.,.90,.73),vec3(.99,.95,.84),phase);
        horizon=mix(horizon,vec3(1.,.74,.60),dusk);
        horizon=mix(horizon,vec3(.31,.32,.57),night);
        float h=smoothstep(.21,1.08,st.y+pt.x*.16);
        vec3 base=mix(horizon,top,h);
        float d=length(pt-vec2(-.22+.44*phase,.74-.25*dusk));
        vec3 daylight=mix(vec3(1.,.94,.74),vec3(1.,.82,.59),warmth);
        base=mix(base,daylight,(1.-night)*.68*exp(-4.2*d));
        base+=vec3(.18,.14,.1)*(1.-night)*exp(-13.*d);
        base=mix(base,vec3(1.,.985,.85),(1.-night)*(1.-smoothstep(.065,.068,d)));
        float veil=1.-smoothstep(-.14,.075,st.y);
        base=mix(base,mix(vec3(1.,.96,.88),vec3(.07,.1,.21),night),veil);
        gl_FragColor=vec4(base,1.);
      }`
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  camera.add(sky)

  let state = 1783
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const clock = { value: 0 }
  const night = sky.material.uniforms.night
  const dusk = sky.material.uniforms.dusk
  const ridges = [
    ['#a1bebe', '#ffe6b3'],
    ['#83b9ab', '#e9e6ad'],
    ['#69a88c', '#d9e390'],
    ['#398c78', '#b3d36b'],
    ['#206355', '#88b854']
  ]
  const layers = ridges.map(([shade, lit], i) => {
    const positions: number[] = [],
      colors: number[] = [],
      wind: number[] = [],
      faces: number[] = []
    const dark = new T.Color(shade),
      light = new T.Color(lit)
    const vertex = (x: number, y: number, z: number, c: T.Color, w = 0) => {
      positions.push(x, y, z)
      colors.push(c.r, c.g, c.b)
      wind.push(w)
      return wind.length - 1
    }
    const peak = (x: number) =>
      -1.02 -
      i * 0.62 +
      Math.sin(x * 0.72 + i * 2.74) * 0.43 +
      Math.sin(x * 1.27 + i * 4) * 0.19 +
      Math.cos(x * 0.31 + i) * 0.31
    for (let j = 0; j <= 176; j++) {
      const x = j * 0.125 - 11,
        y = peak(x)
      const base = vertex(x, y, 0, light.clone().lerp(dark, 0.18 + 0.18 * Math.cos(x * 1.66)))
      vertex(x, y - 1.7, 0.02, dark)
      vertex(x, -10, 0.02, dark)
      if (j)
        faces.push(
          base - 3,
          base - 2,
          base,
          base,
          base - 2,
          base + 1,
          base - 2,
          base - 1,
          base + 1,
          base + 1,
          base - 1,
          base + 2
        )
    }
    // A single indexed mesh per ridge, including the tiny windblown flowers.
    const leaf = (x: number, y: number, z: number, a: number, w: number, h: number, color: T.Color, bend: number) => {
      const u = Math.cos(a),
        v = Math.sin(a)
      const k = vertex(x - u * w, y - v * w, z, color, bend)
      vertex(x - v * h, y + u * h, z, color.clone().multiplyScalar(1.13), bend + h)
      vertex(x + u * w, y + v * w, z, color, bend)
      vertex(x + v * h * 0.55, y - u * h * 0.55, z, color.clone().multiplyScalar(0.81), bend)
      faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    if (i === 1 || i === 2) {
      for (let j = 0; j < 32; j++) {
        const x = random() * 17 - 8.5,
          y = peak(x) - 0.027,
          h = 0.12 + random() ** 2 * 0.65
        const c = dark.clone().multiplyScalar(0.61 + random() * 0.28)
        const trunk = vertex(x - 0.012, y - 0.042, 0.04, c)
        vertex(x + 0.012, y - 0.042, 0.04, c)
        vertex(x, y + h * 0.55, 0.04, c)
        faces.push(trunk, trunk + 1, trunk + 2)
        for (let m = 0; m < 8; m++) {
          const a = m / 8,
            b = (m + 1) / 8
          const a1 = 0.135 * h * Math.sin(Math.PI * a) ** 0.56,
            b1 = 0.135 * h * Math.sin(Math.PI * b) ** 0.56
          const k = vertex(x - a1, y + a * h, 0.035, c)
          vertex(x + a1, y + a * h, 0.035, c.clone().lerp(light, 0.33))
          vertex(x - b1, y + b * h, 0.035, c)
          vertex(x + b1, y + b * h, 0.035, c.clone().lerp(light, 0.33))
          faces.push(k, k + 1, k + 2, k + 1, k + 2, k + 3)
        }
      }
    }
    if (i >= 2) {
      const white = new T.Color('#fff9dd'),
        gold = new T.Color('#ffaf35'),
        peach = new T.Color('#ff9c79')
      for (let j = 0; j < 460; j++) {
        const x = random() * 14 - 7,
          y = peak(x) - random() ** 2 * 1.38,
          z = 0.06 + (1 - random()) * 0.09
        const h = (0.034 + random() ** 3 * 0.17) * (i - 1) * 0.65
        const grass = dark.clone().lerp(light, random())
        leaf(x, y, z, random() - 0.5, h * 0.18, h, grass, 0)
        if (j % 3) continue
        const r = h * 0.34
        if (i === 4 && r > 0.041) {
          const dye = j % 5 ? white : peach
          for (let n = 0; n < 7; n++) {
            const a = (tau * n) / 7
            leaf(x - Math.sin(a) * r * 0.54, y + h + Math.cos(a) * r * 0.54, z + 0.09, a, r * 0.28, r * 0.65, dye, h)
          }
          leaf(x, y + h, z + 0.095, 0, r * 0.38, r * 0.44, gold, h)
        } else leaf(x, y + h, z + 0.09, 0, r, r, j % 2 ? white : gold, h)
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geom.setAttribute('wind', new T.Float32BufferAttribute(wind, 1))
    geom.setIndex(faces)
    const material = new T.ShaderMaterial({
      uniforms: { clock, night, dusk, depth: { value: i / 4 } },
      side: T.DoubleSide,
      vertexColors: true,
      vertexShader: `
        uniform float clock,night,dusk,depth;
        attribute float wind;
        varying vec3 tint;
        void main(){
          vec3 p=position;
          p.x+=wind*.17*sin(clock*1.45+position.x*2.4+position.y);
          vec3 c=mix(color,vec3(.99,.64,.49),dusk*(.56-.24*depth));
          vec3 blue=mix(vec3(.095,.109,.28),vec3(.007,.038,.087),depth);
          tint=mix(c,blue+color*vec3(.014,.028,.09),night);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `
        varying vec3 tint;
        void main(){
          gl_FragColor=vec4(tint,1.);
          #include <colorspace_fragment>
        }`
    })
    const ridge = new T.Mesh(geom, material)
    camera.add(ridge)
    return ridge
  })
  return (p: number, t: number, look: number, nightMix: number, center: number, aspect: number, mood: number) => {
    const u = sky.material.uniforms
    u.center.value = center
    u.aspect.value = aspect
    u.warmth.value = mood
    u.phase.value = ease(p, 0.04, 1.68) * (1 - ease(p, 3, 4))
    dusk.value = ease(p, 1.14, 2.26) * (1 - ease(p, 3.3, 4))
    night.value = nightMix
    clock.value = t
    const climb = ease(p, 0.03, 0.93) * (1 - ease(p, 1.63, 2.85))
    layers.forEach((layer, i) => {
      const scale = ((35 - i * 3) * Math.tan((35 * Math.PI) / 360)) / 4
      layer.scale.setScalar(scale)
      layer.position.set(
        scale * (look * 0.31 - p * 0.54) * (i + 1) * 0.33,
        scale * (-climb * (2.15 + i * 0.6) - nightMix * 0.42),
        -35 + i * 3
      )
    })
  }
}
