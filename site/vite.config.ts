import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Configuration de Vite : on active React et Tailwind CSS
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // Three.js est livré en deux fichiers (le « cœur » et le rendu WebGL).
        // On en fait deux morceaux séparés, chacun de taille raisonnable.
        // Ils ne sont téléchargés que lorsqu'une scène 3D s'affiche (import dynamique).
        codeSplitting: {
          // Un groupe ne prend QUE les fichiers qui correspondent à son « test »,
          // pas leurs dépendances : sinon « scheduler » (partagé avec React)
          // partirait dans le morceau de React Three Fiber, que la page
          // d'accueil devrait alors télécharger.
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three-coeur', test: /node_modules[\\/]three[\\/]build[\\/]three\.core/ },
            { name: 'three-rendu', test: /node_modules[\\/]three[\\/]build[\\/]three\.module/ },
            // Bibliothèques du musée 3D (/immersif) : React Three Fiber et GSAP, chacune dans son morceau,
            // téléchargé seulement quand on ouvre la visite immersive
            { name: 'r3f-fiber', test: /node_modules[\\/]@react-three[\\/]fiber/ },
            { name: 'gsap', test: /node_modules[\\/]gsap/ },
          ],
        },
      },
    },
  },
})
