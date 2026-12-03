// Le « Context » React du musée : c'est le tuyau qui transmet l'état de toutes
// les salles du MuseeProvider jusqu'à n'importe quel composant de la page
// (Sentinelle, et plus tard la mascotte ou le plan du musée).
import { createContext, useContext } from 'react'
import type { EtatMusee } from './simulationMusee'

// Ce que le store met à disposition des composants
export type ValeurMusee = {
  musee: EtatMusee // heure du musée + état et courbe de chaque salle
  enPause: boolean
  basculerPause: () => void // pause / reprise de TOUT le musée
  simulerDepassement: (idSalle: string) => void // incident immédiat dans une salle
}

// null tant qu'aucun MuseeProvider n'entoure le composant
export const MuseeContext = createContext<ValeurMusee | null>(null)

// Hook pour lire l'état du musée depuis n'importe quel composant
export function useMusee(): ValeurMusee {
  const valeur = useContext(MuseeContext)
  if (!valeur) {
    throw new Error('useMusee doit être utilisé à l’intérieur de <MuseeProvider>.')
  }
  return valeur
}
