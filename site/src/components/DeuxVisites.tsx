import { Accessibility, ArrowRight, Orbit } from 'lucide-react'
import { Link } from 'react-router'
import Apparition from './Apparition'

// Les deux façons de visiter le musée, présentées comme deux grandes portes en arche :
// - la visite immersive 3D (le musée 3D réalisé par un coéquipier, sur /immersif) ;
// - la visite accessible (nos pages classiques, utilisables partout).
const visites = [
  {
    vers: '/immersif',
    surtitre: 'Porte du futur',
    titre: 'Visite immersive\u00a03D', // \u00a0 : espace insécable, « 3D » ne reste pas seul
    texte: 'Un voyage dans le temps, puis une promenade libre dans les salles du musée, en 3D.',
    precision: 'WebGL · idéal sur ordinateur · avec le son',
    Icone: Orbit,
    // couleur électrique : le futur
    couleurs: 'border-electrique/50 hover:border-electrique',
    accent: 'text-electrique',
  },
  {
    vers: '/salles',
    surtitre: 'Porte de la galerie',
    titre: 'Visite accessible',
    texte: 'Les mêmes salles en pages claires : cartels, Sentinelles et visite guidée.',
    precision: 'Clavier · lecteur d’écran · mobile',
    Icone: Accessibility,
    // couleur or : la galerie classique
    couleurs: 'border-or/50 hover:border-or',
    accent: 'text-or',
  },
]

function DeuxVisites() {
  return (
    <ul className="grid gap-8 md:grid-cols-2">
      {visites.map((visite, index) => (
        <li key={visite.vers}>
          <Apparition delai={index * 150} className="h-full">
            <Link
              to={visite.vers}
              className={`group projecteur flex h-full flex-col items-center rounded-t-full border px-8 pt-20 pb-10 text-center transition-colors duration-500 hover:bg-surface ${visite.couleurs}`}
            >
              <span className={`surtitre ${visite.accent}`}>{visite.surtitre}</span>
              <visite.Icone
                aria-hidden="true"
                strokeWidth={1.25}
                className={`mt-8 h-14 w-14 transition-transform duration-500 group-hover:-translate-y-1 ${visite.accent}`}
              />
              <span className="mt-8 font-serif text-4xl sm:text-5xl">{visite.titre}</span>
              <span className="mt-4 max-w-sm leading-relaxed text-ivoire-doux">{visite.texte}</span>
              {/* Pour qui / sur quoi cette visite fonctionne le mieux */}
              <span className="mt-6 font-mono text-xs tracking-[0.15em] text-ivoire uppercase">
                {visite.precision}
              </span>
              <span className="mt-auto inline-flex items-center gap-2 pt-8 text-ivoire underline-offset-4 group-hover:underline">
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

export default DeuxVisites
