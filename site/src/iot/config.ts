// Paramètres de la Sentinelle pour chaque aile du musée.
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

// Une configuration par aile du musée (la clé est le slug de l'aile, voir contenu/ailes.ts).
// Chaque réglage suit ce qui est exposé dans l'aile.
export const configsSalles: Record<string, ConfigSalle> = {
  // Aile I : échantillons biologiques, documents et prothèses fragiles
  medecine: {
    emplacement: 'Près des vitrines d’échantillons biologiques, à 1,5 m du sol',
    surfaceM2: 120,
    visiteursMax: 45,
    sensibilite: 'forte', // échantillons fragiles : climat très stable
    temperatureCible: 19, // un peu plus frais pour les échantillons
    humiditeCible: 50,
  },
  // Aile II : ordinateurs, robots et maquettes électroniques
  technologie: {
    emplacement: 'Entre les vitrines d’ordinateurs et de robots, à 1,5 m du sol',
    surfaceM2: 180,
    visiteursMax: 70,
    sensibilite: 'moyenne',
    temperatureCible: 20,
    humiditeCible: 45, // l'électronique préfère un air un peu sec
  },
  // Aile III : la Biosphère et son mur végétal
  environnement: {
    emplacement: 'Loin du mur végétal (il fausserait l’humidité), à 1,5 m du sol',
    surfaceM2: 220,
    visiteursMax: 85,
    sensibilite: 'moyenne', // herbiers et instruments de mesure
    temperatureCible: 20,
    humiditeCible: 55, // les plantes vivantes aiment un air plus humide
  },
  // Aile IV : grandes maquettes de fusées et de satellites
  espace: {
    emplacement: 'Sous la maquette de fusée, au centre de la salle',
    surfaceM2: 300,
    visiteursMax: 120,
    sensibilite: 'faible', // grandes maquettes solides
    temperatureCible: 21,
    humiditeCible: 45,
  },
  // Aile V : l'Agora, lieu de débats, avec livres et documents d'archives
  societe: {
    emplacement: 'Au fond de l’Agora, loin des gradins, à 1,5 m du sol',
    surfaceM2: 250,
    visiteursMax: 100, // la plus grande foule : conférences et débats
    sensibilite: 'moyenne', // livres et affiches : ni trop sec, ni trop humide
    temperatureCible: 20,
    humiditeCible: 50,
  },
  // Aile VI : le Jardin solaire, sous une verrière
  energie: {
    emplacement: 'À l’ombre de la canopée solaire, à 1,5 m du sol',
    surfaceM2: 200,
    visiteursMax: 80,
    sensibilite: 'moyenne',
    temperatureCible: 20,
    humiditeCible: 50,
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
