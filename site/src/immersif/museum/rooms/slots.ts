import { EXHIBITIONS_BY_ROOM } from '../../../contenu/donnees/exhibitions'
import type { Exhibition, RoomId } from '../../../contenu/donnees/types'
import {
  BAYS,
  BEFORE_AFTER_SPOT,
  WING_ORDER,
  bayToWing,
  hallCentreV,
  stationLayout,
  wingIndex,
  wingToWorld,
} from '../config/layout'

/**
 * Every exhibition has a physical station in its wing: a period alcove and a
 * position inside it, in chronological order. This module turns the content
 * files into places in the building.
 */
export interface ExhibitSlot {
  id: string
  roomId: RoomId
  exhibition: Exhibition
  bayIndex: number
  /** Bay-local position (across, depth). */
  local: [number, number]
  /** World ground position. */
  world: [number, number]
  /** Height of the displayed object's centre. */
  objectY: number
}

export const ALL_SLOTS: ExhibitSlot[] = WING_ORDER.flatMap((roomId) => {
  const index = wingIndex(roomId)
  return BAYS.flatMap((bay, bayIndex) => {
    const items = EXHIBITIONS_BY_ROOM[roomId].filter((e) => e.period === bay.period)
    const layout = stationLayout(items.length)
    return items.map((exhibition, k) => {
      const [a, d] = layout[k]
      const [u, v] = bayToWing(roomId, bay, a, d)
      return {
        id: exhibition.id,
        roomId,
        exhibition,
        bayIndex,
        local: [a, d] as [number, number],
        world: wingToWorld(index, u, v),
        objectY: 1.38,
      }
    })
  })
})

export function findSlot(id: string) {
  return ALL_SLOTS.find((s) => s.id === id) ?? null
}

/** Camera pose that frames a station from the alcove floor, object left of centre. */
export function slotFocusPose(slot: ExhibitSlot) {
  const bay = BAYS[slot.bayIndex]
  const [a, d] = slot.local
  // Step back toward the alcove's centre line
  const ta = a * 0.45
  const td = Math.max(-0.4, d - 2.1)
  const [u, v] = bayToWing(slot.roomId, bay, ta, td)
  const [x, z] = wingToWorld(wingIndex(slot.roomId), u, v)
  const y = 1.5
  const dist = Math.hypot(slot.world[0] - x, slot.world[1] - z)
  return {
    x,
    z,
    y,
    yaw: Math.atan2(-(slot.world[0] - x), -(slot.world[1] - z)) - 0.16,
    pitch: Math.atan2(slot.objectY - y, dist),
  }
}

/** World position of a wing's central installation. */
export function centreWorld(roomId: RoomId, y: number): [number, number, number] {
  const [x, z] = wingToWorld(wingIndex(roomId), 0, hallCentreV(roomId))
  return [x, y, z]
}

/** World ground position of a wing's Before & After installation. */
export function beforeAfterWorld(roomId: RoomId): [number, number] {
  return wingToWorld(wingIndex(roomId), BEFORE_AFTER_SPOT.u, BEFORE_AFTER_SPOT.v)
}

/** Height of each wing's central installation (for orbits). */
export const CENTRE_HEIGHT: Record<RoomId, number> = {
  medicine: 5.4,
  technology: 5.2,
  environment: 5.4,
  space: 5.6,
  society: 5.2,
  energy: 3.2,
}
