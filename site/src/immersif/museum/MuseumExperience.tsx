import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useMuseum } from '../context/useMuseum'
import { ARRIVAL_POSE, EYE_HEIGHT } from './config/layout'
import { MuseumHUD } from './hud/MuseumHUD'
import { JourneyConductor } from './journey/JourneyConductor'
import { useVisitorInput } from './navigation/useVisitorInput'
import { MuseumScene } from './scene/MuseumScene'
import { director } from './state/director'
import { interaction } from './state/interaction'
import { lumenSignal, journey } from './state/journey'
import { resetNavInput, wayfinding } from './state/navigation'
import { useQuality } from './state/quality'

class MuseumErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function useIsTouch() {
  const [touch] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  )
  return touch
}

/**
 * The Museum of the Future 2046 — one persistent, full-viewport 3D building
 * that the visitor enters straight out of the time tunnel.
 */
export function MuseumExperience({ active = true }: { active?: boolean }) {
  const { reducedMotion, toggleReducedMotion, returnTo2026 } = useMuseum()
  const quality = useQuality()
  // Shadows are decided once per visit: switching them later would recompile
  // every material in the building (a visible hitch).
  const [shadows] = useState(() => quality.shadows)
  const isTouch = useIsTouch()
  const surfaceRef = useRef<HTMLDivElement>(null)
  const [arrived, setArrived] = useState(false)
  const [veil, setVeil] = useState(true)

  // Fresh navigation state for every visit
  useState(() => {
    resetNavInput()
    wayfinding.reset()
    journey.reset()
    director.stop()
    director.state.saved = null
    interaction.setFocus(null)
    interaction.setPrompt(null)
    lumenSignal.visible = 0
    return true
  })

  useVisitorInput(surfaceRef, active)

  // The time tunnel ends in a white flash; the museum resolves out of it.
  useEffect(() => {
    if (!active) return
    // Wait for the first painted frame so the dissolve is actually animated
    const id = window.setTimeout(() => setVeil(false), 80)
    return () => window.clearTimeout(id)
  }, [active])

  const handleArrival = useCallback(() => {
    setArrived(true)
    surfaceRef.current?.focus({ preventScroll: true })
  }, [])

  const fallback = (
    <div className="flex h-full w-full items-center justify-center bg-[#05070b] px-8 text-center">
      <div className="max-w-md">
        <p className="font-museum-serif text-3xl text-[#f2f6fb]">Le musée ne peut pas s’afficher en 3D.</p>
        <p className="mt-4 font-museum-ui text-sm leading-relaxed text-[#8f9bad]">
          Votre appareil ne parvient pas à afficher le musée en 3D (WebGL indisponible). Essayez une version
          récente de Chrome, Edge, Firefox ou Safari avec l’accélération matérielle activée, ou ajoutez
          « ?quality=low » à l’adresse pour la qualité « Économe ».
        </p>
      </div>
    </div>
  )

  return (
    <main
      className={`museum-root fixed inset-0 overflow-hidden bg-[#05070b] ${active ? '' : 'pointer-events-none opacity-0'}`}
      aria-label="Musée du Futur 2046"
      aria-hidden={!active}
    >
      <div
        ref={surfaceRef}
        tabIndex={0}
        role="application"
        aria-roledescription="musée en 3D"
        aria-label="Le musée. Faites glisser pour regarder autour de vous, utilisez Z Q S D, W A S D ou les flèches pour marcher et tourner, la molette pour avancer, ou cliquez sur le sol pour vous y rendre."
        className={`absolute inset-0 touch-none outline-none ${arrived ? 'cursor-grab active:cursor-grabbing' : 'cursor-wait'}`}
      >
        <MuseumErrorBoundary fallback={fallback}>
          <Canvas
            // Hidden while preparing: never render (a render would compile shaders
            // synchronously). SceneWarmup compiles asynchronously, then renders
            // exactly one hidden frame by hand.
            frameloop={active ? 'always' : 'never'}
            dpr={quality.dpr}
            shadows={shadows ? 'percentage' : false}
            camera={{ fov: 62, near: 0.1, far: 220, position: [0, EYE_HEIGHT, ARRIVAL_POSE.startZ] }}
            gl={{
              antialias: !quality.postprocessing,
              powerPreference: 'high-performance',
              stencil: false,
            }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping
              gl.toneMappingExposure = 1.0
            }}
          >
            <MuseumScene
              active={active}
              shadows={shadows}
              quality={quality}
              reducedMotion={reducedMotion}
              hoverParallax={!isTouch}
              onArrivalComplete={handleArrival}
            />
          </Canvas>
        </MuseumErrorBoundary>
      </div>

      {/* Photographic vignette (cheap, and present on every quality tier) */}
      <div className="museum-vignette pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {active && (
        <>
          <JourneyConductor arrived={arrived} reducedMotion={reducedMotion} />
          <MuseumHUD
            arrived={arrived}
            reducedMotion={reducedMotion}
            isTouch={isTouch}
            onToggleMotion={toggleReducedMotion}
            onReturn={returnTo2026}
          />
        </>
      )}

      {/* Arrival light: continues the time tunnel's flash, then dissolves */}
      <div
        className={`pointer-events-none absolute inset-0 z-30 bg-[#eaf6ff] transition-opacity ease-out ${
          veil ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transitionDuration: reducedMotion ? '500ms' : '2600ms' }}
        aria-hidden="true"
      />
    </main>
  )
}
