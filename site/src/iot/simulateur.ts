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
import {
  formaterNombre,
  indicateursPour,
  niveauxDe,
  pireNiveau,
  type Niveau,
  type Niveaux,
} from './indicateurs'
import { ajouterAuJournal, type Evenement } from './journal'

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

// Incident simulé : afflux massif de visiteurs + ventilation en panne
export type Incident = {
  minutesRestantes: number
}

// Les actions automatiques : true = en marche, false = arrêtée
export type Actions = {
  ventilation: boolean // ventilation renforcée
  entreeRegulee: boolean // entrée des visiteurs limitée
  climatisation: boolean // retour rapide à la température / humidité cible
}
export type CleAction = keyof Actions

// Nom et explication de chaque action (affichés sur la page et dans le journal)
export const ACTIONS: Record<CleAction, { nom: string; description: string }> = {
  ventilation: {
    nom: 'Ventilation renforcée',
    description: 'Si le CO₂ est en alerte, l’air est renouvelé beaucoup plus vite.',
  },
  entreeRegulee: {
    nom: 'Entrée régulée',
    description: 'Si la salle est trop pleine, les entrées sont limitées à 80 % de la capacité.',
  },
  climatisation: {
    nom: 'Climatisation',
    description: 'Si la température ou l’humidité est en alerte, retour rapide à la valeur cible.',
  },
}

// Tout ce qu'il faut savoir sur la Sentinelle à un instant donné
export type EtatSentinelle = {
  minute: number // heure simulée, en minutes depuis minuit (540 = 9 h 00)
  mesures: Mesures // dernières valeurs envoyées par le boîtier
  groupeScolaire: GroupeScolaire | null // null = pas de groupe en ce moment
  incident: Incident | null // null = pas d'incident en cours
  actions: Actions
  connectee: boolean // le boîtier communique-t-il avec le serveur ?
  minutesDeconnexion: number // durée restante d'une coupure réseau
  batterie: number // en %
  minuteDerniereMesure: number // heure de la dernière mesure reçue
  journal: Evenement[] // 10 derniers événements, du plus récent au plus ancien
  nombreAlertes: number // compteur des alertes déclenchées (sert au bouton « Acquitter »)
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

// Réglages des actions automatiques
const VITESSE_VENTILATION = 0.12 // le CO₂ descend bien plus vite vers 420 ppm…
const VARIATION_MAX_CO2 = 60 // …mais de 60 ppm par minute au plus (l'air ne se vide pas d'un coup)
const PLAFOND_REGULATION = 0.8 // entrée régulée : 80 % de la capacité au maximum
const VITESSE_CLIMATISATION_TEMP = 0.06
const VITESSE_CLIMATISATION_HUMIDITE = 0.08

// Réglages de l'incident « Simuler un dépassement »
const DUREE_INCIDENT = 5 // minutes simulées
const AFFLUX_INCIDENT = 1.2 // 120 % de la capacité
const CO2_INCIDENT = 1600 // ppm au moment du clic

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

// --- Actions automatiques (avec hystérésis) -------------------------------------

// HYSTÉRÉSIS : une action s'allume au seuil d'ALERTE, mais ne s'éteint
// qu'une fois la mesure revenue sous le seuil d'ATTENTION (niveau normal).
// Entre les deux (niveau attention), elle garde son état précédent.
// Sans cela, une valeur qui oscille autour du seuil ferait clignoter
// l'action marche / arrêt / marche / arrêt…
export function hysteresis(actif: boolean, niveau: Niveau): boolean {
  if (niveau === 'alerte') return true
  if (niveau === 'normal') return false
  return actif // niveau « attention » : on ne change rien
}

// Calcule le nouvel état des 3 actions à partir des niveaux des mesures
export function mettreAJourActions(actions: Actions, niveaux: Niveaux): Actions {
  return {
    ventilation: hysteresis(actions.ventilation, niveaux.co2),
    entreeRegulee: hysteresis(actions.entreeRegulee, niveaux.visiteurs),
    climatisation: hysteresis(actions.climatisation, pireNiveau(niveaux.temperature, niveaux.humidite)),
  }
}

// --- Réaction aux seuils et journal ---------------------------------------------

// Compare l'état d'avant et l'état d'après une minute (ou un clic) :
// met à jour les actions automatiques, écrit les événements dans le journal
// et compte les nouvelles alertes.
function reagir(avant: EtatSentinelle, apres: EtatSentinelle, config: ConfigSalle, dejaArrives: Evenement[]): EtatSentinelle {
  const minute = apres.minute
  const evenements: Evenement[] = [...dejaArrives]
  const niveauxAvant = niveauxDe(avant.mesures, config)
  const niveauxApres = niveauxDe(apres.mesures, config)
  let nombreAlertes = apres.nombreAlertes

  // Fin de l'incident simulé
  if (avant.incident && !apres.incident) {
    evenements.push({ minute, gravite: 'info', message: 'Fin de l’incident : la ventilation est réparée' })
  }

  // Coupure et retour du réseau
  if (avant.connectee && !apres.connectee) {
    evenements.push({ minute, gravite: 'attention', message: 'Coupure réseau : plus aucune mesure reçue' })
  }
  if (!avant.connectee && apres.connectee) {
    evenements.push({ minute, gravite: 'info', message: 'Réseau rétabli : les mesures reprennent' })
  }

  // Début et fin d'alerte pour chaque mesure
  for (const indicateur of indicateursPour(config)) {
    const etaitEnAlerte = niveauxAvant[indicateur.cle] === 'alerte'
    const estEnAlerte = niveauxApres[indicateur.cle] === 'alerte'
    // (fonction et non variable : on ne formate le texte que s'il y a un événement)
    const valeur = () => `${formaterNombre(apres.mesures[indicateur.cle], indicateur.decimales)} ${indicateur.unite}`
    if (!etaitEnAlerte && estEnAlerte) {
      nombreAlertes += 1
      evenements.push({ minute, gravite: 'alerte', message: `Début d’alerte : ${indicateur.nom} (${valeur()})` })
    }
    if (etaitEnAlerte && !estEnAlerte) {
      evenements.push({ minute, gravite: 'info', message: `Fin d’alerte : ${indicateur.nom} (${valeur()})` })
    }
  }

  // Actions automatiques qui démarrent ou s'arrêtent
  const actions = mettreAJourActions(apres.actions, niveauxApres)
  for (const cle of Object.keys(ACTIONS) as CleAction[]) {
    if (!apres.actions[cle] && actions[cle]) {
      evenements.push({ minute, gravite: 'attention', message: `Action automatique activée : ${ACTIONS[cle].nom}` })
    }
    if (apres.actions[cle] && !actions[cle]) {
      evenements.push({ minute, gravite: 'info', message: `Action automatique arrêtée : ${ACTIONS[cle].nom}` })
    }
  }

  return { ...apres, actions, nombreAlertes, journal: ajouterAuJournal(apres.journal, evenements) }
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
    incident: null,
    actions: { ventilation: false, entreeRegulee: false, climatisation: false },
    connectee: true,
    minutesDeconnexion: 0,
    batterie: 100, // rechargée pendant la nuit
    minuteDerniereMesure: OUVERTURE,
    journal: [],
    nombreAlertes: 0,
  }
}

// Calcule les nouvelles mesures une minute plus tard.
// Les actions automatiques en marche et l'incident éventuel changent le calcul.
export function mesuresSuivantes(
  mesures: Mesures,
  minute: number,
  groupe: GroupeScolaire | null,
  config: ConfigSalle,
  alea: Alea,
  actions: Actions,
  incident: Incident | null,
): Mesures {
  // 1. Visiteurs : ils suivent la courbe de la journée (+ le groupe scolaire)
  const tailleGroupe = groupe ? groupe.taille : 0
  let cibleVisiteurs = profilAffluence(minute) * config.visiteursMax * 0.85 + tailleGroupe
  if (actions.entreeRegulee) {
    // Entrée régulée : on ne laisse pas dépasser 80 % de la capacité
    cibleVisiteurs = Math.min(cibleVisiteurs, config.visiteursMax * PLAFOND_REGULATION)
  }
  if (incident) {
    // Pendant l'incident, la foule est déjà dans la salle : elle y reste
    cibleVisiteurs = config.visiteursMax * AFFLUX_INCIDENT
  }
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
  let co2ParVisiteur = 1800 / config.surfaceM2
  if (incident) co2ParVisiteur *= 1.5 // ventilation en panne : l'air n'est plus renouvelé
  let cibleCo2 = CO2_EXTERIEUR + visiteurs * co2ParVisiteur
  let vitesseCo2 = VITESSE_CO2
  if (actions.ventilation && !incident) {
    // Ventilation renforcée (impossible tant que la ventilation est en panne)
    cibleCo2 = CO2_EXTERIEUR
    vitesseCo2 = VITESSE_VENTILATION
  }
  const variationCo2 = borner(
    rapprocher(mesures.co2, cibleCo2, vitesseCo2) - mesures.co2,
    -VARIATION_MAX_CO2,
    VARIATION_MAX_CO2,
  )
  const co2 = borner(mesures.co2 + variationCo2 + bruit(alea, 4), 400, 5000)

  // 3. Température : chaque corps chauffe un peu la salle (+2,5 °C si elle est pleine).
  //    Avec la climatisation, on revient plus vite vers la température cible.
  const cibleTemperature = actions.climatisation
    ? config.temperatureCible
    : config.temperatureCible + 2.5 * remplissage
  const vitesseTemperature = actions.climatisation ? VITESSE_CLIMATISATION_TEMP : VITESSE_TEMPERATURE
  const temperature = rapprocher(mesures.temperature, cibleTemperature, vitesseTemperature) + bruit(alea, 0.03)

  // 4. Humidité : dérive lentement (la respiration ajoute un peu d'humidité)
  const cibleHumidite = actions.climatisation ? config.humiditeCible : config.humiditeCible + 6 * remplissage
  const vitesseHumidite = actions.climatisation ? VITESSE_CLIMATISATION_HUMIDITE : VITESSE_HUMIDITE
  const humidite = borner(
    rapprocher(mesures.humidite, cibleHumidite, vitesseHumidite) + bruit(alea, 0.25),
    20,
    80,
  )

  return { temperature, humidite, co2, visiteurs }
}

// Fait avancer la simulation d'une minute. Renvoie un NOUVEL état.
export function etapeSuivante(etat: EtatSentinelle, config: ConfigSalle, alea: Alea): EtatSentinelle {
  const minute = etat.minute + 1

  // Après la fermeture, une nouvelle journée commence
  // (on garde seulement le journal et le compteur d'alertes).
  if (minute > FERMETURE) {
    const nouvelleJournee = etatInitial(config, alea)
    return {
      ...nouvelleJournee,
      journal: ajouterAuJournal(etat.journal, [
        { minute: OUVERTURE, gravite: 'info', message: 'Nouvelle journée : ouverture du musée' },
      ]),
      nombreAlertes: etat.nombreAlertes,
    }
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

  // Incident simulé : il dure quelques minutes puis s'arrête tout seul
  const incident =
    etat.incident && etat.incident.minutesRestantes > 1
      ? { minutesRestantes: etat.incident.minutesRestantes - 1 }
      : null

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
  let apres: EtatSentinelle = {
    ...etat,
    minute,
    groupeScolaire: groupe,
    incident,
    connectee,
    minutesDeconnexion,
    batterie,
  }

  // Pendant une coupure, le boîtier n'envoie rien : on garde les dernières mesures.
  if (connectee) {
    apres = {
      ...apres,
      mesures: mesuresSuivantes(etat.mesures, minute, groupe, config, alea, etat.actions, etat.incident),
      minuteDerniereMesure: minute,
    }
  }

  return reagir(etat, apres, config, [])
}

// Bouton « Simuler un dépassement » : déclenche TOUT DE SUITE un incident
// (afflux massif + ventilation en panne). Les mesures, les niveaux, les actions
// et le journal sont mis à jour immédiatement, sans attendre la minute suivante.
export function declencherIncident(etat: EtatSentinelle, config: ConfigSalle): EtatSentinelle {
  const apres: EtatSentinelle = {
    ...etat,
    incident: { minutesRestantes: DUREE_INCIDENT },
    mesures: {
      ...etat.mesures,
      visiteurs: Math.round(config.visiteursMax * AFFLUX_INCIDENT),
      co2: Math.max(etat.mesures.co2, CO2_INCIDENT),
    },
    minuteDerniereMesure: etat.minute, // le boîtier envoie aussitôt une mesure d'alarme
  }
  return reagir(etat, apres, config, [
    { minute: etat.minute, gravite: 'alerte', message: 'Incident simulé : afflux massif et ventilation en panne' },
  ])
}
