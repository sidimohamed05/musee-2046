import { Suspense, useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import Header from './Header'
import Footer from './Footer'
import MascotteProvider from '../mascotte/MascotteProvider'
import Mascotte from '../mascotte/Mascotte'
import PoussiereLumiere from '../scene/PoussiereLumiere'

// Mise en page commune à toutes les pages :
// lien d'évitement, en-tête, contenu de la page, pied de page.
function Layout() {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const premierAffichage = useRef(true)

  // À chaque changement de page, on place le focus au début du contenu.
  // Ainsi, les personnes au clavier ou avec un lecteur d'écran
  // ne restent pas « perdues » dans le menu.
  useEffect(() => {
    if (premierAffichage.current) {
      // Au tout premier chargement, on ne déplace pas le focus.
      premierAffichage.current = false
      return
    }
    mainRef.current?.focus()
  }, [pathname])

  return (
    // MascotteProvider : Lumen, la mascotte, est disponible sur toutes les pages
    <MascotteProvider>
      <div className="flex min-h-screen flex-col">
        {/* Poussière de lumière derrière le contenu (sauf le Hall, qui a son tunnel du temps) */}
        {pathname !== '/' && <PoussiereLumiere />}

        {/* Lien « Aller au contenu » : invisible, il apparaît quand on appuie sur Tab */}
        <a
          href="#contenu"
          className="sr-only z-50 bg-or px-4 py-2 font-semibold text-nuit focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
        >
          Aller au contenu
        </a>

        <Header />

        {/* tabIndex={-1} permet de donner le focus au <main> par programme.
            Pas de largeur maximale ici : chaque page choisit (le Hall occupe tout l'écran). */}
        <main id="contenu" ref={mainRef} tabIndex={-1} className="w-full flex-1">
          {/* Outlet = emplacement où s'affiche la page en cours.
              Suspense : texte d'attente pendant le chargement d'une page différée
              (voir pagesDifferees.ts) */}
          <Suspense fallback={<p className="conteneur py-24 text-center text-ivoire-doux">Ouverture de la salle…</p>}>
            <Outlet />
          </Suspense>
        </main>

        <Footer />

        {/* Lumen, fixé en bas à droite (code dans src/mascotte/) */}
        <Mascotte />

        {/* Remet la page en haut quand on change de page */}
        <ScrollRestoration />
      </div>
    </MascotteProvider>
  )
}

export default Layout
