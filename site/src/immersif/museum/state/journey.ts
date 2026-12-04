import { useSyncExternalStore } from 'react'
import { peutParler } from '../../../mascotte/reglages'
import { reglagesLumen } from '../../../mascotte/reglagesPartages'

/**
 * Le parcours du visiteur après l'arrivée : l'accueil de Lumen, le choix
 * entre visite guidée et exploration libre, puis la visite guidée elle-même.
 * Contient aussi ce que Lumen dit en ce moment (la « bulle ») et le son d'ambiance.
 * Ses réglages (silence, niveau, voix…) sont ceux de tout le site : voir
 * src/mascotte/reglagesPartages.ts.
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
  // Répliques à lire à voix haute (identifiants du registre src/mascotte/repliques.ts)
  voix?: string[]
}

export interface JourneyState {
  phase: JourneyPhase
  caption: Caption | null
  tourStep: number
  tourPaused: boolean
  sound: boolean
}

let state: JourneyState = {
  phase: 'arriving',
  caption: null,
  tourStep: 0,
  tourPaused: false,
  sound: false,
}

let captionKey = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/**
 * Canal « mutable » lu à chaque image par le Lumen 3D (aucun rendu React) :
 * - visible : 0 ou 1, Lumen apparaît en fondu à l'arrivée ;
 * - alert : 0 ou 1, lumière ambre quand il signale un problème.
 * (La force de sa parole est dans src/mascotte/voix.ts : parole.niveau.)
 */
export const lumenSignal = { visible: 1, alert: 0 }

// Options d'une réplique
type OptionsReplique = {
  gravite?: Gravite
  action?: Caption['action']
  id?: string
  // Réponse à une demande du visiteur (il a cliqué, choisi, ouvert une fiche) :
  // Lumen répond même en silence ou en mode Discrète
  reponse?: boolean
  voix?: string[] // répliques parlées (voir Caption)
}

export const journey = {
  get: () => state,
  set(patch: Partial<JourneyState>) {
    state = { ...state, ...patch }
    emit()
  },
  // Faire parler Lumen (ou afficher une information du musée) ; null efface la bulle.
  // Renvoie false si les réglages ne lui permettent pas de le dire (rien ne change).
  say(text: string | null, speaker: Caption['speaker'] = 'lumen', options: OptionsReplique = {}): boolean {
    const gravite = options.gravite ?? 'info'
    if (text && speaker === 'lumen' && !peutParler(reglagesLumen.lire(), gravite, options.reponse)) return false
    state = {
      ...state,
      caption: text
        ? { speaker, text, key: ++captionKey, gravite, action: options.action, id: options.id, voix: options.voix }
        : null,
    }
    lumenSignal.alert = text && speaker === 'lumen' && gravite === 'attention' ? 1 : 0
    emit()
    return true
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
