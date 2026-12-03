import { createElement } from 'react'
import { BrainCircuit, Dna, GraduationCap, Leaf, Rocket, Zap, type LucideIcon, type LucideProps } from 'lucide-react'
import type { RoomId } from '../contenu/ailes'

// Une icône SVG par aile du musée (icônes lucide, dessinées au trait).
const ICONES_AILES: Record<RoomId, LucideIcon> = {
  medicine: Dna, // I · Médecine : la double hélice de l'ADN
  technology: BrainCircuit, // II · Technologie et IA
  environment: Leaf, // III · Environnement et climat
  space: Rocket, // IV · Espace et exploration
  society: GraduationCap, // V · Société et éducation
  energy: Zap, // VI · Énergie
}

// Affiche l'icône d'une aile. Elle est décorative : aria-hidden la cache aux lecteurs d'écran
// (le nom de l'aile est toujours écrit à côté).
export function IconeAile({ id, ...props }: { id: RoomId } & LucideProps) {
  return createElement(ICONES_AILES[id], { 'aria-hidden': true, strokeWidth: 1.25, ...props })
}
