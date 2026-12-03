import { memo, useEffect, useState } from 'react'
import { LumenPresence } from '../lumen/LumenPresence'
import { Gallery } from '../architecture/Gallery'
import { Portals } from '../architecture/Portals'
import { Rotunda } from '../architecture/Rotunda'
import { DustMotes } from '../atmosphere/DustMotes'
import { LightShaft } from '../atmosphere/LightShaft'
import { PALETTE } from '../config/wings'
import { HelixOfProgress } from '../installations/HelixOfProgress'
import { useFontsReady } from '../materials/useFontsReady'
import { useMuseumMaterials } from '../materials/useMuseumMaterials'
import { VisitorController } from '../navigation/VisitorController'
import { WING_ORDER } from '../config/layout'
import { RoomWing } from '../rooms/RoomWing'
import type { QualitySettings } from '../state/quality'
import { Lighting } from './Lighting'
import { PerformanceGovernor } from './PerformanceGovernor'
import { PostProcessing } from './PostProcessing'
import { SceneWarmup } from '../preload/SceneWarmup'
import { enqueueIdle, warmup } from '../preload/warmup'

interface MuseumSceneProps {
  active: boolean
  /** Fixed for the whole visit: toggling shadows would recompile every shader. */
  shadows: boolean
  quality: QualitySettings
  reducedMotion: boolean
  hoverParallax: boolean
  onArrivalComplete: () => void
}

/**
 * The whole building as one connected scene: gallery, rotunda, wings.
 * Memoised: React context changes elsewhere in the app (stage, passport…)
 * must never re-render the thousands of elements of the 3D building.
 */
export const MuseumScene = memo(function MuseumScene({
  active,
  shadows,
  quality,
  reducedMotion,
  hoverParallax,
  onArrivalComplete,
}: MuseumSceneProps) {
  const fontsReady = useFontsReady()
  // The building is mounted in small steps, one per idle slot (architecture,
  // then installations, then one wing at a time), so preparing the museum
  // never blocks the departure screen's animation.
  const [built, setBuilt] = useState(0)
  const BASE_STEPS = 2
  const total = BASE_STEPS + WING_ORDER.length
  const complete = built >= total
  const wingsBuilt = Math.max(0, built - BASE_STEPS)
  useEffect(() => {
    warmup.set({ phase: complete ? warmup.get().phase : 'building', built: wingsBuilt })
    if (complete) return
    return enqueueIdle(() => setBuilt((b) => b + 1))
  }, [built, complete, wingsBuilt])
  const materials = useMuseumMaterials({
    fontsReady,
    floorSize: quality.tier === 'low' ? 1024 : 2048,
    reflective: quality.reflections,
  })

  return (
    <>
      <color attach="background" args={[PALETTE.void]} />
      <fogExp2 attach="fog" args={[PALETTE.fog, 0.0125]} />

      <Lighting shadows={shadows} />

      {built >= 1 && (
        <>
          <Rotunda materials={materials} reflections={quality.reflections} reducedMotion={reducedMotion} />
          <Gallery materials={materials} fontsReady={fontsReady} reducedMotion={reducedMotion} />
        </>
      )}
      {built >= 2 && (
        <>
          <Portals materials={materials} fontsReady={fontsReady} reducedMotion={reducedMotion} />
          <HelixOfProgress materials={materials} fontsReady={fontsReady} reducedMotion={reducedMotion} shadows={shadows} />
        </>
      )}

      {WING_ORDER.slice(0, wingsBuilt).map((roomId) => (
        <RoomWing key={roomId} roomId={roomId} fontsReady={fontsReady} reducedMotion={reducedMotion} />
      ))}
      <LumenPresence fontsReady={fontsReady} reducedMotion={reducedMotion} />

      <LightShaft reducedMotion={reducedMotion} strength={quality.postprocessing ? 0.06 : 0.08} />
      <DustMotes count={quality.dustCount} reducedMotion={reducedMotion} />

      <VisitorController
        paused={!active}
        reducedMotion={reducedMotion}
        hoverParallax={hoverParallax}
        onArrivalComplete={onArrivalComplete}
      />

      {quality.postprocessing && <PostProcessing msaa={quality.msaa} reducedMotion={reducedMotion} />}
      <PerformanceGovernor active={active} />
      {complete && <SceneWarmup />}
    </>
  )
})
