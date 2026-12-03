import type { ThreeEvent } from '@react-three/fiber'
import { interaction, presence, type Target } from './interaction'
import { navInput } from './navigation'

/**
 * Pointer handlers for interactive 3D objects. A click activates the target
 * (unless it was really a drag) and cancels click-to-glide underneath it.
 */
export function clickable(target: Target, hoverId: string) {
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      if (e.delta > 6) return
      navInput.pendingClick = null
      interaction.activate(target)
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      presence.hovered = hoverId
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      if (presence.hovered === hoverId) presence.hovered = null
      document.body.style.cursor = ''
    },
  }
}
