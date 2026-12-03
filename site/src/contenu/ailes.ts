// Les 6 ailes du musée, pour tout le site (visite accessible, Sentinelle, Lumen).
// Les données viennent du musée 3D du coéquipier (donnees/rooms.ts) : il n'y a
// qu'UNE source de contenu. Ce fichier est volontairement « léger » : il ne
// charge pas le texte des 104 fiches (voir fiches.ts pour cela).
import { THEMATIC_ROOMS } from './donnees/rooms'
import type { RoomId } from './donnees/types'

export type { RoomId } from './donnees/types'

// Une aile, telle que la visite accessible l'affiche
export type Aile = {
  id: RoomId // identifiant du musée 3D (en anglais) : 'medicine', 'space'…
  slug: string // morceau d'adresse, en français : /salles/medecine
  numero: string // numéro romain : 'I', 'II'…
  nom: string // nom complet : « Médecine et santé humaine »
  nomCourt: string // nom court, pour les phrases : « la salle Médecine »
  sousTitre: string
  description: string
}

// Tableau de correspondance : id de l'aile (musée 3D) ↔ slug de l'adresse (français)
export const SLUGS: Record<RoomId, string> = {
  medicine: 'medecine',
  technology: 'technologie',
  environment: 'environnement',
  space: 'espace',
  society: 'societe',
  energy: 'energie',
}

// Noms courts (le nom complet est trop long dans une phrase de Lumen)
const NOMS_COURTS: Record<RoomId, string> = {
  medicine: 'Médecine',
  technology: 'Technologie',
  environment: 'Environnement',
  space: 'Espace',
  society: 'Société',
  energy: 'Énergie',
}

// Numéro romain à partir du rang (1 → « I », 6 → « VI »)
const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

// Les 6 ailes, dans l'ordre du musée (I à VI)
export const ailes: Aile[] = [...THEMATIC_ROOMS]
  .sort((a, b) => a.order - b.order)
  .map((salle) => ({
    id: salle.id,
    slug: SLUGS[salle.id],
    numero: ROMAINS[salle.order - 1] ?? String(salle.order),
    nom: salle.title,
    nomCourt: NOMS_COURTS[salle.id],
    sousTitre: salle.subtitle,
    description: salle.description,
  }))

// Retrouve une aile à partir du slug de l'adresse (undefined si elle n'existe pas)
export function trouverAile(slug: string | undefined): Aile | undefined {
  return ailes.find((aile) => aile.slug === slug)
}

// Les mêmes ailes, rangées par id du musée 3D : AILES_PAR_ID.medicine, AILES_PAR_ID.space…
export const AILES_PAR_ID = Object.fromEntries(ailes.map((aile) => [aile.id, aile])) as Record<RoomId, Aile>
