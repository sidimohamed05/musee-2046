// Le tunnel du temps, derrière le titre du Hall.
// À placer DANS le hero : il mesure sa hauteur pour savoir où en est le défilement.
// Le canvas occupe tout l'écran (fixed) et s'efface quand on quitte le hero.
import SceneWebGL from './SceneWebGL'

// Import dynamique : Three.js n'est téléchargé que lorsqu'on arrive sur le Hall
const charger = () => import('./moteurTunnel').then((module) => module.creerTunnel)

function TunnelDuTemps() {
  return <SceneWebGL charger={charger} className="fixed inset-0 -z-10" />
}

export default TunnelDuTemps
