import { Landmark } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import BoutonAnimation from '../scene/BoutonAnimation'

// Liens du menu principal
const liens = [
  { vers: '/', texte: 'Hall' },
  { vers: '/salles', texte: 'Les salles' },
  { vers: '/visite', texte: 'Visite guidée' },
]

// En-tête discret présent sur toutes les pages : nom du musée + menu
function Header() {
  return (
    <header className="border-b border-or/20">
      <div className="conteneur flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
        {/* Nom du musée, qui ramène à l'accueil */}
        <Link to="/" className="inline-flex items-center gap-3 font-serif text-xl text-ivoire">
          <Landmark aria-hidden="true" className="h-5 w-5 text-or" strokeWidth={1.5} />
          Musée des réussites
        </Link>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-1">
          {/* aria-label distingue ce menu des autres <nav> éventuelles */}
          <nav aria-label="Menu principal">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {liens.map((lien) => (
                <li key={lien.vers}>
                  {/* NavLink ajoute tout seul aria-current="page" sur la page active.
                      "end" évite que "/" soit actif sur toutes les pages.
                      La page active est soulignée en or (pas seulement une couleur). */}
                  <NavLink
                    to={lien.vers}
                    end={lien.vers === '/'}
                    className={({ isActive }) =>
                      'surtitre inline-block py-2 underline-offset-8 hover:text-ivoire hover:underline ' +
                      (isActive ? 'text-or underline decoration-or' : 'text-ivoire-doux')
                    }
                  >
                    {lien.texte}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* Pause / reprise des animations de fond (choix sauvegardé) */}
          <BoutonAnimation />
        </div>
      </div>
    </header>
  )
}

export default Header
