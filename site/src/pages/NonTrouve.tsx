import { Link } from 'react-router'

// Page 404 : l'adresse demandée n'existe pas
function NonTrouve() {
  return (
    <>
      <title>Page introuvable – Musée des réussites</title>

      <h1 className="text-3xl font-extrabold">Page introuvable</h1>
      <p className="mt-2 text-slate-300">
        Cette salle n’existe pas (ou pas encore, même en 2046).
      </p>
      <Link to="/" className="mt-4 inline-block text-cyan-300 underline underline-offset-4">
        Retourner au Hall d’accueil
      </Link>
    </>
  )
}

export default NonTrouve
