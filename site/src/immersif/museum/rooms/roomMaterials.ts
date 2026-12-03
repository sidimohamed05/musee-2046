import * as THREE from 'three'
import type { RoomId } from '../../../contenu/donnees/types'
import { ROOM_SPECS, type WallKind } from '../config/roomSpecs'
import { finish, makeCanvas, mulberry32, paintNoise } from '../materials/textures'
import type { NoiseJob } from '../materials/noise'

/**
 * Per-wing material palettes. Wall surfaces are procedural textures with an
 * emissive "light-emitting material" channel, each with a pattern that
 * belongs to the wing's subject: cellular light for medicine, circuitry for
 * AI, living moss for the biosphere, star-flecked graphite for space, warm
 * composite for the agora, gold seams for energy.
 */

function wallTextures(kind: WallKind, accent: string) {
  const size = 512
  const base = makeCanvas(size)
  const glow = makeCanvas(size)
  const g = glow.ctx
  g.fillStyle = '#000'
  g.fillRect(0, 0, size, size)
  const rand = mulberry32(kind.length * 97)
  const ac = new THREE.Color(accent)
  const rgb = `${Math.round(ac.r * 255)},${Math.round(ac.g * 255)},${Math.round(ac.b * 255)}`

  switch (kind) {
    case 'luminous': {
      // Translucent white polymer with a faint cellular light pattern
      paintNoise(base.ctx, size, [236, 242, 244], 18, 401, 5, 3)
      for (let i = 0; i < 70; i++) {
        const x = rand() * size
        const y = rand() * size
        const r = 18 + rand() * 46
        g.strokeStyle = `rgba(255,255,255,${0.25 + rand() * 0.35})`
        g.lineWidth = 1.5
        g.beginPath()
        g.arc(x, y, r, 0, Math.PI * 2)
        g.stroke()
      }
      break
    }
    case 'circuit': {
      paintNoise(base.ctx, size, [16, 22, 36], 16, 402, 4, 4)
      g.strokeStyle = `rgba(${rgb},0.9)`
      g.lineWidth = 2
      for (let i = 0; i < 46; i++) {
        let x = Math.round((rand() * size) / 16) * 16
        let y = Math.round((rand() * size) / 16) * 16
        g.beginPath()
        g.moveTo(x, y)
        for (let k = 0; k < 6; k++) {
          if (rand() > 0.5) x += (rand() > 0.5 ? 1 : -1) * 32
          else y += (rand() > 0.5 ? 1 : -1) * 32
          g.lineTo(x, y)
        }
        g.stroke()
        g.fillStyle = `rgba(${rgb},1)`
        g.fillRect(x - 3, y - 3, 6, 6)
      }
      break
    }
    case 'living': {
      // Living wall: dense green growth with light filtering through
      paintNoise(base.ctx, size, [52, 92, 58], 70, 403, 6, 6)
      for (let i = 0; i < 2400; i++) {
        base.ctx.fillStyle = `rgba(${60 + rand() * 80},${110 + rand() * 90},${50 + rand() * 50},${0.4 + rand() * 0.4})`
        base.ctx.beginPath()
        base.ctx.ellipse(rand() * size, rand() * size, 2 + rand() * 6, 1 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2)
        base.ctx.fill()
      }
      for (let i = 0; i < 120; i++) {
        g.fillStyle = `rgba(${rgb},${0.2 + rand() * 0.5})`
        g.beginPath()
        g.arc(rand() * size, rand() * size, 1 + rand() * 2, 0, Math.PI * 2)
        g.fill()
      }
      break
    }
    case 'graphite': {
      paintNoise(base.ctx, size, [14, 15, 24], 12, 404, 4, 4)
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.7})`
        g.fillRect(rand() * size, rand() * size, 1.5, 1.5)
      }
      g.fillStyle = `rgba(${rgb},0.8)`
      g.fillRect(0, size - 3, size, 2)
      break
    }
    case 'warm': {
      // Warm composite with fine horizontal grain and light-emitting reveals
      paintNoise(base.ctx, size, [128, 96, 70], 30, 405, 5, 2)
      for (let i = 0; i < 160; i++) {
        base.ctx.fillStyle = `rgba(${90 + rand() * 40},${62 + rand() * 30},${40 + rand() * 20},${0.1 + rand() * 0.15})`
        base.ctx.fillRect(0, rand() * size, size, 1 + rand() * 2)
      }
      for (let y = 0; y < size; y += size / 4) {
        g.fillStyle = `rgba(${rgb},0.7)`
        g.fillRect(0, y, size, 2)
      }
      break
    }
    case 'gold': {
      paintNoise(base.ctx, size, [30, 28, 22], 14, 406, 4, 4)
      const step = size / 4
      for (let x = 0; x <= size; x += step) {
        g.fillStyle = `rgba(${rgb},0.9)`
        g.fillRect(x - 1, 0, 2, size)
      }
      for (let y = 0; y <= size; y += step * 2) {
        g.fillStyle = `rgba(${rgb},0.5)`
        g.fillRect(0, y - 1, size, 2)
      }
      break
    }
  }
  return { map: finish(base.canvas, true, [1, 1]), emissive: finish(glow.canvas, false, [1, 1]) }
}

export interface RoomMaterials {
  floor: THREE.MeshStandardMaterial
  floorLine: THREE.MeshBasicMaterial
  wall: THREE.MeshStandardMaterial
  trim: THREE.MeshStandardMaterial
  shell: THREE.MeshStandardMaterial
  naveWall: THREE.MeshStandardMaterial
  naveCeiling: THREE.MeshStandardMaterial
  accentLight: THREE.MeshBasicMaterial
  /** History alcoves: solid, warm, archival. */
  historyWall: THREE.MeshStandardMaterial
  historyLight: THREE.MeshBasicMaterial
  /** Future alcoves: smart glass and cool light. */
  futureWall: THREE.MeshStandardMaterial
  futureLight: THREE.MeshBasicMaterial
  pedestalHistory: THREE.MeshStandardMaterial
  pedestalFuture: THREE.MeshStandardMaterial
  objectSolid: THREE.MeshStandardMaterial
  objectSolidAccent: THREE.MeshStandardMaterial
}

const cache = new Map<RoomId, RoomMaterials>()

export function getRoomMaterials(roomId: RoomId): RoomMaterials {
  const hit = cache.get(roomId)
  if (hit) return hit
  const spec = ROOM_SPECS[roomId]
  const wallTex = wallTextures(spec.wall, spec.accent)
  const lightWall = spec.wall === 'luminous'
  const m: RoomMaterials = {
    floor: new THREE.MeshStandardMaterial({
      color: spec.floor.color,
      roughness: spec.floor.roughness,
      metalness: spec.floor.metalness,
    }),
    floorLine: new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.floor.line).multiplyScalar(1.4) }),
    wall: new THREE.MeshStandardMaterial({
      map: wallTex.map,
      emissiveMap: wallTex.emissive,
      emissive: new THREE.Color(lightWall ? '#ffffff' : spec.accent),
      emissiveIntensity: lightWall ? 0.55 : 0.9,
      roughness: lightWall ? 0.5 : 0.55,
      metalness: lightWall ? 0.05 : 0.3,
      side: THREE.DoubleSide,
    }),
    trim: new THREE.MeshStandardMaterial({ color: '#9aa3ae', metalness: 0.95, roughness: 0.3 }),
    shell: new THREE.MeshStandardMaterial({ color: '#07090d', roughness: 0.9, side: THREE.BackSide }),
    naveWall: new THREE.MeshStandardMaterial({
      color: '#1a1f27',
      emissive: new THREE.Color(spec.accent),
      emissiveIntensity: 0.06,
      roughness: 0.5,
      metalness: 0.5,
      side: THREE.DoubleSide,
    }),
    naveCeiling: new THREE.MeshStandardMaterial({ color: '#0f1319', roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }),
    accentLight: new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.accent).multiplyScalar(1.6) }),
    historyWall: new THREE.MeshStandardMaterial({ color: '#d9d4cc', roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide }),
    historyLight: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1dc').multiplyScalar(1.6) }),
    futureWall: new THREE.MeshStandardMaterial({
      color: '#0e1622',
      emissive: new THREE.Color(spec.accent2),
      emissiveIntensity: 0.08,
      roughness: 0.08,
      metalness: 0.6,
      side: THREE.DoubleSide,
    }),
    futureLight: new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfefff').multiplyScalar(1.6) }),
    pedestalHistory: new THREE.MeshStandardMaterial({ color: '#2a2f37', metalness: 0.7, roughness: 0.35 }),
    pedestalFuture: new THREE.MeshStandardMaterial({
      color: '#9fdcff',
      emissive: '#3d7bff',
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.35,
      roughness: 0.05,
      metalness: 0.3,
      depthWrite: false,
    }),
    objectSolid: new THREE.MeshStandardMaterial({ color: '#d7dde5', metalness: 0.85, roughness: 0.3 }),
    objectSolidAccent: new THREE.MeshStandardMaterial({
      color: spec.accent,
      emissive: spec.accent,
      emissiveIntensity: 0.4,
      metalness: 0.3,
      roughness: 0.35,
    }),
  }
  cache.set(roomId, m)
  return m
}

/* ---------------------------- hologram shader ---------------------------- */

const holoVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying float vY;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewW = normalize(cameraPosition - w.xyz);
    vY = w.y;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const holoFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uStrength;
  varying vec3 vNormalW;
  varying vec3 vViewW;
  varying float vY;
  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewW))), 1.6);
    float scan = 0.75 + 0.25 * sin(vY * 120.0 - uTime * 6.0);
    float flicker = 0.92 + 0.08 * sin(uTime * 23.0);
    float a = (0.18 + fresnel * 0.9) * scan * flicker * uStrength;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`

/** Projection exhibits are shown as holograms: additive, fresnel-lit, scanned. */
export function createHologramMaterial(color: string) {
  return new THREE.ShaderMaterial({
    vertexShader: holoVertex,
    fragmentShader: holoFragment,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uStrength: { value: 1 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
}

/** Noise layers of the six wing wall finishes, prepared in advance by the warm-up. */
export function roomNoiseJobs(): NoiseJob[] {
  const s = 512
  return [
    { size: s, base: [236, 242, 244], amplitude: 18, seed: 401, octaves: 5, startCell: 3 },
    { size: s, base: [16, 22, 36], amplitude: 16, seed: 402, octaves: 4, startCell: 4 },
    { size: s, base: [52, 92, 58], amplitude: 70, seed: 403, octaves: 6, startCell: 6 },
    { size: s, base: [14, 15, 24], amplitude: 12, seed: 404, octaves: 4, startCell: 4 },
    { size: s, base: [128, 96, 70], amplitude: 30, seed: 405, octaves: 5, startCell: 2 },
    { size: s, base: [30, 28, 22], amplitude: 14, seed: 406, octaves: 4, startCell: 4 },
  ]
}
