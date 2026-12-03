// Tests du simulateur de la Sentinelle (lancer avec : npm run test)
import { describe, expect, it } from 'vitest'
import { configsSalles, FERMETURE, OUVERTURE, type ConfigSalle } from './config'
import { evaluerNiveau, niveauxDe } from './indicateurs'
import { ajouterAuJournal, TAILLE_JOURNAL } from './journal'
import {
  creerAlea,
  declencherIncident,
  etapeSuivante,
  etatInitial,
  hysteresis,
  mettreAJourActions,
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
    const config = configsSalles.medecine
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

// --- Seuils, actions automatiques et incident --------------------------------------

// Fait avancer la simulation de "n" minutes à partir d'un état
function avancer(etat: EtatSentinelle, config: ConfigSalle, n: number, graine: number): EtatSentinelle {
  const alea = creerAlea(graine)
  let e = etat
  for (let i = 0; i < n; i++) e = etapeSuivante(e, config, alea)
  return e
}

describe('seuils', () => {
  it('CO₂ : 999 → normal, 1000 → attention, 1399 → attention, 1400 → alerte', () => {
    const config = configsSalles.energie
    expect(evaluerNiveau('co2', 999, config)).toBe('normal')
    expect(evaluerNiveau('co2', 1000, config)).toBe('attention')
    expect(evaluerNiveau('co2', 1399, config)).toBe('attention')
    expect(evaluerNiveau('co2', 1400, config)).toBe('alerte')
  })

  it('visiteurs : attention à 90 % de la capacité, alerte à 100 %', () => {
    const config = configsSalles.medecine // capacité 45 → attention dès 41 (40,5 arrondi), alerte dès 45
    expect(evaluerNiveau('visiteurs', 40, config)).toBe('normal')
    expect(evaluerNiveau('visiteurs', 41, config)).toBe('attention')
    expect(evaluerNiveau('visiteurs', 44, config)).toBe('attention')
    expect(evaluerNiveau('visiteurs', 45, config)).toBe('alerte')
  })

  it('température : plus stricte quand les œuvres sont fragiles, dans les deux sens', () => {
    const medecine = configsSalles.medecine // sensibilité forte, cible 19 °C : ±1 / ±2
    expect(evaluerNiveau('temperature', 19.9, medecine)).toBe('normal')
    expect(evaluerNiveau('temperature', 20, medecine)).toBe('attention')
    expect(evaluerNiveau('temperature', 21, medecine)).toBe('alerte')
    expect(evaluerNiveau('temperature', 17, medecine)).toBe('alerte') // trop froid aussi
    const espace = configsSalles.espace // sensibilité faible, cible 21 °C : ±3 / ±4
    expect(evaluerNiveau('temperature', 23, espace)).toBe('normal')
    expect(evaluerNiveau('temperature', 24, espace)).toBe('attention')
    expect(evaluerNiveau('temperature', 25, espace)).toBe('alerte')
  })

  it('humidité : écart à la cible selon la sensibilité', () => {
    const energie = configsSalles.energie // moyenne, cible 50 % : ±8 / ±12
    expect(evaluerNiveau('humidite', 57, energie)).toBe('normal')
    expect(evaluerNiveau('humidite', 58, energie)).toBe('attention')
    expect(evaluerNiveau('humidite', 38, energie)).toBe('alerte')
    const medecine = configsSalles.medecine // forte, cible 50 % : ±5 / ±10
    expect(evaluerNiveau('humidite', 55, medecine)).toBe('attention')
    expect(evaluerNiveau('humidite', 60, medecine)).toBe('alerte')
  })
})

describe('« Simuler un dépassement »', () => {
  for (const [id, config] of salles) {
    it(`met la salle ${id} en alerte immédiatement, sans attendre de tick`, () => {
      const etat = avancer(etatInitial(config, creerAlea(1)), config, 60, 1) // 10 h 00
      const apres = declencherIncident(etat, config)

      expect(apres.minute).toBe(etat.minute) // le temps n'a pas avancé
      const niveaux = niveauxDe(apres.mesures, config)
      expect(niveaux.co2).toBe('alerte')
      expect(niveaux.visiteurs).toBe('alerte')
      expect(apres.mesures.visiteurs).toBe(Math.round(config.visiteursMax * 1.2))
      expect(apres.actions.ventilation).toBe(true)
      expect(apres.actions.entreeRegulee).toBe(true)
      expect(apres.incident).not.toBeNull()
      expect(apres.nombreAlertes).toBeGreaterThan(etat.nombreAlertes)
      expect(apres.journal.some((e) => e.message.startsWith('Incident simulé'))).toBe(true)
      expect(apres.journal.some((e) => e.message.includes('Ventilation renforcée'))).toBe(true)
    })
  }

  it('revient à la normale tout seul : les actions s’arrêtent en moins d’une heure', () => {
    for (const [, config] of salles) {
      for (const graine of graines) {
        const etat = avancer(etatInitial(config, creerAlea(graine)), config, 120, graine) // 11 h 00
        const apres = avancer(declencherIncident(etat, config), config, 60, graine)
        expect(apres.incident).toBeNull()
        expect(apres.actions.ventilation).toBe(false)
        expect(apres.actions.entreeRegulee).toBe(false)
        expect(niveauxDe(apres.mesures, config).co2).not.toBe('alerte')
      }
    }
  })
})

describe('actions automatiques', () => {
  it('avec la ventilation renforcée, le CO₂ redescend sous 1000 ppm en moins de 30 ticks', () => {
    for (const [, config] of salles) {
      for (const graine of graines) {
        const alea = creerAlea(graine)
        let etat = avancer(etatInitial(config, creerAlea(graine)), config, 120, graine) // 11 h 00
        etat = {
          ...etat,
          mesures: { ...etat.mesures, co2: 1600 },
          actions: { ...etat.actions, ventilation: true },
          connectee: true,
        }
        let ticks = 0
        while (etat.mesures.co2 >= 1000 && ticks < 100) {
          etat = etapeSuivante(etat, config, alea)
          ticks++
        }
        expect(ticks).toBeLessThan(30)
      }
    }
  })

  it('hystérésis : s’allume au seuil d’alerte, s’éteint seulement sous le seuil d’attention', () => {
    expect(hysteresis(false, 'normal')).toBe(false)
    expect(hysteresis(false, 'attention')).toBe(false) // pas encore assez grave pour démarrer
    expect(hysteresis(false, 'alerte')).toBe(true) // démarre
    expect(hysteresis(true, 'attention')).toBe(true) // reste allumée entre les deux seuils
    expect(hysteresis(true, 'normal')).toBe(false) // s'arrête
  })

  it('hystérésis dans la simulation : la ventilation reste active entre 1000 et 1400 ppm', () => {
    const config = configsSalles.energie
    const eteinte = { ventilation: false, entreeRegulee: false, climatisation: false }
    const allumee = { ...eteinte, ventilation: true }
    const mesures = { temperature: 20, humidite: 50, co2: 1200, visiteurs: 10 } // CO₂ en « attention »
    const niveaux = niveauxDe(mesures, config)
    expect(niveaux.co2).toBe('attention')
    expect(mettreAJourActions(allumee, niveaux).ventilation).toBe(true)
    expect(mettreAJourActions(eteinte, niveaux).ventilation).toBe(false)

    // Et pendant une vraie descente après un incident : tant que le CO₂ n'est pas
    // repassé sous 1000 ppm, la ventilation ne s'arrête jamais (même entre 1000 et 1400).
    // (Après, il peut remonter un peu avec l'affluence de 11 h : c'est normal,
    // la ventilation ne redémarrera qu'au seuil d'alerte.)
    let etat = declencherIncident(avancer(etatInitial(config, creerAlea(3)), config, 120, 3), config)
    const alea = creerAlea(3)
    let passagesEntreLesSeuils = 0
    while (etat.mesures.co2 >= 1000) {
      expect(etat.actions.ventilation).toBe(true)
      if (etat.mesures.co2 < 1400) passagesEntreLesSeuils++
      etat = etapeSuivante(etat, config, alea)
    }
    expect(passagesEntreLesSeuils).toBeGreaterThan(0) // on a bien traversé la zone « attention »
    expect(etat.actions.ventilation).toBe(false) // et elle s'arrête une fois sous 1000 ppm
  })
})

describe('journal', () => {
  it('garde les 10 derniers événements, le plus récent en premier', () => {
    let journal = ajouterAuJournal([], [])
    for (let minute = 0; minute < 15; minute++) {
      journal = ajouterAuJournal(journal, [{ minute, gravite: 'info', message: `événement ${minute}` }])
    }
    expect(journal).toHaveLength(TAILLE_JOURNAL)
    expect(journal[0].minute).toBe(14)
    expect(journal[9].minute).toBe(5)
  })
})
