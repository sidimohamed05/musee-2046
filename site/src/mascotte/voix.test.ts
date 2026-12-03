// Tests du choix de la voix de Lumen (fonction pure : pas besoin de navigateur)
import { describe, expect, it } from 'vitest'
import { choisirVoix, enPhrases } from './voix'

const v = (name: string, lang: string) => ({ name, lang })

describe('choisirVoix', () => {
  it('jamais de voix anglaise : null s’il n’y a aucune voix française', () => {
    expect(choisirVoix([v('Daniel', 'en-GB'), v('Samantha', 'en-US')])).toBeNull()
    expect(choisirVoix([])).toBeNull()
  })

  it('préfère une voix masculine de France', () => {
    const liste = [v('Amélie', 'fr-CA'), v('Microsoft Denise Online (Natural)', 'fr-FR'), v('Microsoft Henri Online (Natural)', 'fr-FR')]
    expect(choisirVoix(liste)?.name).toBe('Microsoft Henri Online (Natural)')
    expect(choisirVoix([v('Audrey', 'fr-FR'), v('Thomas', 'fr-FR')])?.name).toBe('Thomas')
  })

  it('à défaut, une voix de France (même féminine), puis toute voix française', () => {
    expect(choisirVoix([v('Felix', 'fr-CA'), v('Audrey', 'fr-FR')])?.name).toBe('Audrey')
    expect(choisirVoix([v('Samantha', 'en-US'), v('Felix', 'fr_CA')])?.name).toBe('Felix')
  })

  it('lang avec « _ » (fr_FR) : reconnue comme une voix de France', () => {
    expect(choisirVoix([v('Felix', 'fr-CA'), v('Paul', 'fr_FR')])?.name).toBe('Paul')
  })
})

describe('enPhrases', () => {
  it('découpe un texte en phrases', () => {
    expect(enPhrases('Bonsoir. Je suis Lumen ! Et vous ?')).toEqual(['Bonsoir.', 'Je suis Lumen !', 'Et vous ?'])
    expect(enPhrases('Sans point final')).toEqual(['Sans point final'])
  })
})
