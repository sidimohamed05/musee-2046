import { useEffect, useState, type ReactNode } from 'react'
import { BEFORE_AFTER } from '../../../contenu/donnees/exhibitions'
import { CERTITUDE_LABEL } from '../../../contenu/donnees/exhibitions/helpers'
import type { Certitude, Exhibition } from '../../../contenu/donnees/types'
import { ROOM_SPECS } from '../config/roomSpecs'
import { WING_IDENTITY } from '../config/wings'
import { stepBack } from '../journey/actions'
import { findSlot } from '../rooms/slots'
import { useFocus } from '../state/interaction'

type Tab = 'apercu' | 'fonctionnement' | 'impact' | 'limites' | 'perspectives' | 'sources'
const TABS: { id: Tab; label: string }[] = [
  { id: 'apercu', label: 'Aperçu' },
  { id: 'fonctionnement', label: 'Fonctionnement' },
  { id: 'impact', label: 'Impact' },
  { id: 'limites', label: 'Limites' },
  { id: 'perspectives', label: 'Perspectives' },
  { id: 'sources', label: 'Sources' },
]

const CERTITUDE_TONE: Record<Certitude, string> = {
  'fait-verifie': 'border-[#f1dcc0]/50 text-[#f1dcc0]',
  'technologie-existante': 'border-[#6fa8ff]/60 text-[#a9c8ff]',
  'recherche-en-cours': 'border-[#5fe1ff]/60 text-[#9fefff]',
  projection: 'border-[#b9a8ff]/60 text-[#d2c8ff]',
  'scenario-2046': 'border-[#8a6cff]/70 text-[#c6b8ff]',
}

function Kicker({ children, tone = 'cool' }: { children: ReactNode; tone?: 'cool' | 'warm' | 'violet' }) {
  const color = tone === 'warm' ? 'text-[#f1dcc0]' : tone === 'violet' ? 'text-[#c6b8ff]' : 'text-[#9fdcff]'
  return <p className={`font-museum-ui text-[0.6rem] tracking-[0.34em] uppercase ${color}`}>{children}</p>
}

function Label({ children }: { children: ReactNode }) {
  return <span className="mb-0.5 block font-museum-ui text-[0.58rem] tracking-[0.26em] text-[#8f9bad] uppercase">{children}</span>
}

/** One labelled paragraph, rendered only when the fiche has that section. */
function Section({ label, text }: { label: string; text?: string }) {
  if (!text) return null
  return (
    <p>
      <Label>{label}</Label>
      {text}
    </p>
  )
}

function StepBack() {
  return (
    <button type="button" onClick={stepBack} className="museum-link mt-6 font-museum-ui text-[0.66rem] tracking-[0.26em] uppercase">
      Revenir <span className="ml-2 text-[#6d7889]">Échap</span>
    </button>
  )
}

function ExhibitBody({ ex, tab }: { ex: Exhibition; tab: Tab }) {
  switch (tab) {
    case 'apercu':
      return (
        <div className="space-y-3">
          <p className="font-museum-serif text-[1.02rem] leading-snug text-[#eef3f9]">{ex.summary}</p>
          <Section label={ex.isProjection ? 'Base scientifique actuelle' : 'Contexte'} text={ex.contexte} />
          <Section label={ex.isProjection ? 'Le défi à relever' : 'Problème initial'} text={ex.problemAddressed} />
          {ex.chiffresCles && ex.chiffresCles.length > 0 && (
            <div>
              <Label>Chiffres clés</Label>
              <ul className="list-disc space-y-1 pl-5 text-[0.88rem]">
                {ex.chiffresCles.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )
    case 'fonctionnement':
      return (
        <div className="space-y-3">
          <Section label="Principe scientifique" text={ex.principe} />
          <Section label="Fonctionnement" text={ex.howItWorks} />
          <Section label="Technologies utilisées ou envisagées" text={ex.technologies} />
          <Section label="Acteurs" text={ex.acteurs} />
          {!ex.principe && !ex.howItWorks && !ex.technologies && !ex.acteurs && (
            <p className="text-[#8f9bad]">Non documenté dans les sources consultées.</p>
          )}
        </div>
      )
    case 'impact':
      return (
        <div className="space-y-3">
          <Section label="Applications" text={ex.applications} />
          <Section label={ex.isProjection ? 'Impact possible' : 'Impact'} text={ex.impact} />
          <Section label="Avantages" text={ex.avantages} />
          <Section label="Pourquoi c’est important" text={ex.importance} />
          {ex.avantApres && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="border-l border-[#f1dcc0]/50 pl-3">
                <Label>Avant</Label>
                <p className="text-[0.86rem]">{ex.avantApres.avant}</p>
              </div>
              <div className="border-l border-[#5fc8ff]/60 pl-3">
                <Label>Après</Label>
                <p className="text-[0.86rem]">{ex.avantApres.apres}</p>
              </div>
            </div>
          )}
        </div>
      )
    case 'limites':
      return (
        <div className="space-y-3">
          <Section label={ex.isProjection ? 'Obstacles et conditions' : 'Limites'} text={ex.limitations} />
          <Section label="Risques et enjeux éthiques" text={ex.risques} />
        </div>
      )
    case 'perspectives':
      return (
        <div className="space-y-3">
          <Section label="Évolution" text={ex.evolution} />
          <Section label="Perspectives jusqu’en 2046" text={ex.perspectives} />
          {ex.lectureDuMusee && (
            <p className="border-l border-[#8a6cff] pl-3 text-[0.86rem] text-[#d2c8ff]">
              <Label>Lecture du musée</Label>
              {ex.lectureDuMusee}
            </p>
          )}
          {ex.scene3D && (
            <p className="text-[0.8rem] text-[#8f9bad]">
              <Label>Mise en scène</Label>
              {ex.scene3D}
            </p>
          )}
          {!ex.evolution && !ex.perspectives && !ex.lectureDuMusee && (
            <p className="text-[#8f9bad]">
              {ex.isProjection
                ? 'Cette fiche est elle-même une perspective : voir l’onglet Limites pour les conditions de sa réalisation.'
                : 'Non documenté dans les sources consultées.'}
            </p>
          )}
        </div>
      )
    case 'sources': {
      const refs = ex.references ?? []
      return (
        <div className="space-y-2">
          {ex.isProjection && (
            <p className="text-[0.82rem] text-[#c6b8ff]">
              Cette fiche décrit un avenir possible. Les références éventuelles décrivent les recherches actuelles dont elle s’inspire ;
              elles ne confirment pas le scénario.
            </p>
          )}
          {refs.length === 0 && <p className="text-[#8f9bad]">Pas de référence externe : cette vision est un scénario du musée.</p>}
          <ul className="space-y-1.5 text-[0.84rem]">
            {refs.map((r) => (
              <li key={r.label}>
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className="underline decoration-[#5fc8ff] underline-offset-4">
                    {r.label}
                  </a>
                ) : (
                  r.label
                )}
              </li>
            ))}
          </ul>
        </div>
      )
    }
  }
}

function ExhibitPanel({ slotId }: { slotId: string }) {
  const [tab, setTab] = useState<Tab>('apercu')
  useEffect(() => setTab('apercu'), [slotId])
  const slot = findSlot(slotId)
  if (!slot) return null
  const ex = slot.exhibition
  const future = ex.isProjection
  const id = WING_IDENTITY[slot.roomId]

  return (
    <aside
      className={`museum-placard pointer-events-auto absolute top-1/2 right-4 max-h-[calc(100vh_-_7rem)] w-[min(28rem,calc(100vw_-_2rem))] -translate-y-1/2 overflow-y-auto sm:right-10 ${
        future ? 'museum-placard--future' : ''
      }`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4">
        <Kicker tone={future ? 'violet' : 'warm'}>
          {future ? (ex.period === '2026-2036' ? 'Horizon 2036' : 'Horizon 2046') : 'Histoire vérifiée'}
        </Kicker>
        <p className="font-museum-ui text-[0.58rem] tracking-[0.28em] text-[#8f9bad] uppercase">
          Aile {id.numeral}
          {ex.code ? ` · ${ex.code}` : ''}
        </p>
      </div>
      {ex.nuitInfo && (
        <p className="mt-3 inline-flex items-center gap-2 border border-[#5fe1ff]/50 bg-[#5fe1ff]/10 px-2 py-1 font-museum-ui text-[0.58rem] tracking-[0.22em] text-[#bff3ff] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#5fe1ff]" aria-hidden="true" />
          Innovation · Nuit de l’Info {ex.nuitInfo}
        </p>
      )}
      <h2 className="mt-3 font-museum-serif text-[1.55rem] leading-tight text-[#f4f8fc]">{ex.title}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-museum-ui text-[0.66rem] tracking-[0.18em] uppercase">
        <span className="text-[#cfd8e3]">{ex.yearLabel}</span>
        <span className={`border px-2 py-0.5 tracking-[0.14em] ${CERTITUDE_TONE[ex.certitude]}`}>{CERTITUDE_LABEL[ex.certitude]}</span>
      </div>
      {future && (
        <p className="mt-3 text-[0.8rem] leading-snug text-[#c6b8ff]">
          Avenir possible, pas un fait établi. Imaginé à partir des recherches actuelles pour les visiteurs de 2046.
        </p>
      )}

      <nav className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-b border-white/10 pb-2" aria-label="Rubriques de la fiche">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={`font-museum-ui text-[0.6rem] tracking-[0.2em] uppercase transition-colors ${
              tab === t.id ? 'text-white' : 'text-[#7f8a9a] hover:text-[#cfd8e3]'
            }`}
          >
            {t.label}
            <span className={`mt-1 block h-px ${tab === t.id ? (future ? 'bg-[#8a6cff]' : 'bg-[#5fc8ff]') : 'bg-transparent'}`} />
          </button>
        ))}
      </nav>
      <div className="mt-4 text-[0.9rem] leading-relaxed text-[#cdd6e1]">
        <ExhibitBody ex={ex} tab={tab} />
      </div>
      <StepBack />
    </aside>
  )
}

/**
 * Panneau de lecture de ce que le visiteur regarde : une fiche (en
 * divulgation progressive), l'installation centrale d'une aile, ou son
 * triptyque Avant / Après. Histoire et projections sont toujours distinguées.
 */
export function ExhibitPlacard() {
  const focus = useFocus()
  if (!focus) return null

  if (focus.kind === 'exhibit') return <ExhibitPanel slotId={focus.slotId} />

  if (focus.kind === 'centre') {
    const spec = ROOM_SPECS[focus.roomId]
    const id = WING_IDENTITY[focus.roomId]
    return (
      <aside className="museum-placard pointer-events-auto absolute top-1/2 right-4 w-[min(24rem,calc(100vw_-_2rem))] -translate-y-1/2 sm:right-10">
        <Kicker>Aile {id.numeral} · Installation centrale</Kicker>
        <h2 className="mt-3 font-museum-serif text-3xl leading-tight text-[#f4f8fc]">{spec.installation.title}</h2>
        <p className="mt-4 text-[0.92rem] leading-relaxed text-[#c9d3df]">{spec.installation.text}</p>
        <p className="mt-3 text-[0.78rem] text-[#8f9bad]">Interprétation artistique, pas un modèle scientifique.</p>
        <StepBack />
      </aside>
    )
  }

  if (focus.kind === 'compare') {
    const ba = BEFORE_AFTER[focus.roomId]
    const id = WING_IDENTITY[focus.roomId]
    const cols = [
      { year: ba.before.year, tag: 'Avant', text: ba.before.text, tone: 'warm' as const },
      { year: ba.after.year, tag: 'Après', text: ba.after.text, tone: 'warm' as const },
      { year: '2046', tag: 'Scénario', text: ba.vision.text, tone: 'violet' as const },
    ]
    return (
      <aside className="museum-placard pointer-events-auto absolute inset-x-4 bottom-24 mx-auto max-w-3xl sm:bottom-28">
        <Kicker>Aile {id.numeral} · Avant / Après</Kicker>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {cols.map((c) => (
            <div key={c.tag} className={`border-l pl-4 ${c.tone === 'violet' ? 'border-[#8a6cff]' : 'border-[#f1dcc0]/50'}`}>
              <p className="font-museum-wide text-2xl text-[#f4f8fc]">{c.year}</p>
              <Kicker tone={c.tone}>{c.tag}</Kicker>
              <p className="mt-2 text-[0.88rem] leading-relaxed text-[#cdd6e1]">{c.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[0.76rem] text-[#8f9bad]">
          Source pour 2006 et 2026 : {ba.source.label}. La colonne 2046 est un avenir possible, pas un fait.
        </p>
        <StepBack />
      </aside>
    )
  }
  return null
}
