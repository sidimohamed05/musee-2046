import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { salles } from '../data/salles'
import Apparition from './Apparition'
import { IconeSalle } from './IconesMusee'
import { numeroSalle } from './musee'

// Les 4 salles présentées comme des entrées de galerie (des portes en arche).
function PortesSalles() {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {salles.map((salle, index) => {
        return (
          <li key={salle.id}>
            <Apparition delai={index * 120} className="h-full">
              <Link
                to={`/salles/${salle.id}`}
                className="group projecteur flex h-full flex-col items-center rounded-t-full border border-or/40 px-6 pt-14 pb-8 text-center transition-colors duration-500 hover:border-or hover:bg-surface"
              >
                <span className="surtitre text-or">Salle {numeroSalle(salle)}</span>
                <IconeSalle
                  salle={salle}
                  className="mt-6 h-10 w-10 text-or transition-transform duration-500 group-hover:-translate-y-1"
                />
                <span className="mt-6 font-serif text-3xl">{salle.nom}</span>
                <span className="mt-3 text-sm leading-relaxed text-ivoire-doux">{salle.description}</span>
                <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm text-ivoire underline-offset-4 group-hover:underline">
                  Entrer
                  <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                </span>
              </Link>
            </Apparition>
          </li>
        )
      })}
    </ul>
  )
}

export default PortesSalles
