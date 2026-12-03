// Garde le choix « animation en pause » et le sauvegarde dans le navigateur
import { useEffect, useState, type ReactNode } from 'react'
import { AnimationContext } from './AnimationContext'
import { ecrirePause, lirePause, type Stockage } from './preferences'

// Le localStorage, ou null s'il n'est pas accessible
function stockage(): Stockage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function AnimationProvider({ children }: { children: ReactNode }) {
  const [enPause, setEnPause] = useState(() => lirePause(stockage()))

  // Sauvegarde à chaque changement
  useEffect(() => {
    ecrirePause(stockage(), enPause)
  }, [enPause])

  return (
    <AnimationContext.Provider value={{ enPause, basculer: () => setEnPause((p) => !p) }}>
      {children}
    </AnimationContext.Provider>
  )
}

export default AnimationProvider
