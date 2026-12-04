import { useEffect, useRef } from 'react'
import { useMuseum } from '../../context/useMuseum'
import { THEMATIC_ROOMS } from '../../../contenu/donnees/rooms'
import {
  ASK_AGAIN_LINE,
  FREE_LINE,
  GUIDED_LINE,
  INTRO_LINES,
  LEAVE_TOUR_LINE,
  VOICE_OFF_LINE,
  VOICE_ON_LINE,
  VOICE_UNAVAILABLE_LINE,
  VOIX_ACTIVEE,
  VOIX_CHOIX,
  VOIX_GUIDEE,
  VOIX_INTRO,
  VOIX_LIBRE,
  VOIX_REPRENDRE,
  buildTour,
  installationLine,
  resetLumenMemory,
  exhibitIntro,
  hallThreshold,
  readingTime,
  voixInstallation,
  wingWelcome,
} from '../lumen/script'
import { ambience } from '../audio/ambience'
import { lignesAccueil } from '../../../mascotte/regles'
import { reglagesLumen, useReglagesLumen } from '../../../mascotte/reglagesPartages'
import { voix } from '../../../mascotte/voix'
import { NAVE, WING_ORDER, isWingOpen, wingToWorld, worldToWing, yawToward } from '../config/layout'
import { ROOM_SPECS } from '../config/roomSpecs'
import { WING_IDENTITY } from '../config/wings'
import { CENTRE_HEIGHT, beforeAfterWorld, centreWorld, findSlot, slotFocusPose } from '../rooms/slots'
import { director } from '../state/director'
import { interaction, presence, type Target } from '../state/interaction'
import { lumenSignal, journey, useJourney } from '../state/journey'
import { skipIntro, stepBack } from './actions'
import { navInput, useZone } from '../state/navigation'

const roomById = Object.fromEntries(THEMATIC_ROOMS.map((r) => [r.id, r]))

/**
 * Runs the visitor's journey: Lumen's introduction and the choice between a
 * guided journey and free exploration, the guided tour, entering wings,
 * framing exhibits, the Cell's orbit, and keeping the museum context (stage,
 * visited rooms, viewed exhibits) in step with where the visitor stands.
 * Renders nothing.
 */
export function JourneyConductor({ arrived, reducedMotion }: { arrived: boolean; reducedMotion: boolean }) {
  const museum = useMuseum()
  const { phase, caption, sound, tourStep, tourPaused } = useJourney()
  // Réglages de Lumen, partagés avec tout le site (voix, silence, niveau…)
  const { voix: voiceOn, silence } = useReglagesLumen()
  const zone = useZone()
  const tour = useRef(buildTour())
  const revealed = useRef(false)
  const welcomed = useRef(new Set<string>())
  const museumRef = useRef(museum)
  museumRef.current = museum
  const viewed = () => museumRef.current.passport.viewedExhibits

  // Temps pendant lequel une réplique reste affichée : le temps de lecture, ou
  // plus si sa version parlée est plus longue (quand la voix est activée)
  const dureeReplique = (texte: string, ids?: string[]) =>
    Math.max(readingTime(texte), voix.autorisee() ? voix.duree(ids) + 0.6 : 0)

  // A fresh memory for every visit (liaisons, mention of the INSAF)
  useEffect(() => resetLumenMemory(), [])

  // Voice toggle: Lumen acknowledges it (and says so when the audio files are missing)
  const firstVoice = useRef(true)
  useEffect(() => {
    if (firstVoice.current) {
      firstVoice.current = false
      return
    }
    if (!voiceOn) {
      voix.arreter()
      journey.say(VOICE_OFF_LINE, 'label')
      return
    }
    void voix.preparer().then(() => {
      if (!voix.disponible()) journey.say(VOICE_UNAVAILABLE_LINE, 'label')
      else journey.say(VOICE_ON_LINE, 'lumen', { reponse: true, voix: [VOIX_ACTIVEE] })
    })
  }, [voiceOn])

  // Silence : Lumen se tait tout de suite (sa bulle se ferme, sa voix s'arrête)
  useEffect(() => {
    if (!silence) return
    voix.arreter()
    if (journey.get().caption?.speaker === 'lumen') journey.say(null)
  }, [silence])

  /* ----------------------------- intro ---------------------------------- */
  useEffect(() => {
    if (!arrived) return
    if (journey.get().phase !== 'arriving') return
    // Development aid: ?journey=free skips Lumen's introduction
    if (new URLSearchParams(window.location.search).get('journey') === 'free') {
      revealed.current = true
      lumenSignal.visible = 1
      journey.set({ phase: 'free' })
      return
    }
    navInput.walkLocked = true
    lumenSignal.visible = 1
    journey.set({ phase: 'intro' })
  }, [arrived])

  useEffect(() => {
    if (phase !== 'intro') return
    // Accueil selon les réglages (voir lignesAccueil dans src/mascotte/regles.ts) :
    // tout l'accueil, seulement la question en Discrète, rien en silence
    const lignes = lignesAccueil(reglagesLumen.lire(), INTRO_LINES)
    if (lignes.length === 0) {
      journey.set({ phase: 'choice' })
      return
    }
    const timers: number[] = []
    let at = 600
    lignes.forEach((line, i) => {
      const ids = [VOIX_INTRO[INTRO_LINES.indexOf(line)]]
      // L'accueil répond à l'arrivée du visiteur : déjà filtré par lignesAccueil
      timers.push(window.setTimeout(() => journey.say(line, 'lumen', { reponse: true, voix: ids }), at))
      at += dureeReplique(line, ids) * 1000
      if (i === lignes.length - 1) {
        timers.push(window.setTimeout(() => journey.set({ phase: 'choice' }), at - 1200))
      }
    })
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [phase])

  useEffect(() => {
    if (phase === 'choice') {
      navInput.walkLocked = false
      const dejaDit = [INTRO_LINES[INTRO_LINES.length - 1], ASK_AGAIN_LINE].includes(journey.get().caption?.text ?? '')
      if (!dejaDit) journey.say(ASK_AGAIN_LINE, 'lumen', { voix: [VOIX_CHOIX] })
    }
  }, [phase])

  /* --------------------------- voice ------------------------------------ */
  useEffect(() => {
    // Bulle fermée ou simple information du musée : Lumen se tait
    if (!caption || caption.speaker !== 'lumen') {
      voix.arreter()
      if (!caption) return
    }
    // Lecture à voix haute (seulement si « Voix » est activée : voir src/mascotte/voix.ts)
    if (caption.speaker === 'lumen') voix.lire(caption.text, caption.voix, readingTime(caption.text))
    // Captions in free exploration fade on their own
    // (une bulle avec un bouton reste plus longtemps, le temps de choisir)
    if (journey.get().phase === 'free') {
      const t = window.setTimeout(() => {
        if (journey.get().caption?.key === caption.key) journey.say(null)
      }, dureeReplique(caption.text, caption.voix) * 1000 + (caption.action ? 15000 : 1500))
      return () => window.clearTimeout(t)
    }
  }, [caption])

  useEffect(() => () => voix.arreter(), [])

  /* --------------------------- sound ------------------------------------ */
  useEffect(() => {
    if (sound) ambience.start()
    else ambience.stop()
  }, [sound])
  useEffect(() => {
    ambience.setRoom(zone.kind === 'room' && zone.roomId === 'medicine' ? 'medicine' : 'hall')
    if (zone.kind === 'room' && !welcomed.current.has(zone.roomId) && journey.get().phase !== 'guided') {
      welcomed.current.add(zone.roomId)
      // Lumen stays silent while a placard is being read
      if (!interaction.getFocus()) {
        const accueil = wingWelcome(zone.roomId, viewed())
        journey.say(accueil.texte, 'lumen', { voix: accueil.voix })
      }
    }
  }, [zone])
  useEffect(() => () => ambience.stop(), [])

  /* ----------------------- guided tour ---------------------------------- */
  useEffect(() => {
    if (phase !== 'guided') return
    const stop = tour.current[tourStep]
    if (!stop) return
    director.play({ ...stop.shot, duration: reducedMotion ? 0.001 : stop.shot.duration })
    journey.say(stop.line, 'lumen', { voix: [stop.voix] })
  }, [phase, tourStep, reducedMotion])

  useEffect(() => {
    if (phase !== 'guided' || tourPaused) return
    const stop = tour.current[tourStep]
    if (!stop || stop.final) return
    const wait = Math.max(stop.shot.duration, 0) + dureeReplique(stop.line, [stop.voix])
    const t = window.setTimeout(() => journey.set({ tourStep: tourStep + 1 }), wait * 1000)
    return () => window.clearTimeout(t)
  }, [phase, tourStep, tourPaused])

  // Taking control (walking) ends the guided journey
  useEffect(() => {
    if (phase !== 'guided') return
    const id = window.setInterval(() => {
      const moving =
        Math.abs(navInput.forward) + Math.abs(navInput.strafe) + Math.abs(navInput.joystickForward) + Math.abs(navInput.joystickStrafe) > 0.01
      if (moving) {
        director.stop()
        journey.set({ phase: 'free' })
        museumRef.current.selectNavigationMode('free')
        journey.say(LEAVE_TOUR_LINE, 'lumen', { reponse: true, voix: [VOIX_REPRENDRE] })
      }
    }, 200)
    return () => window.clearInterval(id)
  }, [phase])

  /* ------------------- where the visitor is (stage sync) ---------------- */
  useEffect(() => {
    const m = museumRef.current
    if (zone.kind === 'room') {
      if (m.stage !== 'room' || m.activeRoomId !== zone.roomId) m.enterRoom(zone.roomId)
      // First arrival in a hall: a slow look up at its ceiling
      if (zone.area === 'theatre' && !revealed.current && !director.isBusy() && !reducedMotion) {
        revealed.current = true
        playTheatreReveal(zone.roomId)
      }
    } else if (m.stage === 'room') {
      m.setStage('lobby')
    }
  }, [zone, reducedMotion])

  /* --------------------------- activation ------------------------------- */
  useEffect(() => {
    interaction.setActivator((target: Target) => activate(target))
    // Automated tests only (?test=1): lets the test bench drive the visit
    if (new URLSearchParams(window.location.search).has('test')) {
      ;(window as unknown as { __museumTest?: unknown }).__museumTest = {
        activate: (t: Target) => activate(t),
        prompt: () => interaction.getPrompt(),
        caption: () => journey.get().caption?.text ?? null,
        phase: () => journey.get().phase,
      }
    }
  })

  function enterWing(index: number) {
    const roomId = WING_ORDER[index]
    const id = WING_IDENTITY[roomId]
    if (!isWingOpen(roomId)) {
      const [x, z] = wingToWorld(index, 0, -5)
      const [px, pz] = wingToWorld(index, 0, 0)
      director.play({ kind: 'path', to: { x, z, yaw: yawToward(x, z, px, pz), pitch: 0.12 }, duration: 2.6, cancelable: true })
      journey.say(`Aile ${id.numeral} · ${roomById[roomId].title} : en préparation.`, 'label')
      return
    }
    // Pass only through waypoints still ahead of the visitor
    const here = worldToWing(index, presence.x, presence.z)
    const via = [-4, 3, NAVE.start + 4]
      .filter((v) => v > here.v + 0.5)
      .map((v) => {
        const [x, z] = wingToWorld(index, 0, v)
        return { x, z }
      })
    const { x: ex, z: ez, cx, cz } = hallThreshold(roomId)
    revealed.current = true
    director.play(
      {
        kind: 'path',
        via,
        to: { x: ex, z: ez, yaw: yawToward(ex, ez, cx, cz), pitch: 0.06 },
        duration: 8,
        cancelable: true,
      },
      { kind: 'path', to: { x: ex, z: ez, yaw: yawToward(ex, ez, cx, cz), pitch: 0.55 }, duration: 3.2, cancelable: true },
      { kind: 'path', to: { x: ex, z: ez, yaw: yawToward(ex, ez, cx, cz), pitch: 0.12 }, duration: 2.8, cancelable: true },
    )
    welcomed.current.add(roomId)
    const accueil = wingWelcome(roomId, viewed())
    journey.say(accueil.texte, 'lumen', { voix: accueil.voix })
  }

  function playTheatreReveal(roomId: (typeof WING_ORDER)[number]) {
    if (director.isBusy()) return
    // Stay where the visitor stands: look up at the ceiling, then settle
    const [cx, , cz] = centreWorld(roomId, 0)
    const here = { x: presence.x, z: presence.z }
    const yaw = yawToward(here.x, here.z, cx, cz)
    director.play(
      { kind: 'path', to: { x: here.x, z: here.z, yaw, pitch: 0.52 }, duration: 3.4, cancelable: true },
      { kind: 'path', to: { x: here.x, z: here.z, yaw, pitch: 0.1 }, duration: 2.6, cancelable: true },
    )
  }

  function activate(target: Target) {
    const m = museumRef.current
    switch (target.kind) {
      case 'choice': {
        if (target.mode === 'guided') {
          m.selectNavigationMode('guided')
          journey.set({ phase: 'guided', tourStep: 0, tourPaused: false })
          journey.say(GUIDED_LINE, 'lumen', { reponse: true, voix: [VOIX_GUIDEE] })
        } else {
          m.selectNavigationMode('free')
          journey.set({ phase: 'free' })
          navInput.walkLocked = false
          journey.say(FREE_LINE, 'lumen', { reponse: true, voix: [VOIX_LIBRE] })
        }
        return
      }
      case 'lumen': {
        // Le visiteur appelle Lumen : il répond toujours, même en silence
        if (journey.get().phase === 'free') {
          journey.say(ASK_AGAIN_LINE, 'lumen', { reponse: true, voix: [VOIX_CHOIX] })
          journey.set({ phase: 'choice' })
        }
        return
      }
      case 'portal':
        if (journey.get().phase === 'guided') {
          director.stop()
          journey.set({ phase: 'free' })
        }
        enterWing(target.index)
        return
      case 'exhibit': {
        const slot = findSlot(target.slotId)
        if (!slot) return
        const before = viewed()
        m.markExhibitViewed(slot.id)
        interaction.setFocus(target)
        journey.say(exhibitIntro(slot.exhibition, before), 'lumen', { reponse: true })
        director.play({ kind: 'path', to: slotFocusPose(slot), duration: 2.2, hold: true, saveReturn: true })
        return
      }
      case 'centre': {
        const spec = ROOM_SPECS[target.roomId]
        interaction.setFocus(target)
        journey.say(installationLine(target.roomId), 'lumen', { reponse: true, voix: [voixInstallation(target.roomId)] })
        director.play({
          kind: 'orbit',
          centre: centreWorld(target.roomId, CENTRE_HEIGHT[target.roomId]),
          radius: spec.centreRadius + 4,
          height: Math.min(3.4, CENTRE_HEIGHT[target.roomId] + 0.6),
          sweep: Math.PI * 1.5,
          duration: reducedMotion ? 0.001 : 18,
          saveReturn: true,
          onDone: () => {
            if (interaction.getFocus()?.kind === 'centre' && !reducedMotion) stepBack()
          },
        })
        return
      }
      case 'compare': {
        interaction.setFocus(target)
        const [bx, bz] = beforeAfterWorld(target.roomId)
        const index = WING_ORDER.indexOf(target.roomId)
        // Stand in front of the triptych, facing it
        const [fx, fz] = wingToWorld(index, 4.4 - 2.4 * Math.sin(1.0), NAVE.start + NAVE.length + 2.8 - 2.4 * Math.cos(1.0))
        director.play({
          kind: 'path',
          to: { x: fx, z: fz, yaw: yawToward(fx, fz, bx, bz), pitch: 0.02 },
          duration: reducedMotion ? 0.001 : 1.8,
          hold: true,
          saveReturn: true,
        })
        return
      }
    }
  }

  /* ------------------------------ keyboard ------------------------------ */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)) return
      const p = journey.get().phase
      if (e.key === 'Escape') {
        if (interaction.getFocus()) {
          e.preventDefault()
          stepBack()
        } else if (p === 'intro') skipIntro()
        return
      }
      if (p === 'choice' && (e.key === '1' || e.key === '2')) {
        activate({ kind: 'choice', mode: e.key === '1' ? 'guided' : 'free' })
        return
      }
      if (e.key === 'Enter') {
        const prompt = interaction.getPrompt()
        if (prompt) {
          e.preventDefault()
          activate(prompt)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return null
}
