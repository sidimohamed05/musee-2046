import { Link } from 'react-router'

// Pied de page sobre présent sur toutes les pages, avec le lien « À propos »
function Footer() {
  return (
    <footer className="mt-24 border-t border-or/20">
      <div className="conteneur flex flex-col gap-2 py-8 text-sm text-ivoire-doux sm:flex-row sm:justify-between">
        <p>
          <span className="font-serif text-ivoire">Musée des réussites de l’Humanité</span> · 2006 — 2046
        </p>
        <p>
          Ouvert à toutes et à tous · Nuit de l’Info 2026 ·{' '}
          <Link to="/a-propos" className="whitespace-nowrap text-ivoire underline underline-offset-4 hover:text-or">
            À propos
          </Link>
        </p>
      </div>
    </footer>
  )
}

export default Footer
