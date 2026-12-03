import type { RoomId } from '../../../contenu/donnees/types'

/**
 * Architectural identity of each wing. All six share the museum's structure —
 * a compressed approach nave opening into a great hall, with four period
 * alcoves visited in the same chronological order — but each hall has its
 * own plan, walls, ceiling, light and central installation.
 */
export type CeilingKind = 'ribs' | 'neural-grid' | 'geodesic' | 'star-dome' | 'floating-panels' | 'solar-canopy'
export type WallKind = 'luminous' | 'circuit' | 'living' | 'graphite' | 'warm' | 'gold'

export interface RoomSpec {
  hallName: string
  /** Hall plan: superellipse with half-axes rx (across) and rz (depth); n = 2 is an ellipse. */
  rx: number
  rz: number
  n: number
  wallHeight: number
  wall: WallKind
  ceiling: CeilingKind
  /** Radius around the hall centre kept clear for the central installation. */
  centreRadius: number
  /** The wing's light colour (from the rotunda identity), and a secondary accent. */
  accent: string
  accent2: string
  floor: { color: string; line: string; roughness: number; metalness: number }
  /** Short curatorial statement about the central installation. */
  installation: { title: string; text: string }
}

export const ROOM_SPECS: Record<RoomId, RoomSpec> = {
  medicine: {
    hallName: 'Le Théâtre du corps vivant',
    rx: 14,
    rz: 13,
    n: 2,
    wallHeight: 8.5,
    wall: 'luminous',
    ceiling: 'ribs',
    centreRadius: 5.3,
    accent: '#62e6d4',
    accent2: '#9ff0e4',
    floor: { color: '#e9eef0', line: '#62e6d4', roughness: 0.3, metalness: 0.05 },
    installation: {
      title: 'La Cellule',
      text: 'Chaque corps humain est fait de cellules. Cette installation est une interprétation artistique, pas un modèle scientifique : une membrane qui respire, un noyau qui bat au rythme de la salle et des organites qui dérivent. Elle rappelle la question de cette aile : qui pourra bénéficier des soins de demain ?',
    },
  },
  technology: {
    hallName: 'Le Hall des Esprits',
    rx: 14,
    rz: 12,
    n: 4,
    wallHeight: 9.5,
    wall: 'circuit',
    ceiling: 'neural-grid',
    centreRadius: 5,
    accent: '#4f8dff',
    accent2: '#8a6cff',
    floor: { color: '#0b0f17', line: '#4f8dff', roughness: 0.2, metalness: 0.6 },
    installation: {
      title: 'Le Réseau de neurones',
      text: 'Un réseau de neurones artificiels à taille humaine : des couches de nœuds reliés par des connexions pondérées, où les signaux voyagent de l’entrée vers la sortie. Un modèle artistique et simplifié : les vrais réseaux comptent des milliards de paramètres. Dans l’alcôve 2016–2026, le cockpit de l’explorateur de la Nuit de l’Info 2018 montre ce que ces technologies peuvent apporter à un humain isolé.',
    },
  },
  environment: {
    hallName: 'La Biosphère',
    rx: 14,
    rz: 14,
    n: 2,
    wallHeight: 6.5,
    wall: 'living',
    ceiling: 'geodesic',
    centreRadius: 5,
    accent: '#6ee08f',
    accent2: '#5fe1ff',
    floor: { color: '#121a16', line: '#6ee08f', roughness: 0.5, metalness: 0.1 },
    installation: {
      title: 'La Terre vivante',
      text: 'Une planète suspendue : continents, océans, glaces et nuages, veillés par des observatoires en orbite. Sa surface est générée artistiquement, pas cartographiée à partir de données. Le satellite voit grand ; les surfeurs du défi de 2020, présentés dans l’alcôve 2016–2026, voient juste.',
    },
  },
  space: {
    hallName: 'Le Hall orbital',
    rx: 14.5,
    rz: 14.5,
    n: 2,
    wallHeight: 7,
    wall: 'graphite',
    ceiling: 'star-dome',
    centreRadius: 3,
    accent: '#9a7cff',
    accent2: '#5fe1ff',
    floor: { color: '#05060c', line: '#9a7cff', roughness: 0.12, metalness: 0.7 },
    installation: {
      title: 'Le Planétaire',
      text: 'Le Soleil et ses huit planètes tournent au-dessus du hall. Distances et tailles sont compressées pour tenir dans la salle : le vrai système solaire est presque entièrement vide. Avant d’y voyager, on s’entraîne sur Terre : c’est l’idée du désert du Namib, dans l’alcôve 2016–2026.',
    },
  },
  society: {
    hallName: 'L’Agora du savoir',
    rx: 14,
    rz: 12.5,
    n: 2.6,
    wallHeight: 8,
    wall: 'warm',
    ceiling: 'floating-panels',
    centreRadius: 4.4,
    accent: '#ffb46b',
    accent2: '#ffd9a8',
    floor: { color: '#1c1714', line: '#ffb46b', roughness: 0.45, metalness: 0.1 },
    installation: {
      title: 'Le Nuage de connaissances',
      text: 'Des centaines de pages du savoir humain gravitent autour d’un cœur commun, reliées par des fils de lumière. Le savoir grandit quand il est relié et partagé, comme pendant une Nuit de l’Info.',
    },
  },
  energy: {
    hallName: 'Le Jardin solaire',
    rx: 14.5,
    rz: 13,
    n: 3,
    wallHeight: 8,
    wall: 'gold',
    ceiling: 'solar-canopy',
    centreRadius: 5.4,
    accent: '#ffd75e',
    accent2: '#5fe1ff',
    floor: { color: '#14130e', line: '#ffd75e', roughness: 0.35, metalness: 0.3 },
    installation: {
      title: 'La Ville durable et l’Anneau de fusion',
      text: 'Une ville-maquette qui produit, stocke et partage sa propre énergie, sous un anneau de fusion. Une vision spéculative : la fusion commerciale reste incertaine. Sur la côte, la ville côtière du défi de 2020 rappelle que protéger l’océan commence à terre.',
    },
  },
}
