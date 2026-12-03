// Questions que l'on peut poser sur l'état du musée entier
// (utilisées par la mascotte, et plus tard par le plan du musée).
// Uniquement des fonctions pures : faciles à tester.
import { configDe, type ConfigSalle } from './config'
import { niveauxDe, pireNiveau, type Niveau } from './indicateurs'
import type { EtatSentinelle } from './simulateur'

// Une salle surveillée par une Sentinelle : son id (le slug de l'aile, ex. « medecine »)
// et son nom court (ex. « Médecine »)
export type SalleSurveillee = { id: string; nom: string }

// Résumé d'une salle pour une vue d'ensemble du musée
export type ResumeSalle = {
  id: string
  nom: string
  visiteurs: number
  tauxRemplissage: number // visiteurs / visiteursMax (0,5 = salle à moitié pleine)
  niveau: Niveau // le pire niveau des 4 mesures
}

// Niveau global d'une salle : le plus grave de ses 4 mesures
export function niveauSalle(etat: EtatSentinelle, config: ConfigSalle): Niveau {
  const niveaux = niveauxDe(etat.mesures, config)
  return Object.values(niveaux).reduce(pireNiveau, 'normal')
}

// Résumé de chaque salle. On reçoit la liste des salles et l'état de
// chaque Sentinelle (clé = id de la salle). Une salle sans état est ignorée.
export function etatDuMusee(salles: SalleSurveillee[], etats: Record<string, EtatSentinelle>): ResumeSalle[] {
  const resumes: ResumeSalle[] = []
  for (const salle of salles) {
    const etat = etats[salle.id]
    if (!etat) continue

    const config = configDe(salle.id)
    resumes.push({
      id: salle.id,
      nom: salle.nom,
      visiteurs: etat.mesures.visiteurs,
      tauxRemplissage: etat.mesures.visiteurs / config.visiteursMax,
      niveau: niveauSalle(etat, config),
    })
  }
  return resumes
}

// Rang de gravité : plus il est petit, plus la salle est calme
const GRAVITE: Record<Niveau, number> = { normal: 0, attention: 1, alerte: 2 }

// La salle la plus calme : d'abord le niveau le moins grave (normal si possible),
// puis, à niveau égal, le plus faible taux de remplissage.
// idAExclure : par exemple la salle où se trouve déjà le visiteur.
// Renvoie undefined s'il ne reste aucune salle.
export function salleLaPlusCalme(musee: ResumeSalle[], idAExclure?: string): ResumeSalle | undefined {
  let meilleure: ResumeSalle | undefined

  for (const salle of musee) {
    if (salle.id === idAExclure) continue

    const plusCalme =
      !meilleure ||
      GRAVITE[salle.niveau] < GRAVITE[meilleure.niveau] ||
      (GRAVITE[salle.niveau] === GRAVITE[meilleure.niveau] && salle.tauxRemplissage < meilleure.tauxRemplissage)

    if (plusCalme) meilleure = salle
  }
  return meilleure
}
