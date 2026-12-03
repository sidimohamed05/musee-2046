// Les réglages de Lumen dans le musée 3D : un bouton « Lumen » en haut de
// l'écran ouvre le même panneau que sur le reste du site (PanneauReglages).
// Les réglages sont partagés : ce qu'on choisit ici vaut aussi pour la visite
// accessible, et inversement (même sauvegarde, lumen-reglages-v1).
//
// Clavier : Tab pour atteindre le bouton, Entrée pour ouvrir, Échap pour
// refermer (le focus revient alors sur le bouton).
import { useEffect, useRef, useState } from 'react'
import PanneauReglages from '../../../mascotte/PanneauReglages'
import { reglagesLumen, useReglagesLumen } from '../../../mascotte/reglagesPartages'

function IconeReglages() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="7" cy="7" r="2" fill="currentColor" />
    </svg>
  )
}

export function ReglagesLumen3D({ onClippy }: { onClippy: (actif: boolean) => void }) {
  const reglages = useReglagesLumen()
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const panneau = useRef<HTMLDivElement>(null)

  // Échap referme le panneau (avant que le musée ne l'utilise pour autre chose)
  useEffect(() => {
    if (!ouvert) return
    function surTouche(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      const focusDedans = panneau.current?.contains(document.activeElement)
      setOuvert(false)
      if (focusDedans) bouton.current?.focus()
    }
    window.addEventListener('keydown', surTouche, true)
    return () => window.removeEventListener('keydown', surTouche, true)
  }, [ouvert])

  return (
    <>
      <button
        ref={bouton}
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-controls="lumen-3d-reglages"
        className="museum-link flex items-center gap-2 font-museum-ui text-[0.66rem] tracking-[0.28em] uppercase"
      >
        <IconeReglages />
        Lumen
        {reglages.silence && <span className="hidden text-[#8f9bad] lg:inline">· en silence</span>}
      </button>

      {ouvert && (
        <PanneauReglages
          ref={panneau}
          prefixe="lumen-3d"
          reglages={reglages}
          onNiveau={(niveau) => reglagesLumen.modifier({ niveau })}
          onVoix={() => reglagesLumen.modifier({ voix: !reglages.voix })}
          onClippy={onClippy}
          onSilence={() => reglagesLumen.modifier({ silence: !reglages.silence })}
          onReduite={() => reglagesLumen.modifier({ reduite: !reglages.reduite })}
          explicationReduite="La bulle de Lumen devient plus petite, sans son portrait. Le texte reste affiché."
          className="absolute top-full right-0 z-30 mt-4 max-h-[calc(100vh-7rem)] w-[min(22rem,calc(100vw-3rem))] overflow-y-auto font-sans normal-case tracking-normal"
        />
      )}
    </>
  )
}
