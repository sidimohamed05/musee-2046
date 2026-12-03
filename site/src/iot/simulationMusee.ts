// Simulation de TOUTES les salles du musée en même temps.
// Ce fichier ne contient que des fonctions pures : elles reçoivent l'état
// actuel et renvoient un NOUVEL état, sans rien modifier ni rien afficher.
// Le composant MuseeProvider s'en sert pour faire avancer le musée chaque seconde.
import { configDe } from './config'
import { declencherIncident, etapeSuivante, etatInitial, type Alea, type EtatSentinelle, type Mesures } from './simulateur'

// Nombre de mesures gardées pour la courbe (60 minutes simulées)
export const TAILLE_HISTORIQUE = 60

// Heure à laquelle le visiteur « arrive » au musée : 10 h 00.
// On simule d'avance la première heure pour que les courbes soient déjà remplies.
export const MINUTE_ARRIVEE = 10 * 60

// Un point de la courbe : les mesures + l'heure où elles ont été prises
export type Point = Mesures & { minute: number }

// Ce que le musée retient pour UNE salle : l'état de sa Sentinelle et sa courbe
export type SalleSimulee = {
  etat: EtatSentinelle
  historique: Point[]
}

// L'état du musée entier
export type EtatMusee = {
  minute: number // heure du musée, commune à toutes les salles
  salles: Record<string, SalleSimulee> // une entrée par salle (clé = id de la salle)
}

// --- Une seule salle -------------------------------------------------------------

// Ajoute la mesure actuelle à la courbe et ne garde que les 60 derniers points.
// Si un point existe déjà pour cette minute (cas du bouton « Simuler un
// dépassement »), on le remplace au lieu d'en ajouter un deuxième.
export function ajouterPoint(historique: Point[], etat: EtatSentinelle): Point[] {
  const point: Point = { ...etat.mesures, minute: etat.minute }
  const dernier = historique[historique.length - 1]
  const sansDoublon = dernier && dernier.minute === point.minute ? historique.slice(0, -1) : historique
  return [...sansDoublon, point].slice(-TAILLE_HISTORIQUE)
}

// Avance une salle d'une minute et ajoute la nouvelle mesure à sa courbe
function avancerSalle(salle: SalleSimulee, idSalle: string, alea: Alea): SalleSimulee {
  const etat = etapeSuivante(salle.etat, configDe(idSalle), alea)

  // Pendant une coupure réseau, aucune nouvelle mesure n'arrive :
  // la courbe ne bouge pas.
  const nouvelleMesure = etat.minuteDerniereMesure === etat.minute
  if (!nouvelleMesure) {
    return { etat, historique: salle.historique }
  }
  return { etat, historique: ajouterPoint(salle.historique, etat) }
}

// --- Tout le musée -----------------------------------------------------------------

// Fait avancer TOUTES les salles d'une minute (un « tick » de l'horloge du musée)
export function avancerMusee(musee: EtatMusee, alea: Alea): EtatMusee {
  const salles: Record<string, SalleSimulee> = {}
  let minute = musee.minute

  for (const [id, salle] of Object.entries(musee.salles)) {
    salles[id] = avancerSalle(salle, id, alea)
    // Toutes les salles avancent ensemble : elles ont donc toutes la même heure
    minute = salles[id].etat.minute
  }
  return { minute, salles }
}

// Ouvre le musée à 9 h 00 (salles vides), puis simule jusqu'à 10 h 00
export function demarrerMusee(idsSalles: string[], alea: Alea): EtatMusee {
  const salles: Record<string, SalleSimulee> = {}
  let minute = 0

  for (const id of idsSalles) {
    const etat = etatInitial(configDe(id), alea)
    salles[id] = { etat, historique: [{ ...etat.mesures, minute: etat.minute }] }
    minute = etat.minute // 9 h 00 pour toutes les salles
  }

  let musee: EtatMusee = { minute, salles }
  while (musee.minute < MINUTE_ARRIVEE) {
    musee = avancerMusee(musee, alea)
  }
  return musee
}

// Bouton « Simuler un dépassement » : l'incident est appliqué tout de suite,
// dans UNE seule salle. Les autres salles ne changent pas.
export function depassementDans(musee: EtatMusee, idSalle: string): EtatMusee {
  const salle = musee.salles[idSalle]
  if (!salle) return musee // salle inconnue : rien ne change

  const etat = declencherIncident(salle.etat, configDe(idSalle))
  return {
    minute: musee.minute,
    salles: { ...musee.salles, [idSalle]: { etat, historique: ajouterPoint(salle.historique, etat) } },
  }
}
