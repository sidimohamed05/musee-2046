import { useEffect, useRef, useState } from 'react'
import { useMuseum } from '../../context/useMuseum'
import { useWarmup, warmup } from '../../museum/preload/warmup'
import { IntroGateScene } from '../three/IntroGateScene'
import { WebGLSafeCanvas } from '../three/WebGLSafeCanvas'

const HOLD_SECONDS = 1.4
const circumference = 2 * Math.PI * 46

/**
 * Stage A — the departure terminal, 2026.
 * A full-screen 3D view of the Chrono Gate. Visitors press and hold to charge
 * the gate (a quick click or Enter charges it automatically); when the ring
 * closes, the journey to 2046 begins.
 */
export function WelcomeScreen() {
  const { startExperience, reducedMotion, toggleReducedMotion } = useMuseum()
  const chargeRef = useRef(0)
  const ringRef = useRef<SVGCircleElement>(null)
  const [charging, setCharging] = useState(false)
  const warm = useWarmup()
  // The gate opens only once the museum is fully prepared: the time travel
  // then has nothing left to load and stays perfectly fluid.
  const [waiting, setWaiting] = useState(false)
  const launch = useRef(() => {})
  launch.current = () => {
    if (warmup.isReady()) {
      startExperience()
      return
    }
    setWaiting(true)
    warmup.whenReady().then(() => startExperience())
  }
  const [revealed, setRevealed] = useState(false)
  const holding = useRef(false)
  const auto = useRef(false)
  const pressStart = useRef(0)
  const started = useRef(false)

  useEffect(() => {
    const id = window.setTimeout(() => setRevealed(true), 80)
    return () => window.clearTimeout(id)
  }, [])

  // Charge loop
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let p = chargeRef.current
      if (holding.current || auto.current) p = Math.min(1, p + dt / HOLD_SECONDS)
      else p = Math.max(0, p - dt / 0.6)
      chargeRef.current = p
      // Direct DOM write: no React render per frame while the museum prepares
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(circumference * (1 - p))
      setCharging(p > 0.02)
      if (p >= 1 && !started.current) {
        started.current = true
        launch.current()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [startExperience])

  const begin = () => {
    if (reducedMotion) {
      if (!started.current) {
        started.current = true
        launch.current()
      }
      return
    }
    auto.current = true
  }

  const statusLine =
    warm.phase === 'ready'
      ? 'Musée prêt · le voyage peut commencer'
      : `Préparation du musée · ${Math.round(warm.progress * 100)} %`

  return (
    <main className="intro-root fixed inset-0 overflow-hidden bg-[#03050a] text-[#eef4fb]">
      <div className="absolute inset-0">
        <WebGLSafeCanvas
          fallback={<div className="h-full w-full bg-[radial-gradient(circle_at_50%_45%,rgba(95,225,255,0.16),#03050a_60%)]" />}
          cameraPosition={[0, 2.2, 8.5]}
          fov={46}
        >
          <IntroGateScene chargeRef={chargeRef} reducedMotion={reducedMotion} />
        </WebGLSafeCanvas>
      </div>
      <div className="intro-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Top bar */}
      <header
        className={`absolute inset-x-0 top-0 flex items-start justify-between px-6 pt-6 transition-opacity duration-1000 sm:px-10 sm:pt-8 ${
          revealed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div>
          <p className="font-museum-wide text-[0.62rem] tracking-[0.5em] text-[#9fdcff] uppercase">Nuit de l&apos;Info 2026</p>
          <p className="mt-2 font-museum-ui text-[0.62rem] tracking-[0.3em] text-[#8f9bad] uppercase">Terminal de départ · Année 2026</p>
        </div>
        <button
          type="button"
          onClick={toggleReducedMotion}
          aria-pressed={reducedMotion}
          className="museum-link font-museum-ui text-[0.62rem] tracking-[0.28em] uppercase"
        >
          {reducedMotion ? 'Animations réduites' : 'Animations complètes'}
        </button>
      </header>

      {/* Identity */}
      <section
        aria-labelledby="intro-title"
        className={`absolute top-[14%] left-6 max-w-xl transition-all duration-[1600ms] ease-out sm:left-12 lg:left-16 ${
          revealed ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
      >
        <h1 id="intro-title">
          <span className="block font-museum-wide text-[0.8rem] font-bold tracking-[0.55em] text-[#cfe9ff] uppercase sm:text-[0.95rem]">
            Musée du Futur
          </span>
          <span className="mt-2 block font-museum-serif text-[5.5rem] leading-[0.9] font-light tracking-[-0.04em] text-white sm:text-[8.5rem]">
            2046
          </span>
        </h1>
        <p className="mt-6 max-w-md font-museum-serif text-base leading-relaxed font-light text-[#cdd6e1] sm:text-lg">
          Vingt ans de progrès humains, documentés. Vingt ans d’avenir, imaginés. Franchissez la Porte chronologique.
        </p>
        <ul className="mt-8 space-y-3 font-museum-ui text-[0.68rem] tracking-[0.22em] text-[#aeb9c7] uppercase">
          <li className="flex items-center gap-4">
            <span className="h-px w-8 bg-[#f1e4cf]" aria-hidden="true" />
            2006–2026 · Histoire vérifiée, sources citées
          </li>
          <li className="flex items-center gap-4">
            <span className="h-px w-8 bg-[#5fe1ff]" aria-hidden="true" />
            2026–2046 · Projections et scénarios, clairement signalés
          </li>
          <li className="flex items-center gap-4">
            <span className="h-px w-8 bg-[#8a6cff]" aria-hidden="true" />
            Six ailes · Guidées par Lumen
          </li>
          <li className="flex items-center gap-4">
            <span className="h-px w-8 bg-[#9fdcff]" aria-hidden="true" />
            Défis Nuit de l’Info 2018 et 2020 · au cœur des salles
          </li>
        </ul>
      </section>

      {/* Start: press and hold to open the gate */}
      <div
        className={`absolute inset-x-0 bottom-10 flex flex-col items-center transition-opacity delay-500 duration-1000 sm:bottom-14 ${
          revealed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <button
          type="button"
          aria-label="Commencer : maintenez pour ouvrir la Porte chronologique"
          className="intro-start group relative h-28 w-28 cursor-pointer touch-none select-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            holding.current = true
            pressStart.current = performance.now()
            if (reducedMotion) begin()
          }}
          onPointerUp={() => {
            holding.current = false
            // A quick click charges the gate automatically
            if (performance.now() - pressStart.current < 260) begin()
          }}
          onPointerCancel={() => {
            holding.current = false
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              begin()
            }
          }}
        >
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(207,233,255,0.25)" strokeWidth="1" />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="#5fe1ff"
              strokeWidth="2"
              strokeLinecap="round"
              ref={ringRef}
              strokeDasharray={circumference}
              style={{ strokeDashoffset: circumference }}
            />
          </svg>
          <span className="absolute inset-[18%] rounded-full border border-[#cfe9ff]/30 bg-[#5fe1ff]/5 transition-colors duration-300 group-hover:bg-[#5fe1ff]/15" />
          <span className="absolute inset-0 flex items-center justify-center font-museum-wide text-[0.55rem] font-bold tracking-[0.3em] text-white uppercase">
            Partir
          </span>
        </button>
        <p className="mt-5 font-museum-ui text-[0.62rem] tracking-[0.32em] text-[#aeb9c7] uppercase">
          {waiting
            ? 'Le portail temporel se prépare…'
            : charging
              ? 'Ouverture de la Porte chronologique…'
              : 'Maintenir pour partir'}
        </p>
        <p className="mt-2 font-museum-ui text-[0.56rem] tracking-[0.26em] text-[#6d7889] uppercase" aria-live="polite">
          {statusLine}
        </p>
      </div>
    </main>
  )
}
