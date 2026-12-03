import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useMuseum } from '../../context/useMuseum'
import { useWarmup, warmup, type WarmupPhase } from '../../museum/preload/warmup'
import { TimeTravelTunnelScene } from '../three/TimeTravelTunnelScene'
import { WebGLSafeCanvas } from '../three/WebGLSafeCanvas'

interface TimeTravelTransitionProps {
  direction: 'forward' | 'return'
  onComplete: () => void
}

const FORWARD_MILESTONES = [
  { threshold: 0, label: 'Départ du présent · 2026' },
  { threshold: 0.22, label: 'Traversée des décennies projetées · 2031' },
  { threshold: 0.48, label: 'Projection scientifique · 2036' },
  { threshold: 0.74, label: 'Scénarios imaginés · 2041' },
  { threshold: 0.9, label: 'Arrivée au Musée du Futur · 2046' },
]

const RETURN_MILESTONES = [
  { threshold: 0, label: 'Départ du Musée du Futur · 2046' },
  { threshold: 0.35, label: 'Retour à travers les décennies · 2036' },
  { threshold: 0.75, label: 'Retour au présent · 2026' },
]

/** Messages tied to REAL preparation states (never a simulated progress). */
const PHASE_MESSAGE: Record<WarmupPhase, string> = {
  idle: 'Préparation du portail temporel…',
  assets: 'Préparation du portail temporel…',
  building: 'Chargement des expositions…',
  uploading: 'Synchronisation de la destination 2046…',
  compiling: 'Initialisation de l’environnement…',
  ready: 'Arrivée imminente.',
}

/** Where the cruise holds if the museum is not ready yet (≈ progress 0.8). */
const HOLD_AT = 2.8
const DURATION = 4.1

/**
 * Cinematic time travel between 2026 and 2046.
 *
 * Performance notes (root cause of the former freeze):
 *  - the museum is no longer created during the tunnel: it is prepared on the
 *    departure screen (museum/preload/warmup.ts);
 *  - the year counter and progress line are written straight to the DOM from
 *    the GSAP timeline: no React re-render per frame;
 *  - if the visitor starts before the museum is ready, the timeline pauses in
 *    full cruise (the tunnel keeps flying) and resumes as soon as it is ready,
 *    so there is never a frozen frame or a cut.
 */
export function TimeTravelTransition({ direction, onComplete }: TimeTravelTransitionProps) {
  const { reducedMotion } = useMuseum()
  const forward = direction === 'forward'
  const { phase } = useWarmup()
  const progressRef = useRef(0)
  const flashRef = useRef<HTMLDivElement>(null)
  const hudRef = useRef<HTMLDivElement>(null)
  const yearRef = useRef<HTMLParagraphElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const [milestoneLabel, setMilestoneLabel] = useState(forward ? FORWARD_MILESTONES[0].label : RETURN_MILESTONES[0].label)
  const [holding, setHolding] = useState(false)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const startYear = forward ? 2026 : 2046
    const endYear = forward ? 2046 : 2026
    const milestones = forward ? FORWARD_MILESTONES : RETURN_MILESTONES
    const needsMuseum = forward
    let done = false
    const finish = () => {
      if (done) return
      done = true
      onComplete()
    }

    if (reducedMotion) {
      // A simple fade: still waits for the museum so the arrival is clean
      const timer = window.setTimeout(() => {
        if (yearRef.current) yearRef.current.textContent = String(endYear)
        if (!needsMuseum) finish()
        else warmup.whenReady().then(finish)
      }, 900)
      return () => window.clearTimeout(timer)
    }

    const anim = { progress: 0 }
    let lastLabel = ''
    const timeline = gsap.timeline({ onComplete: finish })
    timelineRef.current = timeline

    if (hudRef.current) {
      timeline.fromTo(hudRef.current, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out' }, 0)
    }

    timeline.to(
      anim,
      {
        progress: 1,
        duration: DURATION,
        ease: 'power2.inOut',
        onUpdate: () => {
          const p = anim.progress
          progressRef.current = p
          // Direct DOM writes: this runs every frame
          if (yearRef.current) yearRef.current.textContent = String(Math.round(startYear + (endYear - startYear) * p))
          const pct = `${(p * 100).toFixed(2)}%`
          if (barRef.current) barRef.current.style.width = pct
          if (dotRef.current) dotRef.current.style.left = pct
          let label = milestones[0].label
          for (const m of milestones) if (p >= m.threshold) label = m.label
          if (label !== lastLabel) {
            lastLabel = label
            setMilestoneLabel(label)
          }
        },
      },
      0,
    )

    if (needsMuseum) {
      timeline.addPause(HOLD_AT, () => {
        if (warmup.isReady()) {
          timeline.resume()
          return
        }
        setHolding(true)
        const slowTimer = window.setTimeout(() => setSlow(true), 8000)
        warmup.whenReady().then(() => {
          window.clearTimeout(slowTimer)
          setHolding(false)
          if (!done) timeline.resume()
        })
      })
    }

    if (flashRef.current) {
      timeline.fromTo(flashRef.current, { opacity: 0 }, { opacity: 0.92, duration: 0.45, ease: 'power2.in' }, 3.55)
      timeline.to(flashRef.current, { opacity: 1, duration: 0.15 }, 4.0)
    }

    return () => {
      timeline.kill()
      timelineRef.current = null
    }
  }, [forward, onComplete, reducedMotion])

  const skip = () => {
    const tl = timelineRef.current
    if (!forward || warmup.isReady() || !tl) {
      onComplete()
      return
    }
    // Not ready yet: jump to the cruise and let the museum finish
    if (tl.time() < HOLD_AT) tl.seek(HOLD_AT - 0.01)
  }

  const fallbackBackdrop = (
    <div className="h-full w-full bg-[radial-gradient(circle_at_center,rgba(95,225,255,0.22),#02030a_70%)]" />
  )

  const from = forward ? '2026' : '2046'
  const to = forward ? '2046' : '2026'

  return (
    <section
      aria-live="polite"
      aria-label={forward ? 'Voyage temporel de 2026 à 2046' : 'Retour de 2046 vers 2026'}
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#02030a]"
    >
      {/* 3D temporal corridor */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {reducedMotion ? (
          fallbackBackdrop
        ) : (
          <WebGLSafeCanvas fallback={fallbackBackdrop} cameraPosition={[0, 0, 5]} fov={58}>
            <TimeTravelTunnelScene progressRef={progressRef} direction={direction} />
          </WebGLSafeCanvas>
        )}
      </div>
      <div className="intro-vignette pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {/* Telemetry: one luminous number and a hairline of time */}
      <div ref={hudRef} className="relative z-20 flex w-full max-w-3xl flex-col items-center px-6 text-center">
        <p className="font-museum-wide text-[0.6rem] font-bold tracking-[0.6em] text-[#9fdcff] uppercase">
          {forward ? 'Voyage temporel' : 'Voyage de retour'}
        </p>
        <p
          ref={yearRef}
          className="mt-4 font-museum-serif text-[6rem] leading-none font-light tracking-[-0.04em] text-white tabular-nums drop-shadow-[0_0_40px_rgba(95,225,255,0.45)] sm:text-[10rem]"
        >
          {from}
        </p>
        <p className="mt-5 min-h-[1.25rem] font-museum-ui text-[0.68rem] tracking-[0.32em] text-[#cfe9ff] uppercase">
          {milestoneLabel}
        </p>

        <div className="mt-8 w-full max-w-lg">
          <div className="relative h-px w-full bg-white/15">
            <div
              ref={barRef}
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ffb46b] via-[#8a6cff] to-[#5fe1ff]"
              style={{ width: '0%' }}
            />
            <div
              ref={dotRef}
              className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_#5fe1ff]"
              style={{ left: '0%' }}
            />
          </div>
          <div className="mt-3 flex justify-between font-museum-ui text-[0.6rem] tracking-[0.3em] text-[#8f9bad] uppercase">
            <span>{from}</span>
            <span>{to}</span>
          </div>
        </div>

        {forward && (
          <p className="mt-6 min-h-[1rem] font-museum-ui text-[0.62rem] tracking-[0.22em] text-[#8f9bad]">
            {holding
              ? slow
                ? 'Le portail stabilise votre arrivée. Encore un instant.'
                : PHASE_MESSAGE[phase]
              : 'Tenez-vous bien. Vingt années, c’est court quand on les traverse à cette vitesse.'}
          </p>
        )}

        <button type="button" onClick={skip} className="museum-link mt-8 font-museum-ui text-[0.62rem] tracking-[0.3em] uppercase">
          Passer le voyage
        </button>
      </div>

      {/* Arrival light: the same cool white the museum resolves from */}
      <div ref={flashRef} className="pointer-events-none absolute inset-0 z-30 bg-[#eaf6ff] opacity-0" aria-hidden="true" />
    </section>
  )
}
