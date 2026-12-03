// Journal des événements de la Sentinelle (alertes, actions, incidents…).
// Le journal est une simple liste, du plus récent au plus ancien.

// Gravité d'un événement : sert à choisir l'icône et la couleur
export type Gravite = 'info' | 'attention' | 'alerte'

export type Evenement = {
  minute: number // heure simulée de l'événement
  gravite: Gravite
  message: string
}

// On ne garde que les 10 derniers événements
export const TAILLE_JOURNAL = 10

// Ajoute de nouveaux événements en haut du journal (fonction pure :
// renvoie un nouveau tableau, l'ancien n'est pas modifié).
// "nouveaux" est dans l'ordre où ils se sont produits.
export function ajouterAuJournal(journal: Evenement[], nouveaux: Evenement[]): Evenement[] {
  const plusRecentsDabord = [...nouveaux].reverse()
  return [...plusRecentsDabord, ...journal].slice(0, TAILLE_JOURNAL)
}
