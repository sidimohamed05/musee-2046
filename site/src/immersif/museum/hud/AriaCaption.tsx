import { useMuseum } from '../../context/useMuseum'
import { LEAVE_TOUR_LINE, buildTour } from '../aria/script'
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

/**
 * ARIA's words, set like film subtitles at the foot of the screen, with the
 * few choices that belong to the moment directly beneath them.
 */
export function AriaCaption({ isTouch }: { isTouch: boolean }) {
  const { caption, phase, tourStep, tourPaused } = useJourney()
  // While a placard is open (right side), subtitles move to the left half
  const focus = useFocus()
  const beside = Boolean(focus) && !isTouch
  const long = (caption?.text.length ?? 0) > 200
  const { selectNavigationMode } = useMuseum()

  const leaveTour = () => {
    director.stop()
    selectNavigationMode('free')
    journey.set({ phase: 'free' })
    journey.say(LEAVE_TOUR_LINE)
  }

  const finalStop = phase === 'guided' && tourStep >= FINAL_STOP

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 flex flex-col px-6 ${
        beside ? 'items-start text-left sm:right-[32rem] sm:pl-10' : 'items-center text-center'
      } ${isTouch ? 'bottom-44' : 'bottom-24 sm:bottom-28'}`}
    >
      {caption && (
        <p
          key={caption.key}
          className={`museum-caption max-w-3xl font-museum-serif leading-snug text-[#f4f8fc] ${
            long || beside ? 'text-[1.05rem] sm:text-[1.25rem]' : 'text-[1.3rem] sm:text-[1.65rem]'
          }`}
          aria-live="polite"
        >
          {caption.speaker === 'ARIA' && (
            <span className="mr-3 align-middle font-museum-ui text-[0.6rem] tracking-[0.4em] text-[#8fe3ef] uppercase">ARIA</span>
          )}
          {caption.text}
        </p>
      )}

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
