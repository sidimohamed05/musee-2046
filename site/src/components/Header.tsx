import { Link, NavLink } from 'react-router'

// Liens du menu principal
const liens = [
  { vers: '/', texte: 'Hall d’accueil' },
  { vers: '/salles', texte: 'Les salles' },
  { vers: '/visite', texte: 'Visite guidée' },
]

// En-tête présent sur toutes les pages : nom du musée + menu
function Header() {
  return (
    <header className="border-b border-cyan-300/20 bg-slate-900">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Nom du musée, qui ramène à l'accueil */}
        <Link to="/" className="text-lg font-bold tracking-wide text-cyan-300">
          <span aria-hidden="true">◈ </span>Musée des réussites
        </Link>

        {/* aria-label distingue ce menu des autres <nav> éventuelles */}
        <nav aria-label="Menu principal">
          <ul className="flex flex-wrap gap-2">
            {liens.map((lien) => (
              <li key={lien.vers}>
                {/* NavLink ajoute tout seul aria-current="page" sur la page active.
                    "end" évite que "/" soit actif sur toutes les pages. */}
                <NavLink
                  to={lien.vers}
                  end={lien.vers === '/'}
                  className={({ isActive }) =>
                    'block rounded-md px-3 py-2 underline-offset-4 hover:underline ' +
                    (isActive ? 'bg-cyan-300 font-semibold text-slate-950' : 'text-slate-100')
                  }
                >
                  {lien.texte}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Header
