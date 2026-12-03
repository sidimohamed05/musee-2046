// Page /immersif : la visite immersive 3D (musée réalisé par un coéquipier).
// Cette page est chargée à la demande (React.lazy dans main.tsx) : Three.js,
// React Three Fiber, GSAP et les polices du musée 3D ne sont téléchargés
// que lorsqu'on choisit la visite immersive.
import { useNavigate } from 'react-router'
// Polices du musée 3D, installées en local (paquets @fontsource, aucun CDN)
import '@fontsource/sora/300.css'
import '@fontsource/sora/400.css'
import '@fontsource/sora/600.css'
import '@fontsource/syncopate/400.css'
import '@fontsource/syncopate/700.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
// Feuille de style du musée 3D, récupérée sous forme de texte (?inline).
// On l'affiche dans une balise <style> qui disparaît quand on quitte la page :
// sinon ses classes Tailwind resteraient dans le site et écraseraient les nôtres
// (par exemple son « flex-col » passerait avant notre « sm:flex-row »).
import styleImmersif from './immersif.css?inline'
import App from './App'

function PageImmersive() {
  const navigate = useNavigate()

  return (
    <>
      <title>Visite immersive 3D – Musée des réussites de l’Humanité</title>
      {/* lang="fr" : tout le musée 3D est en français */}
      <style>{styleImmersif}</style>
      <div className="immersif-racine" lang="fr">
        {/* Fin de visite (retour en 2026) : on revient au Hall */}
        <App onQuitter={() => navigate('/')} />
      </div>
    </>
  )
}

export default PageImmersive
