import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { adresseFiche, type Fiche } from '../contenu/fiches'
import { IconeAile } from './IconesMusee'
import EtiquetteCertitude from './EtiquetteCertitude'

// Une fiche présentée comme dans un vrai musée :
// en haut, un « socle » éclairé par un projecteur avec l'icône de l'aile ;
// en dessous, le « cartel » (la petite plaque d'information) :
// code de la fiche, niveau de certitude, date, titre, accroche.
// Tout le cartel est cliquable : il mène à la fiche complète.
// "grand" = version agrandie, utilisée dans la visite guidée.
// "niveauTitre" : h2 ou h3, pour garder les titres de la page dans l'ordre.
function Cartel({ fiche, grand = false, niveauTitre = 3 }: { fiche: Fiche; grand?: boolean; niveauTitre?: 2 | 3 }) {
  // Les fiches d'avenir utilisent l'accent électrique « 2046 »
  const couleurIcone = fiche.isProjection ? 'text-electrique' : 'text-or'
  const Titre = niveauTitre === 2 ? 'h2' : 'h3'

  return (
    // relative : le lien du titre s'étend à tout le cartel (classe after:absolute)
    <article className="group relative flex h-full flex-col">
      {/* Le socle éclairé (purement décoratif) */}
      <div aria-hidden="true" className={`projecteur flex flex-col items-center ${grand ? 'pt-14' : 'pt-8'}`}>
        <div
          className={`flex items-center justify-center rounded-full border bg-surface transition-colors duration-500 ${
            fiche.isProjection ? 'border-electrique/40' : 'border-or/40'
          } ${grand ? 'h-24 w-24' : 'h-16 w-16'}`}
        >
          <IconeAile id={fiche.roomId} className={`${couleurIcone} ${grand ? 'h-10 w-10' : 'h-7 w-7'}`} />
        </div>
        {/* Le dessus du socle : un fin plateau doré */}
        <div className={`mt-4 h-3 border-t border-or/60 bg-surface-haute ${grand ? 'w-44' : 'w-28'}`} />
      </div>

      {/* Le cartel */}
      <div className="flex flex-1 flex-col border-t border-or/30 bg-surface px-5 pt-5 pb-6 transition-colors duration-500 group-hover:bg-surface-haute">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="surtitre text-or">{fiche.code}</p>
          {/* Le niveau de certitude est écrit en toutes lettres (pas seulement une couleur) */}
          <EtiquetteCertitude fiche={fiche} />
        </div>

        <p className={`mt-4 font-serif leading-tight text-ivoire ${grand ? 'text-4xl sm:text-5xl' : 'text-2xl'}`}>
          {fiche.yearLabel}
        </p>
        <Titre className={`mt-3 leading-snug ${grand ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
          <Link
            to={adresseFiche(fiche)}
            className="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:content-['']"
          >
            {fiche.title}
          </Link>
        </Titre>
        {fiche.nuitInfo && <p className="surtitre mt-3 text-electrique">Défi Nuit de l’Info {fiche.nuitInfo}</p>}

        <p className={`mt-4 leading-relaxed text-ivoire-doux ${grand ? 'text-lg' : ''}`}>{fiche.summary}</p>

        {/* Dans la visite guidée : en quoi cette fiche compte */}
        {grand && (
          <div className="mt-5 border-l border-or/60 pl-4">
            <p className="surtitre text-or">{fiche.isProjection ? 'Le défi à relever' : 'Le problème de départ'}</p>
            <p className="mt-2 leading-relaxed text-ivoire-doux">{fiche.problemAddressed}</p>
          </div>
        )}

        {/* Rappel visuel du lien (le vrai lien est le titre) */}
        <p aria-hidden="true" className="mt-auto inline-flex items-center gap-2 pt-5 text-sm text-ivoire">
          Lire la fiche
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} />
        </p>
      </div>
    </article>
  )
}

export default Cartel
