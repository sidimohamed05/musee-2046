import { useSyncExternalStore } from 'react'
import { loadFonts } from '../materials/useFontsReady'
import { prepareNoise } from '../materials/noise'
import { architectureNoiseJobs } from '../materials/textures'
import { roomNoiseJobs } from '../rooms/roomMaterials'
import { qualityStore } from '../state/quality'

/**
 * Museum warm-up.
 *
 * Root cause of the freeze at the start of the time travel: the whole museum
 * (a second WebGL context, dozens of procedurally painted textures, hundreds
 * of canvas labels and every shader program) used to be created 0.7 s into
 * the tunnel animation, on the main thread. The tunnel could not draw a
 * single frame until that work was done.
 *
 * The museum is now prepared while the visitor is still on the departure
 * screen, in small steps that never block the page:
 *   1. assets    – fonts load; noise layers are computed in a Web Worker
 *   2. building  – the building is mounted (hidden), one wing per idle slot
 *   3. uploading – textures are sent to the GPU, a few per idle slot
 *   4. compiling – every shader is compiled in parallel (compileAsync)
 *   5. ready     – one hidden frame has been rendered; arrival is instant
 * The time tunnel only plays an animation: it never waits on the museum
 * unless the visitor starts within the first second or two, in which case it
 * holds its cinematic cruise until the museum is ready (no frozen frame).
 */
export type WarmupPhase = 'idle' | 'assets' | 'building' | 'uploading' | 'compiling' | 'ready'

export interface WarmupSnapshot {
  phase: WarmupPhase
  /** Wings mounted so far (0–6) while building. */
  built: number
  /** 0..1 overall progress, derived from real steps only. */
  progress: number
  startedAt: number
  readyAt: number | null
}

const PHASE_WEIGHT: Record<WarmupPhase, number> = {
  idle: 0,
  assets: 0.05,
  building: 0.3,
  uploading: 0.65,
  compiling: 0.8,
  ready: 1,
}

/**
 * Parts of the building still mounting in the background (e.g. the stations
 * of an alcove). The shader compilation waits until this is back to zero.
 */
export const pendingParts = {
  count: 0,
  add() {
    pendingParts.count++
  },
  done() {
    pendingParts.count = Math.max(0, pendingParts.count - 1)
  },
}

let snap: WarmupSnapshot = { phase: 'idle', built: 0, progress: 0, startedAt: 0, readyAt: null }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
let started = false
let readyWaiters: (() => void)[] = []

export const warmup = {
  get: () => snap,
  set(patch: Partial<WarmupSnapshot>) {
    const restarting = patch.phase === 'building' && patch.built === 0 && snap.phase === 'ready'
    snap = { ...snap, ...patch }
    if (restarting) {
      snap.progress = PHASE_WEIGHT.building
      snap.readyAt = null
      snap.startedAt = performance.now()
    }
    if (patch.phase) snap.progress = Math.max(snap.progress, PHASE_WEIGHT[patch.phase])
    if (snap.phase === 'building') snap.progress = Math.max(snap.progress, 0.3 + (snap.built / 6) * 0.35)
    if (patch.phase === 'ready') {
      snap.readyAt = performance.now()
      snap.progress = 1
      readyWaiters.forEach((r) => r())
      readyWaiters = []
      if (typeof console !== 'undefined')
        console.info(`[musée] prêt en ${Math.round(snap.readyAt - snap.startedAt)} ms`)
    }
    emit()
  },
  /** Starts loading assets. Safe to call several times. */
  start() {
    if (started) return
    started = true
    warmup.set({ phase: 'assets', startedAt: performance.now() })
    const floorSize = qualityStore.get().tier === 'low' ? 1024 : 2048
    Promise.all([loadFonts(), prepareNoise([...architectureNoiseJobs(floorSize), ...roomNoiseJobs()])])
      .catch(() => undefined)
      .then(() => warmup.set({ phase: 'building', built: 0 }))
  },
  isReady: () => snap.phase === 'ready',
  whenReady(): Promise<void> {
    if (snap.phase === 'ready') return Promise.resolve()
    return new Promise((resolve) => readyWaiters.push(resolve))
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}

export function useWarmup(): WarmupSnapshot {
  return useSyncExternalStore(warmup.subscribe, warmup.get, warmup.get)
}

/** Runs `fn` when the browser is idle (or soon, on browsers without requestIdleCallback). */
export function whenIdle(fn: () => void, timeout = 150) {
  const w = window as Window & {
    requestIdleCallback?: (cb: (d: { timeRemaining: () => number }) => void, o?: { timeout: number }) => number
    cancelIdleCallback?: (id: number) => void
  }
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(() => fn(), { timeout })
    return () => w.cancelIdleCallback?.(id)
  }
  const id = window.setTimeout(fn, 24)
  return () => window.clearTimeout(id)
}

/**
 * Runs queued tasks one per idle slot (never two in the same slot), so a burst
 * of small mounts is spread over several frames instead of one long task.
 * Returns a cancel function.
 */
const queue: { fn: () => void; alive: boolean }[] = []
let draining = false
function drain() {
  if (draining) return
  draining = true
  whenIdle(() => {
    draining = false
    let item = queue.shift()
    while (item && !item.alive) item = queue.shift()
    item?.fn()
    if (queue.length) drain()
  }, 300)
}
export function enqueueIdle(fn: () => void) {
  const item = { fn, alive: true }
  queue.push(item)
  drain()
  return () => {
    item.alive = false
  }
}
