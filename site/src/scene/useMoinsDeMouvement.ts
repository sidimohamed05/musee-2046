// true si la personne a demandé « moins d'animations » dans son système
// (réglage prefers-reduced-motion). Se met à jour si le réglage change.
import { useSyncExternalStore } from 'react'

const requete = '(prefers-reduced-motion: reduce)'

function ecouter(prevenir: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const media = window.matchMedia(requete)
  media.addEventListener('change', prevenir)
  return () => media.removeEventListener('change', prevenir)
}

function lire(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(requete).matches
}

export function useMoinsDeMouvement(): boolean {
  return useSyncExternalStore(ecouter, lire)
}
