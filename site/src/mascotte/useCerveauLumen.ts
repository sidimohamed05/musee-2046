// Branche le cerveau de Lumen (regles.ts) sur le site.
// Ce hook :
// 1. observe la situation : page affichée, état du musée, inactivité, événements ;
// 2. toutes les 2 secondes (et à chaque changement de page ou événement),
//    demande au moteur de règles s'il faut dire quelque chose ;
// 3. fait parler Lumen avec dire().
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { ailes } from '../contenu/ailes'
import { configDe } from '../iot/config'
import { evaluerNiveau } from '../iot/indicateurs'
import { etatDuMusee } from '../iot/musee'
import { useMusee } from '../iot/MuseeContext'
import type { EtatSentinelle } from '../iot/simulateur'
import type { EtatMusee } from '../iot/simulationMusee'
import { useMascotte } from './MascotteContext'
import { choisirMessage, MEMOIRE_VIDE, pageDepuisChemin, type Contexte, type Memoire } from './regles'

// Les 6 ailes, telles que Lumen et la Sentinelle les connaissent :
// id = slug de l'adresse (« medecine »), nom = nom court (« Médecine »)
export const SALLES = ailes.map((aile) => ({ id: aile.slug, nom: aile.nomCourt }))

// Ce que Lumen a besoin de savoir des Sentinelles : le résumé de toutes les
// ailes, et, pour l'aile où se trouve la personne, le CO₂ et la ventilation.
// (Utilisé ici et par le cerveau de Lumen dans le musée 3D.)
export function etatPourLumen(
  musee: EtatMusee,
  idSalle: string | undefined,
): Pick<Contexte, 'musee' | 'co2EnAlerte' | 'ventilationActive'> {
  const etats: Record<string, EtatSentinelle> = {}
  for (const [id, salle] of Object.entries(musee.salles)) etats[id] = salle.etat
  const etatSalle = idSalle ? etats[idSalle] : undefined
  const co2EnAlerte =
    etatSalle !== undefined && evaluerNiveau('co2', etatSalle.mesures.co2, configDe(idSalle ?? '')) === 'alerte'
  // Pendant la panne simulée, la ventilation est coupée : elle ne compte pas
  const ventilationActive = etatSalle !== undefined && etatSalle.actions.ventilation && !etatSalle.incident
  return { musee: etatDuMusee(SALLES, etats), co2EnAlerte, ventilationActive }
}

// Fréquence à laquelle Lumen « réfléchit »
const INTERVALLE_REFLEXION_MS = 2000

// Ce qui compte comme une activité de la personne
export const ACTIVITES = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const

export function useCerveauLumen() {
  const { pathname } = useLocation()
  const { musee } = useMusee()
  const { message, dire, reglages, evenements } = useMascotte()

  // Heure de la dernière activité (souris, clavier, toucher, défilement).
  // (Mise à l'heure actuelle dans l'effet ci-dessous, à l'arrivée sur le site.)
  const derniereActivite = useRef(0)
  // Mémoire de Lumen : ce qu'il a déjà dit, et quand (gardée pendant toute la visite)
  const memoire = useRef<Memoire>(MEMOIRE_VIDE)

  // --- Détection d'inactivité ---
  useEffect(() => {
    function surActivite() {
      derniereActivite.current = Date.now()
    }
    surActivite() // on compte l'arrivée sur le site comme une activité
    // capture: true → on voit aussi le défilement des zones internes ;
    // passive: true → on ne ralentit jamais le défilement.
    for (const type of ACTIVITES) {
      window.addEventListener(type, surActivite, { capture: true, passive: true })
    }
    // Nettoyage : on retire tous les écouteurs
    return () => {
      for (const type of ACTIVITES) {
        window.removeEventListener(type, surActivite, { capture: true })
      }
    }
  }, [])

  // --- La réflexion ---
  // On range la fonction dans une ref, mise à jour à chaque affichage :
  // la minuterie appelle ainsi toujours la version qui connaît les données à jour.
  const reflechir = useRef(() => {})
  useEffect(() => {
    reflechir.current = () => {
      const maintenant = Date.now()

      // Où est la personne ?
      const lieu = pageDepuisChemin(pathname, SALLES.map((s) => s.id))


      // Étape de la visite guidée : le dernier événement « visite-etape »
      let etapeVisite: Contexte['etapeVisite']
      if (lieu.page === 'visite') {
        for (const e of evenements) {
          if (e.type === 'visite-etape') etapeVisite = { index: e.index, total: e.total }
        }
      }

      const contexte: Contexte = {
        ...lieu,
        etapeVisite,
        secondesInactivite: (maintenant - derniereActivite.current) / 1000,
        ...etatPourLumen(musee, lieu.idSalle), // état de toutes les salles, et de la salle actuelle
        evenements,
      }

      // La bulle actuelle (elle a pu être fermée ou remplacée par le mode Clippy)
      const affiche = message ? { id: message.id, gravite: message.gravite } : null
      const resultat = choisirMessage(contexte, { ...memoire.current, affiche }, reglages, maintenant)
      memoire.current = resultat.memoire
      if (resultat.message) dire(resultat.message)
    }
  })

  // Réflexion régulière (toutes les 2 s), minuterie arrêtée quand Lumen disparaît
  useEffect(() => {
    const minuterie = setInterval(() => reflechir.current(), INTERVALLE_REFLEXION_MS)
    return () => clearInterval(minuterie)
  }, [])

  // Réflexion immédiate à chaque changement de page ou nouvel événement
  useEffect(() => {
    reflechir.current()
  }, [pathname, evenements])
}
