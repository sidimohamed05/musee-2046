import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Configuration de Vite : on active React et Tailwind CSS
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
