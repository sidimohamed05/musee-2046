// Tests des réglages de Lumen (lecture / écriture dans un faux stockage)
import { describe, expect, it } from 'vitest'
import {
  CLE_REGLAGES,
  ecrireReglages,
  lireReglages,
  peutParler,
  REGLAGES_PAR_DEFAUT,
  type Reglages,
  type Stockage,
} from './reglages'

// Faux localStorage : un simple dictionnaire en mémoire
function fauxStockage(depart: Record<string, string> = {}): Stockage & { donnees: Record<string, string> } {
  const donnees = { ...depart }
  return {
    donnees,
    getItem: (cle) => donnees[cle] ?? null,
    setItem: (cle, valeur) => {
      donnees[cle] = valeur
    },
  }
}

// Faux stockage qui plante à chaque utilisation (navigation privée, quota dépassé…)
const stockageEnPanne: Stockage = {
  getItem: () => {
    throw new Error('accès refusé')
  },
  setItem: () => {
    throw new Error('quota dépassé')
  },
}

describe('lireReglages', () => {
  it('valeurs par défaut si le stockage est vide', () => {
    expect(lireReglages(fauxStockage())).toEqual(REGLAGES_PAR_DEFAUT)
  })

  it('valeurs par défaut si le stockage est absent', () => {
    expect(lireReglages(null)).toEqual(REGLAGES_PAR_DEFAUT)
  })

  it('valeurs par défaut si le JSON est invalide', () => {
    expect(lireReglages(fauxStockage({ [CLE_REGLAGES]: '{pas du json' }))).toEqual(REGLAGES_PAR_DEFAUT)
    expect(lireReglages(fauxStockage({ [CLE_REGLAGES]: '42' }))).toEqual(REGLAGES_PAR_DEFAUT)
    expect(lireReglages(fauxStockage({ [CLE_REGLAGES]: 'null' }))).toEqual(REGLAGES_PAR_DEFAUT)
  })

  it('niveau inconnu → niveau par défaut, les autres champs valides sont gardés', () => {
    const texte = JSON.stringify({ niveau: 'hurlante', silence: true, reduite: 'oui' })
    const reglages = lireReglages(fauxStockage({ [CLE_REGLAGES]: texte }))
    expect(reglages.niveau).toBe('normale')
    expect(reglages.silence).toBe(true) // valide : gardé
    expect(reglages.reduite).toBe(false) // « oui » n'est pas un booléen : valeur par défaut
  })

  it('« voix » est relu correctement (activée ou coupée)', () => {
    for (const voix of [true, false]) {
      const texte = JSON.stringify({ ...REGLAGES_PAR_DEFAUT, voix })
      expect(lireReglages(fauxStockage({ [CLE_REGLAGES]: texte })).voix).toBe(voix)
    }
    // une valeur qui n'est pas un booléen → voix coupée
    expect(lireReglages(fauxStockage({ [CLE_REGLAGES]: JSON.stringify({ voix: 'fort' }) })).voix).toBe(false)
  })

  it('ancien format, sans « voix » : voix coupée, les autres réglages sont gardés', () => {
    const ancien = JSON.stringify({ reduite: true, silence: false, niveau: 'bavarde', modeClippy: false, dejaAccueilli: true })
    expect(lireReglages(fauxStockage({ [CLE_REGLAGES]: ancien }))).toEqual({
      reduite: true,
      silence: false,
      niveau: 'bavarde',
      modeClippy: false,
      dejaAccueilli: true,
      voix: false,
    })
  })

  it('valeurs par défaut si le stockage lève une erreur', () => {
    expect(lireReglages(stockageEnPanne)).toEqual(REGLAGES_PAR_DEFAUT)
  })
})

describe('ecrireReglages', () => {
  it('une sauvegarde puis une relecture redonnent les mêmes réglages', () => {
    const stockage = fauxStockage()
    const reglages: Reglages = { reduite: true, silence: true, niveau: 'bavarde', modeClippy: true, dejaAccueilli: true, voix: true }
    expect(ecrireReglages(stockage, reglages)).toBe(true)
    expect(Object.keys(stockage.donnees)).toEqual([CLE_REGLAGES])
    expect(lireReglages(stockage)).toEqual(reglages)
  })

  it('renvoie false sans planter si le stockage est absent ou en panne', () => {
    expect(ecrireReglages(null, REGLAGES_PAR_DEFAUT)).toBe(false)
    expect(ecrireReglages(stockageEnPanne, REGLAGES_PAR_DEFAUT)).toBe(false)
  })
})

describe('peutParler', () => {
  const r = (modif: Partial<Reglages>): Reglages => ({ ...REGLAGES_PAR_DEFAUT, ...modif })

  it('ne parle jamais en silence', () => {
    expect(peutParler(r({ silence: true, niveau: 'bavarde' }), 'attention')).toBe(false)
  })

  it('en mode discret, ne signale que les problèmes', () => {
    expect(peutParler(r({ niveau: 'discrete' }), 'attention')).toBe(true)
    expect(peutParler(r({ niveau: 'discrete' }), 'conseil')).toBe(false)
    expect(peutParler(r({ niveau: 'discrete' }), 'info')).toBe(false)
  })

  it('répond toujours à une demande de la personne, même en silence ou en mode discret', () => {
    expect(peutParler(r({ silence: true }), 'info', true)).toBe(true)
    expect(peutParler(r({ niveau: 'discrete' }), 'conseil', true)).toBe(true)
  })

  it('la voix est coupée par défaut', () => {
    expect(REGLAGES_PAR_DEFAUT.voix).toBe(false)
  })

  it('en mode normal ou bavard, dit tous les messages', () => {
    expect(peutParler(r({ niveau: 'normale' }), 'info')).toBe(true)
    expect(peutParler(r({ niveau: 'bavarde' }), 'conseil')).toBe(true)
  })
})
