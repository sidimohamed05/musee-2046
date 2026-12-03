import type { Invention } from '../data/salles'
import { IconeOeuvre } from './IconesMusee'
import { numeroInventaire } from './musee'

// Une œuvre présentée comme dans un vrai musée :
// en haut, un « socle » éclairé par un projecteur avec l'icône de l'œuvre ;
// en dessous, le « cartel » (la petite plaque d'information) :
// numéro d'inventaire, année en grand, nom, auteur, puis le texte.
// "grand" = version agrandie, utilisée dans la visite guidée.
function Cartel({ invention, grand = false }: { invention: Invention; grand?: boolean }) {
  // Les œuvres imaginées utilisent l'accent électrique « 2046 »
  const couleurIcone = invention.imaginee ? 'text-electrique' : 'text-or'

  return (
    <article className="flex h-full flex-col">
      {/* Le socle éclairé (purement décoratif) */}
      <div aria-hidden="true" className={`projecteur flex flex-col items-center ${grand ? 'pt-16' : 'pt-10'}`}>
        <div
          className={`flex items-center justify-center rounded-full border border-or/40 bg-surface ${grand ? 'h-28 w-28' : 'h-20 w-20'}`}
        >
          <IconeOeuvre invention={invention} className={`${couleurIcone} ${grand ? 'h-12 w-12' : 'h-9 w-9'}`} />
        </div>
        {/* Le dessus du socle : un fin plateau doré */}
        <div className={`mt-5 h-3 border-t border-or/60 bg-surface-haute ${grand ? 'w-48' : 'w-32'}`} />
      </div>

      {/* Le cartel */}
      <div className="flex flex-1 flex-col border-t border-or/30 bg-surface px-5 pt-5 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="surtitre text-or">N° {numeroInventaire(invention)}</p>
          {/* Le statut est écrit en toutes lettres (pas seulement une couleur) */}
          {invention.imaginee ? (
            <p className="surtitre border border-electrique/60 px-2 py-1 text-electrique">Imaginée · 2046</p>
          ) : (
            <p className="surtitre border border-ivoire-doux/40 px-2 py-1 text-ivoire-doux">Réussite réelle</p>
          )}
        </div>

        <p className={`mt-4 font-serif leading-none text-ivoire ${grand ? 'text-7xl sm:text-8xl' : 'text-6xl'}`}>
          {invention.annee}
        </p>
        <h2 className={`mt-3 leading-tight ${grand ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{invention.nom}</h2>
        <p className="mt-2 text-sm text-ivoire-doux">{invention.auteur}</p>

        <p className={`mt-5 leading-relaxed ${grand ? 'text-lg' : ''}`}>{invention.description}</p>

        <div className="mt-5 border-l border-or/60 pl-4">
          <p className="surtitre text-or">Pourquoi elle a changé le monde</p>
          <p className="mt-2 leading-relaxed text-ivoire-doux">{invention.impact}</p>
        </div>
      </div>
    </article>
  )
}

export default Cartel
