// Les 104 fiches du musée, pour la visite accessible.
// Elles viennent des données du musée 3D (donnees/exhibitions/) : c'est la même
// source pour les deux visites. Ce fichier est « lourd » (tout le texte des
// fiches) : seules les pages qui en ont besoin l'importent, et elles sont
// chargées à la demande (voir pagesDifferees.ts).
import { ailes, trouverAile, type Aile } from './ailes'
import { EXHIBITIONS_BY_ROOM, PERIODS } from './donnees/exhibitions'
import { CERTITUDE_LABEL } from './donnees/exhibitions/helpers'
import type { Certitude, Exhibition, TimePeriod } from './donnees/types'

export type { Certitude, TimePeriod } from './donnees/types'

// Une fiche = une « Exhibition » du musée 3D, plus son slug (adresse) et son aile
export type Fiche = Exhibition & {
  slug: string // /salles/medecine/sequencage-du-genome-a-haut-debit
  aile: Aile
}

// Les 4 périodes, dans l'ordre chronologique
export const PERIODES: TimePeriod[] = PERIODS

// « 2006-2016 » → « 2006–2016 » (avec un tiret demi-cadratin, comme en typographie)
export function libellePeriode(periode: TimePeriod): string {
  return periode.replace('-', '–')
}

// Vrai pour les périodes d'avenir (2026–2036 et 2036–2046)
export function estAvenir(periode: TimePeriod): boolean {
  return periode === '2026-2036' || periode === '2036-2046'
}

// Ce que contient chaque période
export const NATURE_PERIODE: Record<TimePeriod, string> = {
  '2006-2016': 'Histoire vérifiée',
  '2016-2026': 'Histoire vérifiée',
  '2026-2036': 'Projections scientifiques',
  '2036-2046': 'Scénarios imaginés',
}

// Les niveaux de certitude, écrits en toutes lettres (« Fait historique vérifié »…)
export const LIBELLE_CERTITUDE: Record<Certitude, string> = CERTITUDE_LABEL
export const CERTITUDES = Object.keys(CERTITUDE_LABEL) as Certitude[]

// Petits mots qu'on retire au début d'un slug : « le », « la », « l’ »…
const MOTS_INUTILES = new Set(['le', 'la', 'les', 'l', 'd', 'un', 'une', 'des'])
// Petits mots qu'on retire à la fin d'un slug coupé
const MOTS_DE_LIAISON = new Set([...MOTS_INUTILES, 'de', 'du', 'a', 'au', 'aux', 'et', 'en', 'par', 'pour', 'sur'])
// Longueur maximale d'un slug (les titres des fiches sont parfois très longs)
const LONGUEUR_MAX_SLUG = 45

// Fabrique un slug lisible à partir d'un titre :
// « Le séquençage du génome à haut débit » → « sequencage-du-genome-a-haut-debit »
export function slugDepuisTitre(titre: string): string {
  const mots = titre
    .normalize('NFD') // sépare les lettres de leurs accents : « é » → « e » + « ´ »
    .replace(/[̀-ͯ]/g, '') // supprime les accents
    .toLowerCase()
    .split(/[^a-z0-9]+/) // coupe sur tout ce qui n'est pas une lettre ou un chiffre
    .filter((mot) => mot !== '')

  // On enlève les petits mots du début (« le », « l »…)
  while (mots.length > 1 && MOTS_INUTILES.has(mots[0])) mots.shift()

  // On garde des mots entiers tant que le slug reste assez court
  const gardes = mots.slice(0, 1)
  let longueur = gardes[0]?.length ?? 0
  for (const mot of mots.slice(1)) {
    if (longueur + 1 + mot.length > LONGUEUR_MAX_SLUG) break
    gardes.push(mot)
    longueur += 1 + mot.length
  }
  // Un slug coupé ne doit pas finir par un petit mot : « …-gestion-de-la » → « …-gestion »
  while (gardes.length > 1 && MOTS_DE_LIAISON.has(gardes[gardes.length - 1])) gardes.pop()
  return gardes.join('-')
}

// Typographie française : une espace insécable avant « ; : ! ? » et après « ,
// pour que ces signes ne se retrouvent jamais seuls en début de ligne.
// « dollars ; c’est » → « dollars\u00a0; c’est »
export function espacesInsecables(texte: string): string {
  return texte.replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
}

// Applique espacesInsecables à tous les textes d'une fiche (y compris les listes).
// Les données d'origine ne sont pas modifiées : on fabrique une copie.
// Astuce : JSON.parse accepte une fonction appelée sur chaque valeur ;
// on y transforme chaque texte (les adresses web n'ont pas d'espaces : rien ne change).
function avecTypographie(fiche: Exhibition): Exhibition {
  return JSON.parse(JSON.stringify(fiche), (_cle, valeur: unknown) =>
    typeof valeur === 'string' ? espacesInsecables(valeur) : valeur,
  ) as Exhibition
}

// Toutes les fiches, aile par aile (dans l'ordre des données : chronologique).
// Le slug est calculé sur le titre d'origine.
export const fichesParAile = Object.fromEntries(
  ailes.map((aile) => [
    aile.id,
    EXHIBITIONS_BY_ROOM[aile.id].map((fiche) => ({
      ...avecTypographie(fiche),
      slug: slugDepuisTitre(fiche.title),
      aile,
    })),
  ]),
) as Record<Aile['id'], Fiche[]>

export const toutesLesFiches: Fiche[] = ailes.flatMap((aile) => fichesParAile[aile.id])

// Les fiches d'une aile pour une période donnée
export function fichesDePeriode(aile: Aile, periode: TimePeriod): Fiche[] {
  return fichesParAile[aile.id].filter((fiche) => fiche.period === periode)
}

// Retrouve une fiche à partir des deux morceaux de l'adresse (/salles/:aile/:fiche)
export function trouverFiche(slugAile: string | undefined, slugFiche: string | undefined): Fiche | undefined {
  const aile = trouverAile(slugAile)
  if (!aile) return undefined
  return fichesParAile[aile.id].find((fiche) => fiche.slug === slugFiche)
}

// Retrouve une fiche à partir de son id du musée 3D (ex. « medicine-crispr »)
export function ficheDepuisId(id: string): Fiche | undefined {
  return toutesLesFiches.find((fiche) => fiche.id === id)
}

// Adresse de la page d'une fiche
export function adresseFiche(fiche: Fiche): string {
  return `/salles/${fiche.aile.slug}/${fiche.slug}`
}

// Fiches précédente et suivante dans la même aile (undefined au début ou à la fin)
export function fichesVoisines(fiche: Fiche): { precedente?: Fiche; suivante?: Fiche } {
  const liste = fichesParAile[fiche.aile.id]
  const position = liste.findIndex((f) => f.id === fiche.id)
  return { precedente: liste[position - 1], suivante: liste[position + 1] }
}

// Année « repère » d'une fiche, pour la placer sur la frise 2006 → 2046 :
// - histoire : la première année de la date qui tombe dans la période de la fiche
//   (« Juin 2012 » → 2012 ; « 2005 · 2 décembre 2020 », période 2016–2026 → 2020) ;
// - avenir : le milieu de la période (2026–2036 → 2031).
export function anneeRepere(fiche: Exhibition): number {
  const debut = Number(fiche.period.slice(0, 4))
  const fin = debut + 10
  if (fiche.isProjection) return debut + 5
  // Toutes les années à 4 chiffres écrites dans la date
  const annees = (fiche.yearLabel.match(/\d{4}/g) ?? []).map(Number)
  return annees.find((annee) => annee >= debut && annee <= fin) ?? debut
}

// Nombre de fiches de chaque aile (pour la liste des salles)
export function nombreDeFiches(aile: Aile): number {
  return fichesParAile[aile.id].length
}
