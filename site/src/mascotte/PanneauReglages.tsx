// Le panneau de réglages de Lumen, partagé par la visite accessible (Mascotte.tsx)
// et par le musée 3D (bouton « Lumen » en haut de l'écran).
// Tout se fait au clavier : boutons radio pour le niveau, interrupteurs
// (role="switch", annoncés « activé / désactivé ») pour le reste.
import type { Ref } from 'react'
import type { Niveau, Reglages } from './reglages'

// Les 3 niveaux d'intervention, avec leur explication
const choixNiveaux: { valeur: Niveau; nom: string; explication: string }[] = [
  { valeur: 'discrete', nom: 'Discrète', explication: 'Seulement les problèmes, les erreurs et les réponses à vos actions.' },
  { valeur: 'normale', nom: 'Normale', explication: 'Les problèmes et les conseils utiles.' },
  { valeur: 'bavarde', nom: 'Bavarde', explication: 'Tout, y compris les anecdotes du futur.' },
]

// Un interrupteur : un bouton qui dit s'il est activé ou non
function Interrupteur({
  id,
  libelle,
  explication,
  actif,
  couleur = 'or',
  onBascule,
}: {
  id: string
  libelle: string
  explication: string
  actif: boolean
  couleur?: 'or' | 'ambre'
  onBascule: () => void
}) {
  const fond = couleur === 'ambre' ? 'border-ambre bg-ambre' : 'border-or bg-or'
  return (
    <div className="mt-4 border-t border-or/20 pt-4">
      <button
        type="button"
        role="switch"
        aria-checked={actif}
        aria-describedby={`${id}-explication`}
        onClick={onBascule}
        className="flex w-full items-center justify-between gap-3 text-left text-sm text-ivoire"
      >
        {libelle}
        {/* Dessin de l'interrupteur (décoratif) */}
        <span
          aria-hidden="true"
          className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${actif ? fond : 'border-ivoire-doux bg-nuit'}`}
        >
          <span
            className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${
              actif ? 'left-4.5 bg-nuit' : 'left-0.5 bg-ivoire-doux'
            }`}
          />
        </span>
      </button>
      <p id={`${id}-explication`} className="mt-2 text-xs text-ivoire-doux">
        {explication}
      </p>
    </div>
  )
}

type Props = {
  reglages: Reglages
  onNiveau: (niveau: Niveau) => void
  onVoix: () => void
  onClippy: (actif: boolean) => void
  // Dans le musée 3D, « Silence » et « Réduire » sont aussi dans le panneau
  // (sur le reste du site, ce sont des boutons ronds à côté de Lumen)
  onSilence?: () => void
  onReduite?: () => void
  explicationReduite?: string
  prefixe: string // pour des id uniques (« lumen », « lumen-3d »…)
  className?: string
  ref?: Ref<HTMLDivElement>
}

function PanneauReglages({
  reglages,
  onNiveau,
  onVoix,
  onClippy,
  onSilence,
  onReduite,
  explicationReduite = 'Lumen prend moins de place à l’écran.',
  prefixe,
  className = '',
  ref,
}: Props) {
  return (
    <div
      ref={ref}
      id={`${prefixe}-reglages`}
      role="group"
      aria-labelledby={`${prefixe}-reglages-titre`}
      className={`border border-or/40 bg-surface p-4 shadow-[0_0_40px_rgb(0_0_0/0.6)] ${className}`}
    >
      <p id={`${prefixe}-reglages-titre`} className="surtitre text-or">
        Réglages de Lumen
      </p>

      <fieldset className="mt-3">
        <legend className="text-sm text-ivoire">Niveau d’intervention</legend>
        <div className="mt-2 space-y-2">
          {choixNiveaux.map((choix) => (
            <label key={choix.valeur} className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="radio"
                name={`${prefixe}-niveau`}
                value={choix.valeur}
                checked={reglages.niveau === choix.valeur}
                onChange={() => onNiveau(choix.valeur)}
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

      {onSilence && (
        <Interrupteur
          id={`${prefixe}-silence`}
          libelle="Silence"
          explication="Lumen ne dit plus rien de lui-même et sa lumière s’éteint. Il répond encore quand vous le sollicitez."
          actif={reglages.silence}
          onBascule={onSilence}
        />
      )}

      {onReduite && (
        <Interrupteur
          id={`${prefixe}-reduite`}
          libelle="Réduire"
          explication={explicationReduite}
          actif={reglages.reduite}
          onBascule={onReduite}
        />
      )}

      <Interrupteur
        id={`${prefixe}-voix`}
        libelle="Voix"
        explication="Lumen lit ses messages à voix haute, avec une voix française de votre appareil. Le texte reste toujours affiché."
        actif={reglages.voix}
        onBascule={onVoix}
      />

      <Interrupteur
        id={`${prefixe}-clippy`}
        libelle="Mode Clippy (démonstration pénible)"
        explication="Volontairement agaçant : Lumen vous interrompt toutes les 20 secondes avec des conseils inutiles, comme les assistants d’autrefois. À activer pour rire, puis à couper."
        actif={reglages.modeClippy}
        couleur="ambre"
        onBascule={() => onClippy(!reglages.modeClippy)}
      />
    </div>
  )
}

export default PanneauReglages
