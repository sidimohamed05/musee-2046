import { createElement } from 'react'
import type { LucideProps } from 'lucide-react'
import type { Invention, Salle } from '../data/salles'
import { iconeInvention, iconeSalle } from './musee'

// Petits composants qui affichent l'icône d'une salle ou d'une œuvre.
// Les icônes sont décoratives : aria-hidden les cache aux lecteurs d'écran.

export function IconeSalle({ salle, ...props }: { salle: Salle } & LucideProps) {
  return createElement(iconeSalle(salle), { 'aria-hidden': true, strokeWidth: 1.25, ...props })
}

export function IconeOeuvre({ invention, ...props }: { invention: Invention } & LucideProps) {
  return createElement(iconeInvention(invention), { 'aria-hidden': true, strokeWidth: 1.25, ...props })
}
