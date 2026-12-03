// Pied de page sobre présent sur toutes les pages
function Footer() {
  return (
    <footer className="mt-24 border-t border-or/20">
      <div className="conteneur flex flex-col gap-2 py-8 text-sm text-ivoire-doux sm:flex-row sm:justify-between">
        <p>
          <span className="font-serif text-ivoire">Musée des réussites de l’Humanité</span> · 2006 — 2046
        </p>
        <p>Ouvert à toutes et à tous · Nuit de l’Info 2026</p>
      </div>
    </footer>
  )
}

export default Footer
