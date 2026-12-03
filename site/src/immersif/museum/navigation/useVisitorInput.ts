import { useEffect, type RefObject } from 'react'
import { markInput, navInput } from '../state/navigation'

const MOUSE_LOOK = 0.0032
const TOUCH_LOOK = 0.0052
const DRAG_THRESHOLD = 5

type KeyAxis = 'forward' | 'strafe' | 'turn'

const KEY_MAP: Record<string, [KeyAxis, number]> = {
  KeyW: ['forward', 1],
  ArrowUp: ['forward', 1],
  KeyS: ['forward', -1],
  ArrowDown: ['forward', -1],
  KeyA: ['strafe', -1],
  KeyD: ['strafe', 1],
  ArrowLeft: ['turn', 1],
  KeyQ: ['turn', 1],
  ArrowRight: ['turn', -1],
  KeyE: ['turn', -1],
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/**
 * Translates keyboard, mouse, wheel and touch input on the museum surface
 * into the shared navigation state.
 *
 * - drag (mouse or touch): look around ("grab the room")
 * - click / tap on the floor: glide there
 * - W A S D: walk / strafe; arrows or Q E: turn; Shift: walk faster
 * - mouse wheel: step forward / back
 */
export function useVisitorInput(surfaceRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const surface = surfaceRef.current
    if (!enabled || !surface) return

    const pressed = new Map<string, [KeyAxis, number]>()
    // Cached: reading layout on every pointer move can force a synchronous reflow
    let rect = surface.getBoundingClientRect()
    const updateRect = () => {
      rect = surface.getBoundingClientRect()
    }
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateRect) : null
    resizeObserver?.observe(surface)
    window.addEventListener('resize', updateRect)

    const recomputeAxes = () => {
      let forward = 0
      let strafe = 0
      let turn = 0
      pressed.forEach(([axis, value]) => {
        if (axis === 'forward') forward += value
        else if (axis === 'strafe') strafe += value
        else turn += value
      })
      navInput.forward = Math.max(-1, Math.min(1, forward))
      navInput.strafe = Math.max(-1, Math.min(1, strafe))
      navInput.turn = Math.max(-1, Math.min(1, turn))
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Shift') navInput.sprint = true
      const mapping = KEY_MAP[e.code]
      if (!mapping) return
      e.preventDefault()
      if (navInput.locked) return
      pressed.set(e.code, mapping)
      recomputeAxes()
      markInput()
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') navInput.sprint = false
      if (pressed.delete(e.code)) recomputeAxes()
    }
    const onBlur = () => {
      pressed.clear()
      recomputeAxes()
      navInput.sprint = false
    }

    /* ----------------------------- pointer ----------------------------- */
    let activeId: number | null = null
    let startX = 0
    let startY = 0
    let lastX = 0
    let lastY = 0
    let dragging = false
    let pointerType = 'mouse'

    const onPointerDown = (e: PointerEvent) => {
      if (activeId !== null || e.button > 0) return
      activeId = e.pointerId
      pointerType = e.pointerType
      startX = lastX = e.clientX
      startY = lastY = e.clientY
      dragging = false
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        navInput.hoverX = ((e.clientX - rect.left) / rect.width) * 2 - 1
        navInput.hoverY = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      }
      if (e.pointerId !== activeId || navInput.locked) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      if (!dragging && Math.hypot(e.clientX - startX, e.clientY - startY) > DRAG_THRESHOLD) {
        dragging = true
        navInput.glideTarget = null
        // Capture only once a drag starts, so plain clicks still reach 3D objects
        surface.setPointerCapture(e.pointerId)
      }
      if (dragging) {
        const k = pointerType === 'mouse' ? MOUSE_LOOK : TOUCH_LOOK
        navInput.lookYaw += dx * k
        navInput.lookPitch += dy * k
        markInput()
      }
    }

    const endPointer = (e: PointerEvent, cancelled: boolean) => {
      if (e.pointerId !== activeId) return
      activeId = null
      if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId)
      if (!dragging && !cancelled && !navInput.locked) {
        navInput.pendingClick = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
        }
        markInput()
      }
      dragging = false
    }
    const onPointerUp = (e: PointerEvent) => endPointer(e, false)
    const onPointerCancel = (e: PointerEvent) => endPointer(e, true)
    const onPointerLeave = () => {
      navInput.hoverX = 0
      navInput.hoverY = 0
    }

    /* ------------------------------ wheel ------------------------------ */
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (navInput.locked) return
      const lines = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      const step = Math.max(-2.2, Math.min(2.2, -lines * 0.012))
      navInput.wheel = Math.max(-6, Math.min(6, navInput.wheel + step))
      navInput.glideTarget = null
      markInput()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    surface.addEventListener('pointerdown', onPointerDown)
    surface.addEventListener('pointermove', onPointerMove)
    surface.addEventListener('pointerup', onPointerUp)
    surface.addEventListener('pointercancel', onPointerCancel)
    surface.addEventListener('pointerleave', onPointerLeave)
    surface.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', updateRect)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      surface.removeEventListener('pointerdown', onPointerDown)
      surface.removeEventListener('pointermove', onPointerMove)
      surface.removeEventListener('pointerup', onPointerUp)
      surface.removeEventListener('pointercancel', onPointerCancel)
      surface.removeEventListener('pointerleave', onPointerLeave)
      surface.removeEventListener('wheel', onWheel)
      onBlur()
    }
  }, [surfaceRef, enabled])
}
