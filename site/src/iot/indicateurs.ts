// Description des 4 indicateurs affichés par la Sentinelle,
// et emplacement prévu pour les seuils d'alerte (étape suivante).
import type { ConfigSalle } from './config'
import type { Mesures } from './simulateur'

// Nom d'une mesure : 'temperature', 'humidite', 'co2' ou 'visiteurs'
export type CleMesure = keyof Mesures

export type Indicateur = {
  cle: CleMesure
  nom: string
  unite: string
  decimales: number // nombre de chiffres après la virgule à afficher
  jaugeMin: number // valeur qui correspond à une jauge vide
  jaugeMax: number // valeur qui correspond à une jauge pleine
}

// Liste des indicateurs pour une salle (la jauge des visiteurs dépend de la salle)
export function indicateursPour(config: ConfigSalle): Indicateur[] {
  return [
    { cle: 'temperature', nom: 'Température', unite: '°C', decimales: 1, jaugeMin: 15, jaugeMax: 30 },
    { cle: 'humidite', nom: 'Humidité', unite: '%', decimales: 0, jaugeMin: 0, jaugeMax: 100 },
    { cle: 'co2', nom: 'CO₂', unite: 'ppm', decimales: 0, jaugeMin: 400, jaugeMax: 2000 },
    { cle: 'visiteurs', nom: 'Visiteurs', unite: 'personnes', decimales: 0, jaugeMin: 0, jaugeMax: config.visiteursMax },
  ]
}

// Niveau d'une mesure : tout va bien, à surveiller, ou problème.
export type Niveau = 'normal' | 'attention' | 'alerte'

// Évalue le niveau d'une mesure.
// ÉTAPE SUIVANTE : ajouter ici les seuils (selon la mesure et la sensibilité
// des œuvres de la salle). Pour l'instant, tout est considéré « normal ».
export function evaluerNiveau(_cle: CleMesure, _valeur: number, _config: ConfigSalle): Niveau {
  return 'normal'
}
