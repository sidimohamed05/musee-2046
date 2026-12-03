// Hook React qui donne à la Sentinelle d'UNE salle ses données.
// Il ne simule plus rien lui-même : il lit l'état de la salle dans le store
// global du musée (MuseeProvider), qui fait avancer toutes les salles ensemble.
// La forme du résultat est la même qu'avant, pour que Sentinelle.tsx change peu.
import { useMusee } from './MuseeContext'

// Réexportés ici pour que les autres fichiers n'aient pas à changer leurs imports
export { TAILLE_HISTORIQUE, type Point } from './simulationMusee'

export function useSentinelle(idSalle: string) {
  const { musee, enPause, basculerPause, simulerDepassement } = useMusee()

  const salle = musee.salles[idSalle]
  if (!salle) {
    throw new Error(`La salle « ${idSalle} » n’est pas simulée par le musée.`)
  }

  return {
    etat: salle.etat,
    historique: salle.historique,
    enPause,
    basculerPause,
    // Le bouton de la page ne connaît que sa salle : on lui donne une fonction toute prête
    simulerDepassement: () => simulerDepassement(idSalle),
  }
}
