/**
 * Camera director: lets any part of the museum request a cinematic camera
 * move (a glide along a path, a framed close-up, an orbit). The in-canvas
 * VisitorController executes shots; everything else only describes them.
 */

export interface Pose {
  x: number
  z: number
  /** Eye height; defaults to the standing eye height. */
  y?: number
  yaw: number
  pitch: number
}

export interface PathShot {
  kind: 'path'
  to: Pose
  /** Intermediate ground points the camera passes through. */
  via?: { x: number; z: number }[]
  duration: number
  /** Keep the camera framed at the end (e.g. an exhibit close-up) until released. */
  hold?: boolean
  /** Visitor input interrupts the shot (otherwise input is ignored while it plays). */
  cancelable?: boolean
  /** Remember the pose before the shot so `returnToSaved` can come back to it. */
  saveReturn?: boolean
}

export interface OrbitShot {
  kind: 'orbit'
  centre: [number, number, number]
  radius: number
  height: number
  /** Total angle travelled, in radians. */
  sweep: number
  duration: number
  saveReturn?: boolean
  cancelable?: boolean
}

export type Shot = (PathShot | OrbitShot) & { id?: string; onDone?: () => void }

type Listener = () => void

interface DirectorState {
  queue: Shot[]
  active: Shot | null
  holding: boolean
  saved: Pose | null
  /** Bumped whenever the active shot changes; lets the controller restart cleanly. */
  version: number
  cancelRequested: boolean
}

const state: DirectorState = {
  queue: [],
  active: null,
  holding: false,
  saved: null,
  version: 0,
  cancelRequested: false,
}

const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l())

export const director = {
  state,

  /** Replace whatever is playing with a new sequence of shots. */
  play(...shots: Shot[]) {
    state.queue = shots.slice(1)
    state.active = shots[0] ?? null
    state.holding = false
    state.cancelRequested = false
    state.version++
    emit()
  },

  /** Called by the controller when the active shot has finished. */
  advance() {
    const done = state.active
    if (done && 'hold' in done && done.hold) {
      state.holding = true
      emit()
      done.onDone?.()
      return
    }
    state.active = state.queue.shift() ?? null
    state.version++
    emit()
    done?.onDone?.()
  },

  /** Stop all shots; the visitor regains control where the camera is. */
  stop() {
    state.queue = []
    state.active = null
    state.holding = false
    state.version++
    emit()
  },

  cancel() {
    if (state.active) state.cancelRequested = true
  },

  /** Glide back to the pose saved before a close-up or orbit. */
  returnToSaved(duration = 1.8) {
    const saved = state.saved
    state.saved = null
    if (!saved) {
      director.stop()
      return
    }
    director.play({ kind: 'path', to: saved, duration })
  },

  isBusy: () => state.active !== null,
  isHolding: () => state.holding,

  subscribe(l: Listener) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}

/** Shortest signed difference between two angles. */
export function angleDelta(from: number, to: number) {
  let d = (to - from) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}
