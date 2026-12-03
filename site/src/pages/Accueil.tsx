import { Link } from 'react-router'
import { salles } from '../data/salles'

// Page d'accueil : le Hall du musée
function Accueil() {
  return (
    <>
      {/* React 19 place automatiquement ce <title> dans le <head> */}
      <title>Hall d’accueil – Musée des réussites</title>

      <section className="grid items-center gap-6 md:grid-cols-2">
        <div>
          <p className="font-mono text-sm text-cyan-300">Bienvenue en 2046</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Le musée des réussites de l’Humanité
          </h1>
          <p className="mt-4 text-slate-300">
            Nous revenons de 2046 pour vous présenter les inventions, découvertes et innovations
            apparues entre 2006 et 2046. Certaines existent déjà, d’autres sont encore imaginées :
            chaque œuvre indique clairement lesquelles.
          </p>
          <p className="mt-2 text-slate-300">Le musée est ouvert à toutes et à tous, gratuitement.</p>
          <Link
            to="/visite"
            className="mt-6 inline-block rounded-md bg-cyan-300 px-5 py-3 font-semibold text-slate-950 hover:bg-cyan-200"
          >
            Commencer la visite guidée
          </Link>
        </div>

        {/* Image : le texte alternatif décrit ce qu'elle montre */}
        <img
          src="/hall-2046.svg"
          alt="Dessin de la façade du musée : un grand triangle lumineux au-dessus d’une porte d’entrée."
          className="w-full rounded-xl border border-cyan-300/30"
        />
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">Les salles du musée</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {salles.map((salle) => (
            <li key={salle.id}>
              <Link
                to={`/salles/${salle.id}`}
                className="block h-full rounded-xl border border-cyan-300/30 bg-slate-900 p-5 hover:border-cyan-300"
              >
                <span className="text-lg font-semibold text-cyan-300">
                  <span aria-hidden="true">{salle.icone} </span>
                  Salle {salle.nom}
                </span>
                <span className="mt-1 block text-slate-300">{salle.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default Accueil
