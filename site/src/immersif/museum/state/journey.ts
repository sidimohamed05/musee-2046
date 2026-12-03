import { useSyncExternalStore } from 'react'

/**
 * The visitor's journey after arrival: ARIA's introduction, the choice
 * between a guided journey and free exploration, and the guided tour itself.
 * Also holds what ARIA is currently saying and the visitor's audio settings.
 */

export type JourneyPhase = 'arriving' | 'intro' | 'choice' | 'guided' | 'free'

export interface Caption {
  speaker: 'ARIA' | 'label'
  text: string
  /** Unique key so repeated lines still re-animate. */
  key: number
}

export interface JourneyState {
  phase: JourneyPhase
  caption: Caption | null
  /** 0..1 how strongly ARIA is "speaking" (drives her light). */
  speaking: number
  tourStep: number
  tourPaused: boolean
  voice: boolean
  sound: boolean
}

let state: JourneyState = {
  phase: 'arriving',
  caption: null,
  speaking: 0,
  tourStep: 0,
  tourPaused: false,
  voice: false,
  sound: false,
}

let captionKey = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Mutable channel read every frame by ARIA's shader. */
export const ariaSignal = { speaking: 0, visible: 1 }

export const journey = {
  get: () => state,
  set(patch: Partial<JourneyState>) {
    state = { ...state, ...patch }
    emit()
  },
  say(text: string | null, speaker: Caption['speaker'] = 'ARIA') {
    state = { ...state, caption: text ? { speaker, text, key: ++captionKey } : null }
    emit()
  },
  reset() {
    state = { ...state, phase: 'arriving', caption: null, tourStep: 0, tourPaused: false }
    emit()
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}

export function useJourney(): JourneyState {
  return useSyncExternalStore(journey.subscribe, journey.get, journey.get)
}
