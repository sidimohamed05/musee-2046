import { useState } from 'react'
import { Link } from 'react-router'
import { salles } from '../data/salles'
import CarteInvention from '../components/CarteInvention'

// On met toutes les inventions de toutes les salles dans une seule liste,
// en gardant le nom de la salle pour l'afficher pendant la visite.
const etapes = salles.flatMap((salle) =>
  salle.inventions.map((invention) => ({ salle, invention })),
)

// Page /visite : visite guidée pas à pas
function Visite() {
  // Numéro de l'étape en cours (0 = première invention)
  const [index, setIndex] = useState(0)
  const etape = etapes[index]

  const estPremiere = index === 0
  const estDerniere = index === etapes.length - 1

  function precedent() {
    if (!estPremiere) setIndex(index - 1)
  }

  function suivant() {
    if (!estDerniere) setIndex(index + 1)
  }

  // Style commun aux deux boutons.
  // On utilise aria-disabled (et pas disabled) pour que le bouton garde le focus
  // clavier quand on arrive au bout de la visite.
  const styleBouton =
    'rounded-md border border-cyan-300 px-4 py-2 font-semibold text-cyan-300 hover:bg-cyan-300 hover:text-slate-950 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-cyan-300'

  return (
    <>
      <title>Visite guidée – Musée des réussites</title>

      <h1 className="text-3xl font-extrabold">Visite guidée</h1>
      <p className="mt-2 text-slate-300">
        Parcourez les {etapes.length} inventions du musée, une par une.
      </p>

      {/* aria-live : le lecteur d'écran annonce le changement d'étape */}
      <p aria-live="polite" className="mt-6 font-mono text-cyan-300">
        Étape {index + 1} sur {etapes.length} · Salle{' '}
        <Link to={`/salles/${etape.salle.id}`} className="underline underline-offset-4">
          {etape.salle.nom}
        </Link>
      </p>

      {/* Barre de progression (décorative : l'info est déjà écrite au-dessus) */}
      <div aria-hidden="true" className="mt-2 h-2 rounded-full bg-slate-800">
        <div
          className="h-2 rounded-full bg-cyan-300 motion-safe:transition-all"
          style={{ width: `${((index + 1) / etapes.length) * 100}%` }}
        />
      </div>

      <div className="mt-6">
        <CarteInvention invention={etape.invention} />
      </div>

      <div className="mt-6 flex justify-between gap-4">
        <button type="button" onClick={precedent} aria-disabled={estPremiere} className={styleBouton}>
          ← Précédent
        </button>
        <button type="button" onClick={suivant} aria-disabled={estDerniere} className={styleBouton}>
          Suivant →
        </button>
      </div>
    </>
  )
}

export default Visite
