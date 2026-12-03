// Les événements que le musée 3D signale au cerveau de Lumen
// (pour l'instant : « Simuler un dépassement » sur la plaque Climat de l'aile).
// Petit store externe : CerveauLumen3D s'y abonne avec useEvenementsLumen().
import { useSyncExternalStore } from 'react'
import type { Evenement, EvenementDate } from '../../../mascotte/regles'

// Nombre d'événements gardés (les plus récents), comme sur le reste du site
const TAILLE = 10

let evenements: EvenementDate[] = []
const abonnes = new Set<() => void>()

export const evenementsLumen = {
  lire: () => evenements,
  // Une partie du musée prévient Lumen ; on note l'heure de l'événement
  signaler(evenement: Evenement) {
    evenements = [...evenements, { ...evenement, a: Date.now() }].slice(-TAILLE)
    abonnes.forEach((abonne) => abonne())
  },
  // Nouvelle visite : on oublie tout
  vider() {
    evenements = []
    abonnes.forEach((abonne) => abonne())
  },
  abonner(abonne: () => void) {
    abonnes.add(abonne)
    return () => {
      abonnes.delete(abonne)
    }
  },
}

export function useEvenementsLumen(): EvenementDate[] {
  return useSyncExternalStore(evenementsLumen.abonner, evenementsLumen.lire, evenementsLumen.lire)
}
