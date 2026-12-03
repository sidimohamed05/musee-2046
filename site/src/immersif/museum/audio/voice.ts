import { lumenSignal } from '../state/journey'

/**
 * Voix de Lumen (synthèse vocale du navigateur), en français uniquement.
 *
 *  - Choisit en priorité une voix fr-FR naturelle ou neuronale, sinon toute
 *    voix fr-* ; ne retombe JAMAIS sur une voix anglaise. Sans voix française,
 *    Lumen reste en sous-titres (voir `voice.hasFrench()`).
 *  - Une seule lecture à la fois : la lecture en cours est annulée avant d'en
 *    lancer une nouvelle.
 *  - La réplique est découpée par phrases, ce qui évite les coupures de
 *    certains moteurs sur les textes longs.
 * Quand la voix est coupée, la lumière de Lumen « parle » quand même grâce à une
 * enveloppe simulée, pour que sa présence reste vivante.
 */

let preferred: SpeechSynthesisVoice | null = null
let searched = false
let simulateTimer: number | null = null
let simulateRaf: number | null = null
let token = 0

function pickVoice() {
  if (preferred || typeof speechSynthesis === 'undefined') return preferred
  const voices = speechSynthesis.getVoices()
  if (!voices.length) return null
  searched = true
  const fr = voices.filter((v) => v.lang.toLowerCase().startsWith('fr'))
  const frFR = fr.filter((v) => v.lang.toLowerCase().replace('_', '-') === 'fr-fr')
  const natural = (v: SpeechSynthesisVoice) => /natural|neural|online|premium|enhanced|google/i.test(v.name)
  const female = (v: SpeechSynthesisVoice) => /denise|amélie|amelie|audrey|julie|marie|aurélie|aurelie|virginie|hortense|elsa|céline|celine|female|femme/i.test(v.name)
  preferred =
    frFR.find((v) => natural(v) && female(v)) ??
    frFR.find(natural) ??
    frFR.find(female) ??
    frFR[0] ??
    fr.find(natural) ??
    fr[0] ??
    null
  return preferred
}

function stopSimulation() {
  if (simulateTimer !== null) window.clearTimeout(simulateTimer)
  if (simulateRaf !== null) window.cancelAnimationFrame(simulateRaf)
  simulateTimer = null
  simulateRaf = null
}

/** Anime la lumière de Lumen pendant la durée d'une réplique, sans audio. */
function simulate(seconds: number) {
  stopSimulation()
  const start = performance.now()
  const tick = () => {
    const t = (performance.now() - start) / 1000
    if (t > seconds) {
      lumenSignal.speaking = 0
      return
    }
    lumenSignal.speaking = 0.45 + 0.35 * Math.abs(Math.sin(t * 9.0) * Math.sin(t * 2.3 + 1))
    simulateRaf = window.requestAnimationFrame(tick)
  }
  tick()
}

/** Améliore la prononciation de quelques termes avec les voix de synthèse. */
function forSpeech(text: string) {
  return text
    .replace(/QrX16/g, 'Q R X seize')
    .replace(/CH2019/g, 'C H deux-mille-dix-neuf')
    .replace(/\bINSAF\b/g, 'INSAF')
    .replace(/\bN2I\b/g, 'Nuit de l’Info')
    .replace(/–/g, ' à ')
}

function sentences(text: string) {
  return (text.match(/[^.!?…]+[.!?…]+[»”"’)]*\s*|[^.!?…]+$/g) ?? [text]).map((s) => s.trim()).filter(Boolean)
}

export const voice = {
  /** True when a French voice exists on this device (false while still unknown). */
  hasFrench() {
    return Boolean(pickVoice())
  },
  /** True once the voice list has been read at least once. */
  known() {
    pickVoice()
    return searched
  },
  speak(text: string, enabled: boolean, seconds: number) {
    stopSimulation()
    const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null
    synth?.cancel()
    const v = enabled ? pickVoice() : null
    if (!enabled || !synth || !v) {
      simulate(Math.min(seconds, 0.5 + text.length * 0.055))
      return
    }
    const my = ++token
    const parts = sentences(forSpeech(text))
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part)
      u.voice = v
      u.lang = v.lang
      u.rate = 0.97
      u.pitch = 1
      u.onstart = () => {
        if (my === token) lumenSignal.speaking = 0.6
      }
      u.onboundary = () => {
        if (my !== token) return
        lumenSignal.speaking = 1
        if (simulateTimer !== null) window.clearTimeout(simulateTimer)
        simulateTimer = window.setTimeout(() => {
          lumenSignal.speaking = 0.5
        }, 120)
      }
      u.onend = () => {
        if (my === token && i === parts.length - 1) lumenSignal.speaking = 0
      }
      synth.speak(u)
    })
  },
  stop() {
    token++
    stopSimulation()
    lumenSignal.speaking = 0
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  },
}

if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    preferred = null
    pickVoice()
  })
}
