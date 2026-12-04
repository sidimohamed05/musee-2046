import Lumen from '../../../mascotte/Lumen'
import { useReglagesLumen } from '../../../mascotte/reglagesPartages'
import { useMuseum } from '../../context/useMuseum'
import { LEAVE_TOUR_LINE, VOIX_REPRENDRE, buildTour } from '../lumen/script'
import { skipIntro } from '../journey/actions'
import { director } from '../state/director'
import { interaction, useFocus } from '../state/interaction'
import { journey, useJourney } from '../state/journey'

const FINAL_STOP = buildTour().length - 1

function TextButton({ children, onClick, hint }: { children: string; onClick: () => void; hint?: string }) {
  return (
    <button type="button" onClick={onClick} className="museum-link font-museum-ui text-[0.66rem] tracking-[0.26em] uppercase">
      {children}
      {hint && <span className="ml-2 text-[#6d7889]">{hint}</span>}
    </button>
  )
}

// Petit titre de la bulle, selon la gravité (comme sur le reste du site)
const TITRES = { info: 'Lumen', conseil: 'Lumen · Conseil', attention: 'Lumen · Attention' }

/**
 * La bulle de Lumen, en bas de l'écran, avec son portrait et son nom.
 * Le texte s'affiche TOUJOURS, que la voix soit activée ou non.
 * Juste en dessous : les quelques choix qui appartiennent au moment présent.
 */
export function LumenCaption({ isTouch, onAction }: { isTouch: boolean; onAction: (vers: string) => void }) {
  const { caption, phase, tourStep, tourPaused } = useJourney()
  // Pendant la lecture d'une fiche (à droite), la bulle passe sur la moitié gauche
  const focus = useFocus()
  const beside = Boolean(focus) && !isTouch
  const long = (caption?.text.length ?? 0) > 200
  const { selectNavigationMode, reducedMotion } = useMuseum()
  // « Réduire » : bulle plus petite, sans portrait (le texte reste affiché)
  const { reduite, silence, modeClippy } = useReglagesLumen()

  const leaveTour = () => {
    director.stop()
    selectNavigationMode('free')
    journey.set({ phase: 'free' })
    journey.say(LEAVE_TOUR_LINE, 'lumen', { reponse: true, voix: [VOIX_REPRENDRE] })
  }

  const finalStop = phase === 'guided' && tourStep >= FINAL_STOP
  const attention = caption?.gravite === 'attention'
  const taille =
    reduite ? 'text-[0.95rem]' : long || beside ? 'text-[1.02rem] sm:text-[1.18rem]' : 'text-[1.15rem] sm:text-[1.4rem]'

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 flex flex-col px-6 ${
        beside ? 'items-start text-left sm:right-[32rem] sm:pl-10' : 'items-center text-center'
      } ${isTouch ? 'bottom-44' : 'bottom-24 sm:bottom-28'}`}
    >
      {/* Zone toujours présente : les lecteurs d'écran annoncent chaque nouvelle réplique */}
      <div aria-live="polite" className={`flex flex-col ${beside ? 'items-start' : 'items-center'}`}>
        {caption && caption.speaker === 'lumen' && (
          <div
            key={caption.key}
            className={`museum-caption flex items-start gap-4 rounded-2xl rounded-bl-sm border bg-[#070a10]/80 text-left backdrop-blur-sm ${
              reduite ? 'max-w-xl px-4 py-2.5' : 'max-w-3xl px-5 py-4'
            } ${
              attention ? 'border-[#f2a65a]/70' : 'border-[#c9a35a]/35'
            }`}
          >
            {/* Portrait de Lumen (décoratif : son nom est écrit juste à côté) */}
            {!reduite && (
              // Mode Clippy : il s'agite pour attirer l'attention (exprès)
              <div className={`shrink-0 ${modeClippy && !silence && !reducedMotion ? 'lumen-clippy' : ''}`}>
                <Lumen
                  etat={silence ? 'silence' : attention ? 'attention' : 'parle'}
                  className={`h-14 w-12 ${reducedMotion ? 'lumen-immobile' : ''}`}
                />
              </div>
            )}
            <div>
              <p className={`font-museum-serif leading-snug text-[#f4f8fc] ${taille}`}>
                <span className={`mb-1 block font-museum-ui text-[0.6rem] tracking-[0.4em] uppercase ${attention ? 'text-[#f2a65a]' : 'text-[#c9a35a]'}`}>
                  {TITRES[caption.gravite]}
                </span>
                {caption.text}
              </p>
              {/* Bouton facultatif : la navette vers l'aile proposée, ou le bilan */}
              {caption.action && (
                <button
                  type="button"
                  onClick={() => caption.action && onAction(caption.action.vers)}
                  className="pointer-events-auto mt-3 border border-[#c9a35a]/70 px-4 py-2 font-museum-ui text-[0.62rem] tracking-[0.24em] text-[#f4ead6] uppercase transition-colors hover:bg-[#c9a35a]/15"
                >
                  {caption.action.libelle}
                </button>
              )}
            </div>
          </div>
        )}
        {/* Simple information du musée (sans Lumen) */}
        {caption && caption.speaker === 'label' && (
          <p key={caption.key} className={`museum-caption max-w-3xl font-museum-serif leading-snug text-[#f4f8fc] ${taille}`}>
            {caption.text}
          </p>
        )}
      </div>

      <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
        {phase === 'intro' && <TextButton onClick={skipIntro} hint="Échap">Passer l’introduction</TextButton>}

        {phase === 'choice' && (
          <>
            <TextButton onClick={() => interaction.activate({ kind: 'choice', mode: 'guided' })} hint="1">
              Visite guidée
            </TextButton>
            <TextButton onClick={() => interaction.activate({ kind: 'choice', mode: 'free' })} hint="2">
              Exploration libre
            </TextButton>
          </>
        )}

        {phase === 'guided' && !finalStop && (
          <>
            <TextButton onClick={() => journey.set({ tourPaused: !tourPaused })}>{tourPaused ? 'Reprendre' : 'Pause'}</TextButton>
            <TextButton onClick={() => journey.set({ tourStep: tourStep + 1 })}>Suivant</TextButton>
            <TextButton onClick={leaveTour}>Explorer librement</TextButton>
          </>
        )}

        {finalStop && (
          <>
            <TextButton
              onClick={() => {
                journey.set({ phase: 'free' })
                selectNavigationMode('free')
                interaction.activate({ kind: 'portal', index: 0 })
              }}
              hint="↵"
            >
              Entrer dans l’aile I
            </TextButton>
            <TextButton onClick={leaveTour}>Explorer librement</TextButton>
          </>
        )}
      </div>
    </div>
  )
}
