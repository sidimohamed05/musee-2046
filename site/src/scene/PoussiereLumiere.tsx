// Poussière de lumière, très discrète, derrière le contenu des autres pages
import SceneWebGL from './SceneWebGL'

// Import dynamique : Three.js n'est téléchargé qu'au besoin
const charger = () => import('./moteurPoussiere').then((module) => module.creerPoussiere)

function PoussiereLumiere() {
  return <SceneWebGL charger={charger} className="fixed inset-0 -z-10" />
}

export default PoussiereLumiere
