// Route /immersif : charge la visite immersive 3D à la demande.
// Grâce à React.lazy, Three.js, React Three Fiber et GSAP ne sont téléchargés
// que lorsqu'on ouvre cette page : les autres pages restent légères.
import { lazy, Suspense } from 'react'

const PageImmersive = lazy(() => import('./immersif/PageImmersive'))

function RouteImmersive() {
  return (
    <Suspense
      fallback={
        <p className="flex min-h-svh items-center justify-center bg-nuit text-ivoire-doux">
          Ouverture de la visite immersive…
        </p>
      }
    >
      <PageImmersive />
    </Suspense>
  )
}

export default RouteImmersive
