import { lazy, Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import Apparition from '../components/Apparition'
import Cartel from '../components/Cartel'
import { IconeAile } from '../components/IconesMusee'
import { trouverAile } from '../contenu/ailes'
import { estAvenir, fichesDePeriode, libellePeriode, NATURE_PERIODE, nombreDeFiches, PERIODES } from '../contenu/fiches'
import NonTrouve from './NonTrouve'

// La Sentinelle (et Chart.js, assez lourd) n'est téléchargée qu'en ouvrant une aile
const Sentinelle = lazy(() => import('../iot/Sentinelle'))

// Page /salles/:aile : une aile, ses fiches rangées par période, puis sa Sentinelle
function DetailSalle() {
  // On lit le slug dans l'adresse (ex. /salles/espace → aile = "espace")
  const { aile: slug } = useParams()
  const aile = trouverAile(slug)

  // Aile inconnue : on affiche la page 404
  if (!aile) {
    return <NonTrouve />
  }

  return (
    <>
      <title>{`Aile ${aile.numero} · ${aile.nom} – Musée des réussites de l’Humanité`}</title>

      <div className="conteneur">
        <Link
          to="/salles"
          className="mt-8 inline-flex items-center gap-2 text-sm text-ivoire-doux underline-offset-4 hover:text-ivoire hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          Toutes les salles
        </Link>

        {/* En-tête de l'aile : numéro romain, nom, sous-titre, présentation */}
        <header className="projecteur flex flex-col items-center py-16 text-center">
          <IconeAile id={aile.id} className="h-10 w-10 text-or" />
          <p className="surtitre mt-6 text-or">Aile {aile.numero}</p>
          <h1 className="mt-4 max-w-4xl text-5xl leading-tight sm:text-6xl">{aile.nom}</h1>
          <p className="mt-4 font-serif text-2xl text-ivoire">{aile.sousTitre}</p>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ivoire-doux">{aile.description}</p>
          <p className="surtitre mt-6 text-ivoire-doux">{nombreDeFiches(aile)} fiches · de 2006 à 2046</p>
        </header>

        {/* Les fiches, période par période (de la plus ancienne à la plus lointaine) */}
        {PERIODES.map((periode) => (
          <section key={periode} aria-labelledby={`periode-${periode}`} className="mt-16 first-of-type:mt-4">
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 border-b border-or/30 pb-4">
              <h2 id={`periode-${periode}`} className="font-mono text-3xl tracking-[0.15em] sm:text-4xl">
                {libellePeriode(periode)}
              </h2>
              <p className={`surtitre ${estAvenir(periode) ? 'text-electrique' : 'text-or'}`}>{NATURE_PERIODE[periode]}</p>
            </div>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {fichesDePeriode(aile, periode).map((fiche, index) => (
                <li key={fiche.id}>
                  <Apparition delai={(index % 3) * 120} className="h-full">
                    <Cartel fiche={fiche} />
                  </Apparition>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {/* Objet connecté de l'aile (code dans src/iot/).
            Les mesures viennent du store global du musée : elles continuent
            d'avancer même quand on quitte la page.
            key={aile.slug} ne remet à zéro que l'affichage (panneau de détails,
            alerte acquittée) quand on passe d'une aile à une autre. */}
        <Suspense
          fallback={<p className="mt-24 border border-or/30 bg-surface p-8 text-ivoire-doux">Chargement de la Sentinelle…</p>}
        >
          <Sentinelle key={aile.slug} salle={{ id: aile.slug, nom: aile.nomCourt }} />
        </Suspense>
      </div>
    </>
  )
}

export default DetailSalle
