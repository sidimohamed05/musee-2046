// La voix de Lumen, pour TOUT le site (visite accessible et musée 3D).
//
// Lumen ne parle plus avec la voix (souvent robotique) du navigateur : ses
// répliques sont enregistrées à l'avance avec Piper, une synthèse vocale libre,
// dans public/voix/lumen/ (voir scripts/generer-voix.mjs). Un petit fichier,
// manifeste.json, dit quel fichier MP3 correspond à quelle réplique.
//
// Règles :
// - Lumen ne parle à voix haute que si le réglage « Voix » est activé, jamais en
//   silence, et seulement après une première interaction (clic, touche, toucher) :
//   un site ne doit pas se mettre à parler tout seul à l'ouverture ;
// - une seule lecture à la fois : la lecture en cours s'arrête avant la suivante ;
// - si un fichier manque (ou une réplique n'a pas de version parlée), Lumen reste
//   en texte : jamais de voix de secours robotique ;
// - pendant la lecture, la force du son fait briller la lumière du Lumen 3D.
// Le texte est TOUJOURS affiché à l'écran, avec ou sans voix.
import { reglagesLumen } from './reglagesPartages'

// Le manifeste : pour chaque réplique, son fichier, son empreinte et sa durée
export type Manifeste = {
  voix: string
  licence: string
  repliques: Record<string, { fichier: string; empreinte: string; duree: number }>
}

export const DOSSIER_VOIX = '/voix/lumen/'

// Les fichiers à jouer pour une liste de répliques, dans l'ordre (fonction pure, testée).
// Une réplique absente du manifeste est simplement sautée.
export function fichiersAJouer(manifeste: Manifeste | null, ids: string[] = []): { fichier: string; duree: number }[] {
  if (!manifeste) return []
  return ids.flatMap((id) => {
    const r = manifeste.repliques[id]
    return r ? [{ fichier: DOSSIER_VOIX + r.fichier, duree: r.duree }] : []
  })
}

// Durée totale (en secondes) de ces répliques, 0 si on ne la connaît pas
export function dureeTotale(manifeste: Manifeste | null, ids: string[] = []): number {
  return fichiersAJouer(manifeste, ids).reduce((total, f) => total + f.duree, 0)
}

// Force du son (0 à 1) à partir des échantillons de l'analyseur (valeurs 0–255, 128 = silence)
export function forceDuSon(echantillons: ArrayLike<number>): number {
  if (echantillons.length === 0) return 0
  let somme = 0
  for (let i = 0; i < echantillons.length; i++) {
    const v = (echantillons[i] - 128) / 128
    somme += v * v
  }
  const rms = Math.sqrt(somme / echantillons.length) // moyenne quadratique : 0 (silence) à ~0,5 (voix forte)
  return Math.min(1, rms * 4)
}

/**
 * Force de la parole de Lumen, de 0 (se tait) à 1 (parle fort).
 * Lue à chaque image par le Lumen 3D pour faire briller sa lumière.
 * Quand la voix est coupée, une parole « simulée » anime quand même la lumière.
 */
export const parole = { niveau: 0 }

// --- État interne du module ---
let manifeste: Manifeste | null = null
let chargement: Promise<Manifeste | null> | null = null
let manifesteIntrouvable = false
let aInteragi = false // la personne a-t-elle déjà cliqué, tapé ou touché l'écran ?
let jeton = 0 // numéro de la lecture en cours (les anciennes lectures l'ignorent)
let lecteur: HTMLAudioElement | null = null
let analyseur: AnalyserNode | null = null
let echantillons: Uint8Array<ArrayBuffer> | null = null
let animation: number | null = null

// Charge le manifeste une seule fois (seulement quand on en a besoin)
function chargerManifeste(): Promise<Manifeste | null> {
  if (!chargement) {
    chargement = fetch(DOSSIER_VOIX + 'manifeste.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<Manifeste>) : null))
      .catch(() => null)
      .then((m) => {
        manifeste = m
        manifesteIntrouvable = m === null
        return m
      })
  }
  return chargement
}

if (typeof window !== 'undefined') {
  // Première interaction : à partir de là, Lumen a le droit de parler à voix haute
  const premiereInteraction = () => {
    aInteragi = true
    for (const type of ['pointerdown', 'keydown', 'touchstart']) window.removeEventListener(type, premiereInteraction, true)
  }
  for (const type of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(type, premiereInteraction, true)
  // Voix déjà activée (choix gardé d'une visite précédente) : on prépare le manifeste
  if (reglagesLumen.lire().voix) void chargerManifeste()
}

function arreterAnimation() {
  if (animation !== null) window.cancelAnimationFrame(animation)
  animation = null
}

// Anime la lumière de Lumen pendant la durée d'une réplique, sans son
function simuler(secondes: number) {
  arreterAnimation()
  const debut = performance.now()
  const image = () => {
    const t = (performance.now() - debut) / 1000
    if (t > secondes) {
      parole.niveau = 0
      return
    }
    parole.niveau = 0.45 + 0.35 * Math.abs(Math.sin(t * 9.0) * Math.sin(t * 2.3 + 1))
    animation = window.requestAnimationFrame(image)
  }
  image()
}

// Le lecteur audio, créé au premier besoin, branché sur un analyseur de son
// (Web Audio) qui mesure la force de la voix à chaque image.
function lecteurAudio(): HTMLAudioElement {
  if (lecteur) return lecteur
  lecteur = new Audio()
  lecteur.preload = 'auto'
  try {
    const contexte = new AudioContext()
    const source = contexte.createMediaElementSource(lecteur)
    analyseur = contexte.createAnalyser()
    analyseur.fftSize = 512
    echantillons = new Uint8Array(analyseur.fftSize)
    source.connect(analyseur)
    analyseur.connect(contexte.destination)
    // Le navigateur peut avoir mis le contexte en pause : on le relance à chaque lecture
    lecteur.addEventListener('play', () => void contexte.resume())
  } catch {
    analyseur = null // sans Web Audio, le son passe quand même (lumière simulée)
  }
  return lecteur
}

// Fait briller la lumière selon la force du son, tant que le lecteur joue
function suivreLeSon(mon: number) {
  arreterAnimation()
  const image = () => {
    if (mon !== jeton) return
    if (analyseur && echantillons) {
      analyseur.getByteTimeDomainData(echantillons)
      // Lissage : la lumière monte vite et redescend doucement
      const cible = forceDuSon(echantillons)
      parole.niveau = cible > parole.niveau ? cible : parole.niveau * 0.86 + cible * 0.14
    } else {
      const t = performance.now() / 1000
      parole.niveau = 0.45 + 0.35 * Math.abs(Math.sin(t * 9.0) * Math.sin(t * 2.3 + 1))
    }
    animation = window.requestAnimationFrame(image)
  }
  image()
}

// Joue les fichiers l'un après l'autre
function jouer(fichiers: { fichier: string }[], mon: number) {
  const audio = lecteurAudio()
  let i = 0 // numéro du fichier en cours
  const suivant = (fini: number) => {
    // « fini » évite de sauter deux fichiers quand deux événements arrivent pour le même
    if (mon !== jeton || fini !== i) return
    i++
    if (i > fichiers.length) {
      arreterAnimation()
      parole.niveau = 0
      return
    }
    const numero = i
    audio.src = fichiers[numero - 1].fichier
    // Fin du fichier (ou erreur) : on passe au suivant
    audio.onended = () => suivant(numero)
    audio.onerror = () => suivant(numero)
    audio.play().then(
      () => suivreLeSon(mon),
      () => suivant(numero), // lecture refusée ou fichier introuvable : on passe (Lumen reste en texte)
    )
  }
  suivant(0)
}

export const voix = {
  // Faux si le manifeste n'a pas pu être chargé (fichiers audio introuvables)
  disponible(): boolean {
    return !manifesteIntrouvable
  },
  // Prépare le manifeste (à appeler quand on active la voix)
  preparer(): Promise<unknown> {
    return chargerManifeste()
  },
  // Durée (en secondes) des répliques parlées, 0 si on ne la connaît pas encore
  duree(ids?: string[]): number {
    return dureeTotale(manifeste, ids)
  },
  // Lumen a-t-il le droit de parler à voix haute maintenant ?
  autorisee(): boolean {
    const r = reglagesLumen.lire()
    return r.voix && !r.silence && aInteragi
  },
  // Lit les répliques « ids » (le texte affiché sert à animer la lumière quand
  // la voix ne joue pas). Une seule lecture à la fois.
  lire(texte: string, ids?: string[], secondes = 4) {
    voix.arreter()
    const mon = jeton
    const simulerSansSon = () => {
      if (reglagesLumen.lire().silence) parole.niveau = 0 // Lumen est éteint
      else simuler(Math.min(secondes, 0.5 + texte.length * 0.055))
    }
    if (!voix.autorisee() || !ids?.length) {
      simulerSansSon()
      return
    }
    void chargerManifeste().then((m) => {
      if (mon !== jeton) return // une autre réplique a pris la place entre-temps
      const fichiers = fichiersAJouer(m, ids)
      if (fichiers.length === 0) simulerSansSon()
      else jouer(fichiers, mon)
    })
  },
  // Arrête toute lecture en cours
  arreter() {
    jeton++
    arreterAnimation()
    parole.niveau = 0
    if (lecteur) {
      lecteur.onended = null
      lecteur.onerror = null
      lecteur.pause()
    }
  },
}
