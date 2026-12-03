import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { presence } from '../state/interaction'

/**
 * Constant-count lighting.
 *
 * In three.js every material's shader is compiled for a given NUMBER of
 * lights. The museum used to place two point lights in each wing (plus one in
 * each central installation) inside groups that were shown and hidden as the
 * visitor walked between the rotunda, the gallery and the wings. Each time the
 * count of visible lights changed, every material in the building was
 * recompiled: the main cause of the stutters felt while moving between areas.
 *
 * Now those lights are "virtual". A fixed pool of real point lights, always
 * present, is assigned each frame to the virtual lights that matter most for
 * the visitor's position, with smooth cross-fades. The light count never
 * changes, so shaders are compiled once, during the warm-up, and never again.
 */

export interface VirtualLight {
  id: number
  position: THREE.Vector3
  color: THREE.Color
  intensity: number
  distance: number
  decay: number
  /** Wing index the light belongs to (-1: rotunda / gallery, lit everywhere). */
  wing: number
  /** Live multiplier, for animated lights (e.g. a pulsing installation). */
  scale: number
}

const lights = new Map<number, VirtualLight>()
let nextId = 0

export const lightRig = {
  register(l: Omit<VirtualLight, 'id' | 'scale'>): VirtualLight {
    const v: VirtualLight = { ...l, id: ++nextId, scale: 1 }
    lights.set(v.id, v)
    return v
  },
  unregister(v: VirtualLight) {
    lights.delete(v.id)
  },
  all: () => lights,
}

/** Number of real point lights in the scene. Never changes at runtime. */
export const POOL_SIZE = 6

interface RigLightProps {
  position?: [number, number, number]
  /** Shorthand used by installations that only set a height. */
  'position-y'?: number
  color: THREE.ColorRepresentation
  intensity: number
  distance?: number
  decay?: number
  wing?: number
  /** Optional handle to animate the light's strength (sets `scale`). */
  handle?: MutableRefObject<VirtualLight | null>
}

/**
 * Declares a light in the scene graph. It renders an empty anchor (so it
 * inherits its parent's transform) and registers a virtual light at the
 * anchor's world position.
 */
export function RigLight({
  position,
  'position-y': py,
  color,
  intensity,
  distance = 0,
  decay = 2,
  wing = -1,
  handle,
}: RigLightProps) {
  const anchor = useRef<THREE.Object3D>(null)
  const pos: [number, number, number] = position ?? [0, py ?? 0, 0]
  useLayoutEffect(() => {
    const a = anchor.current
    if (!a) return
    a.updateWorldMatrix(true, false)
    const v = lightRig.register({
      position: new THREE.Vector3().setFromMatrixPosition(a.matrixWorld),
      color: new THREE.Color(color),
      intensity,
      distance,
      decay,
      wing,
    })
    if (handle) handle.current = v
    return () => {
      lightRig.unregister(v)
      if (handle) handle.current = null
    }
  }, [color, intensity, distance, decay, wing, handle, pos[0], pos[1], pos[2]])
  return <object3D ref={anchor} position={pos} />
}

interface Slot {
  id: number | null
  level: number
}

/** The real lights. Mount once, at the root of the museum scene. */
export function LightPool({ count = POOL_SIZE }: { count?: number }) {
  const refs = useRef<(THREE.PointLight | null)[]>([])
  const slots = useMemo<Slot[]>(() => Array.from({ length: count }, () => ({ id: null, level: 0 })), [count])
  const scratch = useMemo(() => ({ scores: [] as { v: VirtualLight; s: number }[] }), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const cam = state.camera.position
    const inWing = presence.roomIndex
    const assigned = new Set<number>()
    for (const s of slots) if (s.id !== null) assigned.add(s.id)

    // Score every virtual light by how much it can contribute here
    const scores = scratch.scores
    scores.length = 0
    lights.forEach((v) => {
      if (inWing >= 0 && v.wing >= 0 && v.wing !== inWing) return
      const d = cam.distanceTo(v.position)
      const reach = v.distance > 0 ? v.distance * 1.15 : 60
      const falloff = 1 - d / reach
      if (falloff <= 0) return
      let s = v.intensity * v.scale * falloff * falloff
      if (assigned.has(v.id)) s *= 1.35 // hysteresis: avoid swapping back and forth
      scores.push({ v, s })
    })
    scores.sort((a, b) => b.s - a.s)
    const wanted = new Set<number>()
    for (let i = 0; i < Math.min(count, scores.length); i++) wanted.add(scores[i].v.id)

    // Fade out slots whose light is no longer wanted
    for (const slot of slots) {
      if (slot.id !== null && (!wanted.has(slot.id) || !lights.has(slot.id))) {
        slot.level = Math.max(0, slot.level - dt * 2.5)
        if (slot.level <= 0.001) slot.id = null
      }
    }
    // Give wanted lights a free slot
    for (const id of wanted) {
      if (slots.some((s) => s.id === id)) continue
      const free = slots.find((s) => s.id === null)
      if (!free) break
      free.id = id
      free.level = 0
    }
    // Apply
    slots.forEach((slot, i) => {
      const real = refs.current[i]
      if (!real) return
      const v = slot.id !== null ? lights.get(slot.id) : undefined
      if (!v) {
        real.intensity = 0
        return
      }
      if (wanted.has(v.id)) slot.level = Math.min(1, slot.level + dt * 1.6)
      real.position.copy(v.position)
      real.color.copy(v.color)
      real.distance = v.distance
      real.decay = v.decay
      real.intensity = v.intensity * v.scale * slot.level
    })
  })

  return (
    <>
      {slots.map((_, i) => (
        <pointLight
          key={i}
          ref={(l: THREE.PointLight | null) => {
            refs.current[i] = l
          }}
          intensity={0}
          distance={20}
          decay={2}
        />
      ))}
    </>
  )
}
