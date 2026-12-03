// Simulateur de la Sentinelle : il calcule les mesures minute par minute.
//
// Ici, il n'y a QUE des fonctions pures : elles ne touchent pas à React,
// ni à l'écran, ni à l'heure réelle. On leur donne un état, elles renvoient
// un nouvel état (sans modifier l'ancien). C'est ce qui les rend faciles à tester.
//
// Le hasard est passé en paramètre (fonction "alea") : dans le site on utilise
// Math.random, et dans les tests un générateur « à graine » qui donne
// toujours les mêmes nombres, pour que les tests soient reproductibles.
import { CO2_EXTERIEUR, FERMETURE, OUVERTURE, type ConfigSalle } from './config'

// Les 4 valeurs mesurées par la Sentinelle
export type Mesures = {
  temperature: number // °C
  humidite: number // % d'humidité relative
  co2: number // ppm (parties par million)
  visiteurs: number // personnes présentes dans la salle
}

// Un groupe scolaire en visite dans la salle
export type GroupeScolaire = {
  taille: number // nombre d'élèves
  minutesRestantes: number // combien de temps le groupe reste encore
}

// Tout ce qu'il faut savoir sur la Sentinelle à un instant donné
export type EtatSentinelle = {
  minute: number // heure simulée, en minutes depuis minuit (540 = 9 h 00)
  mesures: Mesures // dernières valeurs envoyées par le boîtier
  groupeScolaire: GroupeScolaire | null // null = pas de groupe en ce moment
  connectee: boolean // le boîtier communique-t-il avec le serveur ?
  minutesDeconnexion: number // durée restante d'une coupure réseau
  batterie: number // en %
  minuteDerniereMesure: number // heure de la dernière mesure reçue
}

// Une fonction qui renvoie un nombre au hasard entre 0 (inclus) et 1 (exclu)
export type Alea = () => number

// --- Réglages de la simulation -------------------------------------------

const VITESSE_VISITEURS = 0.15 // les visiteurs rejoignent vite leur cible
const VITESSE_CO2 = 0.05 // le CO₂ change lentement (inertie de l'air)
const VITESSE_TEMPERATURE = 0.03 // la température change encore plus lentement
const VITESSE_HUMIDITE = 0.02
const CHANCE_GROUPE = 1 / 240 // chance par minute qu'un groupe scolaire arrive
const CHANCE_COUPURE = 1 / 300 // chance par minute d'une coupure réseau
const BATTERIE_PAR_MINUTE = 0.04 // % de batterie consommé par minute

// --- Petits outils ---------------------------------------------------------

// Générateur de nombres « au hasard » à partir d'une graine (algorithme mulberry32).
// Même graine → mêmes nombres : pratique pour les tests.
export function creerAlea(graine: number): Alea {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Petit bruit au hasard entre -amplitude et +amplitude
function bruit(alea: Alea, amplitude: number): number {
  return (alea() * 2 - 1) * amplitude
}

// Garde une valeur entre un minimum et un maximum
function borner(valeur: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valeur))
}

// Fait avancer "actuel" d'une fraction du chemin vers "cible".
// Exemple : rapprocher(400, 1000, 0.05) → 430 (5 % du chemin).
// C'est ce qui donne l'inertie : la valeur ne saute jamais d'un coup.
function rapprocher(actuel: number, cible: number, vitesse: number): number {
  return actuel + (cible - actuel) * vitesse
}

// Transforme une minute (ex. 605) en texte (ex. "10 h 05")
export function formaterHeure(minute: number): string {
  const heures = Math.floor(minute / 60)
  const minutes = minute % 60
  return `${heures} h ${String(minutes).padStart(2, '0')}`
}

// --- Courbe de fréquentation -------------------------------------------------

// Renvoie l'affluence normale à une heure donnée, entre 0 (salle vide) et 1 (pleine).
// Calme à l'ouverture, pic vers 11 h, creux à midi, pic vers 15 h, baisse avant 19 h.
export function profilAffluence(minute: number): number {
  const heure = minute / 60

  // Une « bosse » (courbe en cloche) centrée sur une heure donnée
  const bosse = (centre: number, largeur: number) =>
    Math.exp(-((heure - centre) ** 2) / (2 * largeur ** 2))

  const fond = 0.15 // quelques visiteurs toute la journée
  let affluence = fond + 0.85 * bosse(11, 1.1) + 0.75 * bosse(15, 1.3)

  // Montée douce pendant les 45 premières minutes après l'ouverture
  affluence *= borner((minute - OUVERTURE) / 45, 0.1, 1)
  // La salle se vide pendant les 30 dernières minutes
  affluence *= borner((FERMETURE - minute) / 30, 0, 1)

  return borner(affluence, 0, 1)
}

// --- État initial et étape suivante ---------------------------------------------

// État de la Sentinelle à l'ouverture du musée : salle vide, air reposé.
export function etatInitial(config: ConfigSalle, alea: Alea): EtatSentinelle {
  return {
    minute: OUVERTURE,
    mesures: {
      temperature: config.temperatureCible + bruit(alea, 0.2),
      humidite: config.humiditeCible + bruit(alea, 1),
      co2: CO2_EXTERIEUR + bruit(alea, 5),
      visiteurs: 0,
    },
    groupeScolaire: null,
    connectee: true,
    minutesDeconnexion: 0,
    batterie: 100, // rechargée pendant la nuit
    minuteDerniereMesure: OUVERTURE,
  }
}

// Calcule les nouvelles mesures une minute plus tard.
export function mesuresSuivantes(
  mesures: Mesures,
  minute: number,
  groupe: GroupeScolaire | null,
  config: ConfigSalle,
  alea: Alea,
): Mesures {
  // 1. Visiteurs : ils suivent la courbe de la journée (+ le groupe scolaire)
  const tailleGroupe = groupe ? groupe.taille : 0
  const cibleVisiteurs = profilAffluence(minute) * config.visiteursMax * 0.85 + tailleGroupe
  const visiteurs = Math.round(
    borner(
      rapprocher(mesures.visiteurs, cibleVisiteurs, VITESSE_VISITEURS) + bruit(alea, 1.5),
      0,
      config.visiteursMax * 1.5,
    ),
  )

  // Remplissage de la salle : 0 = vide, 1 = pleine (peut dépasser 1)
  const remplissage = visiteurs / config.visiteursMax

  // 2. CO₂ : chaque visiteur respire et ajoute du CO₂.
  //    Plus la salle est petite, plus chaque personne compte.
  const co2ParVisiteur = 1800 / config.surfaceM2
  const cibleCo2 = CO2_EXTERIEUR + visiteurs * co2ParVisiteur
  const co2 = borner(rapprocher(mesures.co2, cibleCo2, VITESSE_CO2) + bruit(alea, 4), 400, 5000)

  // 3. Température : chaque corps chauffe un peu la salle (+2,5 °C si elle est pleine)
  const cibleTemperature = config.temperatureCible + 2.5 * remplissage
  const temperature =
    rapprocher(mesures.temperature, cibleTemperature, VITESSE_TEMPERATURE) + bruit(alea, 0.03)

  // 4. Humidité : dérive lentement (la respiration ajoute un peu d'humidité)
  const cibleHumidite = config.humiditeCible + 6 * remplissage
  const humidite = borner(
    rapprocher(mesures.humidite, cibleHumidite, VITESSE_HUMIDITE) + bruit(alea, 0.25),
    20,
    80,
  )

  return { temperature, humidite, co2, visiteurs }
}

// Fait avancer la simulation d'une minute. Renvoie un NOUVEL état.
export function etapeSuivante(etat: EtatSentinelle, config: ConfigSalle, alea: Alea): EtatSentinelle {
  const minute = etat.minute + 1

  // Après la fermeture, une nouvelle journée commence.
  if (minute > FERMETURE) {
    return etatInitial(config, alea)
  }

  // Groupe scolaire : il reste un moment, puis repart
  let groupe: GroupeScolaire | null = null
  if (etat.groupeScolaire && etat.groupeScolaire.minutesRestantes > 1) {
    groupe = { ...etat.groupeScolaire, minutesRestantes: etat.groupeScolaire.minutesRestantes - 1 }
  } else if (!etat.groupeScolaire && minute >= OUVERTURE + 30 && minute <= 17 * 60 && alea() < CHANCE_GROUPE) {
    // Arrivée d'un groupe (rare) : 30 à 45 % de la capacité, pendant 10 à 25 minutes
    groupe = {
      taille: Math.round(config.visiteursMax * (0.3 + alea() * 0.15)),
      minutesRestantes: 10 + Math.floor(alea() * 15),
    }
  }

  // Connexion réseau : coupures rares de 2 à 4 minutes
  let connectee = etat.connectee
  let minutesDeconnexion = etat.minutesDeconnexion
  if (!connectee) {
    minutesDeconnexion -= 1
    if (minutesDeconnexion <= 0) connectee = true
  } else if (alea() < CHANCE_COUPURE) {
    connectee = false
    minutesDeconnexion = 2 + Math.floor(alea() * 3)
  }

  const batterie = Math.max(0, etat.batterie - BATTERIE_PAR_MINUTE)
  const base = { ...etat, minute, groupeScolaire: groupe, connectee, minutesDeconnexion, batterie }

  // Pendant une coupure, le boîtier n'envoie rien : on garde les dernières mesures.
  if (!connectee) {
    return base
  }

  return {
    ...base,
    mesures: mesuresSuivantes(etat.mesures, minute, groupe, config, alea),
    minuteDerniereMesure: minute,
  }
}
