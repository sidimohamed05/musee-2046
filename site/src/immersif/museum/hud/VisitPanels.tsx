import { useEffect, useMemo, useRef, useState } from 'react'
import { useMuseum } from '../../context/useMuseum'
import { THEMATIC_ROOMS } from '../../../contenu/donnees/rooms'
import type { RoomId } from '../../../contenu/donnees/types'
import { WING_ORDER } from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { WING_IDENTITY } from '../config/wings'
import { transitTo, type TransitDestination } from '../journey/actions'
import { ALL_SLOTS } from '../rooms/slots'
import { journey } from '../state/journey'
import { farewellLines, voixDuBilan } from '../lumen/script'

const roomById = Object.fromEntries(THEMATIC_ROOMS.map((r) => [r.id, r]))

export type PanelId = 'transit' | 'passport' | 'summary' | null

/* ------------------------------ progress -------------------------------- */

export interface WingProgress {
  roomId: RoomId
  visited: boolean
  history: number
  future: number
  total: number
  /** Souvenir badge: at least one recorded milestone and one future vision explored. */
  badge: boolean
}

export function useVisitProgress() {
  const { passport } = useMuseum()
  return useMemo(() => {
    const viewed = new Set(passport.viewedExhibits)
    const wings: WingProgress[] = WING_ORDER.map((roomId) => {
      const slots = ALL_SLOTS.filter((s) => s.roomId === roomId)
      const seen = slots.filter((s) => viewed.has(s.id))
      const history = seen.filter((s) => !s.exhibition.isProjection).length
      const future = seen.length - history
      return {
        roomId,
        visited: passport.visitedRooms.includes(roomId),
        history,
        future,
        total: slots.length,
        badge: history > 0 && future > 0,
      }
    })
    const badges = wings.filter((w) => w.badge).length
    return {
      wings,
      badges,
      viewed: wings.reduce((n, w) => n + w.history + w.future, 0),
      history: wings.reduce((n, w) => n + w.history, 0),
      future: wings.reduce((n, w) => n + w.future, 0),
      total: ALL_SLOTS.length,
      visited: wings.filter((w) => w.visited).length,
      timeTraveller: badges === WING_ORDER.length,
      message: passport.messageToFuture,
    }
  }, [passport])
}

/* -------------------------------- badge --------------------------------- */

function Badge({ roomId, earned, size = 64 }: { roomId: RoomId; earned: boolean; size?: number }) {
  const id = WING_IDENTITY[roomId]
  const c = earned ? id.light : '#3a4452'
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2
    return `${32 + Math.cos(a) * 27},${32 + Math.sin(a) * 27}`
  }).join(' ')
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <polygon points={hex} fill={earned ? `${id.light}18` : 'none'} stroke={c} strokeWidth="1" />
      <polygon points={hex} fill="none" stroke={c} strokeWidth="0.5" transform="translate(32 32) scale(0.8) translate(-32 -32)" />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fontFamily="Syncopate, sans-serif"
        fontSize="13"
        fontWeight="700"
        fill={earned ? '#f4f8fc' : '#566273'}
      >
        {id.numeral}
      </text>
    </svg>
  )
}

/* ------------------------------- shell ---------------------------------- */

function Panel({
  title,
  kicker,
  onClose,
  children,
  wide,
}: {
  title: string
  kicker: string
  onClose: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#04060a]/55 p-4 backdrop-blur-[3px]">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-label={title}
        className={`museum-panel relative max-h-[calc(100vh_-_2rem)] w-full overflow-y-auto outline-none ${wide ? 'max-w-3xl' : 'max-w-xl'}`}
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="font-museum-ui text-[0.6rem] tracking-[0.4em] text-[#9fdcff] uppercase">{kicker}</p>
            <h2 className="mt-2 font-museum-serif text-3xl text-[#f4f8fc]">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="museum-link mt-1 font-museum-ui text-[0.62rem] tracking-[0.26em] uppercase">
            Fermer <span className="ml-1 text-[#6d7889]">Échap</span>
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

/* ------------------------------- transit -------------------------------- */

export function TransitPanel({ onClose, reducedMotion, onVeil }: { onClose: () => void; reducedMotion: boolean; onVeil: (on: boolean) => void }) {
  const progress = useVisitProgress()
  const go = (dest: TransitDestination) => {
    onClose()
    transitTo(dest, reducedMotion, onVeil)
  }
  return (
    <Panel title="Navette" kicker="Se déplacer dans le musée" onClose={onClose} wide>
      <div className="grid gap-px bg-white/10 sm:grid-cols-2">
        {WING_ORDER.map((roomId) => {
          const id = WING_IDENTITY[roomId]
          const w = progress.wings.find((x) => x.roomId === roomId)!
          return (
            <button
              key={roomId}
              type="button"
              onClick={() => go(roomId)}
              className="group flex items-center gap-4 bg-[#070a10] px-4 py-4 text-left transition-colors hover:bg-[#0d1320] focus-visible:bg-[#0d1320]"
            >
              <span className="h-10 w-px" style={{ background: id.light }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block font-museum-ui text-[0.56rem] tracking-[0.3em] text-[#8f9bad] uppercase">
                  Aile {id.numeral} · {ROOM_SPECS[roomId].hallName}
                </span>
                <span className="mt-1 block font-museum-serif text-[1.05rem] leading-tight text-[#eef3f9]">{roomById[roomId].title}</span>
                <span className="mt-1 block font-museum-ui text-[0.56rem] tracking-[0.2em] text-[#6d7889] uppercase">
                  {w.history + w.future} / {w.total} fiches découvertes
                </span>
              </span>
              <span className="font-museum-ui text-[0.6rem] tracking-[0.26em] text-[#9fdcff] uppercase opacity-60 group-hover:opacity-100">Y aller</span>
            </button>
          )
        })}
      </div>
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
        <button type="button" onClick={() => go('rotunda')} className="museum-link font-museum-ui text-[0.66rem] tracking-[0.26em] uppercase">
          La Grande Rotonde
        </button>
        <button type="button" onClick={() => go('lumen')} className="museum-link font-museum-ui text-[0.66rem] tracking-[0.26em] uppercase">
          Retrouver Lumen
        </button>
      </div>
    </Panel>
  )
}

/* ------------------------------- passport ------------------------------- */

export function PassportPanel({ onClose, onEndVisit }: { onClose: () => void; onEndVisit: () => void }) {
  const progress = useVisitProgress()
  const { setMessageToFuture } = useMuseum()
  const [draft, setDraft] = useState(progress.message)
  const [saved, setSaved] = useState(false)
  return (
    <Panel title="Passeport numérique" kicker="Votre visite · Année 2046" onClose={onClose} wide>
      <p className="text-[0.88rem] leading-relaxed text-[#b9c4d1]">
        Obtenez un sceau dans chaque aile en découvrant au moins une fiche d’histoire et une vision d’avenir.
      </p>
      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {progress.wings.map((w) => (
          <li key={w.roomId} className="flex items-center gap-3">
            <Badge roomId={w.roomId} earned={w.badge} size={52} />
            <div className="min-w-0">
              <p className="font-museum-ui text-[0.56rem] tracking-[0.24em] text-[#8f9bad] uppercase">
                {roomById[w.roomId].badgeLabel}
              </p>
              <p className="mt-0.5 text-[0.78rem] leading-snug text-[#cdd6e1]">
                {w.history} histoire · {w.future} avenir
              </p>
              <p className="font-museum-ui text-[0.52rem] tracking-[0.2em] text-[#6d7889] uppercase">
                {w.badge ? 'Sceau obtenu' : w.visited ? 'Visitée' : 'Pas encore visitée'}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 font-museum-ui text-[0.6rem] tracking-[0.26em] text-[#9fdcff] uppercase">
        {progress.viewed} fiches sur {progress.total} découvertes · {progress.badges} sceaux sur 6
        {progress.timeTraveller && ' · Voyageur du temps'}
      </p>

      <div className="mt-8 border-t border-white/10 pt-6">
        <label htmlFor="message-to-future" className="font-museum-ui text-[0.6rem] tracking-[0.34em] text-[#c6b8ff] uppercase">
          Message au futur
        </label>
        <p className="mt-2 text-[0.84rem] text-[#9aa6b5]">Laissez un message à la personne que vous serez en 2046. Il restera sur cet appareil.</p>
        <textarea
          id="message-to-future"
          value={draft}
          maxLength={400}
          rows={3}
          onChange={(e) => {
            setDraft(e.target.value)
            setSaved(false)
          }}
          className="mt-3 w-full resize-none border border-white/15 bg-[#05070b]/70 px-3 py-2 text-[0.92rem] text-[#eef3f9] outline-none focus:border-[#8a6cff]"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="font-museum-ui text-[0.56rem] tracking-[0.2em] text-[#6d7889] uppercase">{draft.length} / 400 · enregistré sur cet appareil</span>
          <button
            type="button"
            onClick={() => {
              setMessageToFuture(draft.trim())
              setSaved(true)
            }}
            className="museum-link font-museum-ui text-[0.62rem] tracking-[0.26em] uppercase"
          >
            {saved ? 'Message scellé' : 'Sceller le message'}
          </button>
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <button type="button" onClick={onEndVisit} className="museum-link font-museum-ui text-[0.66rem] tracking-[0.28em] uppercase">
          Terminer la visite
        </button>
      </div>
    </Panel>
  )
}

/* ---------------------------- final summary ----------------------------- */

export function FinalSummary({ onClose, onReturn }: { onClose: () => void; onReturn: () => void }) {
  const p = useVisitProgress()
  const { passport } = useMuseum()
  const lines = useMemo(() => {
    const viewedIds = new Set(passport.viewedExhibits)
    const ni = (year: 2018 | 2020) => ALL_SLOTS.some((sl) => sl.exhibition.nuitInfo === year && viewedIds.has(sl.id))
    return farewellLines({ visited: p.visited, viewed: p.viewed, ni2018: ni(2018), ni2020: ni(2020) })
  }, [p, passport.viewedExhibits])
  const line = lines.join(' ')
  useEffect(() => {
    // À l'oral, le bilan chiffré est remplacé par une phrase générique (voir voixDuBilan)
    journey.say(line, 'lumen', { reponse: true, voix: voixDuBilan(p.viewed) })
  }, [line, p.viewed])
  return (
    <Panel title="Votre voyage en 2046" kicker="Lumen · Bilan de la visite" onClose={onClose} wide>
      {lines.map((l) => (
        <p key={l} className="mt-3 font-museum-serif text-[1.1rem] leading-relaxed text-[#e6edf5] first:mt-0">
          {l}
        </p>
      ))}
      <div className="mt-6 grid grid-cols-3 gap-px bg-white/10 text-center">
        {[
          { n: p.history, l: 'Fiches d’histoire' },
          { n: p.future, l: 'Visions d’avenir' },
          { n: p.badges, l: 'Sceaux obtenus' },
        ].map((x) => (
          <div key={x.l} className="bg-[#070a10] px-2 py-4">
            <p className="font-museum-wide text-2xl text-[#f4f8fc]">{x.n}</p>
            <p className="mt-1 font-museum-ui text-[0.52rem] tracking-[0.22em] text-[#8f9bad] uppercase">{x.l}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {p.wings.map((w) => (
          <Badge key={w.roomId} roomId={w.roomId} earned={w.badge} size={44} />
        ))}
      </div>
      {p.message && (
        <blockquote className="mt-6 border-l border-[#8a6cff] pl-4 text-[0.92rem] text-[#d8d0ff] italic">“{p.message}”</blockquote>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <button type="button" onClick={onClose} className="museum-link font-museum-ui text-[0.62rem] tracking-[0.26em] uppercase">
          Continuer la visite
        </button>
        <button
          type="button"
          onClick={onReturn}
          className="border border-[#9fdcff]/60 px-5 py-3 font-museum-ui text-[0.66rem] tracking-[0.3em] text-[#eef6ff] uppercase transition-colors hover:bg-[#9fdcff]/10"
        >
          Retour en 2026
        </button>
      </div>
    </Panel>
  )
}
