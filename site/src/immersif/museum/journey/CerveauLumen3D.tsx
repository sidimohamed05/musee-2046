// Le cerveau de Lumen dans le musée 3D. Il branche le moteur de règles du site
// (src/mascotte/regles.ts, fonctions pures et testées) sur ce qui se passe en 3D :
// - l'aile où se trouve le visiteur, et l'état de sa Sentinelle ;
// - la fiche devant laquelle il se tient, et son inactivité ;
// - les chocs contre les murs, le temps passé sans entrer dans une aile ;
// - son passeport (ailes visitées).
// Toutes les 2 secondes (et tout de suite quand il change d'aile ou simule un
// dépassement), il demande au moteur s'il faut dire quelque chose : mêmes règles
// anti-pénibilité que sur le reste du site. Il gère aussi le Mode Clippy en 3D.
//
// Performances : rien ici n'est lu à chaque image. Le composant n'affiche rien.
import { useEffect, useRef } from 'react'
import { SLUGS } from '../../../contenu/ailes'
import { useMusee } from '../../../iot/MuseeContext'
import { useReglagesLumen } from '../../../mascotte/reglagesPartages'
import { choisirMessage, MEMOIRE_VIDE, type Contexte, type Contexte3D, type Memoire } from '../../../mascotte/regles'
import { phraseClippy } from '../../../mascotte/textes'
import { ACTIVITES, etatPourLumen } from '../../../mascotte/useCerveauLumen'
import { useMuseum } from '../../context/useMuseum'
import { findSlot } from '../rooms/slots'
import { interaction, presence } from '../state/interaction'
import { journey, useJourney, type JourneyPhase } from '../state/journey'
import { navInput, useZone } from '../state/navigation'
import { evenementsLumen, useEvenementsLumen } from './evenementsLumen'

const INTERVALLE_REFLEXION_MS = 2000
const FENETRE_CHOCS_MS = 30_000 // on compte les chocs des 30 dernières secondes
const INTERVALLE_CLIPPY_MS = 20_000 // comme sur le reste du site

// Phase de la visite (musée 3D) → phase connue du moteur de règles
const PHASES: Record<JourneyPhase, Contexte3D['phase']> = {
  arriving: 'accueil',
  intro: 'accueil',
  choice: 'choix',
  guided: 'guidee',
  free: 'libre',
}

export function CerveauLumen3D() {
  const { musee } = useMusee()
  const { passport } = useMuseum()
  const reglages = useReglagesLumen()
  const evenements = useEvenementsLumen()
  const { phase } = useJourney()
  const zone = useZone()

  // Mémoire de Lumen pour toute la visite. Si le passeport était déjà complet
  // en arrivant (visite précédente), le « bravo » compte comme déjà dit.
  const memoire = useRef<Memoire | null>(null)
  const derniereActivite = useRef(0)
  const dernierRepere = useRef(0) // dernier moment passé dans une aile (ou début de l'exploration)
  const chocs = useRef<{ vus: number; heures: number[] }>({ vus: 0, heures: [] })

  // Nouvelle visite : on oublie les événements de la visite précédente
  useEffect(() => evenementsLumen.vider(), [])

  // --- Inactivité : comme sur le reste du site ---
  useEffect(() => {
    const surActivite = () => {
      derniereActivite.current = Date.now()
    }
    surActivite()
    for (const type of ACTIVITES) window.addEventListener(type, surActivite, { capture: true, passive: true })
    return () => {
      for (const type of ACTIVITES) window.removeEventListener(type, surActivite, { capture: true })
    }
  }, [])

  // --- La réflexion (fonction rangée dans une ref, toujours à jour) ---
  const reflechir = useRef(() => {})
  useEffect(() => {
    reflechir.current = () => {
      const maintenant = Date.now()
      if (memoire.current === null) {
        const dejaComplet = passport.visitedRooms.length >= 6
        memoire.current = dejaComplet ? { ...MEMOIRE_VIDE, dits: { 'passeport-complet': 0 } } : MEMOIRE_VIDE
      }

      // Lumen n'intervient de lui-même qu'en exploration libre : il ne coupe
      // ni son accueil, ni la visite guidée
      const phase3d = PHASES[journey.get().phase]
      if (phase3d !== 'libre') {
        dernierRepere.current = maintenant
        return
      }

      // Où est le visiteur ?
      const dansAile = zone.kind === 'room'
      const idSalle = dansAile ? SLUGS[zone.roomId] : undefined
      if (dansAile) dernierRepere.current = maintenant
      const zone3d: Contexte3D['zone'] = dansAile ? 'aile' : zone.kind === 'gate' || zone.kind === 'gallery' ? 'galerie' : 'rotonde'

      // Chocs contre les murs : on note l'heure de chaque nouveau choc
      const c = chocs.current
      for (; c.vus < navInput.wallBumps; c.vus++) c.heures.push(maintenant)
      c.heures = c.heures.filter((h) => maintenant - h <= FENETRE_CHOCS_MS)

      // La fiche devant laquelle il se tient, et s'il la lit déjà
      const slot = presence.exhibit ? findSlot(presence.exhibit) : null
      const ficheDevant = slot ? { id: slot.exhibition.id, titre: slot.exhibition.title } : undefined

      const contexte: Contexte = {
        page: 'immersif',
        idSalle,
        secondesInactivite: (maintenant - derniereActivite.current) / 1000,
        ...etatPourLumen(musee, idSalle),
        evenements,
        musee3d: {
          phase: phase3d,
          zone: zone3d,
          ficheDevant,
          ficheOuverte: interaction.getFocus()?.kind === 'exhibit',
          chocsRecents: c.heures.length,
          secondesSansAile: (maintenant - dernierRepere.current) / 1000,
          ailesVisitees: passport.visitedRooms.length,
        },
      }

      // La bulle actuelle, si c'est un message du cerveau encore affiché
      const bulle = journey.get().caption
      const affiche = bulle?.id ? { id: bulle.id, gravite: bulle.gravite } : null
      const resultat = choisirMessage(contexte, { ...memoire.current, affiche }, reglages, maintenant)
      memoire.current = resultat.memoire
      const m = resultat.message
      if (m) journey.say(m.texte, 'lumen', { gravite: m.gravite, action: m.action, id: m.id, reponse: m.reponse, voix: m.voix })
    }
  })

  // Réflexion régulière
  useEffect(() => {
    const minuterie = window.setInterval(() => reflechir.current(), INTERVALLE_REFLEXION_MS)
    return () => window.clearInterval(minuterie)
  }, [])

  // Réflexion immédiate : changement d'aile, nouvel événement, début de l'exploration libre
  useEffect(() => {
    reflechir.current()
  }, [zone, evenements, phase])

  // --- Mode Clippy : une phrase inutile toutes les 20 s (jamais en silence) ---
  useEffect(() => {
    if (!reglages.modeClippy || reglages.silence) return
    let numero = 0
    const minuterie = window.setInterval(() => {
      if (journey.get().phase === 'arriving' || journey.get().phase === 'intro') return
      numero = numero + 1
      const { texte, voix } = phraseClippy(numero)
      // C'est la personne qui a demandé ce mode : ses phrases passent même en Discrète
      journey.say(texte, 'lumen', { gravite: 'conseil', id: `clippy-${numero}`, reponse: true, voix })
    }, INTERVALLE_CLIPPY_MS)
    return () => window.clearInterval(minuterie)
  }, [reglages.modeClippy, reglages.silence])

  return null
}
