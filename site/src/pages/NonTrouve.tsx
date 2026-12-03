import { ArrowLeft, DoorClosed } from 'lucide-react'
import { Link } from 'react-router'

// Page 404 : l'adresse demandée n'existe pas
function NonTrouve() {
  return (
    <>
      <title>Salle introuvable – Musée des réussites de l’Humanité</title>

      <section className="conteneur projecteur flex min-h-[60svh] flex-col items-center justify-center py-20 text-center">
        <DoorClosed aria-hidden="true" className="h-12 w-12 text-or" strokeWidth={1.25} />
        <p className="surtitre mt-6 text-or">Erreur 404</p>
        <h1 className="mt-4 text-5xl sm:text-6xl">Salle introuvable</h1>
        <p className="mt-5 max-w-md text-ivoire-doux">
          Cette porte ne mène nulle part. Cette salle n’existe pas — pas encore, même en 2046.
        </p>
        <Link
          to="/"
          className="mt-10 inline-flex items-center gap-2 border border-or px-6 py-3 text-ivoire transition-colors hover:bg-or hover:text-nuit"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          Retourner au Hall
        </Link>
      </section>
    </>
  )
}

export default NonTrouve
