import { useMemo } from 'react'
import * as THREE from 'three'

/**
 * Library of procedural 3D objects that represent each exhibit's subject:
 * a vaccine vial, a DNA helix, a neural network, a rover, a battery…
 * Built from primitives so the museum needs no external assets. Each model
 * fits within roughly 0.7 m and is centred on the origin.
 *
 * Material 0 is the main body, material 1 the accent (light, glass, detail).
 */

type V3 = [number, number, number]
interface Prim {
  t: 'box' | 'sphere' | 'cyl' | 'torus' | 'cone' | 'capsule' | 'ico' | 'oct'
  a: number[]
  p?: V3
  r?: V3
  m?: 0 | 1
}

const up = new THREE.Vector3(0, 1, 0)

/** A cylinder joining two points. */
function rod(p1: V3, p2: V3, radius = 0.012, m: 0 | 1 = 1): Prim {
  const a = new THREE.Vector3(...p1)
  const b = new THREE.Vector3(...p2)
  const dir = b.clone().sub(a)
  const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize())
  const e = new THREE.Euler().setFromQuaternion(q)
  const mid = a.add(b).multiplyScalar(0.5)
  return { t: 'cyl', a: [radius, radius, dir.length(), 6], p: [mid.x, mid.y, mid.z], r: [e.x, e.y, e.z], m }
}

const sphere = (r: number, p: V3 = [0, 0, 0], m: 0 | 1 = 0): Prim => ({ t: 'sphere', a: [r, 20, 14], p, m })
const box = (w: number, h: number, d: number, p: V3 = [0, 0, 0], r?: V3, m: 0 | 1 = 0): Prim => ({ t: 'box', a: [w, h, d], p, r, m })
const cyl = (rt: number, rb: number, h: number, p: V3 = [0, 0, 0], r?: V3, m: 0 | 1 = 0, seg = 24): Prim => ({ t: 'cyl', a: [rt, rb, h, seg], p, r, m })
const torus = (r: number, tube: number, p: V3 = [0, 0, 0], rot?: V3, m: 0 | 1 = 0, arc = Math.PI * 2): Prim => ({ t: 'torus', a: [r, tube, 12, 48, arc], p, r: rot, m })
const cone = (r: number, h: number, p: V3 = [0, 0, 0], rot?: V3, m: 0 | 1 = 0): Prim => ({ t: 'cone', a: [r, h, 16], p, r: rot, m })

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function fibonacciSphere(n: number, radius: number): V3[] {
  const pts: V3[] = []
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const th = i * 2.39996
    pts.push([Math.cos(th) * r * radius, y * radius, Math.sin(th) * r * radius])
  }
  return pts
}

/* ------------------------------ generators ------------------------------ */

function dna(): Prim[] {
  const prims: Prim[] = []
  for (let i = 0; i < 14; i++) {
    const y = -0.32 + i * 0.05
    const a = i * 0.55
    const p1: V3 = [Math.cos(a) * 0.14, y, Math.sin(a) * 0.14]
    const p2: V3 = [Math.cos(a + Math.PI) * 0.14, y, Math.sin(a + Math.PI) * 0.14]
    prims.push(sphere(0.028, p1), sphere(0.028, p2), rod(p1, p2, 0.008))
  }
  return prims
}

function network(n: number, radius: number, links: number, seed: number): Prim[] {
  const rand = seeded(seed)
  const pts = fibonacciSphere(n, radius)
  const prims: Prim[] = pts.map((p) => sphere(0.03, p))
  for (let i = 0; i < links; i++) {
    const a = pts[Math.floor(rand() * n)]
    const b = pts[Math.floor(rand() * n)]
    if (a !== b) prims.push(rod(a, b, 0.006))
  }
  prims.push(sphere(0.07, [0, 0, 0], 1))
  return prims
}

function neural(): Prim[] {
  const layers = [3, 5, 5, 2]
  const prims: Prim[] = []
  const nodes: V3[][] = layers.map((count, li) =>
    Array.from({ length: count }, (_, k) => [(-0.3 + li * 0.2), (k - (count - 1) / 2) * 0.12, 0] as V3),
  )
  nodes.forEach((layer) => layer.forEach((p) => prims.push(sphere(0.032, p))))
  for (let li = 0; li < nodes.length - 1; li++) {
    nodes[li].forEach((a) => nodes[li + 1].forEach((b) => prims.push(rod(a, b, 0.004))))
  }
  return prims
}

function cluster(n: number, spread: number, size: number, seed: number): Prim[] {
  const rand = seeded(seed)
  return Array.from({ length: n }, () =>
    sphere(size * (0.7 + rand() * 0.5), [(rand() - 0.5) * spread, (rand() - 0.5) * spread, (rand() - 0.5) * spread]),
  )
}

function spiky(body: number, spikes: number, len: number): Prim[] {
  const prims: Prim[] = [sphere(body)]
  fibonacciSphere(spikes, body).forEach((p) => {
    const dir = new THREE.Vector3(...p).normalize()
    const end = dir.clone().multiplyScalar(body + len)
    prims.push(rod(p, [end.x, end.y, end.z], 0.01, 0), sphere(0.022, [end.x, end.y, end.z], 1))
  })
  return prims
}

function grid(cols: number, rows: number, cell: number, gap: number): Prim[] {
  const prims: Prim[] = []
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      prims.push(box(cell, cell, 0.02, [(c - (cols - 1) / 2) * (cell + gap), (r - (rows - 1) / 2) * (cell + gap), 0], undefined, (c + r) % 3 === 0 ? 1 : 0))
    }
  }
  return prims
}

function towers(n: number, seed: number, green: boolean): Prim[] {
  const rand = seeded(seed)
  const prims: Prim[] = [cyl(0.34, 0.34, 0.03, [0, -0.3, 0])]
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 0.26
    const h = 0.1 + rand() * 0.38
    prims.push(box(0.06, h, 0.06, [Math.cos(a) * r, -0.29 + h / 2, Math.sin(a) * r]))
    if (green) prims.push(box(0.062, 0.015, 0.062, [Math.cos(a) * r, -0.29 + h, Math.sin(a) * r], undefined, 1))
  }
  return prims
}

/* ------------------------------ the library ----------------------------- */

const MODELS: Record<string, () => Prim[]> = {
  // Medicine
  vaccine: () => [cyl(0.07, 0.07, 0.26, [0, -0.05, 0]), cyl(0.075, 0.075, 0.06, [0, 0.11, 0], undefined, 1), cyl(0.05, 0.05, 0.03, [0, 0.155, 0]), cyl(0.065, 0.065, 0.1, [0, -0.12, 0], undefined, 1)],
  'stem-cells': () => [...cluster(9, 0.32, 0.08, 3), sphere(0.06, [0, 0, 0], 1)],
  virus: () => spiky(0.14, 26, 0.1),
  dna: dna,
  'dna-cell': () => [...dna().map((p) => ({ ...p, p: [(p.p?.[0] ?? 0) * 0.8, (p.p?.[1] ?? 0) * 0.8, (p.p?.[2] ?? 0) * 0.8] as V3 })), torus(0.3, 0.008, [0, 0, 0], [Math.PI / 2, 0, 0], 1)],
  capsule: () => [{ t: 'capsule', a: [0.08, 0.18, 8, 16], r: [0, 0, Math.PI / 3] }, { t: 'capsule', a: [0.081, 0.09, 8, 16], p: [0.04, -0.024, 0], r: [0, 0, Math.PI / 3], m: 1 }],
  antibody: () => {
    const s: V3 = [0, -0.25, 0]
    const m: V3 = [0, 0, 0]
    return [rod(s, m, 0.035, 0), rod(m, [-0.2, 0.22, 0], 0.035, 0), rod(m, [0.2, 0.22, 0], 0.035, 0), sphere(0.05, [-0.2, 0.22, 0], 1), sphere(0.05, [0.2, 0.22, 0], 1)]
  },
  't-cell': () => [...spiky(0.16, 14, 0.06), torus(0.25, 0.006, [0, 0, 0], [Math.PI / 2, 0, 0], 1)],
  mrna: () => Array.from({ length: 22 }, (_, i) => sphere(0.026, [(-0.3 + i * 0.028), Math.sin(i * 0.6) * 0.1, Math.cos(i * 0.6) * 0.05], i % 4 === 0 ? 1 : 0)),
  shield: () => [cyl(0.25, 0.25, 0.04, [0, 0, 0], [Math.PI / 2, 0, 0], 0, 6), cyl(0.18, 0.18, 0.05, [0, 0, 0.01], [Math.PI / 2, 0, 0], 1, 6), box(0.05, 0.2, 0.06, [0, 0, 0.03]), box(0.2, 0.05, 0.06, [0, 0, 0.03])],
  scan: () => [box(0.5, 0.36, 0.02), ...grid(6, 4, 0.06, 0.012).map((p) => ({ ...p, p: [p.p![0], p.p![1], 0.02] as V3 })), sphere(0.06, [0.08, 0.04, 0.05], 1)],
  organoid: () => [...cluster(14, 0.26, 0.07, 9), torus(0.28, 0.01, [0, 0, 0], [1, 0.3, 0], 1)],
  twin: () => [sphere(0.07, [0, 0.27, 0]), { t: 'capsule', a: [0.08, 0.2, 6, 12], p: [0, 0.06, 0] }, { t: 'capsule', a: [0.035, 0.22, 6, 12], p: [-0.06, -0.24, 0] }, { t: 'capsule', a: [0.035, 0.22, 6, 12], p: [0.06, -0.24, 0] }, torus(0.24, 0.006, [0, 0, 0], [Math.PI / 2, 0, 0], 1), torus(0.24, 0.006, [0, 0.2, 0], [Math.PI / 2, 0, 0], 1)],
  nanobot: () => [{ t: 'oct', a: [0.1], m: 0 }, ...[-1, 1].flatMap((s) => [rod([0, 0, 0], [s * 0.22, 0.1, 0], 0.008, 1), rod([0, 0, 0], [s * 0.2, -0.12, 0.08], 0.008, 1)]), sphere(0.035, [0, 0, 0.1], 1)],
  pulse: () => {
    const pts: V3[] = [[-0.2, 0, 0.02], [-0.08, 0, 0.02], [-0.04, 0.12, 0.02], [0, -0.1, 0.02], [0.04, 0.05, 0.02], [0.08, 0, 0.02], [0.2, 0, 0.02]]
    return [torus(0.24, 0.012), ...pts.slice(1).map((pt, i) => rod(pts[i], pt, 0.008, 1))]
  },
  brain: () => [...cluster(16, 0.3, 0.09, 21).map((p) => ({ ...p, p: [p.p![0] * 1.2, p.p![1] * 0.7, p.p![2]] as V3 })), ...network(8, 0.26, 10, 5).slice(8, 18)],
  'robot-arm': () => [cyl(0.12, 0.14, 0.06, [0, -0.3, 0]), rod([0, -0.27, 0], [0, -0.05, 0], 0.035, 0), sphere(0.05, [0, -0.05, 0], 1), rod([0, -0.05, 0], [0.18, 0.12, 0], 0.03, 0), sphere(0.045, [0.18, 0.12, 0], 1), rod([0.18, 0.12, 0], [0.12, 0.28, 0], 0.025, 0), cone(0.04, 0.08, [0.11, 0.33, 0], undefined, 1)],
  // Technology
  neural: neural,
  phone: () => [box(0.2, 0.4, 0.02, [0, 0, 0], [0, 0, 0]), box(0.18, 0.36, 0.005, [0, 0, 0.012], undefined, 1), { t: 'ico', a: [0.07, 1], p: [0.15, 0.2, 0.1], m: 1 }],
  'image-grid': () => grid(5, 5, 0.08, 0.015),
  gan: () => [box(0.22, 0.22, 0.02, [-0.15, 0, 0]), box(0.22, 0.22, 0.02, [0.15, 0, 0], undefined, 1), torus(0.15, 0.008, [0, 0.16, 0], [0, 0, 0], 1, Math.PI), torus(0.15, 0.008, [0, -0.16, 0], [0, 0, Math.PI], 0, Math.PI)],
  'go-board': () => {
    const prims: Prim[] = [box(0.5, 0.03, 0.5)]
    const rand = seeded(7)
    for (let i = 0; i < 18; i++) prims.push({ t: 'sphere', a: [0.025, 12, 8], p: [Math.floor(rand() * 9) * 0.05 - 0.2, 0.03, Math.floor(rand() * 9) * 0.05 - 0.2], m: i % 2 ? 1 : 0 })
    return prims
  },
  attention: () => {
    const prims: Prim[] = []
    const top = Array.from({ length: 6 }, (_, i) => [(-0.25 + i * 0.1), 0.2, 0] as V3)
    const bottom = Array.from({ length: 6 }, (_, i) => [(-0.25 + i * 0.1), -0.2, 0] as V3)
    top.forEach((p) => prims.push(box(0.06, 0.06, 0.06, p)))
    bottom.forEach((p) => prims.push(box(0.06, 0.06, 0.06, p, undefined, 1)))
    top.forEach((a, i) => bottom.forEach((b, j) => (i + j) % 2 === 0 && prims.push(rod(a, b, 0.004))))
    return prims
  },
  'text-stack': () => Array.from({ length: 6 }, (_, i) => box(0.36, 0.012, 0.26, [0, -0.15 + i * 0.06, 0], [0, i * 0.12, 0], i === 5 ? 1 : 0)),
  protein: () => Array.from({ length: 30 }, (_, i) => sphere(0.03, [Math.sin(i * 0.7) * 0.18 * Math.cos(i * 0.21), -0.3 + i * 0.02, Math.cos(i * 0.7) * 0.18], i % 6 === 0 ? 1 : 0)),
  chat: () => [box(0.36, 0.18, 0.04, [-0.05, 0.1, 0]), cone(0.04, 0.06, [-0.15, -0.01, 0], [0, 0, Math.PI]), box(0.3, 0.14, 0.04, [0.08, -0.14, 0.04], undefined, 1)],
  multimodal: () => [box(0.18, 0.18, 0.02, [-0.15, 0.1, 0]), sphere(0.08, [0.15, 0.1, 0], 1), cone(0.08, 0.14, [-0.12, -0.15, 0]), torus(0.07, 0.02, [0.15, -0.15, 0], undefined, 1), sphere(0.04, [0, 0, 0.1], 1)],
  agent: () => [sphere(0.09, [0, 0, 0], 1), torus(0.2, 0.006, [0, 0, 0], [1.2, 0, 0]), torus(0.26, 0.006, [0, 0, 0], [0.3, 1, 0]), sphere(0.03, [0.2, 0.05, 0]), sphere(0.03, [-0.1, 0.22, 0.1]), box(0.05, 0.05, 0.05, [0.05, -0.24, 0.1])],
  handshake: () => [torus(0.13, 0.03, [-0.08, 0, 0], [0, 0.5, 0]), torus(0.13, 0.03, [0.08, 0, 0], [0, -0.5, 0], 1)],
  robot: () => [box(0.2, 0.2, 0.16, [0, 0.2, 0]), sphere(0.025, [-0.05, 0.22, 0.085], 1), sphere(0.025, [0.05, 0.22, 0.085], 1), box(0.26, 0.24, 0.16, [0, -0.06, 0]), rod([-0.16, 0.02, 0], [-0.22, -0.16, 0], 0.025, 0), rod([0.16, 0.02, 0], [0.22, -0.16, 0], 0.025, 0), torus(0.06, 0.008, [0, 0.34, 0], [Math.PI / 2, 0, 0], 1)],
  quantum: () => [sphere(0.06, [0, 0, 0], 1), torus(0.22, 0.008, [0, 0, 0], [Math.PI / 2, 0, 0]), torus(0.22, 0.008, [0, 0, 0], [0.5, 0, 1]), torus(0.22, 0.008, [0, 0, 0], [-0.5, 0, -1]), sphere(0.025, [0.22, 0, 0], 1), sphere(0.025, [-0.1, 0.19, 0], 1)],
  building: () => [box(0.22, 0.56, 0.22, [0, 0, 0]), ...Array.from({ length: 7 }, (_, i) => box(0.24, 0.012, 0.24, [0, -0.22 + i * 0.075, 0], undefined, 1)), box(0.12, 0.3, 0.12, [0.2, -0.13, 0.05])],
  headset: () => [box(0.34, 0.12, 0.12, [0, 0, 0]), box(0.3, 0.08, 0.02, [0, 0, 0.065], undefined, 1), torus(0.19, 0.012, [0, 0, -0.04], [Math.PI / 2, 0, 0], 0, Math.PI), box(0.12, 0.12, 0.004, [0.25, 0.18, 0.1], [0, -0.4, 0], 1)],
  lab: () => [box(0.5, 0.03, 0.24, [0, -0.15, 0]), cyl(0.04, 0.06, 0.14, [-0.14, -0.06, 0], undefined, 1), sphere(0.06, [0, -0.07, 0], 1), cyl(0.03, 0.03, 0.18, [0.14, -0.05, 0], undefined, 1), rod([0.2, -0.13, -0.1], [0.05, 0.2, -0.05], 0.015, 0), cone(0.03, 0.06, [0.05, 0.12, -0.05], [Math.PI, 0, 0])],
  portal: () => [torus(0.25, 0.02, [0, 0, 0]), { t: 'cyl', a: [0.23, 0.23, 0.005, 32], r: [Math.PI / 2, 0, 0], m: 1 }, box(0.1, 0.1, 0.1, [0.25, -0.25, 0.1]), sphere(0.05, [-0.25, 0.25, 0.1], 1)],
  // Environment
  report: () => [...Array.from({ length: 5 }, (_, i) => box(0.3, 0.4, 0.012, [i * 0.03 - 0.06, 0, i * 0.02], [0, -0.2, 0], i === 4 ? 1 : 0))],
  accord: () => [torus(0.12, 0.025, [-0.08, 0, 0], [0, 0, 0]), torus(0.12, 0.025, [0.08, 0, 0], [0, 0.6, 0], 1), torus(0.12, 0.025, [0, 0.12, 0], [Math.PI / 2, 0, 0])],
  thermometer: () => [cyl(0.03, 0.03, 0.46, [0, 0.04, 0]), sphere(0.07, [0, -0.22, 0], 1), cyl(0.018, 0.018, 0.3, [0, -0.02, 0.012], undefined, 1)],
  leaf: () => [{ t: 'sphere', a: [0.2, 20, 14], p: [0, 0, 0], r: [0, 0, 0.6], m: 0 }, rod([-0.18, -0.2, 0], [0.12, 0.16, 0], 0.01, 1)],
  alert: () => [cone(0.2, 0.3, [0, -0.02, 0]), sphere(0.05, [0, -0.2, 0], 1), torus(0.26, 0.008, [0, 0.05, 0], [Math.PI / 2, 0, 0], 1), torus(0.33, 0.006, [0, 0.05, 0], [Math.PI / 2, 0, 0], 1)],
  satellite: () => [box(0.12, 0.12, 0.18), box(0.3, 0.008, 0.12, [-0.24, 0, 0], undefined, 1), box(0.3, 0.008, 0.12, [0.24, 0, 0], undefined, 1), cone(0.06, 0.06, [0, 0, 0.13], [Math.PI / 2, 0, 0])],
  globe: () => [sphere(0.22), torus(0.27, 0.006, [0, 0, 0], [1.3, 0, 0], 1), torus(0.3, 0.006, [0, 0, 0], [0.5, 0.8, 0], 1), sphere(0.025, [0.27, 0, 0], 1)],
  forest: () => Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; const r = i === 0 ? 0 : 0.18; return cone(0.07, 0.24 + (i % 3) * 0.06, [Math.cos(a) * r, -0.12 + (i % 3) * 0.03, Math.sin(a) * r], undefined, i % 2 ? 1 : 0) }),
  water: () => [sphere(0.16, [0, -0.06, 0]), cone(0.14, 0.2, [0, 0.13, 0]), torus(0.26, 0.008, [0, -0.2, 0], [Math.PI / 2, 0, 0], 1)],
  'city-green': () => towers(14, 11, true),
  co2: () => [sphere(0.1, [0, 0, 0]), sphere(0.08, [-0.2, 0, 0], 1), sphere(0.08, [0.2, 0, 0], 1), rod([-0.2, 0, 0], [0.2, 0, 0], 0.015, 0)],
  ocean: () => [...Array.from({ length: 4 }, (_, i) => torus(0.12 + i * 0.06, 0.008, [0, -0.1 - i * 0.02, 0], [Math.PI / 2, 0, 0], i % 2 ? 1 : 0)), box(0.16, 0.06, 0.06, [0, 0.12, 0]), cyl(0.008, 0.008, 0.2, [0, 0.02, 0], undefined, 1)],
  // Space
  probe: () => [box(0.12, 0.12, 0.12), cyl(0.16, 0.02, 0.06, [0, 0.1, 0], undefined, 1), rod([0, -0.06, 0], [0.2, -0.24, 0.1], 0.01), box(0.26, 0.006, 0.1, [-0.2, 0, 0], undefined, 1)],
  'dwarf-planet': () => [sphere(0.18), sphere(0.06, [0.28, 0.05, 0], 1), torus(0.28, 0.004, [0, 0, 0], [Math.PI / 2, 0, 0], 1)],
  telescope: () => [cyl(0.1, 0.12, 0.42, [0, 0, 0], [0.5, 0, 0]), cyl(0.1, 0.1, 0.02, [0, 0.19, 0.1], [0.5, 0, 0], 1), box(0.34, 0.006, 0.18, [0, -0.2, -0.05], undefined, 1)],
  rover: () => [box(0.34, 0.08, 0.2, [0, 0, 0]), ...[-0.13, 0, 0.13].flatMap((x) => [cyl(0.045, 0.045, 0.03, [x, -0.08, 0.12], [Math.PI / 2, 0, 0]), cyl(0.045, 0.045, 0.03, [x, -0.08, -0.12], [Math.PI / 2, 0, 0])]), rod([0.1, 0.04, 0], [0.12, 0.24, 0], 0.012), box(0.08, 0.04, 0.05, [0.12, 0.26, 0], undefined, 1), box(0.2, 0.004, 0.14, [-0.06, 0.05, 0], undefined, 1)],
  comet: () => [{ t: 'ico', a: [0.1, 0] }, cone(0.12, 0.5, [0.3, 0, 0], [0, 0, Math.PI / 2], 1)],
  waves: () => Array.from({ length: 5 }, (_, i) => torus(0.06 + i * 0.06, 0.005, [0, 0, 0], [Math.PI / 2, 0, 0], i % 2 ? 1 : 0)).concat([sphere(0.04, [-0.03, 0, 0]), sphere(0.04, [0.03, 0, 0])]),
  'black-hole': () => [sphere(0.12), torus(0.22, 0.04, [0, 0, 0], [1.35, 0, 0], 1), torus(0.16, 0.012, [0, 0, 0], [0, 0, 0], 1)],
  jwst: () => {
    const prims: Prim[] = []
    const hexes: [number, number][] = [[0, 0], [0.11, 0.065], [0.11, -0.065], [-0.11, 0.065], [-0.11, -0.065], [0, 0.13], [0, -0.13]]
    hexes.forEach(([x, y], i) => prims.push({ t: 'cyl', a: [0.06, 0.06, 0.01, 6], p: [x, y, 0], r: [Math.PI / 2, 0, 0], m: i === 0 ? 0 : 1 }))
    prims.push(box(0.5, 0.004, 0.3, [0, -0.25, 0.05], [0.2, 0, 0]))
    return prims
  },
  nebula: () => [...cluster(18, 0.4, 0.06, 41).map((p, i) => ({ ...p, m: (i % 3 === 0 ? 1 : 0) as 0 | 1 })), sphere(0.03, [0, 0, 0], 1)],
  galaxy: () => Array.from({ length: 40 }, (_, i) => { const a = i * 0.5; const r = 0.02 + i * 0.007; return sphere(0.018, [Math.cos(a) * r, (Math.sin(i) * 0.01), Math.sin(a) * r], i % 5 === 0 ? 1 : 0) }),
  moon: () => [sphere(0.22), sphere(0.04, [0.1, 0.12, 0.16], 1), sphere(0.03, [-0.12, -0.05, 0.17], 1), sphere(0.05, [0.02, -0.14, 0.15], 1)],
  rocket: () => [cyl(0.06, 0.06, 0.36, [0, 0, 0]), cone(0.06, 0.12, [0, 0.24, 0], undefined, 1), ...[0, 1, 2].map((k) => box(0.01, 0.1, 0.08, [Math.cos(k * 2.1) * 0.06, -0.15, Math.sin(k * 2.1) * 0.06], [0, -k * 2.1, 0], 1)), cone(0.05, 0.12, [0, -0.24, 0], [Math.PI, 0, 0], 1)],
  station: () => [cyl(0.05, 0.05, 0.4, [0, 0, 0], [0, 0, Math.PI / 2]), torus(0.18, 0.025, [0, 0, 0], [0, Math.PI / 2, 0]), box(0.004, 0.2, 0.12, [-0.24, 0, 0], undefined, 1), box(0.004, 0.2, 0.12, [0.24, 0, 0], undefined, 1)],
  'lunar-base': () => [{ t: 'sphere', a: [0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2], p: [-0.1, -0.15, 0] }, { t: 'sphere', a: [0.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2], p: [0.16, -0.15, 0.05] }, cyl(0.03, 0.03, 0.16, [0.03, -0.12, 0], [0, 0, Math.PI / 2], 1), box(0.2, 0.004, 0.12, [0.05, 0.12, -0.1], [0.5, 0, 0], 1), cyl(0.32, 0.32, 0.02, [0, -0.16, 0])],
  mars: () => [sphere(0.22), torus(0.23, 0.01, [0, 0.05, 0], [Math.PI / 2, 0, 0], 1), sphere(0.03, [0.3, 0.1, 0], 1)],
  // Society
  network: () => network(14, 0.24, 18, 13),
  classroom: () => [box(0.44, 0.26, 0.012, [0, 0.12, -0.1], undefined, 1), ...[-0.14, 0, 0.14].map((x) => box(0.1, 0.06, 0.08, [x, -0.18, 0.08])), ...[-0.14, 0, 0.14].map((x) => sphere(0.035, [x, -0.1, 0.12]))],
  briefcase: () => [box(0.36, 0.24, 0.1), box(0.12, 0.04, 0.02, [0, 0.14, 0], undefined, 1), box(0.36, 0.01, 0.102, [0, 0.03, 0], undefined, 1)],
  library: () => Array.from({ length: 9 }, (_, i) => box(0.05, 0.28 + (i % 3) * 0.04, 0.2, [(-0.22 + i * 0.055), (i % 3) * 0.02, 0], [0, 0, i === 8 ? 0.3 : 0], i % 4 === 0 ? 1 : 0)),
  cart: () => [box(0.32, 0.18, 0.2, [0, 0.02, 0]), rod([-0.2, 0.16, 0], [-0.16, 0.11, 0], 0.012), cyl(0.04, 0.04, 0.02, [-0.1, -0.12, 0.1], [Math.PI / 2, 0, 0], 1), cyl(0.04, 0.04, 0.02, [0.1, -0.12, 0.1], [Math.PI / 2, 0, 0], 1)],
  laptop: () => [box(0.4, 0.015, 0.26, [0, -0.1, 0]), box(0.4, 0.26, 0.012, [0, 0.03, -0.13], [-0.2, 0, 0]), box(0.36, 0.22, 0.004, [0, 0.03, -0.122], [-0.2, 0, 0], 1)],
  inclusion: () => [...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return sphere(0.05, [Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2]) }), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return { t: 'capsule', a: [0.04, 0.12, 4, 8], p: [Math.cos(a) * 0.2, -0.05, Math.sin(a) * 0.2] } as Prim }), torus(0.2, 0.008, [0, -0.15, 0], [Math.PI / 2, 0, 0], 1)],
  lock: () => [box(0.26, 0.2, 0.1, [0, -0.08, 0]), torus(0.09, 0.025, [0, 0.06, 0], undefined, 0, Math.PI), cyl(0.02, 0.02, 0.06, [0, -0.08, 0.06], [Math.PI / 2, 0, 0], 1)],
  gap: () => [box(0.2, 0.36, 0.2, [-0.14, 0, 0]), box(0.2, 0.12, 0.2, [0.14, -0.12, 0], undefined, 1)],
  companion: () => [sphere(0.12, [0, 0, 0], 1), torus(0.18, 0.008, [0, 0, 0], [Math.PI / 2, 0, 0]), box(0.24, 0.16, 0.01, [0, -0.2, 0.05], [-0.4, 0, 0])],
  archive: () => [...Array.from({ length: 4 }, (_, i) => box(0.42, 0.06, 0.24, [0, -0.15 + i * 0.09, 0])), ...Array.from({ length: 4 }, (_, i) => box(0.08, 0.02, 0.005, [0, -0.15 + i * 0.09, 0.122], undefined, 1))],
  translate: () => [box(0.22, 0.16, 0.03, [-0.12, 0.08, 0]), box(0.22, 0.16, 0.03, [0.12, -0.08, 0], undefined, 1), rod([-0.02, 0.0, 0.03], [0.02, 0.0, 0.03], 0.02)],
  // Energy
  'wind-turbine': () => [cyl(0.015, 0.025, 0.5, [0, -0.08, 0]), sphere(0.03, [0, 0.18, 0.02], 1), ...[0, 1, 2].map((k) => box(0.02, 0.22, 0.008, [Math.sin(k * 2.094) * 0.11, 0.18 + Math.cos(k * 2.094) * 0.11, 0.03], [0, 0, -k * 2.094]))],
  'solar-panel': () => [box(0.46, 0.012, 0.3, [0, 0.05, 0], [-0.5, 0, 0]), ...grid(6, 4, 0.065, 0.008).map((c) => ({ ...c, a: [0.065, 0.065, 0.004], p: [c.p![0], 0.05 + 0.009 + c.p![1] * Math.sin(0.5), c.p![1] * Math.cos(0.5)] as V3, r: [-0.5 - Math.PI / 2, 0, 0] as V3 })), cyl(0.015, 0.015, 0.25, [0, -0.1, 0])],
  car: () => [box(0.42, 0.1, 0.2, [0, -0.05, 0]), box(0.24, 0.08, 0.18, [-0.02, 0.04, 0], undefined, 1), ...[-0.13, 0.13].flatMap((x) => [cyl(0.045, 0.045, 0.03, [x, -0.1, 0.11], [Math.PI / 2, 0, 0]), cyl(0.045, 0.045, 0.03, [x, -0.1, -0.11], [Math.PI / 2, 0, 0])]), box(0.03, 0.03, 0.03, [0.22, -0.03, 0], undefined, 1)],
  battery: () => [cyl(0.11, 0.11, 0.4, [0, 0, 0]), cyl(0.04, 0.04, 0.04, [0, 0.22, 0], undefined, 1), ...[0, 1, 2].map((i) => cyl(0.112, 0.112, 0.06, [0, -0.12 + i * 0.09, 0], undefined, 1))],
  hydrogen: () => [sphere(0.13, [-0.1, 0, 0]), sphere(0.13, [0.1, 0, 0], 1), torus(0.28, 0.006, [0, 0, 0], [Math.PI / 2, 0, 0], 1)],
  grid: () => [...[-0.2, 0.2].map((x) => cone(0.08, 0.46, [x, -0.05, 0])), rod([-0.3, 0.12, 0], [0.3, 0.12, 0], 0.006), rod([-0.3, 0.06, 0], [0.3, 0.06, 0], 0.006), sphere(0.03, [0, 0.12, 0], 1), sphere(0.03, [-0.1, 0.06, 0], 1)],
  fusion: () => [torus(0.2, 0.07, [0, 0, 0], [Math.PI / 2, 0, 0]), torus(0.2, 0.035, [0, 0, 0], [Math.PI / 2, 0, 0], 1), ...Array.from({ length: 8 }, (_, i) => torus(0.08, 0.01, [Math.cos((i / 8) * Math.PI * 2) * 0.2, 0, Math.sin((i / 8) * Math.PI * 2) * 0.2], [0, -(i / 8) * Math.PI * 2, 0]))],
  datacenter: () => [...[-0.18, 0, 0.18].map((x) => box(0.14, 0.44, 0.2, [x, 0, 0])), ...[-0.18, 0, 0.18].flatMap((x) => [0, 1, 2, 3].map((k) => box(0.1, 0.008, 0.005, [x, -0.15 + k * 0.1, 0.102], undefined, 1)))],
  city: () => towers(20, 17, false),
  material: () => {
    const prims: Prim[] = []
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) prims.push(sphere(0.03, [(x - 1) * 0.13, (y - 1) * 0.13, (z - 1) * 0.13], (x + y + z) % 2 ? 1 : 0))
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) prims.push(rod([(x - 1) * 0.13, (y - 1) * 0.13, -0.13], [(x - 1) * 0.13, (y - 1) * 0.13, 0.13], 0.006))
    return prims
  },
  circular: () => [torus(0.2, 0.025, [0, 0, 0], [0, 0, 0], 0, Math.PI * 1.7), cone(0.05, 0.1, [0.2, -0.05, 0], [0, 0, 0], 1), sphere(0.05, [0, 0, 0], 1)],

  /* ---------------- Nuit de l'Info 2018: the explorer's cockpit ---------------- */
  // A wrist cockpit floating above six module tiles, with QrX16 (a compact 4x4
  // follower) and CH2019 (a small sensor robot) at its feet. Conceptual
  // reconstruction of the brief's scenario, not a team's project.
  cockpit: () => [
    box(0.3, 0.19, 0.012, [0, 0.16, 0], [-0.25, 0, 0], 1),
    box(0.32, 0.21, 0.006, [0, 0.16, -0.008], [-0.25, 0, 0]),
    ...[0, 1, 2, 3, 4, 5].map((i) => box(0.075, 0.05, 0.004, [-0.1 + (i % 3) * 0.1, 0.205 - Math.floor(i / 3) * 0.075, 0.012], [-0.25, 0, 0], 1)),
    torus(0.07, 0.012, [0, 0.03, 0.02], [Math.PI / 2, 0, 0]),
    // QrX16: chassis, cabin and four wheels
    box(0.16, 0.05, 0.1, [-0.16, -0.2, 0.08]),
    box(0.08, 0.04, 0.08, [-0.17, -0.155, 0.08], undefined, 1),
    ...[-0.21, -0.11].flatMap((x) => [cyl(0.026, 0.026, 0.02, [x, -0.225, 0.135], [Math.PI / 2, 0, 0]), cyl(0.026, 0.026, 0.02, [x, -0.225, 0.025], [Math.PI / 2, 0, 0])]),
    // CH2019: dome on a tripod, sensor ring
    sphere(0.045, [0.17, -0.16, 0.06], 1),
    torus(0.06, 0.006, [0.17, -0.17, 0.06], [Math.PI / 2, 0, 0], 1),
    rod([0.17, -0.2, 0.06], [0.13, -0.25, 0.1], 0.008, 0),
    rod([0.17, -0.2, 0.06], [0.21, -0.25, 0.1], 0.008, 0),
    rod([0.17, -0.2, 0.06], [0.17, -0.25, 0.01], 0.008, 0),
  ],
  // Split diorama: a desert dune (Namib) and a lunar crescent, one interface above both
  'namib-moon': () => [
    { t: 'sphere', a: [0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2], p: [-0.14, -0.22, 0], m: 0 },
    sphere(0.14, [0.16, -0.02, 0], 1),
    sphere(0.12, [0.2, 0, 0.06], 0),
    box(0.06, 0.03, 0.04, [-0.12, -0.04, 0.12]),
    box(0.06, 0.03, 0.04, [0.1, -0.16, 0.12]),
    box(0.42, 0.12, 0.008, [0, 0.24, 0], [-0.2, 0, 0], 1),
    rod([-0.14, 0.02, 0], [-0.05, 0.2, 0], 0.004),
    rod([0.16, 0.12, 0], [0.05, 0.2, 0], 0.004),
  ],

  /* ---------------- Nuit de l'Info 2020: surfers as sentinels ---------------- */
  // A breaking wave, a surfboard riding it, and session data points rising to a coastal map
  'surf-wave': () => [
    torus(0.18, 0.05, [0, -0.06, 0], [0, 0, Math.PI * 0.15], 1, Math.PI * 1.25),
    torus(0.18, 0.025, [0, -0.06, -0.06], [0, 0, Math.PI * 0.15], 0, Math.PI * 1.1),
    { t: 'capsule', a: [0.022, 0.2, 4, 10], p: [0.02, 0.1, 0.04], r: [0, 0, Math.PI / 2 - 0.3], m: 0 },
    box(0.36, 0.008, 0.22, [0, -0.26, 0]),
    ...Array.from({ length: 7 }, (_, i) => sphere(0.014, [-0.15 + i * 0.05, -0.25, -0.08 + ((i * 37) % 5) * 0.04], 1)),
    ...Array.from({ length: 5 }, (_, i) => rod([-0.12 + i * 0.06, -0.25, 0.05], [-0.12 + i * 0.06, -0.25 + 0.05 + (i % 3) * 0.04, 0.05], 0.005)),
  ],
  // A small coastal town on a beach under holographic rain, with solar beacons
  'coastal-city': () => [
    ...towers(9, 31, false).map((t) => ({ ...t, p: [t.p![0] * 0.8 - 0.06, t.p![1], t.p![2] * 0.8 - 0.06] as V3 })),
    box(0.46, 0.006, 0.16, [0, -0.22, 0.16], undefined, 1),
    ...Array.from({ length: 10 }, (_, i) => rod([-0.2 + i * 0.045, 0.28, -0.05 + (i % 3) * 0.06], [-0.2 + i * 0.045, 0.16, -0.05 + (i % 3) * 0.06], 0.003)),
    ...[-0.16, 0, 0.16].map((x) => cyl(0.008, 0.008, 0.12, [x, -0.16, 0.22], undefined, 0)),
    ...[-0.16, 0, 0.16].map((x) => sphere(0.018, [x, -0.09, 0.22], 1)),
  ],
}

const fallback = (): Prim[] => [{ t: 'oct', a: [0.2] }, torus(0.28, 0.006, [0, 0, 0], [Math.PI / 2, 0, 0], 1)]

function geometryFor(p: Prim): THREE.BufferGeometry {
  const a = p.a
  switch (p.t) {
    case 'box':
      return new THREE.BoxGeometry(a[0], a[1], a[2])
    case 'sphere':
      return new THREE.SphereGeometry(a[0], a[1] ?? 20, a[2] ?? 14, a[3], a[4], a[5], a[6])
    case 'cyl':
      return new THREE.CylinderGeometry(a[0], a[1], a[2], a[3] ?? 24)
    case 'torus':
      return new THREE.TorusGeometry(a[0], a[1], a[2] ?? 12, a[3] ?? 48, a[4] ?? Math.PI * 2)
    case 'cone':
      return new THREE.ConeGeometry(a[0], a[1], a[2] ?? 16)
    case 'capsule':
      return new THREE.CapsuleGeometry(a[0], a[1], a[2] ?? 6, a[3] ?? 12)
    case 'ico':
      return new THREE.IcosahedronGeometry(a[0], a[1] ?? 0)
    case 'oct':
      return new THREE.OctahedronGeometry(a[0], 0)
  }
}

/**
 * Merges a model's primitives into two geometries (body and accent) so each
 * exhibit costs two draw calls whatever its complexity.
 */
function buildModel(kind: string): { body: THREE.BufferGeometry | null; accent: THREE.BufferGeometry | null } {
  const prims = (MODELS[kind] ?? fallback)()
  const groups: THREE.BufferGeometry[][] = [[], []]
  const m = new THREE.Matrix4()
  for (const p of prims) {
    const g = geometryFor(p).toNonIndexed()
    g.deleteAttribute('uv')
    m.compose(
      new THREE.Vector3(...(p.p ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.r ?? [0, 0, 0]))),
      new THREE.Vector3(1, 1, 1),
    )
    g.applyMatrix4(m)
    groups[p.m ?? 0].push(g)
  }
  const merge = (list: THREE.BufferGeometry[]) => {
    if (!list.length) return null
    let count = 0
    list.forEach((g) => (count += g.getAttribute('position').count))
    const pos = new Float32Array(count * 3)
    const nor = new Float32Array(count * 3)
    let offset = 0
    list.forEach((g) => {
      pos.set(g.getAttribute('position').array as Float32Array, offset * 3)
      nor.set(g.getAttribute('normal').array as Float32Array, offset * 3)
      offset += g.getAttribute('position').count
      g.dispose()
    })
    const out = new THREE.BufferGeometry()
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    out.computeBoundingSphere()
    return out
  }
  return { body: merge(groups[0]), accent: merge(groups[1]) }
}

const cache = new Map<string, ReturnType<typeof buildModel>>()

export function ExhibitModel({
  kind,
  body,
  accent,
}: {
  kind: string
  body: THREE.Material
  accent: THREE.Material
}) {
  const geo = useMemo(() => {
    let g = cache.get(kind)
    if (!g) {
      g = buildModel(kind)
      cache.set(kind, g)
    }
    return g
  }, [kind])
  return (
    <group>
      {geo.body && <mesh geometry={geo.body} material={body} />}
      {geo.accent && <mesh geometry={geo.accent} material={accent} />}
    </group>
  )
}

export const VISUAL_KINDS = Object.keys(MODELS)
