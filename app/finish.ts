import * as T from 'three'

export function grain() {
  const values = new Uint8Array(128 * 128)
  for (let i = 0; i < values.length; i++) values[i] = Math.random() * 255
  const map = new T.DataTexture(values, 128, 128, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.repeat.set(3, 2)
  map.needsUpdate = true
  return map
}

export function softLight() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const ctx = tile.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(0.24, '#ffffff87')
  grad.addColorStop(0.63, '#ffffff1b')
  grad.addColorStop(1, '#ffffff00')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(tile)
}
