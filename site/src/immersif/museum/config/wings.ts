import type { RoomId } from '../../../contenu/donnees/types'

/**
 * Architectural identity of each exhibition wing as it appears from the
 * Grand Rotunda. Accents are deliberately desaturated "material temperatures"
 * rather than neon colours: they tint the portal light, never the building.
 */
export interface WingIdentity {
  numeral: string
  /** Short inscription carved above the portal. */
  inscription: string
  /** Light colour that spills from the wing into the rotunda. */
  light: string
  /** Darker tone used for the vestibule interior. */
  shade: string
}

export const WING_IDENTITY: Record<RoomId, WingIdentity> = {
  medicine: { numeral: 'I', inscription: 'Médecine et santé humaine', light: '#62e6d4', shade: '#06201d' },
  technology: { numeral: 'II', inscription: 'Technologie et intelligence artificielle', light: '#4f8dff', shade: '#081430' },
  environment: { numeral: 'III', inscription: 'Environnement et climat', light: '#6ee08f', shade: '#0a2212' },
  space: { numeral: 'IV', inscription: 'Espace et exploration', light: '#9a7cff', shade: '#120c2c' },
  society: { numeral: 'V', inscription: 'Société et éducation', light: '#ffb46b', shade: '#2a1607' },
  energy: { numeral: 'VI', inscription: 'Énergie et vie du futur', light: '#ffd75e', shade: '#272005' },
}

/**
 * 2046 palette: deep graphite, silver and luminous white, with electric blue,
 * cyan and violet as the colours of light; warm accents used sparingly.
 */
export const PALETTE = {
  void: '#05070b',
  fog: '#070a10',
  concrete: '#3a404a',
  stone: '#12161c',
  stoneLight: '#2a313b',
  bronze: '#c7ccd4',
  bronzeDark: '#4a515c',
  warmLight: '#e8f4ff',
  daylight: '#eef5ff',
  signal: '#5fe1ff',
  electric: '#3d7bff',
  violet: '#8a6cff',
  warm: '#ffb46b',
} as const
