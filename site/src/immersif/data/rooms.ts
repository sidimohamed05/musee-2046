import type { ThematicRoom } from '../types/museum'

/**
 * Les six salles thématiques du Musée du Futur 2046.
 * Chaque salle a son accent visuel et son identité, dans l'esthétique commune
 * graphite / cyan / violet du musée de 2046.
 */
export const THEMATIC_ROOMS: ThematicRoom[] = [
  {
    id: 'medicine',
    order: 1,
    title: 'Médecine et santé humaine',
    subtitle: 'Du génome aux thérapies programmables',
    description:
      'Séquençage, CRISPR, immunothérapies, vaccins à ARN messager et IA médicale : comment soigner autrement, et pour qui ?',
    accentColor: '#22d3ee',
    glowColor: 'rgba(34, 211, 238, 0.35)',
    badgeLabel: 'Sceau du Vivant',
  },
  {
    id: 'technology',
    order: 2,
    title: 'Technologie et intelligence artificielle',
    subtitle: 'Des machines qui apprennent et qui assistent',
    description:
      'Du cloud et du smartphone à l’apprentissage profond et aux grands modèles de langage, avec le cockpit de l’explorateur de la Nuit de l’Info 2018.',
    accentColor: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.35)',
    badgeLabel: 'Sceau des Esprits',
  },
  {
    id: 'environment',
    order: 3,
    title: 'Environnement et climat',
    subtitle: 'Mesurer la planète pour la protéger',
    description:
      'Science du climat, satellites, flotteurs Argo, science participative et surfeurs sentinelles de l’océan (Nuit de l’Info 2020).',
    accentColor: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.35)',
    badgeLabel: 'Sceau de la Biosphère',
  },
  {
    id: 'space',
    order: 4,
    title: 'Espace et exploration',
    subtitle: 'Survivre et décider loin de toute aide',
    description:
      'ISS, lanceurs réutilisables, Webb, Artemis II, et l’explorateur du Namib comme laboratoire de l’astronaute (Nuit de l’Info 2018).',
    accentColor: '#a78bfa',
    glowColor: 'rgba(167, 139, 250, 0.35)',
    badgeLabel: 'Sceau orbital',
  },
  {
    id: 'society',
    order: 5,
    title: 'Société et éducation',
    subtitle: 'Apprendre, partager, vérifier',
    description:
      'MOOC, école à distance, IA générative en classe, accessibilité, science ouverte, et la Nuit de l’Info comme école de l’innovation.',
    accentColor: '#f472b6',
    glowColor: 'rgba(244, 114, 182, 0.35)',
    badgeLabel: 'Sceau de l’Agora',
  },
  {
    id: 'energy',
    order: 6,
    title: 'Énergie et vie du futur',
    subtitle: 'Produire, stocker, partager, habiter',
    description:
      'Solaire, batteries, stockage de réseau, fusion expérimentale, et le littoral habité imaginé à partir du défi Nuit de l’Info 2020.',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    badgeLabel: 'Sceau solaire',
  },
]
