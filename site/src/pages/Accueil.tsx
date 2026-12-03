import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import Apparition from '../components/Apparition'
import PortesSalles from '../components/PortesSalles'
import TunnelDuTemps from '../scene/TunnelDuTemps'

// Page d'accueil : le Hall du musée
function Accueil() {
  return (
    <>
      {/* React 19 place automatiquement ce <title> dans le <head> */}
      <title>Hall – Musée des réussites de l’Humanité</title>

      {/* Hero plein écran : un grand titre sous un projecteur, devant le tunnel du temps.
          voile-titre : dégradé sombre derrière le texte, pour qu'il reste lisible. */}
      <section className="voile-titre projecteur flex min-h-[85svh] flex-col sm:min-h-svh items-center justify-center px-5 py-20 text-center">
        {/* Scène 3D décorative (derrière tout le contenu) */}
        <TunnelDuTemps />

        <p className="surtitre text-or">Ouvert la nuit · Entrée libre</p>

        <h1 className="mt-8 max-w-4xl text-5xl leading-[1.05] sm:text-7xl lg:text-8xl">
          Musée des réussites de l’Humanité
        </h1>

        {/* « 2006 — 2046 » avec un fin trait lumineux entre les deux années.
            Le texte caché "à" permet au lecteur d'écran de lire « 2006 à 2046 ». */}
        <p className="mt-10 flex items-center gap-4 font-mono text-lg tracking-[0.3em] sm:text-xl">
          <span className="text-or">2006</span>
          <span aria-hidden="true" className="trait-lumineux w-16 sm:w-32" />
          <span className="sr-only">à</span>
          <span className="text-electrique">2046</span>
        </p>

        <p className="mt-10 max-w-xl leading-relaxed text-ivoire-doux">
          Nous revenons de 2046 pour vous montrer les inventions, découvertes et innovations de quarante années.
          Certaines existent déjà, d’autres sont encore imaginées : chaque cartel l’indique clairement.
        </p>

        <Link
          to="/visite"
          className="mt-12 inline-flex items-center gap-3 bg-or px-8 py-4 font-semibold text-nuit transition-colors hover:bg-ivoire"
        >
          Entrer dans le musée
          <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
        </Link>
      </section>

      {/* Les 4 galeries. fond-apres-hero : un fond qui passe du transparent
          à la nuit, pour que le tunnel ne gêne jamais la lecture de cette partie. */}
      <section className="fond-apres-hero conteneur pt-16">
        <Apparition>
          <p className="surtitre text-or">Plan du musée</p>
          <h2 className="mt-3 text-4xl sm:text-5xl">Quatre galeries</h2>
          <p className="mt-4 max-w-xl text-ivoire-doux">
            Chaque salle expose trois œuvres et possède sa Sentinelle, qui veille sur le climat de la salle.
          </p>
        </Apparition>
        <div className="mt-12">
          <PortesSalles />
        </div>
      </section>
    </>
  )
}

export default Accueil
