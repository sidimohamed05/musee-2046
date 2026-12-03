// Bouton « Mettre en pause l'animation / Reprendre l'animation » (dans l'en-tête).
// Caché si la personne a demandé moins d'animations : rien ne bouge alors.
import { Pause, Play } from 'lucide-react'
import { useAnimation } from './AnimationContext'
import { useMoinsDeMouvement } from './useMoinsDeMouvement'

function BoutonAnimation() {
  const { enPause, basculer } = useAnimation()
  const moinsDeMouvement = useMoinsDeMouvement()
  if (moinsDeMouvement) return null

  const Icone = enPause ? Play : Pause
  return (
    <button
      type="button"
      onClick={basculer}
      className="surtitre inline-flex items-center gap-2 py-2 text-ivoire-doux hover:text-ivoire"
    >
      <Icone aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
      {enPause ? 'Reprendre l’animation' : 'Mettre en pause l’animation'}
    </button>
  )
}

export default BoutonAnimation
