import type { RoomId } from '../../../contenu/donnees/types'
import { hallThreshold } from '../lumen/script'
import { LUMEN_SPOT, GALLERY } from '../config/layout'
import { director } from '../state/director'
import { navInput } from '../state/navigation'
import { interaction } from '../state/interaction'
import { journey } from '../state/journey'

/** Leave a framed exhibit or the Cell's orbit and glide back to where the visitor stood. */
export function stepBack() {
  interaction.setFocus(null)
  director.returnToSaved(1.8)
}

/** Jump past Lumen's introduction straight to the choice. */
export function skipIntro() {
  if (journey.get().phase === 'intro') journey.set({ phase: 'choice' })
}

/* ------------------------------- transit -------------------------------- */

export type TransitDestination = RoomId | 'rotunda' | 'lumen'

/**
 * Move the visitor to a destination through the museum's transit system:
 * the screen veils briefly while the visitor is carried there, so the camera
 * never sweeps through walls between wings.
 */
export function transitTo(dest: TransitDestination, reducedMotion: boolean, onVeil: (on: boolean) => void) {
  interaction.setFocus(null)
  director.stop()
  if (journey.get().phase === 'guided' || journey.get().phase === 'choice' || journey.get().phase === 'intro') {
    journey.set({ phase: 'free' })
    navInput.walkLocked = false
  }
  let pose: { x: number; z: number; yaw: number; pitch: number }
  if (dest === 'rotunda') pose = { x: 0, z: GALLERY.startZ - 5, yaw: 0, pitch: 0.16 }
  else if (dest === 'lumen') pose = { x: 0, z: LUMEN_SPOT.z + 5.5, yaw: 0, pitch: 0.04 }
  else {
    const t = hallThreshold(dest)
    pose = { x: t.x, z: t.z, yaw: t.yaw, pitch: 0.08 }
  }
  const veil = reducedMotion ? 0 : 450
  onVeil(true)
  window.setTimeout(() => {
    director.play({ kind: 'path', to: pose, duration: 0.001 })
    window.setTimeout(() => onVeil(false), 120)
  }, veil)
}
