import { Link, useParams } from 'react-router'
import { trouverSalle } from '../data/salles'
import CarteInvention from '../components/CarteInvention'
import NonTrouve from './NonTrouve'

// Page /salles/:id : une salle et ses inventions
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
      <title>{`Salle ${salle.nom} – Musée des réussites`}</title>

      <Link to="/salles" className="text-cyan-300 underline underline-offset-4">
        ← Toutes les salles
      </Link>

      <h1 className="mt-4 text-3xl font-extrabold">
        <span aria-hidden="true">{salle.icone} </span>
        Salle {salle.nom}
      </h1>
      <p className="mt-2 text-slate-300">{salle.description}</p>

      {/* EMPLACEMENT RÉSERVÉ : objet connecté de la salle.
          Plus tard, on affichera ici l'objet connecté simulé de cette salle
          (composant venant du dossier src/iot/). Laissé vide pour l'instant. */}
      <div id="objet-connecte"></div>

      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {salle.inventions.map((invention) => (
          <li key={invention.nom}>
            <CarteInvention invention={invention} />
          </li>
        ))}
      </ul>
    </>
  )
}

export default DetailSalle
