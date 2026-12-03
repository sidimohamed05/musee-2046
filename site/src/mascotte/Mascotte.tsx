// Lumen à l'écran : le personnage, sa bulle, ses boutons et ses réglages.
// Fixé en bas à droite de l'écran, sur toutes les pages.
//
// Accessibilité :
// - une zone aria-live (toujours présente) annonce chaque nouveau message ;
// - la bulle ne disparaît jamais toute seule, et Lumen ne vole jamais le focus ;
// - Échap ferme le panneau de réglages, sinon la bulle ;
// - tout se fait au clavier, chaque bouton a un libellé clair.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Ellipsis, Info, Lightbulb, Minus, MoonStar, Settings2, Sun, TriangleAlert, X } from 'lucide-react'
import { Link } from 'react-router'
import Lumen, { type EtatLumen } from './Lumen'
import { useMascotte, type Message } from './MascotteContext'
import type { Niveau } from './reglages'
import { useCerveauLumen } from './useCerveauLumen'

// Les 3 niveaux d'intervention, avec leur explication
const choixNiveaux: { valeur: Niveau; nom: string; explication: string }[] = [
  { valeur: 'discrete', nom: 'Discrète', explication: 'Seulement les problèmes et les erreurs.' },
  { valeur: 'normale', nom: 'Normale', explication: 'Les problèmes et les conseils utiles.' },
  { valeur: 'bavarde', nom: 'Bavarde', explication: 'Tout, y compris les anecdotes du futur.' },
]

// Icône et petit titre de la bulle selon la gravité du message
const enTetesBulle = {
  info: { Icone: Info, titre: 'Lumen' },
  conseil: { Icone: Lightbulb, titre: 'Lumen · Conseil' },
  attention: { Icone: TriangleAlert, titre: 'Lumen · Attention' },
}

// --- Petits composants ------------------------------------------------------------

// Bouton rond de la barre d'outils, avec une étiquette visible au survol ET au focus
// (aria-label donne le même texte aux lecteurs d'écran).
function BoutonOutil({
  libelle,
  onClick,
  children,
  ...aria
}: {
  libelle: string
  onClick: () => void
  children: ReactNode
  'aria-expanded'?: boolean
  'aria-controls'?: string
  ref?: React.Ref<HTMLButtonElement>
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={libelle}
      className="group relative flex h-9 w-9 items-center justify-center rounded-full border border-or/40 bg-surface text-ivoire transition-colors hover:border-or hover:text-or"
      {...aria}
    >
      {children}
      {/* Étiquette visible (décorative : le texte est déjà dans aria-label) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-full mr-2 rounded-sm bg-surface-haute px-2 py-1 text-xs whitespace-nowrap text-ivoire opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {libelle}
      </span>
    </button>
  )
}

// La bulle de message
function Bulle({
  message,
  onFermer,
  ref,
}: {
  message: Message
  onFermer: () => void
  ref: React.Ref<HTMLDivElement>
}) {
  const { Icone, titre } = enTetesBulle[message.gravite]
  const attention = message.gravite === 'attention'

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Message de Lumen"
      className={
        'pointer-events-auto w-[min(20rem,calc(100vw-1.5rem))] sm:w-[23rem] rounded-2xl rounded-br-sm border p-4 shadow-[0_0_40px_rgb(0_0_0/0.6)] ' +
        (attention ? 'border-ambre bg-fond-ambre' : 'border-or/40 bg-surface')
      }
    >
      <p className={`surtitre flex items-center gap-2 ${attention ? 'text-ambre' : 'text-or'}`}>
        <Icone aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
        {titre}
      </p>
      <p className="mt-2 text-ivoire">{message.texte}</p>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {message.action && (
          // Lien interne : on ferme la bulle en y allant
          <Link
            to={message.action.vers}
            onClick={onFermer}
            className="inline-flex items-center gap-2 bg-or px-3 py-2 text-sm font-semibold text-nuit hover:bg-ivoire"
          >
            {message.action.libelle}
            <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        )}
        <button
          type="button"
          onClick={onFermer}
          className="inline-flex items-center gap-1 border border-ivoire-doux/50 px-3 py-2 text-sm text-ivoire hover:border-ivoire"
        >
          <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          Fermer
        </button>
      </div>
    </div>
  )
}

// --- Composant principal ----------------------------------------------------------

function Mascotte() {
  const { message, fermer, reglages, basculerReduite, basculerSilence, changerNiveau, changerModeClippy } =
    useMascotte()
  // Le cerveau de Lumen : il observe le site et décide quoi dire
  useCerveauLumen()

  const [reglagesOuverts, setReglagesOuverts] = useState(false)
  // Sur mobile seulement : les 3 boutons sont rangés derrière un bouton « Options »,
  // pour que Lumen prenne le moins de place possible sur l'écran.
  const [outilsOuverts, setOutilsOuverts] = useState(false)

  // Références vers les éléments dont on a besoin pour gérer le focus
  const bulleRef = useRef<HTMLDivElement>(null)
  const panneauRef = useRef<HTMLDivElement>(null)
  const boutonReglagesRef = useRef<HTMLButtonElement>(null)
  const boutonReduireRef = useRef<HTMLButtonElement>(null)
  const pastilleRef = useRef<HTMLButtonElement>(null)

  // État visuel de Lumen, déduit de la situation
  let etat: EtatLumen = 'calme'
  if (reglages.silence) etat = 'silence'
  else if (message?.gravite === 'attention') etat = 'attention'
  else if (message) etat = 'parle'

  const bulleVisible = message !== null && !reglages.reduite && !reglages.silence

  // Ferme la bulle. Si le focus était DANS la bulle (sur « Fermer »), on le
  // pose sur un bouton voisin au lieu de le perdre (ce n'est pas du vol de focus :
  // la personne était déjà dans Lumen).
  function fermerBulle() {
    const focusDansBulle = bulleRef.current?.contains(document.activeElement)
    fermer()
    if (focusDansBulle) (boutonReglagesRef.current ?? pastilleRef.current)?.focus()
  }

  // Réduire / Agrandir : le bouton cliqué disparaît, donc on donne le focus
  // à celui qui le remplace (la pastille, ou le bouton « Réduire »).
  const focusApresBascule = useRef(false)
  function reduireOuAgrandir() {
    focusApresBascule.current = true
    setReglagesOuverts(false)
    basculerReduite()
  }
  useEffect(() => {
    if (!focusApresBascule.current) return
    focusApresBascule.current = false
    ;(reglages.reduite ? pastilleRef.current : boutonReduireRef.current)?.focus()
  }, [reglages.reduite])

  // Touche Échap : ferme d'abord le panneau de réglages, sinon la bulle
  // (on lit les valeurs à jour grâce à une ref, pour ne poser l'écouteur qu'une fois)
  const echapRef = useRef<() => boolean>(() => false)
  useEffect(() => {
    echapRef.current = () => {
      if (reglagesOuverts) {
        const focusDansPanneau = panneauRef.current?.contains(document.activeElement)
        setReglagesOuverts(false)
        if (focusDansPanneau) boutonReglagesRef.current?.focus()
        return true
      }
      if (bulleVisible) {
        fermerBulle()
        return true
      }
      return false
    }
  })
  useEffect(() => {
    function surTouche(evenement: KeyboardEvent) {
      if (evenement.key !== 'Escape' || evenement.defaultPrevented) return
      if (echapRef.current()) evenement.preventDefault()
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [])

  // Texte de la zone aria-live : il ne change que lorsqu'un nouveau message arrive,
  // donc chaque message n'est annoncé qu'une seule fois.
  const annonce = message && !reglages.silence ? `Lumen dit : ${message.texte}` : ''

  return (
    <>
      {/* Espace vide en bas de page : le contenu peut toujours défiler
          au-dessus de Lumen, rien d'important ne reste caché derrière lui. */}
      <div aria-hidden="true" className="h-20 sm:h-36" />

      {/* Annonce pour les lecteurs d'écran (toujours présente dans la page) */}
      <div aria-live="polite" className="sr-only">
        {annonce}
      </div>

      <aside
        aria-label="Lumen, veilleur de nuit du musée"
        // pointer-events-none : les zones vides autour de Lumen laissent passer les clics
        className="pointer-events-none fixed right-3 bottom-3 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6"
      >
        {/* Panneau de réglages */}
        {reglagesOuverts && !reglages.reduite && (
          <div
            ref={panneauRef}
            id="lumen-reglages"
            role="group"
            aria-labelledby="lumen-reglages-titre"
            className="pointer-events-auto w-[min(20rem,calc(100vw-1.5rem))] sm:w-[23rem] border border-or/40 bg-surface p-4 shadow-[0_0_40px_rgb(0_0_0/0.6)]"
          >
            <p id="lumen-reglages-titre" className="surtitre text-or">
              Réglages de Lumen
            </p>

            <fieldset className="mt-3">
              <legend className="text-sm text-ivoire">Niveau d’intervention</legend>
              <div className="mt-2 space-y-2">
                {choixNiveaux.map((choix) => (
                  <label key={choix.valeur} className="flex cursor-pointer items-start gap-3 text-sm">
                    <input
                      type="radio"
                      name="lumen-niveau"
                      value={choix.valeur}
                      checked={reglages.niveau === choix.valeur}
                      onChange={() => changerNiveau(choix.valeur)}
                      className="mt-1 accent-or"
                    />
                    <span>
                      <span className="text-ivoire">{choix.nom}</span>
                      <span className="block text-ivoire-doux">{choix.explication}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Interrupteur Mode Clippy (role="switch" : annoncé « activé / désactivé ») */}
            <div className="mt-4 border-t border-or/20 pt-4">
              <button
                type="button"
                role="switch"
                aria-checked={reglages.modeClippy}
                aria-describedby="lumen-clippy-explication"
                onClick={() => changerModeClippy(!reglages.modeClippy)}
                className="flex w-full items-center justify-between gap-3 text-left text-sm text-ivoire"
              >
                Mode Clippy (démonstration pénible)
                {/* Dessin de l'interrupteur (décoratif) */}
                <span
                  aria-hidden="true"
                  className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
                    reglages.modeClippy ? 'border-ambre bg-ambre' : 'border-ivoire-doux bg-nuit'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${
                      reglages.modeClippy ? 'left-4.5 bg-nuit' : 'left-0.5 bg-ivoire-doux'
                    }`}
                  />
                </span>
              </button>
              <p id="lumen-clippy-explication" className="mt-2 text-xs text-ivoire-doux">
                Volontairement agaçant : Lumen vous interrompt toutes les 20 secondes avec des conseils inutiles, comme
                les assistants d’autrefois. À activer pour rire, puis à couper.
              </p>
            </div>
          </div>
        )}

        {/* Bulle de message (elle ne se ferme jamais toute seule) */}
        {bulleVisible && <Bulle ref={bulleRef} message={message} onFermer={fermerBulle} />}

        {/* Lumen et ses boutons, empilés en colonne : la colonne reste étroite
            et tient dans la marge de droite, sans couvrir les boutons de la page. */}
        <div className="pointer-events-auto flex flex-col items-center gap-2">
          {reglages.reduite ? (
            // Version réduite : une petite pastille ronde
            <button
              ref={pastilleRef}
              type="button"
              onClick={reduireOuAgrandir}
              aria-expanded={false}
              aria-label={message && !reglages.silence ? 'Agrandir Lumen (1 nouveau message)' : 'Agrandir Lumen'}
              className="relative flex h-12 w-12 items-center justify-center rounded-full border border-or/50 bg-surface hover:border-or"
            >
              <Lumen etat={etat} className="h-10 w-10" />
              {/* Point lumineux s'il y a un message en attente (le texte est dans aria-label) */}
              {message && !reglages.silence && (
                <span
                  aria-hidden="true"
                  className={`absolute top-0 right-0 h-3 w-3 rounded-full border-2 border-nuit ${
                    message.gravite === 'attention' ? 'bg-ambre' : 'bg-or'
                  }`}
                />
              )}
            </button>
          ) : (
            <>
              {/* Barre d'outils verticale (sur mobile : visible seulement après « Options ») */}
              <div id="lumen-outils" className={`flex-col gap-2 sm:flex ${outilsOuverts ? 'flex' : 'hidden'}`}>
                <BoutonOutil
                  ref={boutonReduireRef}
                  libelle="Réduire Lumen"
                  aria-expanded={true}
                  onClick={reduireOuAgrandir}
                >
                  <Minus aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                </BoutonOutil>
                <BoutonOutil
                  libelle={reglages.silence ? 'Réactiver Lumen' : 'Mettre Lumen en silence'}
                  onClick={basculerSilence}
                >
                  {reglages.silence ? (
                    <Sun aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <MoonStar aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </BoutonOutil>
                <BoutonOutil
                  ref={boutonReglagesRef}
                  libelle="Réglages de Lumen"
                  aria-expanded={reglagesOuverts}
                  aria-controls="lumen-reglages"
                  onClick={() => setReglagesOuverts((o) => !o)}
                >
                  <Settings2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                </BoutonOutil>
              </div>

              {/* Mobile : bouton qui montre / cache les 3 boutons (caché sur grand écran) */}
              <button
                type="button"
                onClick={() => setOutilsOuverts((o) => !o)}
                aria-expanded={outilsOuverts}
                aria-controls="lumen-outils"
                aria-label="Options de Lumen"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-or/40 bg-surface text-ivoire sm:hidden"
              >
                <Ellipsis aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              </button>

              {/* Le personnage (plus petit sur mobile) */}
              <div className={reglages.modeClippy && !reglages.silence ? 'lumen-clippy' : ''}>
                <Lumen etat={etat} className="h-16 w-14 sm:h-24 sm:w-20" />
              </div>
            </>
          )}
        </div>

        {/* État écrit, pour ne pas dépendre de la couleur ni du dessin */}
        {reglages.silence && !reglages.reduite && (
          <p className="pointer-events-auto bg-nuit/80 px-2 text-xs text-ivoire-doux">Lumen dort (silence)</p>
        )}
      </aside>
    </>
  )
}

export default Mascotte
