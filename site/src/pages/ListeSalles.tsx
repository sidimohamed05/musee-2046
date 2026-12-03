import { Link } from 'react-router'
import { salles } from '../data/salles'

// Page /salles : la liste de toutes les salles
function ListeSalles() {
  return (
    <>
      <title>Les salles – Musée des réussites</title>

      <h1 className="text-3xl font-extrabold">Les salles</h1>
      <p className="mt-2 text-slate-300">Choisissez une salle thématique à visiter.</p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {salles.map((salle) => (
          <li key={salle.id} className="rounded-xl border border-cyan-300/30 bg-slate-900 p-5">
            <h2 className="text-xl font-bold">
              <span aria-hidden="true">{salle.icone} </span>
              {salle.nom}
            </h2>
            <p className="mt-2 text-slate-300">{salle.description}</p>
            <p className="mt-1 text-sm text-slate-300">{salle.inventions.length} inventions exposées</p>
            <Link to={`/salles/${salle.id}`} className="mt-3 inline-block text-cyan-300 underline underline-offset-4">
              Entrer dans la salle {salle.nom}
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export default ListeSalles
