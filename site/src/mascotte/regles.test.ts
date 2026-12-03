// Tests du moteur de règles de Lumen
import { describe, expect, it } from 'vitest'
import type { ResumeSalle } from '../iot/musee'
import { REGLAGES_PAR_DEFAUT, type Reglages } from './reglages'
import {
  choisirMessage,
  DELAI_BAVARDE_MS,
  DELAI_NORMALE_MS,
  distanceLevenshtein,
  MEMOIRE_VIDE,
  NON_REPETITION_MS,
  normaliser,
  pageDepuisChemin,
  retenir,
  suggererSalle,
  type Contexte,
  type Memoire,
} from './regles'

// --- Données de test ----------------------------------------------------------------

const T0 = 1_000_000 // une heure de départ quelconque (en ms)

// Un musée calme : les 6 ailes en niveau normal (l'Espace est la moins remplie)
function museeCalme(): ResumeSalle[] {
  return [
    { id: 'medecine', nom: 'Médecine', visiteurs: 20, tauxRemplissage: 20 / 45, niveau: 'normal' },
    { id: 'technologie', nom: 'Technologie', visiteurs: 25, tauxRemplissage: 25 / 70, niveau: 'normal' },
    { id: 'environnement', nom: 'Environnement', visiteurs: 30, tauxRemplissage: 30 / 85, niveau: 'normal' },
    { id: 'espace', nom: 'Espace', visiteurs: 12, tauxRemplissage: 12 / 120, niveau: 'normal' },
    { id: 'societe', nom: 'Société', visiteurs: 40, tauxRemplissage: 40 / 100, niveau: 'normal' },
    { id: 'energie', nom: 'Énergie', visiteurs: 30, tauxRemplissage: 30 / 80, niveau: 'normal' },
  ]
}

// Le même musée, avec l'aile Médecine saturée (47 / 45) et en alerte
function museeMedecineSaturee(): ResumeSalle[] {
  return museeCalme().map((s) =>
    s.id === 'medecine' ? { ...s, visiteurs: 47, tauxRemplissage: 47 / 45, niveau: 'alerte' } : s,
  )
}

// Contexte par défaut, que chaque test modifie
function contexte(modif: Partial<Contexte> = {}): Contexte {
  return {
    page: 'accueil',
    secondesInactivite: 0,
    musee: museeCalme(),
    co2EnAlerte: false,
    ventilationActive: false,
    evenements: [],
    ...modif,
  }
}

const reglages = (modif: Partial<Reglages> = {}): Reglages => ({ ...REGLAGES_PAR_DEFAUT, dejaAccueilli: true, ...modif })

// Raccourci : le message choisi (ou null)
function choisir(c: Contexte, m: Memoire = MEMOIRE_VIDE, r: Reglages = reglages(), maintenant = T0) {
  return choisirMessage(c, m, r, maintenant).message
}

// --- Outils ------------------------------------------------------------------------

describe('outils', () => {
  it('pageDepuisChemin reconnaît les pages', () => {
    const ids = ['energie', 'espace']
    expect(pageDepuisChemin('/', ids)).toEqual({ page: 'accueil' })
    expect(pageDepuisChemin('/salles/', ids)).toEqual({ page: 'salles' })
    expect(pageDepuisChemin('/visite', ids)).toEqual({ page: 'visite' })
    expect(pageDepuisChemin('/salles/espace', ids)).toEqual({ page: 'salle', idSalle: 'espace' })
    expect(pageDepuisChemin('/salles/espase', ids)).toEqual({ page: 'introuvable', cheminInconnu: '/salles/espase' })
    // Une fiche d'une aile connue
    expect(pageDepuisChemin('/salles/espace/le-telescope', ids)).toEqual({
      page: 'fiche',
      idSalle: 'espace',
      slugFiche: 'le-telescope',
    })
    expect(pageDepuisChemin('/salles/espace/le-telescope/', ids).page).toBe('fiche')
    // Une fiche dans une aile inconnue, ou une adresse trop longue : 404
    expect(pageDepuisChemin('/salles/cafeteria/menu', ids).page).toBe('introuvable')
    expect(pageDepuisChemin('/salles/espace/a/b', ids).page).toBe('introuvable')
    expect(pageDepuisChemin('/cafeteria', ids).page).toBe('introuvable')
  })

  it('normaliser enlève accents, majuscules et caractères spéciaux', () => {
    expect(normaliser('Santé')).toBe('sante')
    expect(normaliser('sant%C3%A9')).toBe('sante')
    expect(normaliser('ÉNERGIE!')).toBe('energie')
    expect(normaliser('%E0%A4%A')).toBe('e0a4a') // adresse mal encodée : pas de plantage
  })

  it('distanceLevenshtein', () => {
    expect(distanceLevenshtein('espase', 'espace')).toBe(1)
    expect(distanceLevenshtein('chat', 'chat')).toBe(0)
    expect(distanceLevenshtein('', 'abc')).toBe(3)
    expect(distanceLevenshtein('kitten', 'sitting')).toBe(3)
  })

  it('suggererSalle : espase → Espace, medecin → Médecine, xyz → aucune', () => {
    const salles = museeCalme()
    expect(suggererSalle('/salles/espase', salles)?.id).toBe('espace')
    expect(suggererSalle('/salles/medecin', salles)?.nom).toBe('Médecine')
    expect(suggererSalle('/salles/MÉDECINE', salles)?.id).toBe('medecine')
    expect(suggererSalle('/salles/tecnologie', salles)?.id).toBe('technologie')
    expect(suggererSalle('/salles/societé', salles)?.nom).toBe('Société')
    expect(suggererSalle('/salles/energy', salles)?.id).toBe('energie')
    expect(suggererSalle('/salles/xyz', salles)).toBeNull()
    expect(suggererSalle('/', salles)).toBeNull()
  })
})

// --- Les situations ------------------------------------------------------------------

describe('situation : salle saturée ou en alerte', () => {
  it('propose la salle la plus calme avec les vrais chiffres', () => {
    const message = choisir(contexte({ page: 'salle', idSalle: 'medecine', musee: museeMedecineSaturee() }))
    expect(message).toMatchObject({ id: 'salle-saturee-medecine', gravite: 'attention' })
    expect(message?.texte).toBe(
      'L’aile Médecine est saturée (47 visiteurs, 104 % de sa capacité). L’aile Espace est bien plus calme : 12 visiteurs, 10 % de sa capacité.',
    )
    expect(message?.action).toEqual({ libelle: 'Aller dans l’aile Espace', vers: '/salles/espace' })
  })

  it('ajoute la ventilation si le CO₂ est en alerte', () => {
    const message = choisir(
      contexte({ page: 'salle', idSalle: 'medecine', musee: museeMedecineSaturee(), co2EnAlerte: true, ventilationActive: true }),
    )
    expect(message?.texte).toContain('la ventilation renforcée est en marche')
  })

  it('salle en alerte sans être pleine', () => {
    const musee = museeCalme().map((s) => (s.id === 'energie' ? { ...s, niveau: 'alerte' as const } : s))
    const message = choisir(contexte({ page: 'salle', idSalle: 'energie', musee }))
    expect(message?.texte).toMatch(/^L’aile Énergie est en alerte\./)
    expect(message?.action?.vers).toBe('/salles/espace')
  })

  it('aussi sur une fiche de l’aile saturée', () => {
    const c = contexte({ page: 'fiche', idSalle: 'medecine', slugFiche: 'crispr', musee: museeMedecineSaturee() })
    expect(choisir(c)?.id).toBe('salle-saturee-medecine')
  })

  it('dès 90 % de remplissage', () => {
    const musee = museeCalme().map((s) => (s.id === 'energie' ? { ...s, visiteurs: 72, tauxRemplissage: 0.9 } : s))
    expect(choisir(contexte({ page: 'salle', idSalle: 'energie', musee }))?.id).toBe('salle-saturee-energie')
  })

  it('rien si la salle va bien', () => {
    expect(choisir(contexte({ page: 'salle', idSalle: 'medecine' }))).toBeNull()
  })

  it('toutes les salles en alerte : propose la moins chargée', () => {
    const musee = museeMedecineSaturee().map((s) => ({ ...s, niveau: 'alerte' as const }))
    const message = choisir(contexte({ page: 'salle', idSalle: 'medecine', musee }))
    expect(message?.texte).toContain('Tout le musée est chargé ce soir. L’aile Espace l’est un peu moins : 12 visiteurs, 10 % de sa capacité.')
  })
})

describe('situation : erreur 404', () => {
  it('suggère la salle la plus proche (gravité attention)', () => {
    const message = choisir(contexte({ page: 'introuvable', cheminInconnu: '/salles/espase' }))
    expect(message?.gravite).toBe('attention')
    expect(message?.texte).toContain('Vouliez-vous dire l’aile Espace ?')
    expect(message?.action).toEqual({ libelle: 'Aller dans l’aile Espace', vers: '/salles/espace' })
  })

  it('rien de proche : propose toutes les salles', () => {
    const message = choisir(contexte({ page: 'introuvable', cheminInconnu: '/salles/xyz' }))
    expect(message?.action).toEqual({ libelle: 'Voir toutes les salles', vers: '/salles' })
  })

  it('passe même en mode Discrète', () => {
    const message = choisir(
      contexte({ page: 'introuvable', cheminInconnu: '/salles/espase' }),
      MEMOIRE_VIDE,
      reglages({ niveau: 'discrete' }),
    )
    expect(message).not.toBeNull()
  })
})

describe('situation : inactivité', () => {
  it('sur /visite après 60 s : astuce des flèches', () => {
    expect(choisir(contexte({ page: 'visite', secondesInactivite: 59 }))).toBeNull()
    const message = choisir(contexte({ page: 'visite', secondesInactivite: 60 }))
    expect(message).toMatchObject({ id: 'astuce-fleches', gravite: 'conseil' })
  })

  it('l’astuce n’est dite qu’une seule fois (même après 5 minutes)', () => {
    const memoire = { ...retenir(MEMOIRE_VIDE, { id: 'astuce-fleches', texte: '', gravite: 'conseil' }, T0), affiche: null }
    const plusTard = T0 + 60 * 60_000
    expect(choisir(contexte({ page: 'visite', secondesInactivite: 120 }), memoire, reglages(), plusTard)).toBeNull()
  })

  it('dans une salle : anecdote seulement en mode Bavarde', () => {
    const c = contexte({ page: 'salle', idSalle: 'espace', secondesInactivite: 90 })
    expect(choisir(c, MEMOIRE_VIDE, reglages({ niveau: 'normale' }))).toBeNull()
    const message = choisir(c, MEMOIRE_VIDE, reglages({ niveau: 'bavarde' }))
    expect(message).toMatchObject({ id: 'anecdote-espace-0', gravite: 'info' })
  })

  it('sur une fiche de l’aile aussi (même anecdotes que l’aile)', () => {
    const c = contexte({ page: 'fiche', idSalle: 'espace', slugFiche: 'le-telescope', secondesInactivite: 90 })
    expect(choisir(c, MEMOIRE_VIDE, reglages({ niveau: 'bavarde' }))?.id).toBe('anecdote-espace-0')
  })

  it('une seule intervention par pause, puis l’anecdote suivante à la pause d’après', () => {
    const r = reglages({ niveau: 'bavarde' })
    const premier = choisirMessage(contexte({ page: 'salle', idSalle: 'espace', secondesInactivite: 60 }), MEMOIRE_VIDE, r, T0)
    const memoire = { ...premier.memoire, affiche: null } // la personne a fermé la bulle
    // Toujours la même pause, 30 s plus tard : rien
    expect(choisir(contexte({ page: 'salle', idSalle: 'espace', secondesInactivite: 90 }), memoire, r, T0 + 30_000)).toBeNull()
    // Nouvelle pause (la personne a bougé entre-temps) : anecdote suivante
    const message = choisir(contexte({ page: 'salle', idSalle: 'espace', secondesInactivite: 60 }), memoire, r, T0 + 120_000)
    expect(message?.id).toBe('anecdote-espace-1')
  })
})

describe('situation : fin de la visite guidée', () => {
  it('à la dernière étape : bravo, et la salle la plus calme', () => {
    expect(choisir(contexte({ page: 'visite', etapeVisite: { index: 10, total: 12 } }))).toBeNull()
    const message = choisir(contexte({ page: 'visite', etapeVisite: { index: 11, total: 12 } }))
    expect(message).toMatchObject({ id: 'visite-terminee', gravite: 'info' })
    expect(message?.texte).toContain('Bravo : 12 fiches, de 2006 à 2046 !')
    expect(message?.action?.vers).toBe('/salles/espace')
  })

  it('si aucune salle n’est calme : retour au Hall', () => {
    const musee = museeCalme().map((s) => ({ ...s, niveau: 'alerte' as const }))
    const message = choisir(contexte({ page: 'visite', etapeVisite: { index: 11, total: 12 }, musee }))
    expect(message?.action).toEqual({ libelle: 'Retourner au Hall', vers: '/' })
  })
})

describe('situation : « Simuler un dépassement »', () => {
  const evenement = { type: 'depassement-simule' as const, idSalle: 'medecine', a: T0 }

  it('explique la panne simulée (gravité conseil)', () => {
    const message = choisir(contexte({ page: 'salle', idSalle: 'medecine', evenements: [evenement] }))
    expect(message).toMatchObject({ id: 'depassement-medecine', gravite: 'conseil' })
    expect(message?.texte).toContain('Panne simulée')
  })

  it('pas pour une autre salle, ni pour un vieil événement', () => {
    expect(choisir(contexte({ page: 'salle', idSalle: 'espace', evenements: [evenement] }))).toBeNull()
    const tard = T0 + 2 * 60_000
    expect(choisir(contexte({ page: 'salle', idSalle: 'medecine', evenements: [evenement] }), MEMOIRE_VIDE, reglages(), tard)).toBeNull()
  })

  it('la salle saturée passe d’abord, puis l’explication quand la bulle est fermée', () => {
    const c = contexte({ page: 'salle', idSalle: 'medecine', musee: museeMedecineSaturee(), evenements: [evenement] })
    const premier = choisirMessage(c, MEMOIRE_VIDE, reglages(), T0)
    expect(premier.message?.id).toBe('salle-saturee-medecine')
    // Bulle « attention » encore ouverte : l'explication attend
    expect(choisir(c, premier.memoire, reglages(), T0 + 2000)).toBeNull()
    // Bulle fermée : l'explication arrive (les messages « attention » ne comptent pas dans le délai)
    expect(choisir(c, { ...premier.memoire, affiche: null }, reglages(), T0 + 4000)?.id).toBe('depassement-medecine')
  })
})

// --- Anti-pénibilité --------------------------------------------------------------------

describe('anti-pénibilité', () => {
  const fin = contexte({ page: 'visite', etapeVisite: { index: 11, total: 12 } }) // message « info »

  it('mode Discrète : seulement la gravité attention', () => {
    const discrete = reglages({ niveau: 'discrete' })
    expect(choisir(fin, MEMOIRE_VIDE, discrete)).toBeNull()
    expect(choisir(contexte({ page: 'visite', secondesInactivite: 60 }), MEMOIRE_VIDE, discrete)).toBeNull()
    expect(choisir(contexte({ page: 'salle', idSalle: 'medecine', musee: museeMedecineSaturee() }), MEMOIRE_VIDE, discrete)).not.toBeNull()
  })

  it('silence : rien, même les alertes', () => {
    const silence = reglages({ silence: true })
    expect(choisir(contexte({ page: 'introuvable', cheminInconnu: '/x' }), MEMOIRE_VIDE, silence)).toBeNull()
  })

  it('délai minimum entre deux messages non « attention » : 45 s en Normale, 15 s en Bavarde', () => {
    const memoire: Memoire = { ...MEMOIRE_VIDE, dernierMessage: T0, dernierNonAttention: T0 }
    // Normale
    expect(choisir(fin, memoire, reglages(), T0 + DELAI_NORMALE_MS - 1)).toBeNull()
    expect(choisir(fin, memoire, reglages(), T0 + DELAI_NORMALE_MS)).not.toBeNull()
    // Bavarde
    const bavarde = reglages({ niveau: 'bavarde' })
    expect(choisir(fin, memoire, bavarde, T0 + DELAI_BAVARDE_MS - 1)).toBeNull()
    expect(choisir(fin, memoire, bavarde, T0 + DELAI_BAVARDE_MS)).not.toBeNull()
  })

  it('les messages « attention » passent toujours, même juste après un autre message', () => {
    const memoire: Memoire = { ...MEMOIRE_VIDE, dernierMessage: T0, dernierNonAttention: T0 }
    const c = contexte({ page: 'introuvable', cheminInconnu: '/salles/espase' })
    expect(choisir(c, memoire, reglages(), T0 + 1)).not.toBeNull()
  })

  it('pas de répétition du même message avant 5 minutes', () => {
    const c = contexte({ page: 'salle', idSalle: 'medecine', musee: museeMedecineSaturee() })
    const premier = choisirMessage(c, MEMOIRE_VIDE, reglages(), T0)
    const memoire = { ...premier.memoire, affiche: null } // bulle fermée
    expect(choisir(c, memoire, reglages(), T0 + NON_REPETITION_MS - 1)).toBeNull()
    expect(choisir(c, memoire, reglages(), T0 + NON_REPETITION_MS)?.id).toBe('salle-saturee-medecine')
  })

  it('bulle ouverte : remplacée seulement par un message plus grave', () => {
    const infoOuverte: Memoire = { ...MEMOIRE_VIDE, affiche: { id: 'bienvenue', gravite: 'info' } }
    // « info » ne remplace pas « info »
    expect(choisir(fin, infoOuverte)).toBeNull()
    // « conseil » remplace « info »
    expect(choisir(contexte({ page: 'visite', secondesInactivite: 60 }), infoOuverte)?.id).toBe('astuce-fleches')
    // rien ne remplace une bulle « attention »… sauf un message plus grave (il n'y en a pas)
    const alerteOuverte: Memoire = { ...MEMOIRE_VIDE, affiche: { id: 'x', gravite: 'attention' } }
    expect(choisir(contexte({ page: 'introuvable', cheminInconnu: '/y' }), alerteOuverte)).toBeNull()
  })

  it('choisirMessage met la mémoire à jour sans modifier l’ancienne', () => {
    const avant = MEMOIRE_VIDE
    const { memoire } = choisirMessage(fin, avant, reglages(), T0)
    expect(memoire.dits['visite-terminee']).toBe(T0)
    expect(memoire.dernierNonAttention).toBe(T0)
    expect(memoire.affiche).toEqual({ id: 'visite-terminee', gravite: 'info' })
    expect(avant.dits).toEqual({})
  })
})
