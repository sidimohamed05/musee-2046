import type { Certitude, Exhibition, ExhibitionReference, RoomId, TimePeriod } from '../../types/museum'

/**
 * Outils d'écriture des fiches du Musée du Futur 2046.
 *
 * Toutes les fiches suivent le guide éditorial du projet
 * (« claude/contenus-musee-complet.md ») : cinq niveaux de certitude visibles,
 * des sources pour chaque fait daté, et la mention « Lecture du musée » pour
 * toute interprétation propre au musée.
 */

/** Libellés affichés au visiteur pour les cinq niveaux de certitude. */
export const CERTITUDE_LABEL: Record<Certitude, string> = {
  'fait-verifie': 'Fait historique vérifié',
  'technologie-existante': 'Technologie existante',
  'recherche-en-cours': 'Recherche en cours',
  projection: 'Projection scientifique',
  'scenario-2046': 'Scénario imaginé pour 2046',
}

/** Version courte, pour les socles et les annonces d'ARIA. */
export const CERTITUDE_SPOKEN: Record<Certitude, string> = {
  'fait-verifie': 'Un fait historique vérifié.',
  'technologie-existante': 'Une technologie qui existe déjà.',
  'recherche-en-cours': 'Une recherche encore en cours.',
  projection: 'Ceci est une projection scientifique, pas une certitude.',
  'scenario-2046': 'Imaginons, sans certitude : ceci est un scénario pour 2046.',
}

/** Raccourci pour écrire une source. */
export const src = (label: string, url?: string): ExhibitionReference => (url ? { label, url } : { label })

/** Sources communes aux deux défis de la Nuit de l'Info. */
export const NI = {
  sujet2018: src('Sujet officiel de la Nuit de l’Info 2018', 'https://nuitdelinfo.com/sujets/sujet-N2I-2018.pdf'),
  edition2018: src('Nuit de l’Info — édition 2018 (chiffres et résultats)', 'https://www.nuitdelinfo.com/nuitinfo/editions_precedentes:2018'),
  sujet2020: src('Sujet officiel de la Nuit de l’Info 2020', 'https://www.nuitdelinfo.com/nuitinfo/_media/sujets:sujet_n2i_2020.pdf'),
  edition2020: src('Nuit de l’Info — édition 2020 (chiffres et résultats)', 'https://www.nuitdelinfo.com/nuitinfo/editions_precedentes:2020'),
  sif2021: src(
    'Bulletin 1024 de la Société informatique de France, n° 17 (2021), « La Nuit de l’info pendant une pandémie »',
    'https://www.societe-informatique-de-france.fr/wp-content/uploads/2021/04/1024_17_2021_113.pdf',
  ),
  surfclean: src('Dépôt public SurfClean (équipe BigEight, Nuit de l’Info 2020)', 'https://github.com/nathanaelhoun/ndi-2020-bigeight'),
}

export interface FicheInput {
  /** Code éditorial, ex. « T-07 ». */
  code: string
  /** Identifiant court (unique dans la salle). */
  id: string
  /** Date clé affichée (histoire). Ignorée pour les fiches prospectives. */
  year?: string
  title: string
  certitude: Certitude
  format?: Exhibition['format']
  visual: string
  /** Accroche : une phrase, affichée sur le socle. */
  accroche: string
  contexte?: string
  probleme: string
  principe?: string
  fonctionnement?: string
  technologies?: string
  acteurs?: string
  applications?: string
  impact: string
  avantages?: string
  limites: string
  risques?: string
  evolution?: string
  perspectives?: string
  chiffres?: string[]
  avantApres?: { avant: string; apres: string }
  scene?: string
  aria?: string
  lecture?: string
  ni?: 2018 | 2020
  sources?: ExhibitionReference[]
}

/** Constructeur des fiches d'une salle : impose les règles d'étiquetage. */
export function room(roomId: RoomId) {
  const build = (period: TimePeriod, e: FicheInput): Exhibition => {
    const projection = period === '2026-2036' || period === '2036-2046'
    if (projection && e.certitude !== 'projection' && e.certitude !== 'scenario-2046') {
      throw new Error(`${e.code}: une fiche 2026–2046 doit être une projection ou un scénario`)
    }
    if (!projection && (e.certitude === 'projection' || e.certitude === 'scenario-2046')) {
      throw new Error(`${e.code}: une fiche 2006–2026 ne peut pas être une projection`)
    }
    return {
      id: `${roomId}-${e.id}`,
      slotId: `${roomId}-${e.id}`,
      roomId,
      period,
      code: e.code,
      yearLabel: projection ? (period === '2026-2036' ? '2026–2036' : '2036–2046') : (e.year ?? period.replace('-', '–')),
      title: e.title,
      isProjection: projection,
      certitude: e.certitude,
      format: e.format ?? (projection ? 'prospective' : 'compacte'),
      visual: e.visual,
      summary: e.accroche,
      contexte: e.contexte,
      problemAddressed: e.probleme,
      principe: e.principe,
      howItWorks: e.fonctionnement,
      technologies: e.technologies,
      acteurs: e.acteurs,
      applications: e.applications,
      impact: e.impact,
      avantages: e.avantages,
      limitations: e.limites,
      risques: e.risques,
      evolution: e.evolution,
      perspectives: e.perspectives,
      chiffresCles: e.chiffres,
      avantApres: e.avantApres,
      scene3D: e.scene,
      aria: e.aria,
      lectureDuMusee: e.lecture,
      nuitInfo: e.ni,
      references: e.sources,
    }
  }
  return {
    h: (period: Extract<TimePeriod, '2006-2016' | '2016-2026'>, e: FicheInput) => build(period, e),
    f: (period: Extract<TimePeriod, '2026-2036' | '2036-2046'>, e: FicheInput) => build(period, e),
  }
}

export interface BeforeAfter {
  roomId: RoomId
  before: { year: string; text: string }
  after: { year: string; text: string }
  vision: { year: string; text: string }
  source: ExhibitionReference
}
