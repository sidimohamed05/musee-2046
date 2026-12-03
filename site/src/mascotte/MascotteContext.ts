// Le « Context » de la mascotte : il permet à n'importe quel composant
// de faire parler Lumen avec useMascotte().dire(...)
import { createContext, useContext } from 'react'
import type { Gravite, Niveau, Reglages } from './reglages'

// Un message de Lumen
export type Message = {
  id: string // identifiant du message (ex. « bienvenue »)
  texte: string
  gravite: Gravite // 'info' | 'conseil' | 'attention'
  action?: { libelle: string; vers: string } // bouton facultatif : lien interne, ex. « Y aller » → /visite
}

// Tout ce que le provider met à disposition
export type ValeurMascotte = {
  message: Message | null // message affiché dans la bulle (null = pas de bulle)
  dire: (message: Message) => void // ne fait rien en silence (ni si le niveau ne l'autorise pas)
  fermer: () => void // ferme la bulle
  reglages: Reglages
  basculerReduite: () => void
  basculerSilence: () => void
  changerNiveau: (niveau: Niveau) => void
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
