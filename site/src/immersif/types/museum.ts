/**
 * Core domain types for Museum of the Future 2046.
 * Keeping all journey stages, thematic rooms, exhibitions, and passport data
 * strongly typed makes it easy to expand each room and feature cleanly.
 */

export type ExperienceStage =
  | 'welcome'
  | 'time-travel-forward'
  | 'aria-intro'
  | 'lobby'
  | 'room'
  | 'before-after'
  | 'passport'
  | 'time-travel-return'

export type NavigationMode = 'guided' | 'free'

export type RoomId =
  | 'medicine'
  | 'technology'
  | 'environment'
  | 'space'
  | 'society'
  | 'energy'

export type TimePeriod =
  | '2006-2016'
  | '2016-2026'
  | '2026-2036'
  | '2036-2046'

export interface ExhibitionSource {
  label: string
  url: string
}

/**
 * Legacy development kinds (kept for compatibility). New content uses
 * `certitude`, the five levels shown to visitors.
 */
export type ExhibitStatus =
  | 'approved'
  | 'research'
  | 'experimental'
  | 'commercial'
  | 'policy'
  | 'assessment'
  | 'mission'
  | 'observation'
  | 'public-health'
  | 'societal'
  | 'speculative-scenario'
  | 'possible-technology'

/**
 * The five levels of certainty, always visible to the visitor.
 * 2006–2026 uses the first three; 2026–2036 « projection »; 2036–2046
 * « scenario-2046 ». No future product is ever presented as available.
 */
export type Certitude =
  | 'fait-verifie'
  | 'technologie-existante'
  | 'recherche-en-cours'
  | 'projection'
  | 'scenario-2046'

export interface ExhibitionReference {
  label: string
  url?: string
}

export interface Exhibition {
  id: string
  roomId: RoomId
  period: TimePeriod
  /** Editorial code, e.g. « T-07 ». */
  code?: string
  yearLabel: string
  title: string
  /** True for 2026–2046 scenarios; false for verified 2006–2026 history. */
  isProjection: boolean
  certitude: Certitude
  format: 'detaillee' | 'compacte' | 'prospective'
  /** One-sentence hook shown on the plinth and at the top of the placard. */
  summary: string
  problemAddressed: string
  impact: string
  howItWorks?: string
  importance?: string
  limitations?: string
  contexte?: string
  principe?: string
  technologies?: string
  acteurs?: string
  applications?: string
  avantages?: string
  risques?: string
  evolution?: string
  perspectives?: string
  chiffresCles?: string[]
  avantApres?: { avant: string; apres: string }
  /** Suggested 3D staging (shown as a curatorial note). */
  scene3D?: string
  /** ARIA's short spoken introduction for this exhibit. */
  aria?: string
  /** Interpretations made by the museum, always flagged as such. */
  lectureDuMusee?: string
  /** Innovation challenge of the Nuit de l'Info this exhibit belongs to. */
  nuitInfo?: 2018 | 2020
  references?: ExhibitionReference[]
  /** Key of the procedural 3D object representing the exhibit. */
  visual?: string
  slotId?: string
  /** Legacy fields. */
  source?: ExhibitionSource
  status?: ExhibitStatus
}

export interface ThematicRoom {
  id: RoomId
  order: number
  title: string
  subtitle: string
  description: string
  accentColor: string
  glowColor: string
  badgeLabel: string
}

export interface VisitorPassport {
  navigationMode: NavigationMode | null
  visitedRooms: RoomId[]
  viewedExhibits: string[]
  messageToFuture: string
}
