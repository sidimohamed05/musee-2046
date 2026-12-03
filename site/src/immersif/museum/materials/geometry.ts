import * as THREE from 'three'

/** Multiply a geometry's UVs so a repeating texture keeps a constant world scale. */
export function scaleUV(geometry: THREE.BufferGeometry, su: number, sv: number) {
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute | undefined
  if (!uv) return geometry
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  }
  uv.needsUpdate = true
  return geometry
}

/**
 * Bakes architectural "wall-wash" lighting into vertex colours: grazing light
 * from a floor cove and a cornice up-light, the way museum walls are lit.
 * Cheaper than real lights and reads beautifully once tone-mapped.
 */
export function bakeWallWash(
  geometry: THREE.BufferGeometry,
  options: { height: number; base?: number; floor?: number; top?: number; yOffset?: number },
) {
  const { height, base = 0.3, floor = 0.62, top = 0.34, yOffset = 0 } = options
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + yOffset
    const f =
      base +
      floor * Math.exp(-Math.max(0, y) / 2.6) +
      top * Math.exp(-Math.max(0, height - y) / 2.2)
    // Warm the light slightly where it is brightest
    colors[i * 3] = f * 0.94
    colors[i * 3 + 1] = f * 0.99
    colors[i * 3 + 2] = f * 1.06
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geometry
}
