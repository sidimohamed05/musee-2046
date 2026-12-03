// Tests du simulateur de la Sentinelle (lancer avec : npm run test)
import { describe, expect, it } from 'vitest'
import { configsSalles, FERMETURE, OUVERTURE, type ConfigSalle } from './config'
import {
  creerAlea,
  etapeSuivante,
  etatInitial,
  profilAffluence,
  type EtatSentinelle,
} from './simulateur'

// Simule une journée complète (600 ticks = 600 minutes, de 9 h à 19 h)
// et renvoie la liste des états, en commençant par l'état initial.
function simulerJournee(config: ConfigSalle, graine: number): EtatSentinelle[] {
  const alea = creerAlea(graine)
  const etats = [etatInitial(config, alea)]
  for (let i = 0; i < 600; i++) {
    etats.push(etapeSuivante(etats[etats.length - 1], config, alea))
  }
  return etats
}

// Moyenne des visiteurs entre deux heures (en minutes)
function moyenneVisiteurs(etats: EtatSentinelle[], debut: number, fin: number): number {
  const choisis = etats.filter((e) => e.minute >= debut && e.minute <= fin)
  const total = choisis.reduce((somme, e) => somme + e.mesures.visiteurs, 0)
  return total / choisis.length
}

// On teste chaque salle avec plusieurs graines (= plusieurs journées différentes)
const salles = Object.entries(configsSalles)
const graines = [1, 2, 3, 42, 2046]

describe('simulateur de la Sentinelle', () => {
  for (const [id, config] of salles) {
    describe(`salle ${id}`, () => {
      it('garde des valeurs réalistes pendant 600 ticks', () => {
        for (const graine of graines) {
          for (const etat of simulerJournee(config, graine)) {
            const m = etat.mesures
            expect(m.temperature).toBeGreaterThan(15)
            expect(m.temperature).toBeLessThan(28)
            expect(m.humidite).toBeGreaterThanOrEqual(30)
            expect(m.humidite).toBeLessThanOrEqual(70)
            expect(m.co2).toBeGreaterThanOrEqual(400)
            expect(m.co2).toBeLessThan(2000)
            expect(Number.isInteger(m.visiteurs)).toBe(true)
            expect(m.visiteurs).toBeGreaterThanOrEqual(0)
            expect(m.visiteurs).toBeLessThanOrEqual(config.visiteursMax * 1.5)
            expect(etat.batterie).toBeGreaterThanOrEqual(0)
            expect(etat.batterie).toBeLessThanOrEqual(100)
          }
        }
      })

      it('ne fait pas varier brusquement le CO₂ et la température entre deux ticks', () => {
        for (const graine of graines) {
          const etats = simulerJournee(config, graine)
          for (let i = 1; i < etats.length; i++) {
            const avant = etats[i - 1].mesures
            const apres = etats[i].mesures
            expect(Math.abs(apres.co2 - avant.co2)).toBeLessThan(80) // ppm par minute
            expect(Math.abs(apres.temperature - avant.temperature)).toBeLessThan(0.2) // °C par minute
          }
        }
      })

      it('a plus de visiteurs vers 11 h qu’à 9 h', () => {
        for (const graine of graines) {
          const etats = simulerJournee(config, graine)
          const matin = moyenneVisiteurs(etats, 9 * 60, 9 * 60 + 30)
          const onzeHeures = moyenneVisiteurs(etats, 10 * 60 + 45, 11 * 60 + 15)
          expect(onzeHeures).toBeGreaterThan(matin)
        }
      })
    })
  }

  it('suit une courbe de journée : pics à 11 h et 15 h, creux à midi et à la fermeture', () => {
    expect(profilAffluence(11 * 60)).toBeGreaterThan(profilAffluence(9 * 60))
    expect(profilAffluence(11 * 60)).toBeGreaterThan(profilAffluence(13 * 60))
    expect(profilAffluence(15 * 60)).toBeGreaterThan(profilAffluence(13 * 60))
    expect(profilAffluence(FERMETURE)).toBe(0)
  })

  it('recommence une nouvelle journée à 9 h après 19 h', () => {
    const config = configsSalles.energie
    const etats = simulerJournee(config, 7)
    expect(etats[600].minute).toBe(FERMETURE)
    const lendemain = etapeSuivante(etats[600], config, creerAlea(7))
    expect(lendemain.minute).toBe(OUVERTURE)
    expect(lendemain.batterie).toBe(100)
  })

  it('est une fonction pure : même graine → même résultat, état d’origine intact', () => {
    const config = configsSalles.sante
    const etat = etatInitial(config, creerAlea(5))
    const copie = structuredClone(etat)
    const a = etapeSuivante(etat, config, creerAlea(9))
    const b = etapeSuivante(etat, config, creerAlea(9))
    expect(a).toEqual(b)
    expect(etat).toEqual(copie) // l'état de départ n'a pas été modifié
  })

  it('fait parfois venir un groupe scolaire', () => {
    const config = configsSalles.espace
    let groupesVus = 0
    for (let graine = 0; graine < 20; graine++) {
      if (simulerJournee(config, graine).some((e) => e.groupeScolaire !== null)) groupesVus++
    }
    expect(groupesVus).toBeGreaterThan(0)
  })
})
