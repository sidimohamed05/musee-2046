// Le cerveau de Lumen : ses réglages (sauvegardés), le message affiché,
// et la fonction dire() que les autres composants peuvent appeler.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { MascotteContext, type Message } from './MascotteContext'
import { ecrireReglages, lireReglages, peutParler, stockageDuNavigateur, type Niveau } from './reglages'

// Message de la toute première visite
const BIENVENUE: Message = {
  id: 'bienvenue',
  texte: 'Bonsoir, je suis Lumen, veilleur de nuit du musée. Je reste discret, promis.',
  gravite: 'info',
  action: { libelle: 'Commencer la visite', vers: '/visite' },
}

// Mode Clippy : des conseils inutiles, à intervalle régulier.
// C'est VOLONTAIREMENT pénible : la personne l'a activé pour voir la différence.
const PHRASES_CLIPPY = [
  'Il semble que vous regardiez un musée. Voulez-vous de l’aide pour regarder ?',
  'Astuce : pour lire un texte, commencez par la gauche.',
  'Vous n’avez pas bougé depuis 20 secondes. Tout va bien ?',
  'Saviez-vous que je peux aussi vous interrompre pendant que vous lisez ?',
  'Conseil de 2046 : clignez des yeux de temps en temps.',
]
const INTERVALLE_CLIPPY_MS = 20_000

function MascotteProvider({ children }: { children: ReactNode }) {
  // Au chargement : on lit les réglages sauvegardés (ou les valeurs par défaut).
  // À la toute première visite, Lumen commence par le message de bienvenue,
  // et on note qu'il a déjà accueilli la personne (sauvegardé juste après).
  const [depart] = useState(() => {
    const lus = lireReglages(stockageDuNavigateur())
    const premiereVisite = !lus.dejaAccueilli
    return {
      reglages: { ...lus, dejaAccueilli: true },
      message: premiereVisite && peutParler(lus, BIENVENUE.gravite) ? BIENVENUE : null,
    }
  })
  const [reglages, setReglages] = useState(depart.reglages)
  const [message, setMessage] = useState<Message | null>(depart.message)

  // Copie des réglages dans une « ref » : dire() peut ainsi lire les réglages
  // les plus récents tout en restant la même fonction d'un affichage à l'autre.
  const reglagesRef = useRef(reglages)

  // À chaque changement de réglages : on met la copie à jour et on sauvegarde
  useEffect(() => {
    reglagesRef.current = reglages
    ecrireReglages(stockageDuNavigateur(), reglages)
  }, [reglages])

  // Faire parler Lumen (si ses réglages le permettent)
  const dire = useCallback((nouveau: Message) => {
    if (!peutParler(reglagesRef.current, nouveau.gravite)) return
    setMessage(nouveau)
  }, [])

  const fermer = useCallback(() => setMessage(null), [])

  // Mode Clippy : une phrase inutile toutes les 20 secondes (sauf en silence)
  useEffect(() => {
    if (!reglages.modeClippy || reglages.silence) return
    let numero = 0
    const minuterie = setInterval(() => {
      numero = numero + 1
      const texte = PHRASES_CLIPPY[numero % PHRASES_CLIPPY.length]
      setMessage({ id: `clippy-${numero}`, texte, gravite: 'conseil' })
    }, INTERVALLE_CLIPPY_MS)
    // Nettoyage : on arrête dès que le mode est coupé (ou en silence)
    return () => clearInterval(minuterie)
  }, [reglages.modeClippy, reglages.silence])

  // --- Changer les réglages ---

  function basculerReduite() {
    setReglages((r) => ({ ...r, reduite: !r.reduite }))
  }

  function basculerSilence() {
    // En passant en silence, Lumen se tait aussi tout de suite
    if (!reglages.silence) setMessage(null)
    setReglages((r) => ({ ...r, silence: !r.silence }))
  }

  function changerNiveau(niveau: Niveau) {
    setReglages((r) => ({ ...r, niveau }))
  }

  function changerModeClippy(actif: boolean) {
    setReglages((r) => ({ ...r, modeClippy: actif }))
    // Petite démonstration immédiate (sauf en silence)
    if (actif && !reglages.silence) {
      setMessage({ id: 'clippy-0', texte: PHRASES_CLIPPY[0], gravite: 'conseil' })
    }
  }

  return (
    <MascotteContext.Provider
      value={{ message, dire, fermer, reglages, basculerReduite, basculerSilence, changerNiveau, changerModeClippy }}
    >
      {children}
    </MascotteContext.Provider>
  )
}

export default MascotteProvider
