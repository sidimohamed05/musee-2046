// Les réglages de Lumen, partagés par TOUT le site : la visite accessible
// (MascotteProvider) et le musée 3D (/immersif) lisent et modifient le même objet.
// C'est un petit « store » externe à React : on s'y abonne avec useReglagesLumen().
// La sauvegarde utilise les fonctions pures de reglages.ts (même clé lumen-reglages-v1).
import { useSyncExternalStore } from 'react'
import { ecrireReglages, lireReglages, stockageDuNavigateur, type Reglages } from './reglages'

// Lus une seule fois, au chargement du site
let reglages: Reglages = lireReglages(stockageDuNavigateur())
const abonnes = new Set<() => void>()

export const reglagesLumen = {
  // Les réglages actuels (toujours le même objet tant que rien ne change)
  lire(): Reglages {
    return reglages
  },
  // Change un ou plusieurs réglages, les sauvegarde et prévient les abonnés
  modifier(changement: Partial<Reglages>) {
    reglages = { ...reglages, ...changement }
    ecrireReglages(stockageDuNavigateur(), reglages)
    abonnes.forEach((abonne) => abonne())
  },
  // S'abonner aux changements ; renvoie la fonction pour se désabonner
  abonner(abonne: () => void) {
    abonnes.add(abonne)
    return () => {
      abonnes.delete(abonne)
    }
  },
}

// Hook : le composant est ré-affiché à chaque changement de réglage
export function useReglagesLumen(): Reglages {
  return useSyncExternalStore(reglagesLumen.abonner, reglagesLumen.lire, reglagesLumen.lire)
}
