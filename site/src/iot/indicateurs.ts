// Description des 4 indicateurs de la Sentinelle et de leurs SEUILS.
// Tout est en fonctions pures : on donne une valeur, on obtient un niveau.
import type { ConfigSalle, Sensibilite } from './config'
import type { Mesures } from './simulateur'

// Nom d'une mesure : 'temperature', 'humidite', 'co2' ou 'visiteurs'
export type CleMesure = keyof Mesures

// Niveau d'une mesure : tout va bien, à surveiller, ou problème.
export type Niveau = 'normal' | 'attention' | 'alerte'

// Le niveau de chacune des 4 mesures
export type Niveaux = Record<CleMesure, Niveau>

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

// Écrit un nombre à la française : 21.34 → "21,3" ; 1400 → "1 400"
export function formaterNombre(valeur: number, decimales: number): string {
  return valeur.toLocaleString('fr-FR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
}

// --- LES SEUILS ---------------------------------------------------------------
// Tous les seuils du musée sont réunis ici, pour être faciles à lire et à changer.

export const SEUILS = {
  // CO₂ : valeur maximale en ppm
  co2: { attention: 1000, alerte: 1400 },

  // Visiteurs : part de la capacité de la salle (0,9 = 90 %)
  visiteurs: { attention: 0.9, alerte: 1.0 },

  // Température : écart permis (en °C) autour de la température cible,
  // plus strict quand les œuvres sont fragiles.
  temperature: {
    forte: { attention: 1, alerte: 2 },
    moyenne: { attention: 2, alerte: 3 },
    faible: { attention: 3, alerte: 4 },
  } satisfies Record<Sensibilite, { attention: number; alerte: number }>,

  // Humidité : écart permis (en points de %) autour de l'humidité cible
  humidite: {
    forte: { attention: 5, alerte: 10 },
    moyenne: { attention: 8, alerte: 12 },
    faible: { attention: 10, alerte: 15 },
  } satisfies Record<Sensibilite, { attention: number; alerte: number }>,
}

// Il existe deux sortes de seuils :
// - « maximum » : problème si la valeur est trop HAUTE (CO₂, visiteurs) ;
// - « écart » : problème si la valeur s'éloigne trop de sa cible, vers le haut
//   OU vers le bas (température, humidité).
export type Seuils =
  | { sorte: 'maximum'; attention: number; alerte: number }
  | { sorte: 'ecart'; cible: number; attention: number; alerte: number }

// Donne les seuils (en vrais nombres) d'une mesure pour une salle
export function seuilsPour(cle: CleMesure, config: ConfigSalle): Seuils {
  switch (cle) {
    case 'co2':
      return { sorte: 'maximum', ...SEUILS.co2 }
    case 'visiteurs':
      return {
        sorte: 'maximum',
        // Math.ceil : on arrondit au nombre de personnes supérieur (0,9 × 45 = 40,5 → 41)
        attention: Math.ceil(SEUILS.visiteurs.attention * config.visiteursMax),
        alerte: Math.ceil(SEUILS.visiteurs.alerte * config.visiteursMax),
      }
    case 'temperature':
      return { sorte: 'ecart', cible: config.temperatureCible, ...SEUILS.temperature[config.sensibilite] }
    case 'humidite':
      return { sorte: 'ecart', cible: config.humiditeCible, ...SEUILS.humidite[config.sensibilite] }
  }
}

// Évalue le niveau d'une mesure en la comparant à ses seuils.
// Exemple pour le CO₂ : 999 → normal, 1000 → attention, 1400 → alerte.
export function evaluerNiveau(cle: CleMesure, valeur: number, config: ConfigSalle): Niveau {
  const seuils = seuilsPour(cle, config)

  // Ce qu'on compare aux seuils : la valeur elle-même, ou son écart à la cible
  const aComparer = seuils.sorte === 'maximum' ? valeur : Math.abs(valeur - seuils.cible)

  if (aComparer >= seuils.alerte) return 'alerte'
  if (aComparer >= seuils.attention) return 'attention'
  return 'normal'
}

// Évalue les 4 mesures d'un coup
export function niveauxDe(mesures: Mesures, config: ConfigSalle): Niveaux {
  return {
    temperature: evaluerNiveau('temperature', mesures.temperature, config),
    humidite: evaluerNiveau('humidite', mesures.humidite, config),
    co2: evaluerNiveau('co2', mesures.co2, config),
    visiteurs: evaluerNiveau('visiteurs', mesures.visiteurs, config),
  }
}

// Renvoie le plus grave de deux niveaux (alerte > attention > normal)
export function pireNiveau(a: Niveau, b: Niveau): Niveau {
  if (a === 'alerte' || b === 'alerte') return 'alerte'
  if (a === 'attention' || b === 'attention') return 'attention'
  return 'normal'
}

// Textes des seuils, pour les afficher sur la page.
// Exemple : { attention: "≥ 1 000 ppm", alerte: "≥ 1 400 ppm" }
export function texteSeuils(indicateur: Indicateur, config: ConfigSalle) {
  const seuils = seuilsPour(indicateur.cle, config)
  const u = indicateur.unite
  if (seuils.sorte === 'maximum') {
    return {
      cible: null,
      attention: `≥ ${formaterNombre(seuils.attention, 0)} ${u}`,
      alerte: `≥ ${formaterNombre(seuils.alerte, 0)} ${u}`,
    }
  }
  return {
    cible: `${formaterNombre(seuils.cible, 0)} ${u}`,
    attention: `écart ≥ ${seuils.attention} ${u}`,
    alerte: `écart ≥ ${seuils.alerte} ${u}`,
  }
}

// Phrase qui explique le problème d'une mesure en alerte (pour le bandeau).
// Elle ne contient PAS la valeur qui change chaque seconde : ainsi, le lecteur
// d'écran ne la relit pas sans arrêt.
export function messageProbleme(cle: CleMesure, valeur: number, config: ConfigSalle): string {
  const seuils = seuilsPour(cle, config)
  switch (cle) {
    case 'co2':
      return `CO₂ trop élevé (seuil d’alerte : ${formaterNombre(seuils.alerte, 0)} ppm)`
    case 'visiteurs':
      return `Salle trop pleine (seuil d’alerte : ${formaterNombre(seuils.alerte, 0)} personnes)`
    case 'temperature': {
      const sens = valeur > config.temperatureCible ? 'trop haute' : 'trop basse'
      return `Température ${sens} (cible ${config.temperatureCible} °C, alerte à ± ${seuils.alerte} °C)`
    }
    case 'humidite': {
      const sens = valeur > config.humiditeCible ? 'trop élevée' : 'trop basse'
      return `Humidité ${sens} (cible ${config.humiditeCible} %, alerte à ± ${seuils.alerte} %)`
    }
  }
}
