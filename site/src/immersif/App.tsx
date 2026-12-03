import { useEffect } from 'react'
import { TimeTravelTransition } from './components/stages/TimeTravelTransition'
import { WelcomeScreen } from './components/stages/WelcomeScreen'
import { MuseumProvider } from './context/MuseumContext'
import { useMuseum } from './context/useMuseum'
import { MuseumExperience } from './museum/MuseumExperience'
import { useWarmup, warmup } from './museum/preload/warmup'

/**
 * Renders the active stage of the Museum of the Future 2046 journey.
 *
 * The museum is prepared while the visitor is still on the departure screen
 * (see museum/preload/warmup.ts): assets are generated off the main thread,
 * the building is mounted hidden, textures are uploaded and every shader is
 * compiled before the time travel begins. The tunnel therefore only has to
 * animate, and the museum appears out of its light without any loading pause.
 */
function MuseumStageRouter({ onQuitter }: { onQuitter?: () => void }) {
  const { stage, completeForwardTravel, completeReturnTravel } = useMuseum()
  const { phase } = useWarmup()

  useEffect(() => {
    warmup.start()
  }, [])

  const inMuseum = stage !== 'welcome' && stage !== 'time-travel-forward' && stage !== 'time-travel-return'
  // Mount (hidden) as soon as the assets exist; stays mounted through the tunnel
  const prepared = phase !== 'idle' && phase !== 'assets'
  const mountMuseum = inMuseum || (prepared && (stage === 'welcome' || stage === 'time-travel-forward'))

  return (
    <div className="min-h-screen w-full bg-[#02030a] text-slate-100">
      {mountMuseum && <MuseumExperience active={inMuseum} />}

      {stage === 'welcome' && <WelcomeScreen />}

      {stage === 'time-travel-forward' && (
        <TimeTravelTransition direction="forward" onComplete={completeForwardTravel} />
      )}

      {stage === 'time-travel-return' && (
        <TimeTravelTransition
          direction="return"
          onComplete={() => {
            completeReturnTravel()
            // [Intégration ndi-2026] Retour en 2026 terminé : on revient au Hall du site
            onQuitter?.()
          }}
        />
      )}
    </div>
  )
}

// [Intégration ndi-2026] onQuitter : appelé à la fin du voyage retour (fin de visite)
export default function App({ onQuitter }: { onQuitter?: () => void }) {
  return (
    <MuseumProvider>
      <MuseumStageRouter onQuitter={onQuitter} />
    </MuseumProvider>
  )
}
