// La voix de Lumen, pour TOUT le site (visite accessible et musée 3D).
// Elle utilise la synthèse vocale du navigateur (speechSynthesis).
// Construit à partir du module de voix du musée 3D du coéquipier.
//
// Règles :
// - voix françaises uniquement, jamais d'anglais ; de préférence une voix
//   masculine (Lumen est « il ») ; sans voix française, on reste en sous-titres ;
// - une seule lecture à la fois : la lecture en cours est annulée avant la suivante ;
// - Lumen ne parle à voix haute que si le réglage « Voix » est activé, jamais en
//   silence, et seulement après une première interaction (clic, touche, toucher) :
//   un site ne doit pas se mettre à parler tout seul à l'ouverture.
// Le texte est TOUJOURS affiché à l'écran, avec ou sans voix.
import { reglagesLumen } from './reglagesPartages'

// Ce dont on a besoin d'une voix (SpeechSynthesisVoice a ces deux champs)
export type VoixDisponible = { name: string; lang: string }

// Prénoms et mots qui désignent une voix masculine dans les navigateurs courants
// (Windows : Paul, Henri, Claude ; macOS : Thomas, Nicolas ; Android : « male »…)
const MASCULINE = /\b(thomas|nicolas|paul|henri|claude|guillaume|antoine|jean|louis|mathieu|fabrice|gerard|gérard|remy|rémy|daniel|male|homme|masculin)\b/i
// Voix de meilleure qualité (voix « naturelles » ou « neuronales »)
const NATURELLE = /natural|neural|online|premium|enhanced|google/i

// Choisit la voix de Lumen parmi celles du navigateur (fonction pure, testée).
// Ordre de préférence : fr-FR masculine naturelle, fr-FR masculine, fr-FR naturelle,
// n'importe quelle fr-FR, puis n'importe quelle voix française (fr-CA, fr-BE…).
// Renvoie null s'il n'y a aucune voix française.
export function choisirVoix<V extends VoixDisponible>(voix: V[]): V | null {
  const francaises = voix.filter((v) => v.lang.toLowerCase().startsWith('fr'))
  const deFrance = francaises.filter((v) => v.lang.toLowerCase().replace('_', '-') === 'fr-fr')
  const masculine = (v: V) => MASCULINE.test(v.name)
  const naturelle = (v: V) => NATURELLE.test(v.name)
  return (
    deFrance.find((v) => masculine(v) && naturelle(v)) ??
    deFrance.find(masculine) ??
    deFrance.find(naturelle) ??
    deFrance[0] ??
    francaises.find(masculine) ??
    francaises[0] ??
    null
  )
}

// Découpe un texte en phrases (certains moteurs coupent les textes longs)
export function enPhrases(texte: string): string[] {
  return (texte.match(/[^.!?…]+[.!?…]+[»”"’)]*\s*|[^.!?…]+$/g) ?? [texte]).map((s) => s.trim()).filter(Boolean)
}

// Améliore la prononciation de quelques termes
function pourLaVoix(texte: string): string {
  return texte
    .replace(/QrX16/g, 'Q R X seize')
    .replace(/CH2019/g, 'C H deux-mille-dix-neuf')
    .replace(/\bN2I\b/g, 'Nuit de l’Info')
    .replace(/CO₂/g, 'CO2')
    .replace(/–/g, ' à ')
}

/**
 * Force de la parole de Lumen, de 0 (se tait) à 1 (parle fort).
 * Lue à chaque image par le Lumen 3D pour faire briller sa lumière.
 * Quand la voix est coupée, une parole « simulée » anime quand même la lumière.
 */
export const parole = { niveau: 0 }

// --- État interne du module ---
const synthese = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null
let voixChoisie: SpeechSynthesisVoice | null = null
let listeLue = false // la liste des voix a-t-elle déjà été lue ?
let aInteragi = false // la personne a-t-elle déjà cliqué, tapé ou touché l'écran ?
let jeton = 0 // numéro de la lecture en cours (les anciennes lectures l'ignorent)
let minuterie: number | null = null
let animation: number | null = null

function voixDeLumen(): SpeechSynthesisVoice | null {
  if (voixChoisie || !synthese) return voixChoisie
  const liste = synthese.getVoices()
  if (!liste.length) return null // liste pas encore chargée par le navigateur
  listeLue = true
  voixChoisie = choisirVoix(liste)
  return voixChoisie
}

if (typeof window !== 'undefined') {
  // Première interaction : à partir de là, Lumen a le droit de parler à voix haute
  const premiereInteraction = () => {
    aInteragi = true
    for (const type of ['pointerdown', 'keydown', 'touchstart']) window.removeEventListener(type, premiereInteraction, true)
  }
  for (const type of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(type, premiereInteraction, true)
  // Les voix arrivent parfois après le chargement de la page
  synthese?.addEventListener?.('voiceschanged', () => {
    voixChoisie = null
    voixDeLumen()
  })
}

function arreterSimulation() {
  if (minuterie !== null) window.clearTimeout(minuterie)
  if (animation !== null) window.cancelAnimationFrame(animation)
  minuterie = null
  animation = null
}

// Anime la lumière de Lumen pendant la durée d'une réplique, sans son
function simuler(secondes: number) {
  arreterSimulation()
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

export const voix = {
  // Vrai si l'appareil a une voix française (faux tant que la liste n'est pas connue)
  francaiseDisponible(): boolean {
    return Boolean(voixDeLumen())
  },
  // Vrai dès que la liste des voix a été lue au moins une fois
  listeConnue(): boolean {
    voixDeLumen()
    return listeLue
  },
  // Lumen a-t-il le droit de parler à voix haute maintenant ?
  autorisee(): boolean {
    const r = reglagesLumen.lire()
    return r.voix && !r.silence && aInteragi && Boolean(synthese) && Boolean(voixDeLumen())
  },
  // Lit un texte. Si la voix n'est pas autorisée, la lumière « parle » quand même
  // (sauf en silence : Lumen est éteint). secondes : durée d'affichage du texte.
  lire(texte: string, secondes = 4) {
    arreterSimulation()
    synthese?.cancel() // une seule lecture à la fois
    jeton++
    if (!voix.autorisee() || !synthese) {
      if (reglagesLumen.lire().silence) parole.niveau = 0
      else simuler(Math.min(secondes, 0.5 + texte.length * 0.055))
      return
    }
    const voixLumen = voixDeLumen()
    const mon = jeton
    const phrases = enPhrases(pourLaVoix(texte))
    phrases.forEach((phrase, i) => {
      const enonce = new SpeechSynthesisUtterance(phrase)
      if (voixLumen) {
        enonce.voice = voixLumen
        enonce.lang = voixLumen.lang
      }
      enonce.rate = 0.97
      enonce.pitch = 0.95
      enonce.onstart = () => {
        if (mon === jeton) parole.niveau = 0.6
      }
      // À chaque mot, un petit éclat de lumière
      enonce.onboundary = () => {
        if (mon !== jeton) return
        parole.niveau = 1
        if (minuterie !== null) window.clearTimeout(minuterie)
        minuterie = window.setTimeout(() => {
          parole.niveau = 0.5
        }, 120)
      }
      enonce.onend = () => {
        if (mon === jeton && i === phrases.length - 1) parole.niveau = 0
      }
      synthese.speak(enonce)
    })
  },
  // Arrête toute lecture en cours
  arreter() {
    jeton++
    arreterSimulation()
    parole.niveau = 0
    synthese?.cancel()
  },
}
