// Tests de la lecture des répliques de Lumen (fonctions pures : pas besoin de navigateur)
import { describe, expect, it } from 'vitest'
import { dureeTotale, fichiersAJouer, forceDuSon, type Manifeste } from './voix'

const manifeste: Manifeste = {
  voix: 'essai',
  licence: 'CC BY-SA 4.0',
  repliques: {
    bonjour: { fichier: 'bonjour-1234.mp3', empreinte: 'x', duree: 2 },
    merci: { fichier: 'merci-5678.mp3', empreinte: 'y', duree: 1.5 },
  },
}

describe('fichiersAJouer', () => {
  it('donne les fichiers dans l’ordre demandé', () => {
    expect(fichiersAJouer(manifeste, ['merci', 'bonjour']).map((f) => f.fichier)).toEqual([
      '/voix/lumen/merci-5678.mp3',
      '/voix/lumen/bonjour-1234.mp3',
    ])
  })

  it('saute une réplique absente : jamais de voix de secours', () => {
    expect(fichiersAJouer(manifeste, ['inconnue', 'merci'])).toHaveLength(1)
    expect(fichiersAJouer(manifeste, ['inconnue'])).toEqual([])
  })

  it('sans manifeste ou sans réplique : rien à jouer', () => {
    expect(fichiersAJouer(null, ['bonjour'])).toEqual([])
    expect(fichiersAJouer(manifeste, [])).toEqual([])
    expect(fichiersAJouer(manifeste)).toEqual([])
  })
})

describe('dureeTotale', () => {
  it('additionne les durées connues', () => {
    expect(dureeTotale(manifeste, ['bonjour', 'merci', 'inconnue'])).toBe(3.5)
    expect(dureeTotale(null, ['bonjour'])).toBe(0)
  })
})

describe('forceDuSon', () => {
  it('silence → 0, son fort → jusqu’à 1', () => {
    expect(forceDuSon(new Uint8Array(64).fill(128))).toBe(0)
    expect(forceDuSon([])).toBe(0)
    const fort = Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 255 : 0))
    expect(forceDuSon(fort)).toBe(1)
    const moyen = Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 144 : 112))
    expect(forceDuSon(moyen)).toBeGreaterThan(0.3)
    expect(forceDuSon(moyen)).toBeLessThan(1)
  })
})
