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
          groups: [
            { name: 'three-coeur', test: /node_modules[\\/]three[\\/]build[\\/]three\.core/ },
            { name: 'three-rendu', test: /node_modules[\\/]three[\\/]build[\\/]three\.module/ },
          ],
        },
      },
    },
  },
})
