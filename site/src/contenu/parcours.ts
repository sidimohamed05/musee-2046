// Le parcours de la visite guidée (/visite).
// La visite guidée du musée 3D (Lumen) s'arrête devant les 6 ailes, pas devant
// des fiches : on ne peut donc pas la reprendre telle quelle. On prend ici,
// dans chaque aile, une fiche « histoire vérifiée » et une fiche « projection
// ou scénario », soit 12 étapes, puis on les range de 2006 à 2046.
import { anneeRepere, ficheDepuisId, type Fiche } from './fiches'

// Les fiches choisies (ids du musée 3D), deux par aile.
// Pour changer le parcours, il suffit de changer cette liste.
export const ETAPES_CHOISIES = [
  'medicine-sequencing', // I · 2006 : lire un génome devient un examen médical
  'medicine-therapies-for-all', // I · scénario 2046 : des thérapies pour tous ?
  'technology-ni2018-cockpit', // II · 2018 : défi Nuit de l'Info, l'explorateur du Namib
  'technology-agents', // II · projection 2036 : les assistants numériques autonomes
  'environment-ni2020-surfers', // III · 2020 : défi Nuit de l'Info, les surfeurs sentinelles
  'environment-year-round-water', // III · scénario 2046 : l'eau suivie toute l'année
  'space-jwst', // IV · 2021 : le télescope James Webb
  'space-lunar-base', // IV · scénario 2046 : une base lunaire habitée
  'society-moocs', // V · 2012 : les cours en ligne ouverts à tous
  'society-media-literacy', // V · projection 2036 : apprendre à vérifier
  'energy-solar-pv', // VI · années 2010 : le solaire photovoltaïque
  'energy-microgrids', // VI · projection 2036 : les micro-réseaux autonomes
]

// Les étapes, dans l'ordre chronologique (à année égale, on garde l'ordre des ailes).
// .flatMap : une fiche introuvable (id mal écrit) est simplement ignorée ;
// le test « parcours » vérifie qu'il n'y en a aucune.
export const etapesVisite: Fiche[] = ETAPES_CHOISIES.flatMap((id) => {
  const fiche = ficheDepuisId(id)
  return fiche ? [fiche] : []
}).sort((a, b) => anneeRepere(a) - anneeRepere(b))
