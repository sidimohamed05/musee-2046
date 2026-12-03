// Petits outils d'affichage communs à tout le musée :
// icônes des salles et des œuvres, numéros romains, numéros d'inventaire.
// (Les données elles-mêmes restent dans src/data/salles.ts.)
import {
  Atom,
  BatteryCharging,
  BrainCircuit,
  Cpu,
  Dna,
  Hand,
  Landmark,
  Orbit,
  Rocket,
  ScanHeart,
  Scissors,
  Smartphone,
  Sprout,
  Sun,
  Syringe,
  Telescope,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { salles, type Invention, type Salle } from '../data/salles'

// Icône de chaque salle (clé = id de la salle)
const iconesSalles: Record<string, LucideIcon> = {
  energie: Zap,
  sante: Dna,
  espace: Orbit,
  numerique: Cpu,
}

// Icône de chaque œuvre (clé = nom de l'invention)
const iconesInventions: Record<string, LucideIcon> = {
  'Cellules solaires en pérovskite': Sun,
  'Ignition de la fusion nucléaire': Atom,
  'Batterie au sel de mer recyclable': BatteryCharging,
  'Ciseaux génétiques CRISPR-Cas9': Scissors,
  'Vaccins à ARN messager': Syringe,
  'Patch de diagnostic universel': ScanHeart,
  'Atterrissage d’une fusée réutilisable': Rocket,
  'Télescope spatial James Webb': Telescope,
  'Serre lunaire autonome': Sprout,
  'Smartphone à écran tactile grand public': Smartphone,
  'AlphaFold : prédire la forme des protéines': BrainCircuit,
  'Traducteur universel en langue des signes': Hand,
}

// Si une salle ou une œuvre n'a pas d'icône, on affiche un bâtiment de musée
export function iconeSalle(salle: Salle): LucideIcon {
  return iconesSalles[salle.id] ?? Landmark
}
export function iconeInvention(invention: Invention): LucideIcon {
  return iconesInventions[invention.nom] ?? Landmark
}

// Numéro romain d'une salle à partir de sa position (0 → "I", 1 → "II"…)
const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
export function numeroSalle(salle: Salle): string {
  const position = salles.findIndex((s) => s.id === salle.id)
  return ROMAINS[position] ?? String(position + 1)
}

// Toutes les œuvres du musée, avec leur salle et leur numéro d'inventaire.
// Les numéros suivent l'ordre des salles : N° 01, N° 02… N° 12.
export type Oeuvre = { invention: Invention; salle: Salle; numero: string }

export const oeuvres: Oeuvre[] = salles
  .flatMap((salle) => salle.inventions.map((invention) => ({ invention, salle })))
  .map((oeuvre, index) => ({ ...oeuvre, numero: String(index + 1).padStart(2, '0') }))

// Retrouve le numéro d'inventaire d'une invention
export function numeroInventaire(invention: Invention): string {
  return oeuvres.find((o) => o.invention === invention)?.numero ?? '00'
}
