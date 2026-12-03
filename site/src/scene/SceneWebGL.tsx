// Composant générique qui affiche une scène 3D décorative derrière le contenu.
// Il s'occupe de tout ce qui n'est pas « dessiner » :
// - vérifier que WebGL existe (sinon : fond CSS étoilé, sans erreur) ;
// - charger Three.js à la demande (import dynamique) ;
// - mettre en pause : bouton « pause », prefers-reduced-motion (une seule image fixe),
//   onglet caché, scène sortie de l'écran ;
// - tout libérer quand le composant disparaît.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAnimation } from './AnimationContext'
import type { CreerMoteur, Moteur } from './types'
import { useMoinsDeMouvement } from './useMoinsDeMouvement'
import './scene.css'

// WebGL est-il disponible ? (on essaie de créer un contexte, puis on le rend tout de suite)
function webglDisponible(): boolean {
  try {
    const essai = document.createElement('canvas')
    const gl = essai.getContext('webgl2') ?? essai.getContext('webgl')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

type Props = {
  charger: () => Promise<CreerMoteur> // import dynamique du moteur (et de Three.js)
  className: string // position du fond (ex. « fixed inset-0 -z-10 »)
}

function SceneWebGL({ charger, className }: Props) {
  const conteneurRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const moteur = useRef<Moteur | null>(null)

  const moinsDeMouvement = useMoinsDeMouvement()
  const { enPause } = useAnimation()
  const [webgl, setWebgl] = useState(webglDisponible)

  // Tout ce qui décide si l'animation doit tourner, rangé dans une ref
  // (lu par les écouteurs sans avoir à les recréer)
  const conditions = useRef({ enPause, moinsDeMouvement, visible: true, ongletVisible: true })

  // Lance ou arrête l'animation selon les conditions
  const appliquer = useCallback(() => {
    const m = moteur.current
    if (!m) return
    const c = conditions.current
    if (c.enPause || c.moinsDeMouvement || !c.visible || !c.ongletVisible) {
      m.arreter()
      m.dessiner() // une image fixe reste affichée
    } else {
      m.demarrer()
    }
  }, [])

  // 1. Chargement du moteur (et de Three.js), puis libération au démontage
  useEffect(() => {
    if (!webgl) return
    let annule = false
    charger()
      .then((creer) => {
        if (annule || !canvasRef.current || !conteneurRef.current) return
        try {
          moteur.current = creer(canvasRef.current, conteneurRef.current)
          appliquer()
        } catch {
          setWebgl(false) // WebGL refusé au dernier moment : fond CSS
        }
      })
      .catch(() => {
        if (!annule) setWebgl(false) // fichier non chargé (réseau…) : fond CSS
      })
    return () => {
      annule = true
      moteur.current?.liberer()
      moteur.current = null
    }
  }, [webgl, charger, appliquer])

  // 2. Bouton pause et prefers-reduced-motion
  useEffect(() => {
    conditions.current.enPause = enPause
    conditions.current.moinsDeMouvement = moinsDeMouvement
    appliquer()
  }, [enPause, moinsDeMouvement, appliquer])

  // 3. Onglet caché, scène sortie de l'écran
  useEffect(() => {
    const conteneur = conteneurRef.current
    // On observe l'élément qui contient la scène (le hero pour le tunnel)
    const cible = conteneur?.parentElement ?? conteneur
    let observateur: IntersectionObserver | null = null
    if (cible && typeof IntersectionObserver !== 'undefined') {
      observateur = new IntersectionObserver(([entree]) => {
        conditions.current.visible = entree.isIntersecting
        appliquer()
      })
      observateur.observe(cible)
    }
    function surOnglet() {
      conditions.current.ongletVisible = document.visibilityState !== 'hidden'
      appliquer()
    }
    document.addEventListener('visibilitychange', surOnglet)
    return () => {
      observateur?.disconnect()
      document.removeEventListener('visibilitychange', surOnglet)
    }
  }, [appliquer])

  return (
    // aria-hidden : purement décoratif. pointer-events-none : ne gêne aucun clic.
    <div ref={conteneurRef} aria-hidden="true" className={`pointer-events-none ${className}`}>
      {webgl ? <canvas ref={canvasRef} className="block h-full w-full" /> : <div className="fond-etoiles h-full w-full" />}
    </div>
  )
}

export default SceneWebGL
