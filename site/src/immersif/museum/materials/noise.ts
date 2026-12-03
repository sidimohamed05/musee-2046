/**
 * Procedural noise for the museum's textures, computed off the main thread.
 *
 * Generating fractal noise pixel by pixel is by far the most expensive part
 * of building the museum (a 2048 × 2048 floor alone is ~25 million
 * interpolations). Doing it on the main thread froze the time-travel
 * animation. The museum now precomputes every noise layer in a Web Worker
 * while the visitor is still on the departure screen; `paintNoise` then only
 * copies the finished pixels.
 */

export interface NoiseJob {
  size: number
  base: [number, number, number]
  amplitude: number
  seed: number
  octaves: number
  startCell: number
}

export function noiseKey(j: NoiseJob) {
  return `${j.size}|${j.base.join(',')}|${j.amplitude}|${j.seed}|${j.octaves}|${j.startCell}`
}

/**
 * Tileable fractal value noise. Self-contained on purpose: its source is
 * shipped to the worker as-is, so it must not reference anything outside.
 */
export function computeNoise(
  size: number,
  b0: number,
  b1: number,
  b2: number,
  amplitude: number,
  seed: number,
  octaves: number,
  startCell: number,
): Uint8ClampedArray {
  let a = seed >>> 0
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const grids: Float32Array[] = []
  const cells: number[] = []
  for (let o = 0; o < octaves; o++) {
    const n = startCell * 2 ** o
    const g = new Float32Array(n * n)
    for (let i = 0; i < g.length; i++) g[i] = rand()
    grids.push(g)
    cells.push(n)
  }
  const d = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0
      let amp = 0.5
      for (let o = 0; o < octaves; o++) {
        const n = cells[o]
        const fx = (x / size) * n
        const fy = (y / size) * n
        const x0 = Math.floor(fx)
        const y0 = Math.floor(fy)
        const tx = fx - x0
        const ty = fy - y0
        const sx = tx * tx * (3 - 2 * tx)
        const sy = ty * ty * (3 - 2 * ty)
        const g = grids[o]
        const x1 = (x0 + 1) % n
        const y1 = (y0 + 1) % n
        const ga = g[y0 * n + x0]
        const gb = g[y0 * n + x1]
        const gc = g[y1 * n + x0]
        const ge = g[y1 * n + x1]
        v += amp * (ga + (gb - ga) * sx + (gc - ga) * sy + (ga - gb - gc + ge) * sx * sy)
        amp *= 0.5
      }
      const k = (v - 0.47) * amplitude
      const i = (y * size + x) * 4
      d[i] = b0 + k
      d[i + 1] = b1 + k * 0.96
      d[i + 2] = b2 + k * 0.9
      d[i + 3] = 255
    }
  }
  return d
}

const cache = new Map<string, Uint8ClampedArray>()

export function getNoise(job: NoiseJob): Uint8ClampedArray {
  const key = noiseKey(job)
  let data = cache.get(key)
  if (!data) {
    // Not prepared in advance (should be rare): compute synchronously
    data = computeNoise(job.size, ...job.base, job.amplitude, job.seed, job.octaves, job.startCell)
    cache.set(key, data)
  }
  return data
}

export function hasNoise(job: NoiseJob) {
  return cache.has(noiseKey(job))
}

let worker: Worker | null = null
let workerFailed = false
let nextId = 0
const pending = new Map<number, (data: Uint8ClampedArray | null) => void>()

function getWorker(): Worker | null {
  if (worker || workerFailed) return worker
  try {
    const source = `const computeNoise = ${computeNoise.toString()};
self.onmessage = (e) => {
  const { id, job } = e.data;
  const d = computeNoise(job.size, job.base[0], job.base[1], job.base[2], job.amplitude, job.seed, job.octaves, job.startCell);
  self.postMessage({ id, buffer: d.buffer }, [d.buffer]);
};`
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    worker = new Worker(url)
    worker.onmessage = (e: MessageEvent<{ id: number; buffer: ArrayBuffer }>) => {
      const resolve = pending.get(e.data.id)
      pending.delete(e.data.id)
      resolve?.(new Uint8ClampedArray(e.data.buffer))
    }
    worker.onerror = () => {
      workerFailed = true
      worker = null
      pending.forEach((r) => r(null))
      pending.clear()
    }
  } catch {
    workerFailed = true
    worker = null
  }
  return worker
}

const idle = () =>
  new Promise<void>((resolve) => {
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback
    if (ric) ric(() => resolve(), { timeout: 120 })
    else window.setTimeout(resolve, 16)
  })

/**
 * Precompute noise layers. Uses a worker when available; otherwise computes
 * one layer per idle period so the page stays responsive.
 */
export async function prepareNoise(jobs: NoiseJob[]): Promise<void> {
  const todo = jobs.filter((j) => !hasNoise(j))
  const w = getWorker()
  if (w) {
    await Promise.all(
      todo.map(
        (job) =>
          new Promise<void>((resolve) => {
            const id = ++nextId
            pending.set(id, (data) => {
              if (data) cache.set(noiseKey(job), data)
              resolve()
            })
            w.postMessage({ id, job })
          }),
      ),
    )
  }
  // Fallback (or worker failure): one layer per idle slot
  for (const job of todo) {
    if (hasNoise(job)) continue
    await idle()
    getNoise(job)
  }
}
