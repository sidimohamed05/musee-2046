import { useEffect, useState } from 'react'
import { trouverAile } from '../../../contenu/ailes'
import { reglagesLumen, useReglagesLumen } from '../../../mascotte/reglagesPartages'
import { phraseClippy } from '../../../mascotte/textes'
import { CerveauLumen3D } from '../journey/CerveauLumen3D'
import { transitTo } from '../journey/actions'
import type { Zone } from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { WING_IDENTITY } from '../config/wings'
import { useHasMoved, useZone } from '../state/navigation'
import { useFocus } from '../state/interaction'
import { journey, useJourney } from '../state/journey'
import { LumenCaption } from './LumenCaption'
import { PlaqueClimat } from './PlaqueClimat'
import { ReglagesLumen3D } from './ReglagesLumen3D'
import { ExhibitPlacard } from './ExhibitPlacard'
import { InteractionPrompt } from './InteractionPrompt'
import { TouchJoystick } from './TouchJoystick'
import { FinalSummary, PassportPanel, TransitPanel, useVisitProgress, type PanelId } from './VisitPanels'

interface MuseumHUDProps {
  arrived: boolean
  reducedMotion: boolean
  isTouch: boolean
  onToggleMotion: () => void
  onReturn: () => void
}

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <path d="M2 5h2.5L8 2.2v9.6L4.5 9H2z" fill="none" stroke="currentColor" strokeWidth="1" />
      {on ? (
        <path d="M10 4.5c1 1.4 1 3.6 0 5M11.6 3c1.8 2.3 1.8 5.7 0 8" fill="none" stroke="currentColor" strokeWidth="1" />
      ) : (
        <path d="M10 5l3 4M13 5l-3 4" fill="none" stroke="currentColor" strokeWidth="1" />
      )}
    </svg>
  )
}

function VoiceIcon({ on }: { on: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <rect x="5" y="1.5" width="4" height="7" rx="2" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M3 6.5a4 4 0 0 0 8 0M7 10.5v2" fill="none" stroke="currentColor" strokeWidth="1" />
      {!on && <line x1="2" y1="12" x2="12" y2="2" stroke="currentColor" strokeWidth="1" />}
    </svg>
  )
}

function describeZone(zone: Zone): { title: string; detail: string } {
  switch (zone.kind) {
    case 'gate':
      return { title: 'La Porte chronologique', detail: 'Galerie d’arrivée · Année 2046' }
    case 'gallery':
      return { title: 'Galerie d’arrivée', detail: 'Vers la Grande Rotonde' }
    case 'helix':
      return {
        title: 'L’Hélice du progrès',
        detail: 'Une plaque par année · plaques pleines : 2006–2026 vérifiées · verre : 2027–2046 imaginées',
      }
    case 'wing': {
      const w = WING_IDENTITY[zone.roomId]
      return { title: `Aile ${w.numeral}`, detail: w.inscription }
    }
    case 'room': {
      const w = WING_IDENTITY[zone.roomId]
      if (zone.area === 'nave') return { title: w.inscription, detail: `Aile ${w.numeral} · L’approche` }
      if (zone.area === 'bay' && zone.period) {
        const years = zone.period.replace('-', ' – ')
        const projection = zone.period >= '2026-2036'
        return {
          title: years,
          detail: `Aile ${w.numeral} · ${projection ? (zone.period === '2026-2036' ? 'Projection scientifique : des possibles, pas des faits' : 'Scénario imaginé pour 2046') : 'Histoire vérifiée, sources citées'}`,
        }
      }
      return { title: ROOM_SPECS[zone.roomId].hallName, detail: `Aile ${w.numeral} · ${w.inscription}` }
    }
    default:
      return { title: 'La Grande Rotonde', detail: 'Six ailes · Quarante ans d’aventure humaine' }
  }
}

function MotionIcon({ reduced }: { reduced: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1" />
      {reduced ? (
        <line x1="4.5" y1="7" x2="9.5" y2="7" stroke="currentColor" strokeWidth="1" />
      ) : (
        <path d="M3.8 7c1-2 2.2-2 3.2 0s2.2 2 3.2 0" fill="none" stroke="currentColor" strokeWidth="1" />
      )}
    </svg>
  )
}

/**
 * Minimal museum interface. It behaves like wayfinding signage rather than an
 * app: a wordmark, a location caption, a quiet control hint, and two
 * discreet controls. Everything else is the building.
 */
export function MuseumHUD({ arrived, reducedMotion, isTouch, onToggleMotion, onReturn }: MuseumHUDProps) {
  const zone = useZone()
  const hasMoved = useHasMoved()
  const { phase, sound } = useJourney()
  // La voix de Lumen est un réglage partagé avec tout le site
  const { voix } = useReglagesLumen()
  const focus = useFocus()
  const showHint = arrived && !hasMoved && !focus && (phase === 'free' || phase === 'choice')
  const { title, detail } = describeZone(zone)
  const [panel, setPanel] = useState<PanelId>(null)
  const [veil, setVeil] = useState(false)
  const progress = useVisitProgress()

  // T opens the transit map, P the passport
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (!arrived || phase === 'intro' || phase === 'arriving') return
      if (e.key === 't' || e.key === 'T') setPanel((p) => (p === 'transit' ? null : 'transit'))
      if (e.key === 'p' || e.key === 'P') setPanel((p) => (p === 'passport' ? null : 'passport'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [arrived, phase])
  const canUsePanels = arrived && phase !== 'intro' && phase !== 'arriving'

  // Bouton sous la bulle de Lumen : la navette vers une aile (« /salles/espace »),
  // ou le bilan de la visite (« #bilan »)
  function suivreAction(vers: string) {
    if (vers === '#bilan') {
      setPanel('summary')
      return
    }
    const aile = trouverAile(vers.replace('/salles/', ''))
    if (!aile) return
    journey.say(null)
    transitTo(aile.id, reducedMotion, setVeil)
  }

  // Mode Clippy : petite démonstration immédiate (sauf en silence)
  function changerModeClippy(actif: boolean) {
    reglagesLumen.modifier({ modeClippy: actif })
    if (actif && !reglagesLumen.lire().silence) {
      const { texte, voix } = phraseClippy(0)
      journey.say(texte, 'lumen', { gravite: 'conseil', id: 'clippy-0', reponse: true, voix })
    }
  }

  // Arrival title card: appears with the dolly, then yields the room
  const [titleVisible, setTitleVisible] = useState(false)
  useEffect(() => {
    const show = window.setTimeout(() => setTitleVisible(true), reducedMotion ? 0 : 900)
    const hide = window.setTimeout(() => setTitleVisible(false), reducedMotion ? 3500 : 6200)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [reducedMotion])

  const hint = isTouch
    ? 'Glissez pour regarder · Joystick pour marcher · Touchez le sol pour vous y rendre'
    : 'Glissez pour regarder · Z Q S D ou flèches pour marcher · Cliquez le sol pour vous y rendre · Entrée pour interagir'

  return (
    <div className="museum-hud pointer-events-none absolute inset-0 z-20 text-[#e8eef6]">
      {/* Wordmark */}
      <div className="absolute top-6 left-6 sm:top-8 sm:left-9">
        <p className="font-museum-serif text-[1.15rem] leading-none tracking-[0.01em] text-[#f2f6fb] sm:text-[1.6rem]">
          Musée du Futur
        </p>
        <p className="mt-2 font-museum-ui text-[0.56rem] tracking-[0.34em] text-[#8f9bad] uppercase sm:text-[0.62rem] sm:tracking-[0.42em]">
          MMXLVI · Année 2046
        </p>
      </div>

      {/* Discreet controls */}
      <nav
        aria-label="Commandes du musée"
        className="pointer-events-auto absolute top-6 right-6 flex items-center gap-4 sm:top-8 sm:right-9 sm:gap-6"
      >
        <ReglagesLumen3D onClippy={changerModeClippy} />
        <button
          type="button"
          onClick={() => journey.set({ sound: !sound })}
          aria-pressed={sound}
          className="museum-link flex items-center gap-2 font-museum-ui text-[0.66rem] tracking-[0.28em] uppercase"
        >
          <SoundIcon on={sound} />
          <span className="hidden lg:inline">{sound ? 'Son activé' : 'Son coupé'}</span>
        </button>
        <button
          type="button"
          onClick={() => reglagesLumen.modifier({ voix: !voix })}
          aria-pressed={voix}
          title="Voix de Lumen (sous-titres toujours affichés)"
          className="museum-link flex items-center gap-2 font-museum-ui text-[0.66rem] tracking-[0.28em] uppercase"
        >
          <VoiceIcon on={voix} />
          <span className="hidden lg:inline">{voix ? 'Voix activée' : 'Voix coupée'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleMotion}
          aria-pressed={reducedMotion}
          className="museum-link flex items-center gap-2 font-museum-ui text-[0.66rem] tracking-[0.28em] uppercase"
        >
          <MotionIcon reduced={reducedMotion} />
          <span className="hidden lg:inline">{reducedMotion ? 'Animations réduites' : 'Animations complètes'}</span>
        </button>
        <button
          type="button"
          onClick={() => setPanel('summary')}
          className="museum-link font-museum-ui text-[0.66rem] tracking-[0.28em] uppercase"
          aria-label="Terminer la visite et revenir en 2026"
        >
          <span className="hidden sm:inline">Terminer la visite</span>
          <span className="sm:hidden">Fin</span>
        </button>
      </nav>

      {/* Arrival title */}
      <div
        aria-hidden={!titleVisible}
        className={`absolute inset-x-0 top-[30%] text-center transition-all duration-[1600ms] ease-out ${
          titleVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        <p className="font-museum-ui text-[0.68rem] tracking-[0.55em] text-[#9fdcff] uppercase">
          Arrivée confirmée
        </p>
        <p className="mt-4 px-6 font-museum-serif text-[2.6rem] leading-tight font-medium text-[#f4f8fc] sm:text-7xl">
          Nous sommes en 2046.
        </p>
      </div>

      {/* Wayfinding caption */}
      <div
        className={`absolute bottom-7 transition-opacity duration-700 sm:bottom-9 ${focus ? '!opacity-0' : ''} ${
          isTouch ? 'right-6 text-right' : 'left-6 sm:left-9'
        } ${arrived ? 'opacity-100' : 'opacity-0'}`}
        aria-live="polite"
      >
        <div className={`flex items-stretch gap-4 ${isTouch ? 'flex-row-reverse' : ''}`}>
          <span className="w-px bg-[#5fc8ff]" aria-hidden="true" />
          <div>
            <p className="font-museum-serif text-xl leading-tight text-[#eef3f9] sm:text-2xl">{title}</p>
            <p className="mt-1 max-w-[13rem] font-museum-ui text-[0.68rem] leading-relaxed tracking-[0.12em] text-[#8f9bad] uppercase sm:max-w-md">
              {detail}
            </p>
          </div>
        </div>
      </div>

      {/* Control hint: fades once the visitor has found their feet */}
      <p
        className={`absolute inset-x-0 top-24 px-8 text-center font-museum-ui text-[0.6rem] leading-relaxed tracking-[0.24em] text-[#aeb9c7] uppercase transition-opacity duration-1000 sm:top-28 sm:text-[0.66rem] sm:tracking-[0.3em] ${
          showHint ? 'opacity-90' : 'opacity-0'
        }`}
      >
        {hint}
      </p>

      {/* Transit and passport: the visitor's two companions, bottom right */}
      {canUsePanels && (
        <div
          className={`pointer-events-auto absolute flex gap-5 transition-opacity duration-500 sm:gap-7 ${
            isTouch ? 'top-20 right-6' : 'right-6 bottom-8 sm:right-9 sm:bottom-10'
          } ${focus ? 'opacity-0' : 'opacity-100'}`}
        >
          <button
            type="button"
            onClick={() => setPanel('transit')}
            className="museum-link font-museum-ui text-[0.64rem] tracking-[0.28em] uppercase"
          >
            Navette{!isTouch && <span className="ml-2 text-[#6d7889]">T</span>}
          </button>
          <button
            type="button"
            onClick={() => setPanel('passport')}
            className="museum-link font-museum-ui text-[0.64rem] tracking-[0.28em] uppercase"
          >
            Passeport <span className="ml-1 text-[#9fdcff]">{progress.badges}/6</span>
            {!isTouch && <span className="ml-2 text-[#6d7889]">P</span>}
          </button>
        </div>
      )}

      {/* Plaque « Climat de l'aile » (Sentinelle), seulement dans une aile */}
      {canUsePanels && zone.kind === 'room' && !focus && (
        <div className="absolute top-24 left-6 sm:top-36 sm:left-9">
          <PlaqueClimat roomId={zone.roomId} />
        </div>
      )}

      <InteractionPrompt isTouch={isTouch} />
      <LumenCaption isTouch={isTouch} onAction={suivreAction} />
      {/* Le cerveau de Lumen (n'affiche rien) */}
      {arrived && <CerveauLumen3D />}
      <ExhibitPlacard />

      {isTouch && arrived && !panel && <TouchJoystick />}

      {panel === 'transit' && <TransitPanel onClose={() => setPanel(null)} reducedMotion={reducedMotion} onVeil={setVeil} />}
      {panel === 'passport' && <PassportPanel onClose={() => setPanel(null)} onEndVisit={() => setPanel('summary')} />}
      {panel === 'summary' && <FinalSummary onClose={() => setPanel(null)} onReturn={onReturn} />}

      {/* Transit veil: a brief wash of light while the visitor is carried */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 z-40 bg-[#dff2ff] transition-opacity ${veil ? 'opacity-100 duration-300' : 'pointer-events-none opacity-0 duration-700'}`}
      />
    </div>
  )
}
