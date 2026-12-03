// Context « animation » : la pause choisie par la personne est partagée
// entre le bouton (dans l'en-tête) et les scènes 3D.
import { createContext, useContext } from 'react'

export type ValeurAnimation = {
  enPause: boolean
  basculer: () => void
}

export const AnimationContext = createContext<ValeurAnimation | null>(null)

export function useAnimation(): ValeurAnimation {
  const valeur = useContext(AnimationContext)
  if (!valeur) throw new Error('useAnimation doit être utilisé à l’intérieur de <AnimationProvider>.')
  return valeur
}
