// Paramètres de la Sentinelle pour chaque salle du musée.
// Pour régler la simulation d'une salle, il suffit de changer les nombres ici.

// Heures d'ouverture du musée, en minutes depuis minuit
export const OUVERTURE = 9 * 60 // 9 h 00 → 540
export const FERMETURE = 19 * 60 // 19 h 00 → 1140

// Taux de CO₂ de l'air extérieur (salle vide et bien aérée), en ppm
export const CO2_EXTERIEUR = 420

// Sensibilité des œuvres exposées : plus elle est forte,
// plus la température et l'humidité doivent rester stables.
// (Utilisée à l'étape suivante pour choisir les seuils d'alerte.)
export type Sensibilite = 'faible' | 'moyenne' | 'forte'

export type ConfigSalle = {
  emplacement: string // où le boîtier est installé dans la salle
  surfaceM2: number // taille de la salle en m²
  visiteursMax: number // nombre de visiteurs prévu au maximum
  sensibilite: Sensibilite
  temperatureCible: number // température normale de la salle vide (°C)
  humiditeCible: number // humidité normale de la salle (%)
}

// Une configuration par salle (la clé est l'id de la salle dans data/salles.ts)
export const configsSalles: Record<string, ConfigSalle> = {
  energie: {
    emplacement: 'Mur du fond, à 1,5 m du sol, loin des fenêtres',
    surfaceM2: 200,
    visiteursMax: 80,
    sensibilite: 'moyenne',
    temperatureCible: 20,
    humiditeCible: 50,
  },
  sante: {
    emplacement: 'Près des vitrines d’échantillons, à 1,5 m du sol',
    surfaceM2: 120,
    visiteursMax: 45,
    sensibilite: 'forte', // documents anciens et échantillons fragiles
    temperatureCible: 19,
    humiditeCible: 50,
  },
  espace: {
    emplacement: 'Sous la maquette de fusée, au centre de la salle',
    surfaceM2: 300,
    visiteursMax: 120,
    sensibilite: 'faible', // grandes maquettes solides
    temperatureCible: 21,
    humiditeCible: 45,
  },
  numerique: {
    emplacement: 'À côté des vitrines d’appareils électroniques',
    surfaceM2: 150,
    visiteursMax: 60,
    sensibilite: 'moyenne',
    temperatureCible: 20,
    humiditeCible: 45, // l'électronique préfère un air un peu sec
  },
}

// Configuration utilisée si une salle n'a pas encore la sienne
const configParDefaut: ConfigSalle = {
  emplacement: 'Au centre de la salle',
  surfaceM2: 150,
  visiteursMax: 60,
  sensibilite: 'moyenne',
  temperatureCible: 20,
  humiditeCible: 50,
}

// Renvoie la configuration d'une salle à partir de son id
export function configDe(idSalle: string): ConfigSalle {
  return configsSalles[idSalle] ?? configParDefaut
}
