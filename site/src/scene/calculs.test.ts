// Tests des calculs des scènes 3D et de la préférence « pause »
import { describe, expect, it } from 'vitest'
import {
  ANNEES,
  avancerZ,
  boucler,
  depuisOrientation,
  elanDefilement,
  inclinaison,
  LONGUEUR_TUNNEL,
  nombreParticules,
  opaciteAnnee,
  opaciteTunnel,
  ELLIPSE_ANNEES,
  relevementPortail,
  opaciteHorsTexte,
  largeurAnnee,
  pixelRatio,
  positionAnnee,
  progressionHero,
  RAYON_PORTAIL,
  rayonParticule,
  VITESSE_BASE,
  VITESSE_MAX,
  vitesseTunnel,
} from './calculs'
import { CLE_ANIMATION, ecrirePause, lirePause, type Stockage } from './preferences'

describe('performance', () => {
  it('densité de pixels plafonnée à 1,5', () => {
    expect(pixelRatio(1)).toBe(1)
    expect(pixelRatio(3)).toBe(1.5)
    expect(pixelRatio(Number.NaN)).toBe(1)
    expect(pixelRatio(0)).toBe(1)
  })

  it('moins de particules sur mobile', () => {
    expect(nombreParticules(390, 800, 'tunnel')).toBe(1500)
    expect(nombreParticules(1280, 800, 'tunnel')).toBe(5120) // 1280 × 800 / 200
    expect(nombreParticules(3840, 2160, 'tunnel')).toBe(6000) // plafond
    expect(nombreParticules(390, 800, 'poussiere')).toBe(150)
    expect(nombreParticules(1280, 800, 'poussiere')).toBeLessThanOrEqual(450)
    expect(nombreParticules(1280, 800, 'poussiere')).toBeGreaterThanOrEqual(250)
  })
})

describe('vitesse selon le défilement', () => {
  it('vitesse de base en haut de page, plus rapide en descendant ou en défilant vite', () => {
    expect(vitesseTunnel(0, 0)).toBe(VITESSE_BASE)
    expect(vitesseTunnel(0.5, 0)).toBeGreaterThan(VITESSE_BASE)
    expect(vitesseTunnel(0, 1)).toBeGreaterThan(vitesseTunnel(0, 0.2))
  })

  it('jamais plus de VITESSE_MAX fois la vitesse de base', () => {
    expect(vitesseTunnel(1, 1)).toBe(VITESSE_BASE * VITESSE_MAX)
    expect(vitesseTunnel(5, 9)).toBe(VITESSE_BASE * VITESSE_MAX)
  })

  it('élan : 0 sans défilement, 1 pour un défilement rapide (dans les deux sens)', () => {
    expect(elanDefilement(0)).toBe(0)
    expect(elanDefilement(30)).toBe(0.5)
    expect(elanDefilement(-300)).toBe(1)
  })

  it('progression dans le hero et fondu du tunnel', () => {
    expect(progressionHero(0, 800)).toBe(0)
    expect(progressionHero(200, 800)).toBe(0.5)
    expect(progressionHero(2000, 800)).toBe(1)
    expect(progressionHero(100, 0)).toBe(0)
    expect(opaciteTunnel(0, 800)).toBe(1)
    expect(opaciteTunnel(900, 800)).toBe(0) // hero dépassé : le tunnel a disparu
  })
})

describe('portail vers 2046', () => {
  it('en haut, chaque particule garde son rayon ; en bas, toutes rejoignent l’anneau', () => {
    expect(rayonParticule(8, 0)).toBe(8)
    expect(rayonParticule(8, 1)).toBeCloseTo(RAYON_PORTAIL)
    expect(rayonParticule(2, 1)).toBeCloseTo(RAYON_PORTAIL)
    expect(relevementPortail(0)).toBe(0)
    expect(relevementPortail(1)).toBeCloseTo(0.16)
    const milieu = rayonParticule(8, 0.7)
    expect(milieu).toBeLessThan(8)
    expect(milieu).toBeGreaterThan(RAYON_PORTAIL)
  })
})

describe('années dans le tunnel', () => {
  it('réparties sur toute la longueur, devant la caméra, dans l’ordre', () => {
    const positions = ANNEES.map((_, i) => positionAnnee(i, ANNEES.length))
    for (const p of positions) {
      expect(p.z).toBeLessThan(0)
      expect(p.z).toBeGreaterThanOrEqual(-LONGUEUR_TUNNEL)
    }
    // de plus en plus loin : 2006 passe en premier, 2046 en dernier
    for (let i = 1; i < positions.length; i++) {
      expect(positions[i].z).toBeLessThan(positions[i - 1].z)
    }
    expect(positions[positions.length - 1].z).toBe(-LONGUEUR_TUNNEL)
  })

  it('jamais au centre (le titre reste dégagé) ni deux fois au même endroit', () => {
    const positions = ANNEES.map((_, i) => positionAnnee(i, ANNEES.length))
    // chaque année est sur l'ellipse (x/6)² + (y/2,2)² = 1, loin du centre
    for (const p of positions) expect((p.x / ELLIPSE_ANNEES.x) ** 2 + (p.y / ELLIPSE_ANNEES.y) ** 2).toBeCloseTo(1)
    // sur un écran large (format 1,6), l'ellipse s'élargit d'autant
    const large = positionAnnee(0, ANNEES.length, 1.6)
    expect(large.x).toBeCloseTo(ELLIPSE_ANNEES.x * 1.6)
    expect(largeurAnnee(1.6)).toBe(3)
    expect(largeurAnnee(0.45)).toBe(1.5)
    const angles = new Set(positions.map((p) => Math.atan2(p.y, p.x).toFixed(2)))
    expect(angles.size).toBe(positions.length)
  })

  it('invisibles dans la colonne du texte, visibles sur les côtés', () => {
    expect(opaciteHorsTexte(0)).toBe(0)
    expect(opaciteHorsTexte(0.5)).toBe(0)
    expect(opaciteHorsTexte(-0.9)).toBe(1)
    expect(opaciteHorsTexte(0.9)).toBe(1)
  })

  it('le tunnel boucle : ce qui dépasse la caméra repart au fond', () => {
    expect(avancerZ(-10, 4)).toBe(-6)
    expect(avancerZ(-1, 3)).toBe(2 - LONGUEUR_TUNNEL)
  })

  it('une année est invisible au fond et près de la caméra, visible au milieu', () => {
    expect(opaciteAnnee(-LONGUEUR_TUNNEL)).toBe(0)
    expect(opaciteAnnee(-1)).toBe(0)
    expect(opaciteAnnee(-60)).toBe(0) // trop loin : encore invisible
    expect(opaciteAnnee(-15)).toBe(1)
  })
})

describe('interaction', () => {
  it('la caméra s’incline doucement et reste bornée', () => {
    expect(inclinaison(0, 0)).toEqual({ rotX: 0, rotY: -0 })
    const fort = inclinaison(5, -5)
    expect(fort.rotX).toBeCloseTo(-0.12)
    expect(fort.rotY).toBeCloseTo(-0.18)
  })

  it('inclinaison du téléphone convertie entre -1 et 1', () => {
    expect(depuisOrientation(45, 0)).toEqual({ x: 0, y: 0 })
    expect(depuisOrientation(null, null)).toEqual({ x: 0, y: 0 })
    expect(depuisOrientation(120, -90)).toEqual({ x: -1, y: 1 })
  })

  it('boucler garde la poussière dans sa boîte', () => {
    expect(boucler(0, 10)).toBe(0)
    expect(boucler(6, 10)).toBe(-4)
    expect(boucler(-6, 10)).toBe(4)
  })
})

describe('préférence « animation en pause »', () => {
  function faux(depart: Record<string, string> = {}): Stockage {
    const d = { ...depart }
    return { getItem: (c) => d[c] ?? null, setItem: (c, v) => void (d[c] = v) }
  }
  const enPanne: Stockage = {
    getItem: () => {
      throw new Error('refusé')
    },
    setItem: () => {
      throw new Error('plein')
    },
  }

  it('par défaut : pas de pause (stockage vide, absent, en panne ou valeur bizarre)', () => {
    expect(lirePause(faux())).toBe(false)
    expect(lirePause(null)).toBe(false)
    expect(lirePause(enPanne)).toBe(false)
    expect(lirePause(faux({ [CLE_ANIMATION]: '{bizarre' }))).toBe(false)
  })

  it('sauvegarde puis relecture', () => {
    const s = faux()
    expect(ecrirePause(s, true)).toBe(true)
    expect(lirePause(s)).toBe(true)
    ecrirePause(s, false)
    expect(lirePause(s)).toBe(false)
    expect(ecrirePause(enPanne, true)).toBe(false)
    expect(ecrirePause(null, true)).toBe(false)
  })
})
