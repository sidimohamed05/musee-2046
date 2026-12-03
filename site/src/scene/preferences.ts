// Préférence « animation en pause », sauvegardée dans le navigateur.
// Fonctions pures : on leur passe le stockage, et tout est protégé par try/catch
// (localStorage peut être absent ou contenir n'importe quoi).

export const CLE_ANIMATION = 'animation-pause-v1'

export type Stockage = {
  getItem: (cle: string) => string | null
  setItem: (cle: string, valeur: string) => void
}

// true si la personne a mis l'animation en pause (false par défaut)
export function lirePause(stockage: Stockage | null): boolean {
  try {
    return stockage?.getItem(CLE_ANIMATION) === 'oui'
  } catch {
    return false
  }
}

// Sauvegarde le choix ; renvoie false si c'est impossible (pas grave)
export function ecrirePause(stockage: Stockage | null, enPause: boolean): boolean {
  try {
    if (!stockage) return false
    stockage.setItem(CLE_ANIMATION, enPause ? 'oui' : 'non')
    return true
  } catch {
    return false
  }
}
