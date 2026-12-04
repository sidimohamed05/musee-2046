// Tests du registre des répliques parlées et des fichiers audio générés
import { describe, expect, it } from 'vitest'
import { ailes } from '../contenu/ailes'
import { WING_ORDER } from '../immersif/museum/config/layout'
import { VOIX_INTRO, buildTour, voixDuBilan, voixInstallation, wingWelcome } from '../immersif/museum/lumen/script'
import { empreinteReplique, pourLaVoix, registre } from './repliques'
import { ANECDOTES, phraseClippy } from './textes'
import type { Manifeste } from './voix'

const repliques = registre()
const ids = new Set(repliques.map((r) => r.id))
const texte = (id: string) => repliques.find((r) => r.id === id)?.texte ?? ''

describe('registre des répliques', () => {
  it('identifiants uniques, textes non vides', () => {
    expect(ids.size).toBe(repliques.length)
    for (const r of repliques) {
      expect(r.id).toMatch(/^[a-z0-9-]+$/)
      expect(r.texte.length).toBeGreaterThan(5)
    }
  })

  it('contient toutes les répliques que le site demande', () => {
    const demandees = [
      // visite accessible et cerveau de Lumen (regles.ts)
      'bienvenue', 'adresse-inconnue', 'aile-saturee', 'aile-en-alerte', 'co2', 'co2-ventilation', 'aile-calme',
      'aile-moins-chargee', 'depassement', 'visite-terminee', 'astuce-fleches', 'invite-fiche', 'perdu', 'passeport-complet',
      ...ailes.map((a) => `introuvable-${a.slug}`),
      ...Object.entries(ANECDOTES).flatMap(([salle, liste]) => liste.map((_, i) => `anecdote-${salle}-${i}`)),
      ...[0, 1, 2, 3, 4, 5, 6].flatMap((n) => phraseClippy(n).voix),
      // musée 3D (script.ts)
      ...VOIX_INTRO, 'choix', 'libre', 'guidee', 'reprendre-la-main', 'voix-activee',
      ...buildTour().map((stop) => stop.voix),
      ...WING_ORDER.flatMap((salle) => [...wingWelcome(salle).voix, voixInstallation(salle)]),
      ...voixDuBilan(0), ...voixDuBilan(5),
    ]
    expect(demandees.filter((id) => !ids.has(id))).toEqual([])
  })

  it('répliques variables : la version parlée est générique, sans chiffres', () => {
    for (const id of ['aile-saturee', 'aile-en-alerte', 'aile-calme', 'aile-moins-chargee', 'visite-terminee', 'invite-fiche']) {
      expect(texte(id)).not.toMatch(/\d/)
    }
  })

  it('pourLaVoix rend le texte prononçable', () => {
    expect(pourLaVoix('Le CO₂ est trop haut.')).toBe('Le C O deux est trop haut.')
    expect(pourLaVoix('Aile IV, Espace ; l’aile I')).toBe('Aile quatre, Espace ; l’aile un')
    expect(pourLaVoix('2006–2016')).toBe('2006 à 2016')
    expect(pourLaVoix('jusqu’à 2 000 mètres, un miroir de 6,5 m.')).toBe('jusqu’à 2000 mètres, un miroir de 6,5 mètres.')
    expect(pourLaVoix('les flèches ← →  du clavier')).toBe('les flèches du clavier')
  })
})

describe('fichiers audio (public/voix/lumen)', () => {
  // Vite lit les fichiers du dossier : le manifeste, et chaque MP3 (en base64, pour connaître sa taille)
  const manifeste = Object.values(
    import.meta.glob<Manifeste>('../../public/voix/lumen/manifeste.json', { eager: true, import: 'default' }),
  )[0]
  const mp3 = import.meta.glob<string>('../../public/voix/lumen/*.mp3', { eager: true, query: '?inline', import: 'default' })
  const fichiers = new Map(Object.entries(mp3).map(([chemin, donnees]) => [chemin.split('/').pop(), donnees]))
  // Taille en octets d'un fichier lu en base64 (« data:audio/mpeg;base64,… »)
  const taille = (donnees: string) => Math.floor((donnees.length - donnees.indexOf(',') - 1) * 0.75)

  it('le manifeste est à jour (sinon : npm run voix)', () => {
    expect(Object.keys(manifeste.repliques).toSorted()).toEqual([...ids].toSorted())
    for (const r of repliques) {
      const entree = manifeste.repliques[r.id]
      expect(entree.empreinte, r.id).toBe(empreinteReplique(r.texte))
      expect(fichiers.has(entree.fichier), entree.fichier).toBe(true)
      expect(entree.duree).toBeGreaterThan(0.5)
    }
    // Aucun fichier en trop
    expect(fichiers.size).toBe(repliques.length)
  })

  it('moins de 6 Mo au total, et la licence de la voix est indiquée', () => {
    const octets = [...fichiers.values()].reduce((t, donnees) => t + taille(donnees), 0)
    expect(octets).toBeGreaterThan(1024 * 1024)
    expect(octets).toBeLessThan(6 * 1024 * 1024)
    expect(manifeste.licence).toBe('CC BY-SA 4.0')
  })
})
