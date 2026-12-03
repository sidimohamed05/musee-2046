// Tests de l'état du musée (musee.ts) et de la simulation commune (simulationMusee.ts)
import { describe, expect, it } from 'vitest'
import { ailes } from '../contenu/ailes'
import { configDe } from './config'
import { etatDuMusee, niveauSalle, salleLaPlusCalme, type ResumeSalle } from './musee'
import { creerAlea, etatInitial, type EtatSentinelle, type Mesures } from './simulateur'
import { avancerMusee, demarrerMusee, depassementDans, MINUTE_ARRIVEE, TAILLE_HISTORIQUE } from './simulationMusee'

// Les 6 ailes, comme le musée les simule : id = slug, nom = nom court
const salles = ailes.map((aile) => ({ id: aile.slug, nom: aile.nomCourt }))

// Fabrique un état de Sentinelle avec des mesures choisies
// (par défaut : les valeurs cibles de la salle, salle presque vide → tout est normal)
function etatAvec(idSalle: string, mesures: Partial<Mesures> = {}): EtatSentinelle {
  const config = configDe(idSalle)
  const etat = etatInitial(config, creerAlea(1))
  return {
    ...etat,
    mesures: {
      temperature: config.temperatureCible,
      humidite: config.humiditeCible,
      co2: 600,
      visiteurs: 10,
      ...mesures,
    },
  }
}

// Fabrique rapidement un résumé de salle
function resume(id: string, tauxRemplissage: number, niveau: ResumeSalle['niveau']): ResumeSalle {
  return { id, nom: id, visiteurs: 0, tauxRemplissage, niveau }
}

describe('niveauSalle', () => {
  const config = configDe('energie')

  it('est normal quand les 4 mesures sont normales', () => {
    expect(niveauSalle(etatAvec('energie'), config)).toBe('normal')
  })

  it('prend le pire niveau des 4 mesures', () => {
    // CO₂ entre 1000 et 1400 ppm → attention
    expect(niveauSalle(etatAvec('energie', { co2: 1100 }), config)).toBe('attention')
    // CO₂ en attention + salle pleine (80/80) en alerte → alerte
    expect(niveauSalle(etatAvec('energie', { co2: 1100, visiteurs: 80 }), config)).toBe('alerte')
    // Température très loin de la cible → alerte, même si le reste est normal
    expect(niveauSalle(etatAvec('energie', { temperature: 30 }), config)).toBe('alerte')
  })
})

describe('etatDuMusee', () => {
  it('résume chaque salle : visiteurs, taux de remplissage, niveau', () => {
    const etats = {
      medecine: etatAvec('medecine', { visiteurs: 45 }), // 45 / 45 → pleine, alerte
      technologie: etatAvec('technologie', { visiteurs: 0, co2: 1100 }),
      environnement: etatAvec('environnement', { visiteurs: 17 }), // 17 / 85
      espace: etatAvec('espace', { visiteurs: 30 }), // 30 / 120
      societe: etatAvec('societe', { visiteurs: 25 }), // 25 / 100
      energie: etatAvec('energie', { visiteurs: 40 }), // 40 / 80
    }
    const musee = etatDuMusee(salles, etats)

    // Les 6 ailes, dans l'ordre du musée (I à VI)
    expect(musee.map((s) => s.id)).toEqual(['medecine', 'technologie', 'environnement', 'espace', 'societe', 'energie'])
    expect(musee[5]).toEqual({ id: 'energie', nom: 'Énergie', visiteurs: 40, tauxRemplissage: 0.5, niveau: 'normal' })
    expect(musee[0].tauxRemplissage).toBe(1)
    expect(musee[0].niveau).toBe('alerte')
    expect(musee[1].niveau).toBe('attention')
    expect(musee[2].tauxRemplissage).toBe(0.2)
    expect(musee[3].tauxRemplissage).toBe(0.25)
    expect(musee[4].niveau).toBe('normal')
  })

  it('ignore une salle qui n’a pas d’état', () => {
    const musee = etatDuMusee(salles, { espace: etatAvec('espace') })
    expect(musee.map((s) => s.id)).toEqual(['espace'])
  })
})

describe('salleLaPlusCalme', () => {
  const musee = [
    resume('energie', 0.5, 'normal'),
    resume('medecine', 0.1, 'attention'), // la moins remplie, mais pas en niveau normal
    resume('espace', 0.3, 'normal'),
    resume('technologie', 0.9, 'alerte'),
  ]

  it('choisit la salle normale la moins remplie', () => {
    expect(salleLaPlusCalme(musee)?.id).toBe('espace')
  })

  it('exclut la salle demandée (par exemple celle où l’on se trouve)', () => {
    expect(salleLaPlusCalme(musee, 'espace')?.id).toBe('energie')
  })

  it('prend la moins grave s’il n’y a aucune salle normale', () => {
    const sansNormale = [resume('a', 0.2, 'alerte'), resume('b', 0.8, 'attention'), resume('c', 0.5, 'attention')]
    expect(salleLaPlusCalme(sansNormale)?.id).toBe('c')
  })

  it('toutes les salles en alerte : la moins remplie, sans la salle exclue', () => {
    const enAlerte = [
      resume('energie', 0.95, 'alerte'),
      resume('medecine', 1.1, 'alerte'),
      resume('espace', 0.92, 'alerte'),
      resume('technologie', 1.0, 'alerte'),
    ]
    expect(salleLaPlusCalme(enAlerte)?.id).toBe('espace')
    expect(salleLaPlusCalme(enAlerte, 'espace')?.id).toBe('energie')
  })

  it('renvoie undefined s’il ne reste aucune salle', () => {
    expect(salleLaPlusCalme([])).toBeUndefined()
    expect(salleLaPlusCalme([resume('energie', 0.5, 'normal')], 'energie')).toBeUndefined()
  })
})

describe('simulation commune des salles', () => {
  const ids = salles.map((s) => s.id)

  it('démarre toutes les salles à 10 h 00 avec une courbe de 60 points', () => {
    const musee = demarrerMusee(ids, creerAlea(7))
    expect(musee.minute).toBe(MINUTE_ARRIVEE)
    for (const id of ids) {
      expect(musee.salles[id].etat.minute).toBe(MINUTE_ARRIVEE)
      expect(musee.salles[id].historique.length).toBeLessThanOrEqual(TAILLE_HISTORIQUE)
      expect(musee.salles[id].historique.length).toBeGreaterThan(50) // quelques coupures réseau possibles
    }
  })

  it('un tick fait avancer toutes les salles de la même minute', () => {
    let musee = demarrerMusee(ids, creerAlea(7))
    for (let i = 0; i < 30; i++) musee = avancerMusee(musee, creerAlea(i))
    expect(musee.minute).toBe(MINUTE_ARRIVEE + 30)
    for (const id of ids) expect(musee.salles[id].etat.minute).toBe(musee.minute)
  })

  it('un dépassement ne touche que sa salle, immédiatement, sans avancer l’heure', () => {
    const musee = demarrerMusee(ids, creerAlea(7))
    const apres = depassementDans(musee, 'medecine')

    expect(apres.minute).toBe(musee.minute)
    expect(niveauSalle(apres.salles.medecine.etat, configDe('medecine'))).toBe('alerte')
    expect(apres.salles.energie).toBe(musee.salles.energie) // objet inchangé
    expect(musee.salles.medecine.etat.incident).toBeNull() // l'ancien état n'est pas modifié (fonction pure)
  })

  it('un dépassement dans une salle inconnue ne change rien', () => {
    const musee = demarrerMusee(ids, creerAlea(7))
    expect(depassementDans(musee, 'cuisine')).toBe(musee)
  })
})
