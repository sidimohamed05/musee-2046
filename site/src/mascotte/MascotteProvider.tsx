// Le cerveau de Lumen : ses réglages (sauvegardés), le message affiché,
// et la fonction dire() que les autres composants peuvent appeler.
// Les réglages sont PARTAGÉS avec le musée 3D (voir reglagesPartages.ts).
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { MascotteContext, type Message } from './MascotteContext'
import { peutParler, type Niveau } from './reglages'
import { reglagesLumen, useReglagesLumen } from './reglagesPartages'
import { voix } from './voix'
import type { Evenement, EvenementDate } from './regles'
import { ACTION_BIENVENUE, TEXTE_BIENVENUE, phraseClippy } from './textes'

// Message de la toute première visite
const BIENVENUE: Message = {
  id: 'bienvenue',
  texte: TEXTE_BIENVENUE,
  voix: ['bienvenue'],
  gravite: 'info',
  action: { libelle: ACTION_BIENVENUE, vers: '/visite' },
}

// Mode Clippy : des conseils inutiles, à intervalle régulier.
// C'est VOLONTAIREMENT pénible : la personne l'a activé pour voir la différence.
const INTERVALLE_CLIPPY_MS = 20_000

// Nombre d'événements gardés en mémoire (les plus récents)
const TAILLE_EVENEMENTS = 10

function MascotteProvider({ children }: { children: ReactNode }) {
  // Les réglages partagés (relus à chaque changement, ici ou dans le musée 3D)
  const reglages = useReglagesLumen()

  // À la toute première visite, Lumen commence par le message de bienvenue
  const [message, setMessage] = useState<Message | null>(() => {
    const lus = reglagesLumen.lire()
    return !lus.dejaAccueilli && peutParler(lus, BIENVENUE.gravite) ? BIENVENUE : null
  })
  // … et on note qu'il a déjà accueilli la personne
  useEffect(() => {
    if (!reglagesLumen.lire().dejaAccueilli) reglagesLumen.modifier({ dejaAccueilli: true })
  }, [])

  // Faire parler Lumen (si ses réglages le permettent).
  // reglagesLumen.lire() donne toujours les réglages les plus récents.
  const dire = useCallback((nouveau: Message) => {
    if (!peutParler(reglagesLumen.lire(), nouveau.gravite, nouveau.reponse)) return
    setMessage(nouveau)
  }, [])

  const fermer = useCallback(() => setMessage(null), [])

  // Voix : chaque nouveau message est lu à voix haute (si « Voix » est activée,
  // voir voix.ts) ; fermer la bulle arrête la lecture.
  useEffect(() => {
    if (message) voix.lire(message.texte, message.voix)
    else voix.arreter()
  }, [message])
  useEffect(() => () => voix.arreter(), [])

  // Les pages préviennent Lumen de ce qui se passe (voir regles.ts).
  // On note l'heure de chaque événement et on ne garde que les 10 derniers.
  const [evenements, setEvenements] = useState<EvenementDate[]>([])
  const signaler = useCallback((evenement: Evenement) => {
    setEvenements((liste) => [...liste, { ...evenement, a: Date.now() }].slice(-TAILLE_EVENEMENTS))
  }, [])

  // Mode Clippy : une phrase inutile toutes les 20 secondes (sauf en silence)
  useEffect(() => {
    if (!reglages.modeClippy || reglages.silence) return
    let numero = 0
    const minuterie = setInterval(() => {
      numero = numero + 1
      setMessage({ id: `clippy-${numero}`, ...phraseClippy(numero), gravite: 'conseil' })
    }, INTERVALLE_CLIPPY_MS)
    // Nettoyage : on arrête dès que le mode est coupé (ou en silence)
    return () => clearInterval(minuterie)
  }, [reglages.modeClippy, reglages.silence])

  // --- Changer les réglages ---

  function basculerReduite() {
    reglagesLumen.modifier({ reduite: !reglages.reduite })
  }

  function basculerSilence() {
    // En passant en silence, Lumen se tait aussi tout de suite
    if (!reglages.silence) setMessage(null)
    reglagesLumen.modifier({ silence: !reglages.silence })
  }

  function changerNiveau(niveau: Niveau) {
    reglagesLumen.modifier({ niveau })
  }

  function basculerVoix() {
    reglagesLumen.modifier({ voix: !reglages.voix })
    // En coupant la voix, la lecture en cours s'arrête aussitôt ;
    // en l'activant, on prépare la liste des fichiers audio
    if (reglages.voix) voix.arreter()
    else void voix.preparer()
  }

  function changerModeClippy(actif: boolean) {
    reglagesLumen.modifier({ modeClippy: actif })
    // Petite démonstration immédiate (sauf en silence)
    if (actif && !reglages.silence) {
      setMessage({ id: 'clippy-0', ...phraseClippy(0), gravite: 'conseil' })
    }
  }

  return (
    <MascotteContext.Provider
      value={{
        message,
        dire,
        fermer,
        evenements,
        signaler,
        reglages,
        basculerReduite,
        basculerSilence,
        changerNiveau,
        basculerVoix,
        changerModeClippy,
      }}
    >
      {children}
    </MascotteContext.Provider>
  )
}

export default MascotteProvider
