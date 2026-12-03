import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { markInput, navInput } from '../state/navigation'

const RADIUS = 52

/**
 * A quiet bronze-ringed joystick for touch devices. Movement only; looking
 * around is done by dragging anywhere else on the screen.
 */
export function TouchJoystick() {
  const baseRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false })

  const update = (e: ReactPointerEvent<HTMLDivElement>) => {
    const base = baseRef.current
    if (!base) return
    const rect = base.getBoundingClientRect()
    let dx = e.clientX - (rect.left + rect.width / 2)
    let dy = e.clientY - (rect.top + rect.height / 2)
    const len = Math.hypot(dx, dy)
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS
      dy = (dy / len) * RADIUS
    }
    setKnob({ x: dx, y: dy, active: true })
    if (navInput.locked) return
    // Small dead zone, then a gentle response curve for fine control
    const curve = (v: number) => {
      const n = v / RADIUS
      const mag = Math.max(0, Math.abs(n) - 0.12) / 0.88
      return Math.sign(n) * mag * mag
    }
    navInput.joystickStrafe = curve(dx)
    navInput.joystickForward = -curve(dy)
    navInput.glideTarget = null
    markInput()
  }

  const release = () => {
    pointerRef.current = null
    setKnob({ x: 0, y: 0, active: false })
    navInput.joystickForward = 0
    navInput.joystickStrafe = 0
  }

  return (
    <div
      ref={baseRef}
      role="presentation"
      className="museum-joystick pointer-events-auto absolute bottom-8 left-8 h-[132px] w-[132px] touch-none select-none"
      onPointerDown={(e) => {
        if (pointerRef.current !== null) return
        e.stopPropagation()
        pointerRef.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => {
        if (e.pointerId === pointerRef.current) update(e)
      }}
      onPointerUp={(e) => {
        if (e.pointerId === pointerRef.current) release()
      }}
      onPointerCancel={release}
    >
      <div className="absolute inset-0 rounded-full border border-[#5fc8ff]/45 bg-black/20 backdrop-blur-[2px]" />
      <div className="absolute inset-[22%] rounded-full border border-white/10" />
      <div
        className="absolute top-1/2 left-1/2 h-12 w-12 rounded-full border border-[#cfe9ff]/60 bg-[#cfe9ff]/15 transition-opacity"
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          opacity: knob.active ? 1 : 0.7,
        }}
      />
    </div>
  )
}
