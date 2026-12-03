// Composant principal du site.
// Les classes dans "className" sont des classes Tailwind CSS.
function App() {
  return (
    // Écran plein, fond sombre, contenu centré
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-900 text-white">
      {/* Titre principal : très gros, en gras, avec un dégradé de couleur */}
      <h1 className="text-5xl font-extrabold bg-gradient-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent">
        Nuit de l'Info 2026
      </h1>

      {/* Petit texte sous le titre */}
      <p className="text-slate-400">Le site démarre : React + Vite + Tailwind fonctionnent !</p>
    </main>
  )
}

export default App
