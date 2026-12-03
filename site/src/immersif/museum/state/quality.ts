import { useSyncExternalStore } from 'react'

/**
 * Rendering quality tiers. The museum starts from a hardware heuristic and the
 * runtime governor steps down if the frame rate stays low.
 *
 * - high:   planar floor reflections, oculus shadows, bloom, MSAA, dense dust
 * - medium: bloom and grain, no reflections/shadows, moderate resolution
 * - low:    direct rendering (no post-processing), resolution 1x, sparse dust
 */
export type QualityTier = 'high' | 'medium' | 'low'

export interface QualitySettings {
  tier: QualityTier
  dpr: [number, number]
  reflections: boolean
  shadows: boolean
  postprocessing: boolean
  msaa: number
  dustCount: number
}

export const QUALITY_PRESETS: Record<QualityTier, QualitySettings> = {
  high: {
    tier: 'high',
    dpr: [1, 1.6],
    reflections: true,
    shadows: true,
    postprocessing: true,
    msaa: 4,
    dustCount: 1800,
  },
  medium: {
    tier: 'medium',
    dpr: [1, 1.25],
    reflections: false,
    shadows: false,
    postprocessing: true,
    msaa: 0,
    dustCount: 900,
  },
  low: {
    tier: 'low',
    dpr: [0.75, 1],
    reflections: false,
    shadows: false,
    postprocessing: false,
    msaa: 0,
    dustCount: 420,
  },
}

function detectInitialTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium'
  const params = new URLSearchParams(window.location.search)
  const forced = params.get('quality')
  if (forced === 'high' || forced === 'medium' || forced === 'low') return forced

  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 8
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 600

  if (coarse && smallScreen) return 'low'
  if (coarse || cores <= 4 || memory <= 4) return 'medium'
  return 'high'
}

let current: QualitySettings = QUALITY_PRESETS[detectInitialTier()]

/** True when the tier was chosen explicitly via ?quality=, which disables auto-degrading. */
export const qualityLocked =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('quality')
const listeners = new Set<() => void>()

export const qualityStore = {
  get: () => current,
  set(tier: QualityTier) {
    if (current.tier === tier) return
    current = QUALITY_PRESETS[tier]
    listeners.forEach((l) => l())
  },
  /**
   * Lower the rendering cost one step without recompiling shaders: high →
   * medium (no reflections, no MSAA, lower resolution), then progressively
   * lower resolution. Shadows and post-processing keep their initial state
   * for the whole visit (changing them would recompile every material and
   * cause exactly the stutter we are trying to avoid).
   */
  degrade(): boolean {
    if (current.tier === 'high') {
      current = { ...QUALITY_PRESETS.medium, shadows: current.shadows, postprocessing: current.postprocessing }
      listeners.forEach((l) => l())
      return true
    }
    const max = current.dpr[1]
    if (max > 0.8) {
      current = { ...current, dpr: [Math.min(current.dpr[0], 0.75), Math.max(0.75, +(max - 0.2).toFixed(2))] }
      listeners.forEach((l) => l())
      return true
    }
    return false
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export function useQuality(): QualitySettings {
  return useSyncExternalStore(qualityStore.subscribe, qualityStore.get, qualityStore.get)
}
