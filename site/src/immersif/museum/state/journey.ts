import { useSyncExternalStore } from 'react'

/**
 * Le parcours du visiteur après l'arrivée : l'accueil de Lumen, le choix
 * entre visite guidée et exploration libre, puis la visite guidée elle-même.
 * Contient aussi ce que Lumen dit en ce moment (la « bulle ») et le son d'ambiance.
 */

export type JourneyPhase = 'arriving' | 'intro' | 'choice' | 'guided' | 'free'

// Gravité d'une réplique, comme sur le reste du site (voir src/mascotte/reglages.ts)
export type Gravite = 'info' | 'conseil' | 'attention'

export interface Caption {
  // 'lumen' : Lumen parle (bulle avec son portrait) ; 'label' : simple information du musée
  speaker: 'lumen' | 'label'
  text: string
  /** Clé unique : une même réplique répétée s'anime quand même. */
  key: number
  // 'attention' : Lumen signale un problème (sa lumière passe à l'ambre)
  gravite: Gravite
  // Bouton facultatif sous la bulle (ex. « Prendre la navette vers l'aile Espace »)
  action?: { libelle: string; vers: string }
  // Identifiant de la réplique, quand elle vient du cerveau de Lumen (regles.ts)
  id?: string
}

export interface JourneyState {
  phase: JourneyPhase
  caption: Caption | null
  tourStep: number
  tourPaused: boolean
  voice: boolean
  sound: boolean
}

let state: JourneyState = {
  phase: 'arriving',
  caption: null,
  tourStep: 0,
  tourPaused: false,
  voice: false,
  sound: false,
}

let captionKey = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/**
 * Canal « mutable » lu à chaque image par le Lumen 3D (aucun rendu React) :
 * - speaking : 0..1, force de la parole (sa lumière est plus vive quand il parle) ;
 * - visible : 0 ou 1, Lumen apparaît en fondu à l'arrivée ;
 * - alert : 0 ou 1, lumière ambre quand il signale un problème.
 */
export const lumenSignal = { speaking: 0, visible: 1, alert: 0 }

// Options d'une réplique
type OptionsReplique = { gravite?: Gravite; action?: Caption['action']; id?: string }

export const journey = {
  get: () => state,
  set(patch: Partial<JourneyState>) {
    state = { ...state, ...patch }
    emit()
  },
  // Faire parler Lumen (ou afficher une information du musée) ; null efface la bulle
  say(text: string | null, speaker: Caption['speaker'] = 'lumen', options: OptionsReplique = {}) {
    const gravite = options.gravite ?? 'info'
    state = {
      ...state,
      caption: text ? { speaker, text, key: ++captionKey, gravite, action: options.action, id: options.id } : null,
    }
    lumenSignal.alert = text && speaker === 'lumen' && gravite === 'attention' ? 1 : 0
    emit()
  },
  reset() {
    state = { ...state, phase: 'arriving', caption: null, tourStep: 0, tourPaused: false }
    lumenSignal.alert = 0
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
