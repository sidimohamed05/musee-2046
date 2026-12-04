import { THEMATIC_ROOMS } from '../../../contenu/donnees/rooms'
import { EXHIBITIONS_BY_ROOM } from '../../../contenu/donnees/exhibitions'
import { CERTITUDE_SPOKEN } from '../../../contenu/donnees/exhibitions/helpers'
import type { Exhibition, RoomId } from '../../../contenu/donnees/types'
import { GALLERY, NAVE, WING_ORDER, hallCentreV, wingToWorld, yawToward } from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { WING_IDENTITY } from '../config/wings'
import type { PathShot } from '../state/director'

/**
 * Lumen — veilleur de nuit du Musée du Futur 2046, et guide de la visite.
 * Toutes ses paroles, en français. C'est la même mascotte que sur le reste
 * du site (voir src/mascotte/) : un petit robot-lanterne, au masculin.
 *
 * Règles (guide éditorial du projet) :
 *  - ton chaleureux et précis, vouvoiement ; il parle depuis 2046 ;
 *  - une pointe d'humour de 2046, jamais aux dépens des faits ;
 *  - 2 à 4 phrases par intervention, l'accueil excepté ;
 *  - les défis de la Nuit de l'Info 2018 et 2020 sont présentés comme des
 *    innovations du musée, dans les salles concernées ;
 *  - l'INSAF est citée trois fois au plus : à l'accueil, à la première fiche
 *    Nuit de l'Info rencontrée, et à la fin de la visite ; jamais de nom
 *    d'équipe, de classement ou de prix qui lui serait attribué ;
 *  - ne jamais présenter BigEight comme vainqueur de la Nuit de l'Info 2020.
 */

/** Accueil complet, en quatre écrans de sous-titres. */
export const INTRO_LINES = [
  'Bienvenue au Musée du Futur. Nous sommes en 2046 : vous venez de franchir vingt années en quelques secondes. Je suis Lumen, veilleur de nuit du musée, et je serai votre guide. Rassurez-vous : en 2046, les veilleurs ne dorment plus pendant le service.',
  'Ce musée raconte quarante ans d’aventure humaine, de 2006 à 2046. Six ailes vous attendent autour de cette rotonde : la médecine, la technologie et l’intelligence artificielle, l’environnement, l’espace, la société et l’éducation, l’énergie et la vie du futur.',
  'Une règle importante : ce qui s’est passé avant 2026 est documenté et sourcé. Ce qui vient après est une projection, ou un scénario imaginé. Les socles vous le rappelleront toujours : lumière chaude pour l’histoire, violet pour l’avenir.',
  'Ce musée est aussi né de défis. En 2018, la Nuit de l’Info demandait d’imaginer l’assistance numérique d’un explorateur seul dans le désert du Namib. En 2020, avec Surfrider, de suivre les surfeurs et leur exposition à un océan pollué. Des étudiantes et étudiants de l’INSAF ont participé à ces défis. Vous les retrouverez parmi les innovations, là où ils ont leur place.',
  'Préférez-vous que je vous accompagne d’aile en aile, ou explorer librement ?',
]

/** Fil rouge du musée, affiché et résumé sur demande. */
export const RED_THREAD =
  '2018 : assister un humain dans un milieu extrême. 2020 : mesurer notre environnement grâce à celles et ceux qui le fréquentent. 2026 : partager ce savoir. 2046 : imaginer, avec prudence, ce qu’il pourrait devenir.'

export const FREE_LINE =
  'Entendu. Je reste discret. Approchez-vous d’un socle pour ouvrir sa fiche, ou appuyez sur T pour prendre la navette. Votre passeport, touche P, garde la trace de vos découvertes.'
export const GUIDED_LINE =
  'Très bien. Suivez-moi : je m’arrêterai devant chaque entrée, puis je vous laisserai découvrir. Vous pouvez reprendre la main à tout moment.'
export const ASK_AGAIN_LINE = 'Préférez-vous que je vous accompagne d’aile en aile, ou explorer librement ? Vous pourrez m’appeler à tout moment.'
export const LEAVE_TOUR_LINE = 'Vous avez la main. Je veille près de la galerie si vous avez besoin de moi.'
export const VOICE_OFF_LINE = 'Voix coupée. Je continue en sous-titres.'
export const VOICE_ON_LINE = 'Me revoici, de vive voix.'
export const VOICE_UNAVAILABLE_LINE = 'Voix indisponible pour le moment : Lumen continue en sous-titres.'

/* ------------------- identifiants des répliques parlées ------------------- */
// Chaque réplique lue à voix haute a un identifiant stable : son fichier audio,
// généré à l'avance, est rangé sous ce nom (voir src/mascotte/repliques.ts et
// site/scripts/generer-voix.mjs). Une réplique sans identifiant n'est pas lue
// à voix haute (par exemple les présentations des 104 fiches, trop nombreuses).
export const VOIX_INTRO = INTRO_LINES.map((_, i) => `accueil-${i + 1}`)
export const VOIX_LIBRE = 'libre'
export const VOIX_GUIDEE = 'guidee'
export const VOIX_CHOIX = 'choix'
export const VOIX_REPRENDRE = 'reprendre-la-main'
export const VOIX_ACTIVEE = 'voix-activee'
export const voixInstallation = (roomId: RoomId) => `installation-${roomId}`

/** Temps d'affichage : vitesse de lecture confortable, plus une pause. */
export function readingTime(text: string) {
  return 1.8 + text.split(/\s+/).length * 0.34
}

export interface TourStop {
  shot: PathShot
  line: string
  /** Identifiant de la réplique parlée (« visite-1 »…). */
  voix: string
  /** La dernière étape attend la décision du visiteur. */
  final?: boolean
}

const roomById = Object.fromEntries(THEMATIC_ROOMS.map((r) => [r.id, r]))

/** Ce que couvre chaque aile, en une phrase, avec les défis là où ils se trouvent. */
export const DOMAIN_LINES: Record<RoomId, string> = {
  medicine: 'comment nous avons appris à lire le génome, à le corriger et à rééduquer le système immunitaire, et pour qui ces soins seront accessibles.',
  technology:
    'comment des machines ont appris à voir, à parler et à assister les humains. Le cockpit numérique de l’explorateur, défi de la Nuit de l’Info 2018, y est exposé.',
  environment:
    'comment nous savons que le climat change, et comment mesurer pour protéger. Les surfeurs sentinelles de l’océan, défi de la Nuit de l’Info 2020, y sont présentés.',
  space:
    'ce qu’il faut pour survivre loin de toute aide. L’explorateur du Namib de 2018 y devient le laboratoire de l’astronaute lunaire.',
  society: 'comment nous apprenons, partageons et vérifions le savoir, et d’où viennent les défis étudiants de ce musée.',
  energy:
    'comment produire, stocker et partager l’énergie, et habiter autrement. Le défi de 2020 s’y prolonge à terre, sur un littoral habité.',
}

function standBefore(index: number, distance: number) {
  const [x, z] = wingToWorld(index, 0, -distance)
  const [px, pz] = wingToWorld(index, 0, 0)
  return { x, z, yaw: yawToward(x, z, px, pz), pitch: 0.1 }
}

function count(roomId: RoomId) {
  const all = EXHIBITIONS_BY_ROOM[roomId]
  return { history: all.filter((e) => !e.isProjection).length, future: all.filter((e) => e.isProjection).length }
}

/**
 * La visite guidée : galerie → Hélice → les six ailes, avec une phrase par
 * domaine → invitation à entrer dans l'aile I.
 */
export function buildTour(): TourStop[] {
  const helixStand = { x: 6.6, z: 9.6 }
  // Les étapes, sans leur réplique parlée (ajoutée à la fin : visite-1, visite-2…)
  const stops: Omit<TourStop, 'voix'>[] = [
    {
      shot: { kind: 'path', to: { x: 0, z: GALLERY.startZ + 2.5, yaw: 0, pitch: 0.12 }, duration: 6, cancelable: true },
      line: 'Devant vous, la Grande Rotonde, le cœur du musée. Six ailes s’y ouvrent, une pour chaque grand domaine de l’aventure humaine.',
    },
    {
      shot: {
        kind: 'path',
        to: { ...helixStand, yaw: yawToward(helixStand.x, helixStand.z, 0, 0), pitch: 0.34 },
        duration: 6.5,
        cancelable: true,
      },
      line: 'Au centre tourne l’Hélice du progrès : une plaque par année, de 2006 à 2046. Les plaques pleines racontent ce qui a eu lieu ; les plaques de verre imaginent ce qui pourrait venir.',
    },
    {
      shot: {
        kind: 'path',
        to: { ...helixStand, yaw: yawToward(helixStand.x, helixStand.z, 0, 0) + 0.25, pitch: -0.42 },
        duration: 3,
        cancelable: true,
      },
      line: 'Chaque aile suit le même ordre. À gauche, l’histoire vérifiée : 2006–2016, puis 2016–2026, avec ses sources. À droite, les projections pour 2036 et les scénarios pour 2046 : des possibles, jamais des faits.',
    },
  ]

  WING_ORDER.forEach((roomId, i) => {
    const room = roomById[roomId]
    const id = WING_IDENTITY[roomId]
    const n = count(roomId)
    stops.push({
      shot: { kind: 'path', to: standBefore(i, 9), duration: 5.5, cancelable: true },
      line: `Aile ${id.numeral}, ${room.title} : ${DOMAIN_LINES[roomId]} ${n.history} fiches d’histoire, ${n.future} visions d’avenir.`,
    })
  })

  stops.push({
    shot: { kind: 'path', to: standBefore(0, 5), duration: 7, cancelable: true },
    line: 'Dans chaque aile, approchez-vous d’un socle pour entendre son histoire, ou ouvrez la navette pour voyager. Commençons-nous par l’aile I, Médecine et santé humaine ?',
    final: true,
  })
  // Chaque étape a sa réplique parlée : visite-1, visite-2…
  return stops.map((stop, i) => ({ ...stop, voix: `visite-${i + 1}` }))
}

/* --------------------------- entrée des salles --------------------------- */

const ROOM_WELCOME: Record<RoomId, string> = {
  medicine:
    'Bienvenue dans le Théâtre du corps vivant. En vingt ans, nous avons appris à lire un génome pour un coût cent mille fois plus faible qu’en 2001, à le corriger, et à rééduquer le système immunitaire contre le cancer. Une question vous accompagnera : qui pourra bénéficier de ces traitements ?',
  technology:
    'Voici le Hall des Esprits : comment des machines ont appris à voir, à parler et à assister les humains. En 2018, le défi de l’explorateur du Namib posait déjà une question essentielle : comment aider un être humain isolé, épuisé, sans le distraire de sa survie ? Son cockpit et ses deux robots vous attendent dans l’alcôve 2016–2026.',
  environment:
    'Vous entrez dans la Biosphère. Ici, nous verrons comment nous savons que le climat change, et comment les données aident à protéger les écosystèmes. En 2020, Surfrider confiait aux étudiants de la Nuit de l’Info une idée simple : les surfeurs sont dans l’eau toute l’année, alors que la surveillance se concentre sur l’été. Et s’ils devenaient les sentinelles de l’océan ?',
  space:
    'Bienvenue dans le Hall orbital. Avant d’habiter la Lune, il faut savoir survivre loin de toute aide. Le sujet de la Nuit de l’Info 2018 le disait lui-même : l’explorateur du Namib préfigurait les futurs habitants d’une base lunaire.',
  society:
    'Voici l’Agora du savoir. Le progrès ne se mesure pas seulement en machines : il change notre manière d’apprendre, de travailler et de débattre. Vous y découvrirez aussi d’où viennent les défis de ce musée : d’une nuit où des étudiants apprennent en résolvant de vrais problèmes.',
  energy:
    'Bienvenue au Jardin solaire. Produire, stocker, partager l’énergie : c’est la condition de tout le reste. Ici, la question des surfeurs de 2020 se prolonge à terre : quelle énergie pour surveiller la mer toute l’année, et quelles villes pour cesser de la polluer quand il pleut ?',
}

/* --------------------- liaisons entre innovations ------------------------ */

interface Liaison {
  /** Fiche que le visiteur doit déjà avoir vue. */
  seen: string
  /** Déclencheur : entrée dans une salle, ou approche d'une fiche. */
  enter?: RoomId
  approach?: string
  line: string
}

const LIAISONS: Liaison[] = [
  { seen: 'technology-ni2018-cockpit', enter: 'space', line: 'Vous avez vu le cockpit de l’explorateur ; voyez maintenant ce qu’il devient sur la Lune.' },
  { seen: 'space-ni2018-namib-moon', enter: 'technology', line: 'Vous venez du Namib et de la Lune : le cockpit de l’explorateur est exposé ici en détail.' },
  { seen: 'environment-ni2020-surfers', enter: 'energy', line: 'Les surfeurs de 2020 vous ont montré la mer ; voyons ce qui se passe à terre.' },
  { seen: 'energy-ni2020-coast', enter: 'environment', line: 'Le littoral du Jardin solaire commence ici, dans l’eau, avec les surfeurs de 2020.' },
  { seen: 'environment-bathing-directive', approach: 'environment-ni2020-surfers', line: 'Cette directive de 2006, vue tout à l’heure, explique pourquoi Surfrider réclame une surveillance toute l’année.' },
  { seen: 'technology-deep-learning', approach: 'medicine-medical-ai', line: 'La même famille d’algorithmes qui reconnaît un chat aide aujourd’hui à lire une rétine.' },
  { seen: 'energy-li-ion', approach: 'environment-sensor-networks', line: 'Sans batteries bon marché, pas de capteurs autonomes sur nos plages.' },
  { seen: 'space-analogues', approach: 'space-ni2018-namib-moon', line: 'Mars-500, Concordia, le désert du Namib : trois laboratoires terrestres de l’espace.' },
  { seen: 'energy-fusion', approach: 'energy-fusion-demo', line: 'Retenez la différence entre un record scientifique et une centrale électrique.' },
  { seen: 'technology-edge', approach: 'environment-ni2020-surfers', line: 'Vous avez vu l’informatique en périphérie : en 2020, ce sont des surfeurs qui ont servi de capteurs.' },
]

/** Mémoire de la visite : liaisons déjà dites (une par salle au plus) et mention de l'INSAF. */
const memory = {
  liaisonRooms: new Set<RoomId>(),
  insafAtExhibit: false,
  niSeen: new Set<number>(),
}

export function resetLumenMemory() {
  memory.liaisonRooms.clear()
  memory.insafAtExhibit = false
  memory.niSeen.clear()
}

function liaisonFor(room: RoomId, viewed: readonly string[], trigger: { enter?: RoomId; approach?: string }) {
  if (memory.liaisonRooms.has(room)) return null
  const l = LIAISONS.find(
    (x) =>
      viewed.includes(x.seen) &&
      ((trigger.enter && x.enter === trigger.enter) || (trigger.approach && x.approach === trigger.approach)),
  )
  if (!l) return null
  memory.liaisonRooms.add(room)
  return l.line
}

/** La réplique de Lumen quand le visiteur entre dans une aile (texte affiché et répliques parlées). */
export function wingWelcome(roomId: RoomId, viewed: readonly string[] = []) {
  const liaison = liaisonFor(roomId, viewed, { enter: roomId })
  const voix = [`aile-${roomId}`]
  if (liaison) voix.push(`liaison-${LIAISONS.findIndex((l) => l.line === liaison) + 1}`)
  return { texte: liaison ? `${ROOM_WELCOME[roomId]} ${liaison}` : ROOM_WELCOME[roomId], voix }
}

/** Toutes les répliques fixes des ailes, pour le registre des voix (src/mascotte/repliques.ts). */
export function repliquesDesAiles() {
  return [
    ...WING_ORDER.map((roomId) => ({ id: `aile-${roomId}`, texte: ROOM_WELCOME[roomId] })),
    ...LIAISONS.map((l, i) => ({ id: `liaison-${i + 1}`, texte: l.line })),
  ]
}

/** Courte présentation d'une fiche, quand le visiteur s'en approche et l'ouvre. */
export function exhibitIntro(ex: Exhibition, viewed: readonly string[] = []) {
  const parts: string[] = []
  const own = ex.lumen ?? `${ex.yearLabel} : ${ex.title}.`
  // Pour les fiches prospectives, le statut est toujours rappelé
  if (ex.isProjection && !/projection|scénario|imaginons|sans certitude/i.test(own)) parts.push(CERTITUDE_SPOKEN[ex.certitude])
  parts.push(own)
  if (ex.nuitInfo) {
    memory.niSeen.add(ex.nuitInfo)
    if (!memory.insafAtExhibit) {
      memory.insafAtExhibit = true
      parts.push('Des étudiantes et étudiants de l’INSAF ont participé à ces défis de la Nuit de l’Info.')
    }
  }
  const liaison = liaisonFor(ex.roomId, viewed, { approach: ex.id })
  if (liaison) parts.push(liaison)
  return parts.join(' ')
}

/**
 * Version parlée du bilan : la première phrase affichée contient des chiffres
 * (salles, innovations), on la remplace par une phrase générique à l'oral.
 */
export const BILAN_PARLE = 'Voici le bilan de votre voyage en 2046, tel que votre passeport l’a gardé.'
const BILAN_VIDE = 'Vous avez parcouru les salles sans vous arrêter devant une fiche. Elles vous attendront à votre retour.'
const ADIEU =
  'Ce que vous avez vu avant 2026 a eu lieu. Ce que vous avez vu après n’est qu’une possibilité, et elle dépend en partie de vous. Des étudiants, parmi lesquels des étudiantes et étudiants de l’INSAF, ont passé des nuits à imaginer des outils pour un explorateur ou pour l’océan. À votre tour. Retour en 2026 : le portail est ouvert.'

/** Les répliques parlées du bilan (générique à l'oral), puis de l'adieu. */
export function voixDuBilan(viewed: number) {
  return [viewed === 0 ? 'bilan-vide' : 'bilan', 'adieu']
}

/** Bilan et adieu (fin de visite), adaptés au passeport. */
export function farewellLines(p: { visited: number; viewed: number; ni2018: boolean; ni2020: boolean }) {
  const lines: string[] = []
  if (p.viewed === 0) {
    lines.push(BILAN_VIDE)
  } else {
    const salles = p.visited <= 1 ? `${p.visited} salle` : `${p.visited} salles`
    const innovations = p.viewed === 1 ? '1 innovation' : `${p.viewed} innovations`
    let bilan = `Vous avez exploré ${salles} sur six et découvert ${innovations}.`
    if (p.ni2018 && p.ni2020) bilan += ' Vous avez aussi croisé l’explorateur du Namib et les surfeurs de 2020.'
    else if (p.ni2018) bilan += ' Vous avez aussi croisé l’explorateur du Namib de 2018.'
    else if (p.ni2020) bilan += ' Vous avez aussi croisé les surfeurs de 2020.'
    lines.push(bilan)
  }
  lines.push(ADIEU)
  return lines
}

/** Toutes les répliques parlées du musée 3D, pour le registre des voix (src/mascotte/repliques.ts). */
export function repliques3D(): { id: string; texte: string }[] {
  return [
    ...INTRO_LINES.map((texte, i) => ({ id: VOIX_INTRO[i], texte })),
    { id: VOIX_CHOIX, texte: ASK_AGAIN_LINE },
    { id: VOIX_LIBRE, texte: FREE_LINE },
    { id: VOIX_GUIDEE, texte: GUIDED_LINE },
    { id: VOIX_REPRENDRE, texte: LEAVE_TOUR_LINE },
    { id: VOIX_ACTIVEE, texte: VOICE_ON_LINE },
    ...buildTour().map((stop) => ({ id: stop.voix, texte: stop.line })),
    ...repliquesDesAiles(),
    ...WING_ORDER.map((roomId) => ({ id: voixInstallation(roomId), texte: installationLine(roomId) })),
    { id: 'bilan', texte: BILAN_PARLE },
    { id: 'bilan-vide', texte: BILAN_VIDE },
    { id: 'adieu', texte: ADIEU },
  ]
}

/** Ce que dit Lumen devant l'installation centrale d'une aile. */
export function installationLine(roomId: RoomId) {
  const { title, text } = ROOM_SPECS[roomId].installation
  return `${title}. ${text}`
}

/** Réponses prêtes à des questions fréquentes (factuelles, sans invention). */
export const FAQ = {
  winners:
    'Pour 2020, le classement officiel du Défi de la nuit place l’équipe JAUNE de Besançon en tête, devant Upssinet de Toulouse et Out of time du Cnam en Grand-Est. Pour 2018, la page officielle indique l’équipe « Un clavier azerty en vaut 2 », de l’ECAM Rennes, en première place du Défi de la nuit, sans publier le reste du classement ni le projet. Je ne peux pas vous en dire plus sans source.',
  insaf:
    'Des étudiantes et étudiants de l’INSAF ont participé à ces défis d’innovation. Je n’ai pas de source sur leurs équipes ni sur leurs résultats, alors je préfère ne rien inventer.',
}

/** Où la marche guidée s'arrête dans une aile : le seuil du hall, face au centre. */
export function hallThreshold(roomId: RoomId) {
  const index = WING_ORDER.indexOf(roomId)
  const [ex, ez] = wingToWorld(index, 0, NAVE.start + NAVE.length + 2.5)
  const [cx, cz] = wingToWorld(index, 0, hallCentreV(roomId))
  return { x: ex, z: ez, yaw: yawToward(ex, ez, cx, cz), cx, cz }
}

/** Libellé d'une aile, pour l'interface. */
export function wingLabel(roomId: RoomId) {
  return `Aile ${WING_IDENTITY[roomId].numeral} · ${ROOM_SPECS[roomId].hallName}`
}
