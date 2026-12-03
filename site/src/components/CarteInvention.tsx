import type { Invention } from '../data/salles'

// Affiche une invention sous forme de carte.
// Utilisée dans la page d'une salle et dans la visite guidée.
function CarteInvention({ invention }: { invention: Invention }) {
  return (
    <article className="rounded-xl border border-cyan-300/30 bg-slate-900 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-mono text-cyan-300">{invention.annee}</p>
        {/* Le statut est écrit en toutes lettres (pas seulement une couleur) */}
        {invention.imaginee ? (
          <p className="rounded-full border border-fuchsia-300 px-2 text-sm text-fuchsia-300">
            Invention imaginée
          </p>
        ) : (
          <p className="rounded-full border border-emerald-300 px-2 text-sm text-emerald-300">
            Réussite réelle
          </p>
        )}
      </div>

      <h2 className="mt-2 text-xl font-bold">{invention.nom}</h2>
      <p className="text-sm text-slate-300">Par : {invention.auteur}</p>
      <p className="mt-3">{invention.description}</p>

      <p className="mt-3 text-slate-200">
        <strong className="text-cyan-300">Pourquoi elle a changé le monde : </strong>
        {invention.impact}
      </p>
    </article>
  )
}

export default CarteInvention
