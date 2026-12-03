import { THEMATIC_ROOMS } from '../../../contenu/donnees/rooms'
import { WING_ORDER, isWingOpen } from '../config/layout'
import { WING_IDENTITY } from '../config/wings'
import { ROOM_SPECS } from '../config/roomSpecs'
import { findSlot } from '../rooms/slots'
import { interaction, useFocus, usePrompt, type Target } from '../state/interaction'
import { useJourney } from '../state/journey'

const roomById = Object.fromEntries(THEMATIC_ROOMS.map((r) => [r.id, r]))

function describe(target: Target): { title: string; action: string } | null {
  switch (target.kind) {
    case 'portal': {
      const roomId = WING_ORDER[target.index]
      const id = WING_IDENTITY[roomId]
      return isWingOpen(roomId)
        ? { title: `Aile ${id.numeral} · ${roomById[roomId].title}`, action: 'Entrer' }
        : { title: `Aile ${id.numeral} · ${roomById[roomId].title}`, action: 'En préparation' }
    }
    case 'exhibit': {
      const slot = findSlot(target.slotId)
      if (!slot) return null
      const ex = slot.exhibition
      const tag = ex.nuitInfo ? `Nuit de l’Info ${ex.nuitInfo}` : ex.isProjection ? (ex.period === '2026-2036' ? 'Projection 2036' : 'Scénario 2046') : ex.yearLabel
      return { title: `${tag} · ${ex.title}`, action: 'Découvrir' }
    }
    case 'centre':
      return { title: `${ROOM_SPECS[target.roomId].installation.title} · installation`, action: 'Observer' }
    case 'compare':
      return { title: 'Avant / Après · 2006 · 2026 · 2046', action: 'Comparer' }
    case 'lumen':
      return { title: 'Lumen', action: 'Demander un guide' }
    case 'choice':
      return { title: target.mode === 'guided' ? 'Visite guidée' : 'Exploration libre', action: 'Choisir' }
  }
}

/** A single quiet line telling the visitor what they can do here, and how. */
export function InteractionPrompt({ isTouch }: { isTouch: boolean }) {
  const prompt = usePrompt()
  const focus = useFocus()
  const { phase } = useJourney()
  const info = prompt && !focus && phase !== 'guided' ? describe(prompt) : null

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 flex justify-center transition-opacity duration-500 ${
        isTouch ? 'top-[42%]' : 'top-[58%]'
      } ${info ? 'opacity-100' : 'opacity-0'}`}
    >
      {info && prompt && (
        <button
          type="button"
          onClick={() => interaction.activate(prompt)}
          className="pointer-events-auto flex items-center gap-4 font-museum-ui text-[0.68rem] tracking-[0.26em] text-[#e6eef7] uppercase"
        >
          <span className="h-px w-8 bg-[#5fc8ff]" aria-hidden="true" />
          <span>{info.title}</span>
          <span className="text-[#9fdcff]">
            {info.action}
            {!isTouch && <span className="ml-2 rounded-sm border border-[#9fdcff]/50 px-1.5 py-0.5 text-[0.6rem] tracking-normal">Entrée</span>}
          </span>
          <span className="h-px w-8 bg-[#5fc8ff]" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
