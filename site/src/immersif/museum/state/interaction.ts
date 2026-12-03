import { useSyncExternalStore } from 'react'
import type { RoomId } from '../../../contenu/donnees/types'

/**
 * What the visitor can interact with right now, and what they are focused on.
 *
 * `presence` is written every frame by the visitor controller and read every
 * frame by 3D objects (no React renders). `prompt` and `focus` are
 * low-frequency and drive the HUD.
 */

export type Target =
  | { kind: 'portal'; index: number }
  | { kind: 'exhibit'; slotId: string }
  | { kind: 'centre'; roomId: RoomId }
  | { kind: 'compare'; roomId: RoomId }
  | { kind: 'lumen' }
  | { kind: 'choice'; mode: 'guided' | 'free' }

export const presence = {
  x: 0,
  z: 0,
  /** 0..1 activation of each wing portal, from proximity and facing. */
  portals: [0, 0, 0, 0, 0, 0],
  /** Exhibit slot the visitor is standing at, if any. */
  exhibit: null as string | null,
  /** 0..1 closeness to the central installation of the wing the visitor is in. */
  centre: 0,
  /** Wing the visitor is currently inside, if any. */
  roomIndex: -1,
  /** Hovered object id (pointer over), for subtle highlights. */
  hovered: null as string | null,
}

let prompt: Target | null = null
let focus: Target | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Field-by-field comparison: called every frame, so no JSON / allocation. */
function same(a: Target | null, b: Target | null) {
  if (a === b) return true
  if (!a || !b || a.kind !== b.kind) return false
  switch (a.kind) {
    case 'portal':
      return a.index === (b as typeof a).index
    case 'exhibit':
      return a.slotId === (b as typeof a).slotId
    case 'centre':
    case 'compare':
      return a.roomId === (b as typeof a).roomId
    case 'choice':
      return a.mode === (b as typeof a).mode
    case 'lumen':
      return true
  }
}

type Activator = (target: Target) => void
let activator: Activator = () => {}

export const interaction = {
  getPrompt: () => prompt,
  getFocus: () => focus,
  setPrompt(next: Target | null) {
    if (same(prompt, next)) return
    prompt = next
    emit()
  },
  setFocus(next: Target | null) {
    if (same(focus, next)) return
    focus = next
    emit()
  },
  /** The experience registers how targets are activated (it owns the museum context). */
  setActivator(fn: Activator) {
    activator = fn
  },
  activate(target: Target) {
    activator(target)
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}

export function usePrompt() {
  return useSyncExternalStore(interaction.subscribe, interaction.getPrompt, interaction.getPrompt)
}

export function useFocus() {
  return useSyncExternalStore(interaction.subscribe, interaction.getFocus, interaction.getFocus)
}
