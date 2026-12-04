import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
// Polices installées en local (paquets @fontsource) : aucun appel à un CDN
import '@fontsource-variable/fraunces' // titres (serif de caractère)
import '@fontsource/ibm-plex-sans/400.css' // texte courant
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-mono/400.css' // données et numéros
import '@fontsource/ibm-plex-mono/500.css'
import './index.css'
import Layout from './components/Layout'
import Accueil from './pages/Accueil'
import APropos from './pages/APropos'
import { DetailFiche, DetailSalle, ListeSalles, Visite } from './pagesDifferees'
import NonTrouve from './pages/NonTrouve'
import RouteImmersive from './RouteImmersive'
import MuseeProvider from './iot/MuseeProvider'
import AnimationProvider from './scene/AnimationProvider'

// Liste des pages du site : à chaque adresse (path) correspond une page.
// Les pages sont affichées dans le Layout (en-tête + pied de page), sauf /immersif.
const router = createBrowserRouter([
  // Visite immersive 3D : plein écran, SANS le Layout (ni en-tête, ni pied de page,
  // ni poussière de lumière, ni Lumen)
  {
    path: '/immersif',
    element: <RouteImmersive />,
  },
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Accueil /> },
      { path: 'salles', element: <ListeSalles /> },
      // Une aile (/salles/medecine), puis une fiche (/salles/medecine/crispr-cas9-les-ciseaux-genetiques)
      { path: 'salles/:aile', element: <DetailSalle /> },
      { path: 'salles/:aile/:fiche', element: <DetailFiche /> },
      { path: 'visite', element: <Visite /> },
      { path: 'a-propos', element: <APropos /> },
      // "*" = toute autre adresse → page 404
      { path: '*', element: <NonTrouve /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Le store du musée entoure TOUTES les pages : les 6 ailes sont simulées
        en même temps, pendant toute la visite du site. */}
    <MuseeProvider>
      {/* Choix « animation en pause », partagé par le bouton et les scènes 3D */}
      <AnimationProvider>
        <RouterProvider router={router} />
      </AnimationProvider>
    </MuseeProvider>
  </StrictMode>,
)
