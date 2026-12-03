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
import ListeSalles from './pages/ListeSalles'
import DetailSalle from './pages/DetailSalle'
import Visite from './pages/Visite'
import NonTrouve from './pages/NonTrouve'
import MuseeProvider from './iot/MuseeProvider'
import AnimationProvider from './scene/AnimationProvider'

// Liste des pages du site : à chaque adresse (path) correspond une page.
// Toutes les pages sont affichées à l'intérieur du Layout (en-tête + pied de page).
const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Accueil /> },
      { path: 'salles', element: <ListeSalles /> },
      { path: 'salles/:id', element: <DetailSalle /> },
      { path: 'visite', element: <Visite /> },
      // "*" = toute autre adresse → page 404
      { path: '*', element: <NonTrouve /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Le store du musée entoure TOUTES les pages : les 4 salles sont simulées
        en même temps, pendant toute la visite du site. */}
    <MuseeProvider>
      {/* Choix « animation en pause », partagé par le bouton et les scènes 3D */}
      <AnimationProvider>
        <RouterProvider router={router} />
      </AnimationProvider>
    </MuseeProvider>
  </StrictMode>,
)
