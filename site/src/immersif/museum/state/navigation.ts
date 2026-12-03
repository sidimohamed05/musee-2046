import { useSyncExternalStore } from 'react'
import type { Zone } from '../config/layout'

/**
 * Shared, mutable navigation state. DOM input handlers write into `input`
 * every event; the in-canvas controller reads it every frame. Nothing here
 * triggers React renders except the low-frequency `zone` channel used by the
 * HUD for wayfinding captions.
 */
export interface NavInput {
  /** Keyboard / joystick movement axes in [-1, 1]. forward = +1. */
  forward: number
  strafe: number
  /** Keyboard turning axis (arrow keys / Q E), +1 = turn left. */
  turn: number
  joystickForward: number
  joystickStrafe: number
  sprint: boolean
  /** Accumulated look deltas (radians) since the last frame. */
  lookYaw: number
  lookPitch: number
  /** Accumulated wheel impulse (metres). */
  wheel: number
  /** Normalised pointer position in [-1, 1] for subtle hover parallax. */
  hoverX: number
  hoverY: number
  /** Ground target for click/tap-to-glide, or null. */
  glideTarget: { x: number; z: number } | null
  /** A click/tap (not a drag) in normalised device coordinates, awaiting a raycast. */
  pendingClick: { x: number; y: number } | null
  /** performance.now() of the last deliberate input. */
  lastInputAt: number
  /** True while the arrival cinematic owns the camera. */
  locked: boolean
  /** Visitor may look around but not walk (e.g. while Lumen introduces the museum). */
  walkLocked: boolean
  // [Intégration ndi-2026] Nombre de chocs contre un mur depuis le début de la visite
  // (lu par le cerveau de Lumen pour repérer un visiteur perdu), et choc en cours.
  wallBumps: number
  bumping: boolean
}

export const navInput: NavInput = {
  forward: 0,
  strafe: 0,
  turn: 0,
  joystickForward: 0,
  joystickStrafe: 0,
  sprint: false,
  lookYaw: 0,
  lookPitch: 0,
  wheel: 0,
  hoverX: 0,
  hoverY: 0,
  glideTarget: null,
  pendingClick: null,
  lastInputAt: 0,
  locked: true,
  walkLocked: false,
  wallBumps: 0,
  bumping: false,
}

export function markInput() {
  navInput.lastInputAt = performance.now()
}

export function resetNavInput() {
  navInput.forward = 0
  navInput.strafe = 0
  navInput.turn = 0
  navInput.joystickForward = 0
  navInput.joystickStrafe = 0
  navInput.sprint = false
  navInput.lookYaw = 0
  navInput.lookPitch = 0
  navInput.wheel = 0
  navInput.glideTarget = null
  navInput.pendingClick = null
  navInput.locked = true
  navInput.walkLocked = false
  navInput.wallBumps = 0
  navInput.bumping = false
}

/* ---------------------------------------------------------------- */
/* Low-frequency wayfinding channel                                  */
/* ---------------------------------------------------------------- */

let zone: Zone = { kind: 'gate' }
let hasMoved = false
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

function sameZone(a: Zone, b: Zone) {
  if (a.kind !== b.kind) return false
  if (a.kind === 'wing' && b.kind === 'wing') return a.roomId === b.roomId
  if (a.kind === 'room' && b.kind === 'room') return a.roomId === b.roomId && a.area === b.area && a.period === b.period
  return true
}

export const wayfinding = {
  getZone: () => zone,
  getHasMoved: () => hasMoved,
  setZone(next: Zone) {
    if (sameZone(zone, next)) return
    zone = next
    emit()
  },
  setMoved() {
    if (hasMoved) return
    hasMoved = true
    emit()
  },
  reset() {
    zone = { kind: 'gate' }
    hasMoved = false
    emit()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export function useZone(): Zone {
  return useSyncExternalStore(wayfinding.subscribe, wayfinding.getZone, wayfinding.getZone)
}

export function useHasMoved(): boolean {
  return useSyncExternalStore(wayfinding.subscribe, wayfinding.getHasMoved, wayfinding.getHasMoved)
}
