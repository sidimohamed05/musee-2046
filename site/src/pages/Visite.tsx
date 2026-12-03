import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import Cartel from '../components/Cartel'
import { anneeRepere } from '../contenu/fiches'
import { etapesVisite as etapes } from '../contenu/parcours'
import { useMascotte } from '../mascotte/MascotteContext'

// Le parcours (contenu/parcours.ts) : 12 fiches, deux par aile (une d'histoire
// vérifiée, une d'avenir), déjà rangées de 2006 à 2046.

// Bornes de la frise chronologique
const DEBUT = 2006
const FIN = 2046

// Position d'une année sur la frise, en % (2006 → 0 %, 2046 → 100 %)
function positionSurFrise(annee: number): number {
  return ((annee - DEBUT) / (FIN - DEBUT)) * 100
}

// Plusieurs étapes peuvent tomber la même année (ex. trois projections pour 2031) :
// on écarte un peu leurs points (3 % chacun) pour qu'ils ne se cachent pas.
const ECART = 3
const positions = etapes.map((etape, i) => {
  const annee = anneeRepere(etape)
  const memeAnnee = etapes.filter((e) => anneeRepere(e) === annee)
  const rang = etapes.slice(0, i).filter((e) => anneeRepere(e) === annee).length
  return positionSurFrise(annee) + (rang - (memeAnnee.length - 1) / 2) * ECART
})

// Page /visite : visite guidée pas à pas
function Visite() {
  // Numéro de l'étape en cours (0 = première œuvre)
  const [index, setIndex] = useState(0)
  const etape = etapes[index]

  // On prévient Lumen, la mascotte, à chaque changement d'étape
  // (il félicite la personne à la dernière œuvre).
  const { signaler } = useMascotte()
  useEffect(() => {
    signaler({ type: 'visite-etape', index, total: etapes.length })
  }, [index, signaler])

  const estPremiere = index === 0
  const estDerniere = index === etapes.length - 1

  // On utilise la forme « fonction » de setIndex : elle reçoit toujours
  // la valeur la plus récente (utile pour les touches du clavier).
  function precedent() {
    setIndex((i) => Math.max(0, i - 1))
  }
  function suivant() {
    setIndex((i) => Math.min(etapes.length - 1, i + 1))
  }

  // Flèches ← et → du clavier pour avancer ou reculer.
  useEffect(() => {
    function surTouche(evenement: KeyboardEvent) {
      // On ne détourne pas les raccourcis (Ctrl, Alt…) ni la saisie dans un champ
      if (evenement.altKey || evenement.ctrlKey || evenement.metaKey || evenement.shiftKey) return
      // (on vérifie d'abord que la cible est bien un élément de la page)
      const cible = evenement.target
      if (cible instanceof Element && cible.closest('input, textarea, select, [contenteditable="true"]')) return

      if (evenement.key === 'ArrowLeft') precedent()
      if (evenement.key === 'ArrowRight') suivant()
    }
    window.addEventListener('keydown', surTouche)
    // Nettoyage : on retire l'écouteur quand on quitte la page
    return () => window.removeEventListener('keydown', surTouche)
  }, [])

  // Style des boutons Précédent / Suivant.
  // aria-disabled (et pas disabled) : le bouton garde le focus clavier
  // quand on arrive au bout de la visite.
  const styleBouton =
    'inline-flex items-center gap-2 border border-or px-5 py-3 text-ivoire transition-colors hover:bg-or hover:text-nuit aria-disabled:cursor-not-allowed aria-disabled:border-ivoire-doux/40 aria-disabled:text-ivoire-doux aria-disabled:hover:bg-transparent'

  return (
    <>
      <title>Visite guidée – Musée des réussites de l’Humanité</title>

      <div className="conteneur">
        <header className="pt-16 text-center">
          <p className="surtitre text-or">Parcours chronologique</p>
          <h1 className="mt-4 text-5xl sm:text-6xl">Visite guidée</h1>
          <p className="mx-auto mt-5 max-w-xl text-ivoire-doux">
            Douze fiches, deux par aile : une page d’histoire vérifiée, puis une vision de l’avenir, de 2006 à 2046.
            Avancez avec les boutons ou les flèches ← → du clavier.
          </p>
        </header>

        {/* Frise chronologique 2006 → 2046 (décorative : l'étape est écrite en texte juste en dessous) */}
        <div aria-hidden="true" className="mx-auto mt-14 max-w-3xl">
          <div className="relative h-10">
            {/* La ligne du temps : or pour le passé, électrique vers le futur */}
            <div className="trait-lumineux absolute top-1/2 right-0 left-0" />
            {etapes.map((e, i) => (
              <span
                key={e.id}
                className={
                  'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500 ' +
                  (i === index
                    ? 'h-4 w-4 bg-ivoire shadow-[0_0_16px_rgb(242_234_216/0.8)]'
                    : `h-2 w-2 ${e.isProjection ? 'bg-electrique' : 'bg-or'}`)
                }
                style={{ left: `${positions[i]}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between font-mono text-sm">
            <span className="text-or">{DEBUT}</span>
            <span className="text-ivoire">{etape.yearLabel}</span>
            <span className="text-electrique">{FIN}</span>
          </div>
        </div>

        {/* aria-live : le lecteur d'écran annonce le changement d'étape */}
        <p aria-live="polite" className="mt-8 text-center text-sm text-ivoire-doux">
          Étape {index + 1} sur {etapes.length} · {etape.yearLabel} · Aile {etape.aile.numero} :{' '}
          <Link to={`/salles/${etape.aile.slug}`} className="text-ivoire underline underline-offset-4 hover:text-or">
            {etape.aile.nom}
          </Link>
        </p>

        {/* L'œuvre en grand, au centre, sous son projecteur */}
        <div className="mx-auto mt-6 max-w-2xl">
          <Cartel key={etape.id} fiche={etape} grand niveauTitre={2} />
        </div>

        <div className="mx-auto mt-8 flex max-w-2xl justify-between gap-4">
          <button type="button" onClick={precedent} aria-disabled={estPremiere} className={styleBouton}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            Précédent
          </button>
          <button type="button" onClick={suivant} aria-disabled={estDerniere} className={styleBouton}>
            Suivant
            <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </>
  )
}

export default Visite
