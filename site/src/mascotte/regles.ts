// Le « cerveau » de Lumen : un moteur de règles en fonctions pures (sans React).
//
// Principe :
// 1. chaque règle regarde le Contexte (où est la personne, état du musée…)
//    et propose un message, ou rien ;
// 2. les règles anti-pénibilité filtrent les propositions (niveau, délai,
//    répétition, bulle déjà ouverte) ;
// 3. on garde la première proposition qui passe, et on met la Mémoire à jour.
import { salleLaPlusCalme, type ResumeSalle } from '../iot/musee'
import type { Gravite, Message, Reglages } from './reglages'
import * as T from './textes'

// --- Les données reçues -----------------------------------------------------------

// Les pages du site
// (« salle » = la page d'une aile, /salles/medecine ; « fiche » = /salles/medecine/crispr…
//  « immersif » = le musée 3D, /immersif)
export type Page = 'accueil' | 'salles' | 'salle' | 'fiche' | 'visite' | 'apropos' | 'introuvable' | 'immersif'

// Événements signalés par les pages (voir useMascotte().signaler)
export type Evenement =
  | { type: 'visite-etape'; index: number; total: number } // index : 0 = première étape
  | { type: 'depassement-simule'; idSalle: string }

// Un événement avec l'heure à laquelle il a eu lieu (en millisecondes)
export type EvenementDate = Evenement & { a: number }

// Ce que Lumen sait en plus dans le musée 3D
export type Contexte3D = {
  phase: 'accueil' | 'choix' | 'guidee' | 'libre' // moment de la visite
  zone: 'galerie' | 'rotonde' | 'aile' // où se trouve le visiteur (dans une aile : voir idSalle)
  ficheDevant?: { id: string; titre: string } // fiche devant laquelle il se tient
  ficheOuverte: boolean // il lit une fiche en ce moment
  chocsRecents: number // chocs contre un mur ces 30 dernières secondes
  secondesSansAile: number // temps passé à explorer sans entrer dans aucune aile
  ailesVisitees: number // ailes visitées (passeport), de 0 à 6
}

// Tout ce que Lumen sait de la situation
export type Contexte = {
  page: Page
  idSalle?: string // sur /salles/:aile et /salles/:aile/:fiche (aile existante) : le slug de l'aile
  slugFiche?: string // sur /salles/:aile/:fiche
  cheminInconnu?: string // sur une page 404 : l'adresse tapée
  etapeVisite?: { index: number; total: number } // sur /visite
  secondesInactivite: number // depuis le dernier mouvement de souris, touche, toucher ou défilement
  musee: ResumeSalle[] // résumé de toutes les salles (voir iot/musee.ts)
  co2EnAlerte: boolean // dans la salle actuelle
  ventilationActive: boolean // ventilation renforcée en marche dans la salle actuelle
  evenements: EvenementDate[] // événements récents
  musee3d?: Contexte3D // seulement sur la page « immersif »
}

// Ce dont Lumen se souvient
export type Memoire = {
  dits: Record<string, number> // id du message → heure où il a été dit
  dernierMessage: number | null // heure du dernier message (toutes gravités)
  dernierNonAttention: number | null // heure du dernier message « info » ou « conseil »
  affiche: { id: string; gravite: Gravite } | null // message affiché en ce moment (null = pas de bulle)
}

export const MEMOIRE_VIDE: Memoire = { dits: {}, dernierMessage: null, dernierNonAttention: null, affiche: null }

// --- Réglages du moteur -------------------------------------------------------------

export const SEUIL_SATURATION = 0.9 // salle remplie à 90 % ou plus
export const INACTIVITE_S = 60 // secondes sans bouger avant une astuce ou une anecdote
export const DELAI_NORMALE_MS = 45_000 // entre deux messages « info » / « conseil »
export const DELAI_BAVARDE_MS = 15_000
export const NON_REPETITION_MS = 5 * 60_000 // un même message ne revient pas avant 5 minutes
export const DUREE_EVENEMENT_MS = 60_000 // un événement reste « récent » pendant 1 minute
export const SEUIL_CHOCS = 3 // visiteur « perdu » : 3 chocs contre un mur en 30 secondes…
export const DELAI_PERDU_S = 150 // … ou 2 min 30 d'exploration sans entrer dans aucune aile
export const NOMBRE_AILES = 6

// Plus le rang est grand, plus c'est grave
const RANG: Record<Gravite, number> = { info: 0, conseil: 1, attention: 2 }

// --- Outils : adresse → page, et suggestion de salle -------------------------------

// Devine la page à partir de l'adresse (ex. « /salles/espace »).
// Pour une fiche (/salles/espace/le-telescope…), on vérifie seulement l'aile :
// Lumen ne connaît pas la liste des 104 fiches (elle est chargée avec la page).
export function pageDepuisChemin(
  chemin: string,
  idsSalles: string[],
): { page: Page; idSalle?: string; slugFiche?: string; cheminInconnu?: string } {
  // On enlève le « / » final éventuel : « /salles/ » = « /salles »
  const propre = chemin.length > 1 ? chemin.replace(/\/+$/, '') : chemin
  if (propre === '/' || propre === '') return { page: 'accueil' }
  if (propre === '/salles') return { page: 'salles' }
  if (propre === '/visite') return { page: 'visite' }
  if (propre === '/a-propos') return { page: 'apropos' }

  const morceaux = propre.split('/') // « /salles/espace » → ['', 'salles', 'espace']
  const aileConnue = morceaux[1] === 'salles' && idsSalles.includes(morceaux[2])
  if (aileConnue && morceaux.length === 3) {
    return { page: 'salle', idSalle: morceaux[2] }
  }
  if (aileConnue && morceaux.length === 4 && morceaux[3] !== '') {
    return { page: 'fiche', idSalle: morceaux[2], slugFiche: morceaux[3] }
  }
  return { page: 'introuvable', cheminInconnu: propre }
}

// Met un texte en minuscules, sans accents ni caractères spéciaux.
// « Santé » → « sante », « Espace%20 » → « espace »
export function normaliser(texte: string): string {
  let decode = texte
  try {
    decode = decodeURIComponent(texte) // « sant%C3%A9 » → « santé »
  } catch {
    // adresse mal encodée : on garde le texte tel quel
  }
  return decode
    .normalize('NFD') // sépare les lettres de leurs accents : « é » → « e » + « ´ »
    .replace(/[̀-ͯ]/g, '') // supprime les accents
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') // garde seulement les lettres et chiffres
}

// Distance de Levenshtein : le nombre minimum de lettres à ajouter, supprimer
// ou remplacer pour passer d'un mot à l'autre. « espase » → « espace » : 1.
export function distanceLevenshtein(a: string, b: string): number {
  // ligne[j] = distance entre le début de a (déjà parcouru) et les j premières lettres de b
  let ligne = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const suivante = [i]
    for (let j = 1; j <= b.length; j++) {
      const remplacement = a[i - 1] === b[j - 1] ? 0 : 1
      suivante[j] = Math.min(
        ligne[j] + 1, // suppression
        suivante[j - 1] + 1, // ajout
        ligne[j - 1] + remplacement, // remplacement (ou rien si même lettre)
      )
    }
    ligne = suivante
  }
  return ligne[b.length]
}

// Distance « normalisée » entre 0 (identiques) et 1 (rien à voir)
export function distanceNormalisee(a: string, b: string): number {
  const longueur = Math.max(a.length, b.length)
  return longueur === 0 ? 0 : distanceLevenshtein(a, b) / longueur
}

// Au-delà de cette distance, on considère que ce n'est pas la même salle
export const DISTANCE_MAX_SUGGESTION = 0.35

// Propose la salle la plus proche de l'adresse tapée (ou null si rien n'est proche).
// On compare le dernier morceau de l'adresse à l'id ET au nom de chaque salle.
export function suggererSalle(chemin: string, salles: { id: string; nom: string }[]) {
  const morceaux = chemin.split('/').filter((m) => m !== '')
  const tape = normaliser(morceaux[morceaux.length - 1] ?? '')
  if (tape === '') return null

  let meilleure: { id: string; nom: string } | null = null
  let meilleureDistance = Infinity
  for (const salle of salles) {
    const distance = Math.min(
      distanceNormalisee(tape, normaliser(salle.id)),
      distanceNormalisee(tape, normaliser(salle.nom)),
    )
    if (distance < meilleureDistance) {
      meilleure = salle
      meilleureDistance = distance
    }
  }
  return meilleureDistance <= DISTANCE_MAX_SUGGESTION ? meilleure : null
}

// --- Les règles : chacune propose un message, ou null ------------------------------

// Vrai si la personne est dans une aile : sur sa page ou sur l'une de ses fiches,
// ou, dans le musée 3D, à l'intérieur d'une aile
function dansUneAile(contexte: Contexte): boolean {
  if (contexte.page === 'immersif') return contexte.musee3d?.zone === 'aile' && contexte.idSalle !== undefined
  return contexte.page === 'salle' || contexte.page === 'fiche'
}

// Dans le musée 3D, en exploration libre (Lumen ne coupe pas la visite guidée)
function enExplorationLibre(contexte: Contexte): contexte is Contexte & { musee3d: Contexte3D } {
  return contexte.page === 'immersif' && contexte.musee3d?.phase === 'libre'
}
// (Elles reçoivent aussi la mémoire, pour les messages « une seule fois ».)

type Regle = (contexte: Contexte, memoire: Memoire, reglages: Reglages, maintenant: number) => Message | null

// Situation 3 : adresse inconnue (erreur 404)
const regleIntrouvable: Regle = (contexte) => {
  if (contexte.page !== 'introuvable' || contexte.cheminInconnu === undefined) return null
  const id = `introuvable-${contexte.cheminInconnu}`
  const salle = suggererSalle(contexte.cheminInconnu, contexte.musee)

  if (salle) {
    return {
      id,
      texte: T.texteSalleIntrouvable(salle.nom),
      voix: [`introuvable-${salle.id}`],
      gravite: 'attention',
      action: { libelle: T.actionAllerEnSalle(salle.nom), vers: `/salles/${salle.id}` },
    }
  }
  return {
    id,
    texte: T.TEXTE_ADRESSE_INCONNUE,
    voix: ['adresse-inconnue'],
    gravite: 'attention',
    action: { libelle: T.ACTION_TOUTES_LES_SALLES, vers: '/salles' },
  }
}

// Situation 2 (l'aide utile) : salle saturée ou en alerte → proposer la salle la plus calme
const regleSalleSaturee: Regle = (contexte, _memoire, _reglages, maintenant) => {
  if (!dansUneAile(contexte)) return null
  const salle = contexte.musee.find((s) => s.id === contexte.idSalle)
  if (!salle) return null

  const saturee = salle.tauxRemplissage >= SEUIL_SATURATION
  if (!saturee && salle.niveau !== 'alerte') return null

  // Phrase 1 : le problème, avec les vrais chiffres
  const phrases = [saturee ? T.texteSalleSaturee(salle.nom, salle.visiteurs, salle.tauxRemplissage) : T.texteSalleEnAlerte(salle.nom)]
  // À l'oral, une version générique, sans chiffres (le texte complet reste affiché)
  const voix = [saturee ? 'aile-saturee' : 'aile-en-alerte']
  if (contexte.co2EnAlerte) {
    phrases.push(contexte.ventilationActive ? T.TEXTE_CO2_VENTILATION : T.TEXTE_CO2)
    voix.push(contexte.ventilationActive ? 'co2-ventilation' : 'co2')
  }

  // Phrase 2 : la solution (une autre salle)
  const enTroisD = contexte.page === 'immersif'
  const calme = salleLaPlusCalme(contexte.musee, salle.id)
  let action: Message['action']
  if (calme) {
    phrases.push(
      calme.niveau === 'normal'
        ? T.texteSalleCalme(calme.nom, calme.visiteurs, calme.tauxRemplissage)
        : T.texteSalleMoinsChargee(calme.nom, calme.visiteurs, calme.tauxRemplissage),
    )
    voix.push(calme.niveau === 'normal' ? 'aile-calme' : 'aile-moins-chargee')
    // Dans le musée 3D, le bouton prend la navette jusqu'à cette aile
    const libelle = enTroisD ? T.actionNavette(calme.nom) : T.actionAllerEnSalle(calme.nom)
    action = { libelle, vers: `/salles/${calme.id}` }
  }

  // Dans le musée 3D, « Simuler un dépassement » est une demande du visiteur :
  // Lumen répond à chaque fois (nouvel id), même s'il l'a déjà dit, même en silence.
  const simulation = enTroisD ? evenementRecent(contexte, salle.id, maintenant) : undefined
  if (simulation) {
    return { id: `salle-saturee-${salle.id}-${simulation.a}`, texte: phrases.join(' '), voix, gravite: 'attention', action, reponse: true }
  }
  return { id: `salle-saturee-${salle.id}`, texte: phrases.join(' '), voix, gravite: 'attention', action }
}

// Le dernier « Simuler un dépassement » de cette salle, s'il date de moins d'une minute
function evenementRecent(contexte: Contexte, idSalle: string, maintenant: number): EvenementDate | undefined {
  return contexte.evenements.findLast(
    (e) => e.type === 'depassement-simule' && e.idSalle === idSalle && maintenant - e.a <= DUREE_EVENEMENT_MS,
  )
}

// Situation 6 : explication après « Simuler un dépassement » dans la salle affichée
const regleDepassement: Regle = (contexte, _memoire, _reglages, maintenant) => {
  if (contexte.page !== 'salle') return null
  const recent = contexte.evenements.some(
    (e) =>
      e.type === 'depassement-simule' && e.idSalle === contexte.idSalle && maintenant - e.a <= DUREE_EVENEMENT_MS,
  )
  if (!recent) return null
  return { id: `depassement-${contexte.idSalle}`, texte: T.TEXTE_DEPASSEMENT, voix: ['depassement'], gravite: 'conseil' }
}

// Situation 5 : dernière étape de la visite guidée
const regleFinVisite: Regle = (contexte) => {
  const etape = contexte.etapeVisite
  if (contexte.page !== 'visite' || !etape || etape.index !== etape.total - 1) return null

  const calme = salleLaPlusCalme(contexte.musee)
  const action =
    calme && calme.niveau === 'normal'
      ? { libelle: T.actionFinVisiteSalle(calme.nom), vers: `/salles/${calme.id}` }
      : { libelle: T.ACTION_RETOUR_HALL, vers: '/' }
  return { id: 'visite-terminee', texte: T.texteFinVisite(etape.total), voix: ['visite-terminee'], gravite: 'info', action }
}

// Inactivité : vrai si la personne ne bouge plus depuis 60 s, et que Lumen
// n'a rien dit depuis le début de cette pause (une intervention par pause, pas plus).
function estInactif(contexte: Contexte, memoire: Memoire, maintenant: number): boolean {
  if (contexte.secondesInactivite < INACTIVITE_S) return false
  const debutPause = maintenant - contexte.secondesInactivite * 1000
  return memoire.dernierMessage === null || memoire.dernierMessage < debutPause
}

// Situation 4a : inactif sur la visite guidée → astuce des flèches (une seule fois)
const regleAstuceFleches: Regle = (contexte, memoire, _reglages, maintenant) => {
  if (contexte.page !== 'visite' || !estInactif(contexte, memoire, maintenant)) return null
  if (memoire.dits['astuce-fleches'] !== undefined) return null // déjà dite une fois : c'est assez
  return { id: 'astuce-fleches', texte: T.TEXTE_ASTUCE_FLECHES, voix: ['astuce-fleches'], gravite: 'conseil' }
}

// Situation 4b : inactif dans une salle, en mode Bavarde → une anecdote
const regleAnecdote: Regle = (contexte, memoire, reglages, maintenant) => {
  if (reglages.niveau !== 'bavarde' || !dansUneAile(contexte) || !contexte.idSalle) return null
  if (!estInactif(contexte, memoire, maintenant)) return null

  // Première anecdote de la salle qui n'a pas été racontée récemment
  const anecdotes = T.ANECDOTES[contexte.idSalle] ?? []
  for (let i = 0; i < anecdotes.length; i++) {
    const id = `anecdote-${contexte.idSalle}-${i}`
    if (!ditRecemment(memoire, id, maintenant)) {
      return { id, texte: anecdotes[i], voix: [id], gravite: 'info' }
    }
  }
  return null
}

// --- Les règles du musée 3D ---------------------------------------------------------

// Situation 3D-c : 60 s sans bouger devant une fiche fermée → « Entrée pour découvrir »
const regleInviteFiche: Regle = (contexte, memoire, _reglages, maintenant) => {
  if (!enExplorationLibre(contexte)) return null
  const fiche = contexte.musee3d.ficheDevant
  if (!fiche || contexte.musee3d.ficheOuverte || !estInactif(contexte, memoire, maintenant)) return null
  return { id: `invite-fiche-${fiche.id}`, texte: T.texteInviteFiche(fiche.titre), voix: ['invite-fiche'], gravite: 'conseil' }
}

// Situation 3D-d : visiteur perdu (plusieurs chocs contre les murs, ou longtemps
// sans entrer dans une aile) → astuce de la navette, UNE SEULE FOIS par visite
const reglePerdu: Regle = (contexte, memoire) => {
  if (!enExplorationLibre(contexte)) return null
  if (memoire.dits['perdu'] !== undefined) return null // déjà dit : plus jamais
  const { chocsRecents, secondesSansAile, zone } = contexte.musee3d
  const perdu = chocsRecents >= SEUIL_CHOCS || (zone !== 'aile' && secondesSansAile >= DELAI_PERDU_S)
  return perdu ? { id: 'perdu', texte: T.TEXTE_PERDU, voix: ['perdu'], gravite: 'conseil' } : null
}

// Situation 3D-e : passeport complet (les 6 ailes visitées), une fois
const reglePasseportComplet: Regle = (contexte, memoire) => {
  if (!enExplorationLibre(contexte) || contexte.musee3d.ailesVisitees < NOMBRE_AILES) return null
  if (memoire.dits['passeport-complet'] !== undefined) return null
  return {
    id: 'passeport-complet',
    texte: T.TEXTE_PASSEPORT_COMPLET,
    voix: ['passeport-complet'],
    gravite: 'info',
    action: { libelle: T.ACTION_BILAN, vers: '#bilan' },
  }
}

// Situation 3D-a : l'accueil en 2046. Quelles phrases d'accueil dire, selon les réglages ?
// - Normale / Bavarde : tout l'accueil ;
// - Discrète : seulement la dernière phrase (la question « visite guidée ou exploration libre ? ») ;
// - Silence : rien (les deux boutons du choix restent affichés).
export function lignesAccueil(reglages: Reglages, lignes: string[]): string[] {
  if (reglages.silence) return []
  if (reglages.niveau === 'discrete') return lignes.slice(-1)
  return lignes
}

// Les règles, de la plus prioritaire à la moins prioritaire
const REGLES: Regle[] = [
  regleIntrouvable,
  regleSalleSaturee,
  regleDepassement,
  regleFinVisite,
  regleAstuceFleches,
  reglePasseportComplet,
  reglePerdu,
  regleAnecdote, // en Bavarde, l'anecdote passe avant l'invitation à ouvrir la fiche
  regleInviteFiche,
]

// --- Anti-pénibilité ---------------------------------------------------------------

function ditRecemment(memoire: Memoire, id: string, maintenant: number): boolean {
  const quand = memoire.dits[id]
  return quand !== undefined && maintenant - quand < NON_REPETITION_MS
}

// Ce message a-t-il le droit d'être dit maintenant ?
export function autorise(message: Message, memoire: Memoire, reglages: Reglages, maintenant: number): boolean {
  // Silence : rien de lui-même (il répond seulement aux demandes de la personne)
  if (reglages.silence && !message.reponse) return false
  // Discrète : seulement les problèmes, et les réponses aux demandes de la personne
  if (reglages.niveau === 'discrete' && message.gravite !== 'attention' && !message.reponse) return false
  // Pas de répétition avant 5 minutes
  if (ditRecemment(memoire, message.id, maintenant)) return false
  // Délai minimum entre deux messages « info » / « conseil » (« attention » passe toujours)
  if (message.gravite !== 'attention' && memoire.dernierNonAttention !== null) {
    const delai = reglages.niveau === 'bavarde' ? DELAI_BAVARDE_MS : DELAI_NORMALE_MS
    if (maintenant - memoire.dernierNonAttention < delai) return false
  }
  // Bulle déjà ouverte : on ne la remplace que par un message plus grave
  if (memoire.affiche && RANG[message.gravite] <= RANG[memoire.affiche.gravite]) return false
  return true
}

// --- La fonction principale -----------------------------------------------------------

// Choisit ce que Lumen doit dire maintenant (ou null), et renvoie la nouvelle mémoire.
export function choisirMessage(
  contexte: Contexte,
  memoire: Memoire,
  reglages: Reglages,
  maintenant: number,
): { message: Message | null; memoire: Memoire } {
  for (const regle of REGLES) {
    const message = regle(contexte, memoire, reglages, maintenant)
    if (message && autorise(message, memoire, reglages, maintenant)) {
      return { message, memoire: retenir(memoire, message, maintenant) }
    }
  }
  return { message: null, memoire }
}

// Nouvelle mémoire après avoir dit un message (l'ancienne n'est pas modifiée)
export function retenir(memoire: Memoire, message: Message, maintenant: number): Memoire {
  return {
    dits: { ...memoire.dits, [message.id]: maintenant },
    dernierMessage: maintenant,
    dernierNonAttention: message.gravite === 'attention' ? memoire.dernierNonAttention : maintenant,
    affiche: { id: message.id, gravite: message.gravite },
  }
}
