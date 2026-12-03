import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { director } from '../state/director'
import { qualityLocked, qualityStore } from '../state/quality'

const WARMUP_S = 5
const WINDOW_S = 3
const MIN_FPS = 42

/**
 * Watches the real frame rate and lowers the rendering cost when a device
 * cannot keep up, so the museum stays smooth on ordinary laptops.
 *
 * It only measures while the visitor is actually in the museum (never during
 * the hidden warm-up), ignores camera shots, and only changes settings that
 * do not recompile shaders: resolution, reflections and MSAA. Shadows and
 * post-processing are fixed for the whole visit.
 */
export function PerformanceGovernor({ active }: { active: boolean }) {
  const state = useRef({ elapsed: 0, frames: 0, windowTime: 0, strikes: 0 })

  useFrame((_, delta) => {
    const s = state.current
    if (!active || qualityLocked || document.hidden) {
      s.elapsed = 0
      return
    }
    // A single long frame (tab switch, OS hiccup) says nothing about the GPU
    if (delta > 0.25) return
    s.elapsed += delta
    if (s.elapsed < WARMUP_S || director.isBusy()) return
    s.frames += 1
    s.windowTime += delta
    if (s.windowTime < WINDOW_S) return
    const fps = s.frames / s.windowTime
    s.frames = 0
    s.windowTime = 0
    s.strikes = fps < MIN_FPS ? s.strikes + 1 : 0
    if (s.strikes >= 2) {
      s.strikes = 0
      s.elapsed = WARMUP_S - 2 // let the new settings settle before measuring again
      qualityStore.degrade()
    }
  })

  return null
}
