// Le « Context » de la mascotte : il permet à n'importe quel composant
// de faire parler Lumen avec useMascotte().dire(...)
import { createContext, useContext } from 'react'
import type { Message, Niveau, Reglages } from './reglages'
import type { Evenement, EvenementDate } from './regles'

// Le type Message est défini dans reglages.ts (sans React) ; on le réexporte ici
export type { Message }

// Tout ce que le provider met à disposition
export type ValeurMascotte = {
  message: Message | null // message affiché dans la bulle (null = pas de bulle)
  dire: (message: Message) => void // ne fait rien en silence (ni si le niveau ne l'autorise pas)
  fermer: () => void // ferme la bulle
  evenements: EvenementDate[] // derniers événements signalés par les pages
  signaler: (evenement: Evenement) => void // une page prévient Lumen (étape de visite, dépassement simulé…)
  reglages: Reglages
  basculerReduite: () => void
  basculerSilence: () => void
  changerNiveau: (niveau: Niveau) => void
  basculerVoix: () => void // lire les messages à voix haute (coupé par défaut)
  changerModeClippy: (actif: boolean) => void
}

export const MascotteContext = createContext<ValeurMascotte | null>(null)

// Hook pour parler à Lumen depuis n'importe quel composant
export function useMascotte(): ValeurMascotte {
  const valeur = useContext(MascotteContext)
  if (!valeur) {
    throw new Error('useMascotte doit être utilisé à l’intérieur de <MascotteProvider>.')
  }
  return valeur
}
