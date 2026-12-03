import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import Header from './Header'
import Footer from './Footer'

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
    <div className="flex min-h-screen flex-col">
      {/* Lien « Aller au contenu » : invisible, il apparaît quand on appuie sur Tab */}
      <a
        href="#contenu"
        className="sr-only z-50 rounded-md bg-cyan-300 px-4 py-2 font-semibold text-slate-950 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Aller au contenu
      </a>

      <Header />

      {/* tabIndex={-1} permet de donner le focus au <main> par programme */}
      <main id="contenu" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {/* Outlet = emplacement où s'affiche la page en cours */}
        <Outlet />
      </main>

      <Footer />

      {/* Remet la page en haut quand on change de page */}
      <ScrollRestoration />
    </div>
  )
}

export default Layout
