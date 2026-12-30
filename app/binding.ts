import * as T from 'three'

// A linen top board with a stamped frame and two pressed sprays of leaves.
export function gilding(lid: T.Group, grain: T.DataTexture) {
  const panel = document.createElement('canvas')
  panel.width = 1024
  panel.height = 768
  const c = panel.getContext('2d')!
  c.strokeStyle = '#ebc788'
  c.lineWidth = 4
  c.beginPath()
  c.roundRect(32, 32, 960, 704, 48)
  c.stroke()
  c.lineWidth = 1.8
  c.beginPath()
  c.roundRect(43, 43, 938, 682, 42)
  c.stroke()
  c.save()
  c.translate(512, 384)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.scale(i % 2 ? 1 : -1, i < 2 ? 1 : -1)
    c.translate(433, 304)
    c.fillStyle = '#efcf94'
    for (let arm = 0; arm < 2; arm++) {
      c.beginPath()
      c.moveTo(-6, -6)
      c.quadraticCurveTo(-12, -83, 4, -186)
      c.stroke()
      for (let j = 1; j <= 9; j++) {
        const y = -j * 17 - 10
        c.save()
        c.translate(-7 + (j / 9) ** 2 * 8, y)
        c.rotate(j % 2 ? -0.84 : 0.48)
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(-8, -9, -7, -22, 0, -33)
        c.bezierCurveTo(7, -22, 8, -7, 0, 0)
        c.fill()
        c.restore()
      }
      c.transform(0, 1, 1, 0, 0, 0)
    }
    c.translate(-42, -42)
    for (let j = 0; j < 8; j++) {
      c.beginPath()
      c.ellipse(0, 16, 4, 10, 0, 0, Math.PI * 2)
      c.fill()
      c.rotate(Math.PI / 4)
    }
    c.restore()
  }
  c.restore()
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const foil = new T.Mesh(
    new T.PlaneGeometry(4.73, 3.46),
    new T.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.64,
      depthWrite: false,
      bumpMap: grain,
      bumpScale: 0.009
    })
  )
  foil.rotation.x = -Math.PI / 2
  foil.position.set(2.33, 0.099, 0)
  lid.add(foil)
  return map
}

// An asymmetric contact shadow anchors the haunches and the two front hooves.
// It moves with the cover and fades as the character lifts off.
export function seatShadow() {
  const panel = document.createElement('canvas')
  panel.width = 512
  panel.height = 384
  const c = panel.getContext('2d')!
  function shade(x: number, y: number, rx: number, ry: number, opacity: number) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(255,255,255,' + opacity + ')')
    g.addColorStop(0.49, 'rgba(255,255,255,' + opacity * 0.69 + ')')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  shade(265, 175, 230, 168, 0.69)
  shade(256, 191, 164, 147, 0.9)
  for (const side of [-1, 1]) {
    shade(256 + side * 80, 240, 88, 95, 0.84)
    shade(273 + side * 62, 302 - side * 10, 67, 52, 0.95)
  }
  return new T.CanvasTexture(panel)
}

// A cloth ribbon bends over the fore-edge instead of emerging as a flat strip.
export function ribbon(book: T.Group, x: number) {
  const points = [],
    indices = [],
    colors = []
  const tone = new T.Color('#d76442')
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.06, 1.52),
    new T.Vector3(0, 0.06, 1.73),
    new T.Vector3(0.01, -0.046, 1.92),
    new T.Vector3(0.035, -0.35, 2.02),
    new T.Vector3(0.115, -0.61, 2.134)
  ])
  for (let row = 0; row <= 24; row++) {
    for (let i = 0; i <= 6; i++) {
      const u = i / 3 - 1,
        v = row / 24
      const p = path.getPoint(v - 0.129 * (1 - Math.abs(u)) * Math.pow(v, 6))
      points.push(p.x + x + u * 0.18, p.y + 0.014 * Math.cos(u * 4), p.z + 0.036 * Math.cos(u * 4) + 0.045 * v * u)
      colors.push(
        ...tone
          .clone()
          .multiplyScalar(0.84 + 0.24 * Math.cos(u * 5))
          .toArray()
      )
      if (row && i) {
        const a = row * 7 + i
        indices.push(a - 8, a - 1, a, a - 8, a, a - 7)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  book.add(
    new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.84 }))
  )
}
