// Pages chargées à la demande (React.lazy).
// Elles affichent les 104 fiches du musée (contenu/fiches.ts), un texte assez
// lourd : on ne le télécharge que lorsqu'on ouvre l'une de ces pages.
// Le Hall, lui, reste léger (il n'a besoin que de la liste des ailes).
import { lazy } from 'react'

export const ListeSalles = lazy(() => import('./pages/ListeSalles'))
export const DetailSalle = lazy(() => import('./pages/DetailSalle'))
export const DetailFiche = lazy(() => import('./pages/DetailFiche'))
export const Visite = lazy(() => import('./pages/Visite'))
