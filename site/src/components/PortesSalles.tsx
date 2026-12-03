import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { ailes, type RoomId } from '../contenu/ailes'
import Apparition from './Apparition'
import { IconeAile } from './IconesMusee'

// Les 6 ailes présentées comme des entrées de galerie (des portes en arche).
// nombres : le nombre de fiches de chaque aile (affiché sur /salles).
// Le Hall ne le passe pas : il n'a ainsi pas besoin de charger le texte des 104 fiches.
function PortesSalles({ nombres }: { nombres?: Record<RoomId, number> }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {ailes.map((aile, index) => (
        <li key={aile.id}>
          <Apparition delai={(index % 3) * 120} className="h-full">
            <Link
              to={`/salles/${aile.slug}`}
              className="group projecteur flex h-full flex-col items-center rounded-t-full border border-or/40 px-6 pt-14 pb-8 text-center transition-colors duration-500 hover:border-or hover:bg-surface"
            >
              <span className="surtitre text-or">Aile {aile.numero}</span>
              <IconeAile
                id={aile.id}
                className="mt-6 h-10 w-10 text-or transition-transform duration-500 group-hover:-translate-y-1"
              />
              <span className="mt-6 font-serif text-2xl leading-tight sm:text-3xl">{aile.nom}</span>
              <span className="mt-3 text-sm leading-relaxed text-ivoire-doux">{aile.sousTitre}</span>
              {nombres && <span className="surtitre mt-4 text-ivoire">{nombres[aile.id]} fiches · 2006–2046</span>}
              <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm text-ivoire underline-offset-4 group-hover:underline">
                Entrer
                <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              </span>
            </Link>
          </Apparition>
        </li>
      ))}
    </ul>
  )
}

export default PortesSalles
