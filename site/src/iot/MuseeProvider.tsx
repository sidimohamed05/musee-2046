// Le store global du musée : il simule les 6 ailes en même temps,
// pendant toute la visite du site (même quand on change de page).
// Il entoure toutes les pages (voir main.tsx).
import { useEffect, useState, type ReactNode } from 'react'
import { ailes } from '../contenu/ailes'
import { MuseeContext } from './MuseeContext'
import { avancerMusee, demarrerMusee, depassementDans } from './simulationMusee'

// 1 seconde réelle = 1 minute simulée
const DUREE_TICK_MS = 1000

function MuseeProvider({ children }: { children: ReactNode }) {
  // La fonction passée à useState n'est appelée qu'une fois, au chargement du site
  const [musee, setMusee] = useState(() =>
    demarrerMusee(
      // Une Sentinelle par aile, rangée sous le slug de l'aile (« medecine »…)
      ailes.map((aile) => aile.slug),
      Math.random,
    ),
  )
  const [enPause, setEnPause] = useState(false)

  useEffect(() => {
    // En pause : on ne lance pas de minuterie
    if (enPause) return

    // UNE seule minuterie pour tout le musée : chaque seconde,
    // toutes les salles avancent d'une minute ensemble.
    const minuterie = setInterval(() => {
      setMusee((precedent) => avancerMusee(precedent, Math.random))
    }, DUREE_TICK_MS)

    // Nettoyage : React appelle cette fonction quand le provider disparaît
    // (ou quand on met en pause). On arrête la minuterie pour éviter une fuite.
    return () => clearInterval(minuterie)
  }, [enPause])

  // Pause / reprise de tout le musée
  function basculerPause() {
    setEnPause((p) => !p)
  }

  // Incident immédiat dans une salle, même en pause (on n'attend pas la minuterie)
  function simulerDepassement(idSalle: string) {
    setMusee((precedent) => depassementDans(precedent, idSalle))
  }

  return (
    <MuseeContext.Provider value={{ musee, enPause, basculerPause, simulerDepassement }}>
      {children}
    </MuseeContext.Provider>
  )
}

export default MuseeProvider
