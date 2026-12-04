// Réglages de Lumen, la mascotte, et leur sauvegarde dans le navigateur.
// Uniquement des fonctions pures : on leur donne le « stockage » en paramètre,
// ce qui permet de les tester avec un faux stockage.
//
// Attention : localStorage peut être absent (navigation privée, réglages
// du navigateur…) ou contenir n'importe quoi. Dans tous ces cas, on revient
// aux valeurs par défaut au lieu de planter.

// Niveau d'intervention choisi par la personne
export type Niveau = 'discrete' | 'normale' | 'bavarde'
export const NIVEAUX: Niveau[] = ['discrete', 'normale', 'bavarde']

// Gravité d'un message de Lumen
export type Gravite = 'info' | 'conseil' | 'attention'

// Un message de Lumen
export type Message = {
  id: string // identifiant du message (ex. « bienvenue », « salle-saturee-sante »)
  texte: string
  gravite: Gravite
  action?: { libelle: string; vers: string } // bouton facultatif : lien interne, ex. « Y aller » → /visite
  // Vrai si c'est la réponse à une demande de la personne (elle a cliqué sur
  // quelque chose) : Lumen répond alors même en silence ou en mode Discrète.
  reponse?: boolean
  // Répliques à lire à voix haute, dans l'ordre (identifiants du registre
  // src/mascotte/repliques.ts). Sans identifiant, Lumen ne parle pas à voix haute.
  voix?: string[]
}

export type Reglages = {
  reduite: boolean // Lumen est réduit en petite pastille
  silence: boolean // Lumen « dort » : plus aucun message
  niveau: Niveau
  modeClippy: boolean // démonstration volontairement pénible
  dejaAccueilli: boolean // le message de bienvenue a déjà été montré
  voix: boolean // Lumen lit ses messages à voix haute (coupé par défaut)
}

export const REGLAGES_PAR_DEFAUT: Reglages = {
  reduite: false,
  silence: false,
  niveau: 'normale',
  modeClippy: false,
  dejaAccueilli: false,
  voix: false,
}

// Clé versionnée : si le format change un jour, on passera à « -v2 »
// sans risquer de relire d'anciens réglages incompatibles.
export const CLE_REGLAGES = 'lumen-reglages-v1'

// Ce dont on a besoin du stockage (localStorage a exactement ces deux fonctions)
export type Stockage = {
  getItem: (cle: string) => string | null
  setItem: (cle: string, valeur: string) => void
}

// Vérifie une valeur lue (de type inconnu) et la transforme en réglages valides.
// Chaque champ est vérifié séparément : un champ invalide prend sa valeur par défaut.
export function nettoyerReglages(valeur: unknown): Reglages {
  if (typeof valeur !== 'object' || valeur === null) {
    return { ...REGLAGES_PAR_DEFAUT }
  }
  // On lit l'objet comme un dictionnaire dont on ne connaît pas encore les valeurs
  const v = valeur as Record<string, unknown>
  const d = REGLAGES_PAR_DEFAUT

  return {
    reduite: typeof v.reduite === 'boolean' ? v.reduite : d.reduite,
    silence: typeof v.silence === 'boolean' ? v.silence : d.silence,
    niveau: NIVEAUX.includes(v.niveau as Niveau) ? (v.niveau as Niveau) : d.niveau,
    modeClippy: typeof v.modeClippy === 'boolean' ? v.modeClippy : d.modeClippy,
    dejaAccueilli: typeof v.dejaAccueilli === 'boolean' ? v.dejaAccueilli : d.dejaAccueilli,
    // Champ ajouté plus tard : absent des anciens réglages → valeur par défaut (voix coupée)
    voix: typeof v.voix === 'boolean' ? v.voix : d.voix,
  }
}

// Lit les réglages sauvegardés (ou les valeurs par défaut en cas de souci)
export function lireReglages(stockage: Stockage | null): Reglages {
  try {
    const texte = stockage?.getItem(CLE_REGLAGES)
    if (!texte) return { ...REGLAGES_PAR_DEFAUT }
    return nettoyerReglages(JSON.parse(texte)) // JSON.parse lève une erreur si le texte est invalide
  } catch {
    return { ...REGLAGES_PAR_DEFAUT }
  }
}

// Sauvegarde les réglages. Renvoie false si la sauvegarde a échoué
// (stockage absent ou plein) : ce n'est pas grave, Lumen marche quand même.
export function ecrireReglages(stockage: Stockage | null, reglages: Reglages): boolean {
  try {
    if (!stockage) return false
    stockage.setItem(CLE_REGLAGES, JSON.stringify(reglages))
    return true
  } catch {
    return false
  }
}

// Le localStorage du navigateur, ou null s'il n'est pas accessible
// (le simple fait d'y accéder peut lever une erreur dans certains navigateurs).
export function stockageDuNavigateur(): Stockage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

// Lumen a-t-il le droit de dire un message de cette gravité ?
// - réponse à une demande de la personne : toujours (même en silence) ;
// - en silence : jamais rien de lui-même ;
// - « Discrète » : seulement les problèmes (gravité « attention ») ;
// - « Normale » et « Bavarde » : tous les messages (« Bavarde » parle
//   aussi plus souvent : voir les délais dans regles.ts).
export function peutParler(reglages: Reglages, gravite: Gravite, reponse = false): boolean {
  if (reponse) return true
  if (reglages.silence) return false
  if (reglages.niveau === 'discrete') return gravite === 'attention'
  return true
}
