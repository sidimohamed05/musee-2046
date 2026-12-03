// Tests d'intégrité du contenu : les 6 ailes et les 104 fiches du musée
// (une seule source pour la visite 3D et la visite accessible).
import { describe, expect, it } from 'vitest'
import { configsSalles } from '../iot/config'
import { suggererSalle } from '../mascotte/regles'
import { ANECDOTES } from '../mascotte/textes'
import { ailes, SLUGS, trouverAile } from './ailes'
import {
  adresseFiche,
  anneeRepere,
  CERTITUDES,
  espacesInsecables,
  fichesDePeriode,
  fichesParAile,
  fichesVoisines,
  LIBELLE_CERTITUDE,
  PERIODES,
  slugDepuisTitre,
  toutesLesFiches,
  trouverFiche,
} from './fiches'
import { EXHIBITIONS_BY_ROOM } from './donnees/exhibitions'
import { ETAPES_CHOISIES, etapesVisite } from './parcours'

describe('les ailes', () => {
  it('6 ailes, numérotées de I à VI, dans l’ordre du musée 3D', () => {
    expect(ailes.map((a) => a.numero)).toEqual(['I', 'II', 'III', 'IV', 'V', 'VI'])
    expect(ailes.map((a) => a.slug)).toEqual(['medecine', 'technologie', 'environnement', 'espace', 'societe', 'energie'])
  })

  it('tableau slug ↔ id : chaque slug mène à son aile, et seulement à elle', () => {
    for (const [id, slug] of Object.entries(SLUGS)) {
      expect(trouverAile(slug)?.id).toBe(id)
    }
    // slugs tous différents, en minuscules sans accents (lisibles dans une adresse)
    expect(new Set(Object.values(SLUGS)).size).toBe(6)
    for (const slug of Object.values(SLUGS)) expect(slug).toMatch(/^[a-z]+$/)
    expect(trouverAile('medicine')).toBeUndefined() // l'id anglais n'est pas une adresse
    expect(trouverAile(undefined)).toBeUndefined()
  })

  it('chaque aile a un nom, un sous-titre et une description', () => {
    for (const aile of ailes) {
      expect(aile.nom.length).toBeGreaterThan(3)
      expect(aile.nomCourt.length).toBeGreaterThan(3)
      expect(aile.sousTitre.length).toBeGreaterThan(3)
      expect(aile.description.length).toBeGreaterThan(10)
    }
  })

  it('chaque aile a sa configuration Sentinelle, et il n’y en a pas d’autre', () => {
    expect(Object.keys(configsSalles).sort()).toEqual(ailes.map((a) => a.slug).sort())
  })

  it('chaque aile a 2 ou 3 anecdotes pour Lumen', () => {
    expect(Object.keys(ANECDOTES).sort()).toEqual(ailes.map((a) => a.slug).sort())
    for (const liste of Object.values(ANECDOTES)) {
      expect(liste.length).toBeGreaterThanOrEqual(2)
      expect(liste.length).toBeLessThanOrEqual(3)
      // une anecdote du futur est toujours annoncée comme telle
      for (const texte of liste) {
        const annees = (texte.match(/20\d\d/g) ?? []).map(Number)
        if (annees.some((a) => a > 2026)) expect(texte).toMatch(/^Anecdote de 20\d\d/)
      }
    }
  })

  it('la suggestion 404 trouve « medecin » → Médecine (avec les vrais noms des ailes)', () => {
    const salles = ailes.map((a) => ({ id: a.slug, nom: a.nomCourt }))
    expect(suggererSalle('/salles/medecin', salles)?.nom).toBe('Médecine')
    expect(suggererSalle('/salles/environement', salles)?.id).toBe('environnement')
  })
})

describe('les fiches', () => {
  it('104 fiches, aux ids tous différents', () => {
    expect(toutesLesFiches).toHaveLength(104)
    expect(new Set(toutesLesFiches.map((f) => f.id)).size).toBe(104)
  })

  it('chaque fiche a une aile, une période et un niveau de certitude valides', () => {
    const idsAiles = ailes.map((a) => a.id)
    for (const fiche of toutesLesFiches) {
      expect(idsAiles).toContain(fiche.roomId)
      expect(fiche.aile.id).toBe(fiche.roomId)
      expect(PERIODES).toContain(fiche.period)
      expect(CERTITUDES).toContain(fiche.certitude)
      expect(LIBELLE_CERTITUDE[fiche.certitude].length).toBeGreaterThan(5)
    }
  })

  it('avant 2026 : histoire ; après 2026 : projection ou scénario, jamais l’inverse', () => {
    for (const fiche of toutesLesFiches) {
      const avenir = fiche.period === '2026-2036' || fiche.period === '2036-2046'
      expect(fiche.isProjection).toBe(avenir)
      if (avenir) expect(['projection', 'scenario-2046']).toContain(fiche.certitude)
      else expect(['projection', 'scenario-2046']).not.toContain(fiche.certitude)
    }
  })

  it('chaque aile a des fiches dans les 4 périodes', () => {
    for (const aile of ailes) {
      for (const periode of PERIODES) {
        expect(fichesDePeriode(aile, periode).length, `${aile.slug} ${periode}`).toBeGreaterThan(0)
      }
    }
  })

  it('slugs de fiches : lisibles, uniques dans leur aile, et retrouvables', () => {
    expect(slugDepuisTitre('Le séquençage du génome à haut débit')).toBe('sequencage-du-genome-a-haut-debit')
    expect(slugDepuisTitre('L’informatique en nuage (cloud computing)')).toBe('informatique-en-nuage-cloud-computing')
    for (const aile of ailes) {
      const slugs = fichesParAile[aile.id].map((f) => f.slug)
      expect(new Set(slugs).size).toBe(slugs.length)
    }
    for (const fiche of toutesLesFiches) {
      expect(fiche.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(fiche.slug.length).toBeLessThanOrEqual(45)
      expect(trouverFiche(fiche.aile.slug, fiche.slug)).toBe(fiche)
      expect(adresseFiche(fiche)).toBe(`/salles/${fiche.aile.slug}/${fiche.slug}`)
    }
    expect(trouverFiche('medecine', 'inconnue')).toBeUndefined()
    expect(trouverFiche('cuisine', 'sequencage-du-genome-a-haut-debit')).toBeUndefined()
  })

  it('typographie : jamais d’espace normale avant « ; : ! ? »', () => {
    expect(espacesInsecables('dollars ; c’est « vrai » ?')).toBe('dollars\u00a0; c’est «\u00a0vrai\u00a0»\u00a0?')
    for (const fiche of toutesLesFiches) {
      expect(fiche.summary).not.toMatch(/ [;:!?»]/)
      expect(fiche.title).not.toMatch(/ [;:!?»]/)
    }
    // les données d'origine (utilisées par le musée 3D) ne sont pas modifiées
    expect(EXHIBITIONS_BY_ROOM.medicine[0].summary).toContain(' ;')
  })

  it('les sources ont un libellé, et un lien en https quand il y en a un', () => {
    for (const fiche of toutesLesFiches) {
      for (const source of fiche.references ?? []) {
        expect(source.label.length).toBeGreaterThan(3)
        if (source.url) expect(source.url).toMatch(/^https:\/\//)
      }
    }
  })

  it('fiches voisines : précédente et suivante dans la même aile', () => {
    const fiches = fichesParAile.medicine
    expect(fichesVoisines(fiches[0])).toEqual({ precedente: undefined, suivante: fiches[1] })
    expect(fichesVoisines(fiches[1])).toEqual({ precedente: fiches[0], suivante: fiches[2] })
    expect(fichesVoisines(fiches[fiches.length - 1]).suivante).toBeUndefined()
  })

  it('année repère : dans la période de la fiche', () => {
    for (const fiche of toutesLesFiches) {
      const debut = Number(fiche.period.slice(0, 4))
      expect(anneeRepere(fiche)).toBeGreaterThanOrEqual(debut)
      expect(anneeRepere(fiche)).toBeLessThanOrEqual(debut + 10)
    }
    const arn = toutesLesFiches.find((f) => f.id === 'medicine-mrna')
    expect(arn && anneeRepere(arn)).toBe(2020) // « 2005 · 2 décembre 2020 », période 2016–2026
  })
})

describe('le parcours de la visite guidée', () => {
  it('12 étapes, toutes trouvées', () => {
    expect(etapesVisite).toHaveLength(ETAPES_CHOISIES.length)
    expect(etapesVisite.length).toBeGreaterThanOrEqual(12)
    expect(etapesVisite.length).toBeLessThanOrEqual(18)
  })

  it('dans chaque aile : une fiche d’histoire vérifiée et une fiche d’avenir', () => {
    for (const aile of ailes) {
      const etapes = etapesVisite.filter((f) => f.aile.id === aile.id)
      expect(etapes.some((f) => !f.isProjection), aile.slug).toBe(true)
      expect(etapes.some((f) => f.isProjection), aile.slug).toBe(true)
    }
  })

  it('rangé de 2006 à 2046', () => {
    const annees = etapesVisite.map(anneeRepere)
    expect(annees).toEqual([...annees].sort((a, b) => a - b))
    expect(annees[0]).toBe(2006)
  })
})
