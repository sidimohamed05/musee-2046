import { lazy, Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { trouverSalle } from '../data/salles'
import Apparition from '../components/Apparition'
import Cartel from '../components/Cartel'
import { IconeSalle } from '../components/IconesMusee'
import { numeroSalle } from '../components/musee'
import NonTrouve from './NonTrouve'

// La Sentinelle (et Chart.js, assez lourd) n'est téléchargée qu'en ouvrant une salle
const Sentinelle = lazy(() => import('../iot/Sentinelle'))

// Page /salles/:id : une salle et ses œuvres
function DetailSalle() {
  // On lit l'id dans l'adresse (ex. /salles/espace → id = "espace")
  const { id } = useParams()
  const salle = trouverSalle(id)

  // Salle inconnue : on affiche la page 404
  if (!salle) {
    return <NonTrouve />
  }

  return (
    <>
      <title>{`Salle ${salle.nom} – Musée des réussites de l’Humanité`}</title>

      <div className="conteneur">
        <Link
          to="/salles"
          className="mt-8 inline-flex items-center gap-2 text-sm text-ivoire-doux underline-offset-4 hover:text-ivoire hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          Toutes les salles
        </Link>

        {/* En-tête de salle : numéro romain, nom, phrase */}
        <header className="projecteur flex flex-col items-center py-16 text-center">
          <IconeSalle salle={salle} className="h-10 w-10 text-or" />
          <p className="surtitre mt-6 text-or">Salle {numeroSalle(salle)}</p>
          <h1 className="mt-4 text-5xl sm:text-7xl">{salle.nom}</h1>
          <p className="mt-5 max-w-lg text-lg text-ivoire-doux">{salle.description}</p>
        </header>

        {/* Les œuvres de la salle */}
        <ul className="grid gap-8 md:grid-cols-3">
          {salle.inventions.map((invention, index) => (
            <li key={invention.nom}>
              <Apparition delai={index * 150} className="h-full">
                <Cartel invention={invention} />
              </Apparition>
            </li>
          ))}
        </ul>

        {/* Objet connecté de la salle (code dans src/iot/).
            Les mesures viennent du store global du musée : elles continuent
            d'avancer même quand on quitte la page.
            key={salle.id} ne remet à zéro que l'affichage (panneau de détails,
            alerte acquittée) quand on passe d'une salle à une autre. */}
        <Suspense
          fallback={<p className="mt-24 border border-or/30 bg-surface p-8 text-ivoire-doux">Chargement de la Sentinelle…</p>}
        >
          <Sentinelle key={salle.id} salle={salle} />
        </Suspense>
      </div>
    </>
  )
}

export default DetailSalle
