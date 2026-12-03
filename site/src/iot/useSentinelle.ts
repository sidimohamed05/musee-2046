// Hook React qui fait « vivre » la Sentinelle :
// toutes les secondes, il demande au simulateur la mesure suivante
// et garde les 60 dernières mesures pour la courbe.
import { useEffect, useState } from 'react'
import type { ConfigSalle } from './config'
import { declencherIncident, etapeSuivante, etatInitial, type EtatSentinelle, type Mesures } from './simulateur'

// 1 seconde réelle = 1 minute simulée
const DUREE_TICK_MS = 1000

// Nombre de mesures gardées pour la courbe (60 minutes simulées)
export const TAILLE_HISTORIQUE = 60

// Heure à laquelle le visiteur « arrive » dans la salle : 10 h 00.
// On simule d'avance la première heure pour que la courbe soit déjà remplie.
const MINUTE_ARRIVEE = 10 * 60

// Un point de la courbe : les mesures + l'heure où elles ont été prises
export type Point = Mesures & { minute: number }

type Donnees = {
  etat: EtatSentinelle
  historique: Point[]
}

// Avance d'une minute et ajoute la nouvelle mesure à l'historique (si elle existe)
function avancer(donnees: Donnees, config: ConfigSalle): Donnees {
  const etat = etapeSuivante(donnees.etat, config, Math.random)

  // Pendant une coupure réseau, aucune nouvelle mesure n'arrive :
  // la courbe ne bouge pas.
  const nouvelleMesure = etat.minuteDerniereMesure === etat.minute
  if (!nouvelleMesure) {
    return { etat, historique: donnees.historique }
  }

  return { etat, historique: ajouterPoint(donnees.historique, etat) }
}

// Ajoute la mesure actuelle à la courbe et ne garde que les 60 derniers points.
// Si un point existe déjà pour cette minute (cas du bouton « Simuler un
// dépassement »), on le remplace au lieu d'en ajouter un deuxième.
function ajouterPoint(historique: Point[], etat: EtatSentinelle): Point[] {
  const point: Point = { ...etat.mesures, minute: etat.minute }
  const dernier = historique[historique.length - 1]
  const sansDoublon = dernier && dernier.minute === point.minute ? historique.slice(0, -1) : historique
  return [...sansDoublon, point].slice(-TAILLE_HISTORIQUE)
}

// Prépare la Sentinelle : état d'ouverture, puis simulation jusqu'à 10 h 00
function demarrer(config: ConfigSalle): Donnees {
  const etat = etatInitial(config, Math.random)
  let donnees: Donnees = { etat, historique: [{ ...etat.mesures, minute: etat.minute }] }
  while (donnees.etat.minute < MINUTE_ARRIVEE) {
    donnees = avancer(donnees, config)
  }
  return donnees
}

export function useSentinelle(config: ConfigSalle) {
  // La fonction passée à useState n'est appelée qu'au premier affichage
  const [donnees, setDonnees] = useState(() => demarrer(config))
  const [enPause, setEnPause] = useState(false)

  useEffect(() => {
    // En pause : on ne lance pas de minuterie
    if (enPause) return

    // Toutes les secondes, on avance d'une minute simulée
    const minuterie = setInterval(() => {
      setDonnees((precedentes) => avancer(precedentes, config))
    }, DUREE_TICK_MS)

    // Nettoyage : React appelle cette fonction quand on quitte la page
    // (ou quand on met en pause). On arrête la minuterie pour éviter
    // une fuite de mémoire.
    return () => clearInterval(minuterie)
  }, [enPause, config])

  // Bouton Pause / Reprendre
  function basculerPause() {
    setEnPause((p) => !p)
  }

  // Bouton « Simuler un dépassement » : l'incident est appliqué tout de suite,
  // sans attendre la seconde suivante (et même si la simulation est en pause).
  function simulerDepassement() {
    setDonnees((precedentes) => {
      const etat = declencherIncident(precedentes.etat, config)
      return { etat, historique: ajouterPoint(precedentes.historique, etat) }
    })
  }

  return { etat: donnees.etat, historique: donnees.historique, enPause, basculerPause, simulerDepassement }
}
