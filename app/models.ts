import { gilding, ribbon } from './binding'
import { batch } from './batch'
import { grain } from './finish'
import { plushLamb } from './plush'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { goldMaterial, starGeometry } from './sky'

const tau = 2 * Math.PI
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function models() {
  const fibers = grain()
  const sphere = new T.SphereGeometry(1, 24, 16)
  const small = new T.SphereGeometry(1, 14, 10)
  const tiny = new T.SphereGeometry(1, 10, 7)
  const starShape = starGeometry()
  const gold = goldMaterial()
  const palette = new Map<string, T.MeshStandardMaterial>()
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: string | T.Material,
    x: number,
    y: number,
    z: number
  ) {
    if (typeof color === 'string' && !palette.has(color)) {
      const matte = new T.MeshStandardMaterial({ color, roughness: color === '#482418' ? 0.24 : 0.72 })
      if (color === '#fff5df' || color === '#246257') {
        matte.bumpMap = fibers
        matte.bumpScale = color === '#fff5df' ? 0.008 : 0.018
      }
      palette.set(color, matte)
    }
    const m = new T.Mesh(geo, typeof color === 'string' ? palette.get(color)! : color)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  function ball(p: T.Object3D, c: string, x: number, y: number, z: number, a: number, b = a, d = a) {
    const m = mesh(p, Math.max(a, b, d) < 0.2 ? tiny : Math.max(a, b, d) < 0.48 ? small : sphere, c, x, y, z)
    m.scale.set(a, b, d)
    return m
  }
  function box(p: T.Object3D, c: string, x: number, y: number, z: number, a: number, b: number, d: number, r: number) {
    return mesh(p, new RoundedBoxGeometry(a, b, d, r < 0.02 ? 1 : 2, r), c, x, y, z)
  }
  function cord(p: T.Object3D, c: string, points: number[][], r: number) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    return mesh(p, new T.TubeGeometry(path, 32, r, 8, false), c, 0, 0, 0)
  }
  function star(p: T.Object3D, x: number, y: number, z: number, size: number) {
    const m = mesh(p, starShape, gold, x, y, z)
    m.scale.setScalar(size)
    return m
  }
  function daisy(p: T.Object3D, x: number, y: number, z: number, size: number) {
    const g = group(p, x, y, z)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      ball(g, '#fffceb', Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0, 0.48, 0.235, 0.18).rotation.z = a
    }
    ball(g, '#ffad23', 0, 0, 0.15, 0.4, 0.4, 0.24)
    batch(g)
    g.scale.setScalar(size)
    return g
  }
  function lamb(parent: T.Group, dress?: (head: T.Group, body: T.Group) => void) {
    return plushLamb(parent, fibers, star, dress)
  }
  function journal(parent: T.Object3D) {
    const book = group(parent, 0, -1.68, 0)
    const cover = '#246257'
    box(book, cover, 0, -0.32, 0, 4.87, 0.22, 3.52, 0.104)
    box(book, '#ffefd4', 0, 0, 0, 4.66, 0.52, 3.35, 0.11)
    for (let i = -4; i <= 4; i++) box(book, i % 2 ? '#f1d39d' : '#efc882', 0, i * 0.045, 0, 4.664, 0.007, 3.354, 0.003)
    box(book, cover, -2.32, 0, 0, 0.3, 0.78, 3.5, 0.14)
    const lid = group(book, -2.33, 0.338, 0)
    box(lid, cover, 2.33, 0, 0, 4.87, 0.193, 3.52, 0.094)
    box(lid, '#ffe6b9', 2.33, -0.106, 0, 4.56, 0.045, 3.2, 0.022)
    const emblem = star(lid, 2.33, -0.155, 0, 0.57)
    emblem.rotation.x = Math.PI / 2
    emblem.scale.z = 0.12
    for (const y of [-1.35, -1.19, 1.19, 1.35]) {
      box(book, '#dbb77a', -2.325, 0.007, y, 0.323, 0.797, 0.047, 0.021)
    }
    for (let i = 0; i < 7; i++) box(book, '#e1bc92', 0, 0.267, i * 0.34 - 1.06, 3.85, 0.009, 0.013, 0.003)
    batch(book)
    batch(lid)
    ribbon(book, -1.37)
    const stamp = gilding(lid, fibers)
    return { book, lid, stamp }
  }
  return { fibers, ball, box, star, daisy, lamb, journal, cord }
}
