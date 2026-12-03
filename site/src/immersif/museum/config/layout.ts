import type { RoomId, TimePeriod } from '../../../contenu/donnees/types'
import { EXHIBITIONS_BY_ROOM } from '../../../contenu/donnees/exhibitions'
import { ROOM_SPECS } from './roomSpecs'

/**
 * Single source of truth for the physical layout of the museum building.
 * All units are metres. The Grand Rotunda is centred on the world origin; the
 * Chrono Gate gallery extends from the rotunda along +Z, and the six exhibition
 * wings open radially from the rotunda wall.
 */

/** Rotunda (drum) radius, wall height, and dome profile. */
export const ROTUNDA = {
  radius: 26,
  wallHeight: 20,
  /** Vertical squash of the hemispherical dome, so the dome rises ~16 m. */
  domeScaleY: 0.62,
  oculusRadius: 3.2,
  balconyHeight: 13.6,
  balconyDepth: 2.6,
  finCount: 72,
} as const

export const DOME_APEX_Y = ROTUNDA.wallHeight + ROTUNDA.radius * ROTUNDA.domeScaleY

/** Entry gallery that links the Chrono Gate (arrival point) to the rotunda. */
export const GALLERY = {
  width: 12,
  height: 12.5,
  /** Z where the gallery meets the rotunda wall line. */
  startZ: Math.sqrt(ROTUNDA.radius ** 2 - 6 ** 2),
  endZ: ROTUNDA.radius + 40,
  gateZ: ROTUNDA.radius + 37,
} as const

/** Monumental portal opening for each exhibition wing. */
export const PORTAL = {
  width: 7,
  height: 12,
  frameDepth: 2.4,
  vestibuleDepth: 7,
} as const

/** Central installation footprint (visitors walk around it). */
export const HELIX = {
  plinthRadius: 5.2,
  baseY: 2.4,
  topY: 17.6,
} as const

export const EYE_HEIGHT = 1.68

/** Order in which the six wings are placed clockwise around the rotunda. */
export const WING_ORDER: RoomId[] = [
  'medicine',
  'technology',
  'environment',
  'space',
  'society',
  'energy',
]

/** The gallery occupies angle 0 (+Z); the six wings divide the circle evenly. */
const SLOTS = WING_ORDER.length + 1

export function wingAngle(index: number): number {
  return ((index + 1) * Math.PI * 2) / SLOTS
}

/** Position on the rotunda circle for an angle (0 = +Z). */
export function polar(angle: number, radius: number): [number, number] {
  return [Math.sin(angle) * radius, Math.cos(angle) * radius]
}

/** Half-angle subtended by an opening of `width` on the rotunda wall. */
export function openingHalfAngle(width: number, radius = ROTUNDA.radius): number {
  return Math.asin(width / 2 / radius)
}

/** Angular gaps in the rotunda wall: the gallery plus six portals. */
export function wallOpenings(): { center: number; half: number; height: number }[] {
  const openings: { center: number; half: number; height: number }[] = [
    { center: 0, half: openingHalfAngle(GALLERY.width), height: GALLERY.height },
  ]
  WING_ORDER.forEach((_, i) => {
    openings.push({
      center: wingAngle(i),
      half: openingHalfAngle(PORTAL.width + 0.2),
      height: PORTAL.height,
    })
  })
  return openings
}

/* ------------------------------------------------------------------------ */
/* Walkable space & wayfinding                                               */
/* ------------------------------------------------------------------------ */

const WALL_CLEARANCE = 1.7

/** Wings whose interiors are built and open to visitors: all six. */
export const OPEN_WINGS: RoomId[] = [...WING_ORDER]

export function isWingOpen(roomId: RoomId) {
  return OPEN_WINGS.includes(roomId)
}

export function wingIndex(roomId: RoomId) {
  return WING_ORDER.indexOf(roomId)
}

/* ---------------------------- wing frames -------------------------------- */

/**
 * Each wing has a local frame: `u` runs across the portal (local x of the
 * portal group), `v` runs outward from the rotunda wall (local z minus R).
 */
export function worldToWing(index: number, x: number, z: number): { u: number; v: number } {
  const a = wingAngle(index)
  const dirX = Math.sin(a)
  const dirZ = Math.cos(a)
  return { u: x * dirZ - z * dirX, v: x * dirX + z * dirZ - ROTUNDA.radius }
}

export function wingToWorld(index: number, u: number, v: number): [number, number] {
  const a = wingAngle(index)
  const r = ROTUNDA.radius + v
  return [Math.cos(a) * u + Math.sin(a) * r, -Math.sin(a) * u + Math.cos(a) * r]
}

/** Heading (yaw) that looks from one ground point toward another. */
export function yawToward(fromX: number, fromZ: number, toX: number, toZ: number) {
  return Math.atan2(-(toX - fromX), -(toZ - fromZ))
}

/* ------------------------ shared wing structure -------------------------- */

/** The low approach nave every wing opens with (compression before release). */
export const NAVE = { start: PORTAL.vestibuleDepth, length: 10, width: 6, height: 4.2 } as const
/** Period alcoves around each hall. */
export const ALCOVE = { width: 9, depth: 7, height: 6 } as const

export interface BaySpec {
  period: TimePeriod
  /** Angle around the hall centre, measured from the +v axis. */
  theta: number
  projection: boolean
}

const deg = Math.PI / 180

/**
 * Same chronological order in every wing: recorded history on the left
 * (2006–2016 near the entrance, then 2016–2026), projections on the right
 * (2026–2036 at the back, then 2036–2046 near the entrance).
 */
export const BAYS: BaySpec[] = [
  { period: '2006-2016', theta: 130 * deg, projection: false },
  { period: '2016-2026', theta: 50 * deg, projection: false },
  { period: '2026-2036', theta: -50 * deg, projection: true },
  { period: '2036-2046', theta: -130 * deg, projection: true },
]

export function hallCentreV(roomId: RoomId) {
  return NAVE.start + NAVE.length + ROOM_SPECS[roomId].rz
}

/** Distance from hall centre to its wall along angle theta (superellipse plan). */
export function hallRadiusAt(roomId: RoomId, theta: number, inset = 0) {
  const { rx, rz, n } = ROOM_SPECS[roomId]
  const s = Math.abs(Math.sin(theta)) / (rx - inset)
  const c = Math.abs(Math.cos(theta)) / (rz - inset)
  return Math.pow(Math.pow(s, n) + Math.pow(c, n), -1 / n)
}

/** Point on the hall wall at angle theta (wing-local u, v). */
export function hallPoint(roomId: RoomId, theta: number, inset = 0): [number, number] {
  const r = hallRadiusAt(roomId, theta, inset)
  return [Math.sin(theta) * r, hallCentreV(roomId) + Math.cos(theta) * r]
}

/** Bay-local coordinates (a: across, d: depth) for a wing-local point. */
export function bayLocal(roomId: RoomId, bay: BaySpec, u: number, v: number): { a: number; d: number } {
  const [pu, pv] = hallPoint(roomId, bay.theta, 0.3)
  const du = u - pu
  const dv = v - pv
  const ou = Math.sin(bay.theta)
  const ov = Math.cos(bay.theta)
  return { d: du * ou + dv * ov, a: du * ov - dv * ou }
}

export function bayToWing(roomId: RoomId, bay: BaySpec, a: number, d: number): [number, number] {
  const [pu, pv] = hallPoint(roomId, bay.theta, 0.3)
  const ou = Math.sin(bay.theta)
  const ov = Math.cos(bay.theta)
  return [pu + ou * d + ov * a, pv + ov * d - ou * a]
}

/** Where exhibit stations stand in an alcove (bay-local a, d), in visiting order. */
export function stationLayout(n: number): [number, number][] {
  const B = 5.7
  const S = 3.75
  switch (n) {
    case 0:
      return []
    case 1:
      return [[0, B]]
    case 2:
      return [[-1.5, B], [1.5, B]]
    case 3:
      return [[-2.6, B], [0, B], [2.6, B]]
    case 4:
      return [[-S, 3.2], [-1.3, B], [1.3, B], [S, 3.2]]
    case 5:
      return [[-S, 2.6], [-2.4, B], [0, B], [2.4, B], [S, 2.6]]
    case 6:
      return [[-S, 2.0], [-S, 4.0], [-1.3, B], [1.3, B], [S, 4.0], [S, 2.0]]
    case 7:
      return [[-S, 1.9], [-S, 3.9], [-2.5, B], [0, B], [2.5, B], [S, 3.9], [S, 1.9]]
    default:
      return [[-S, 1.6], [-S, 3.4], [-2.9, B], [-1, B], [1, B], [2.9, B], [S, 3.4], [S, 1.6]].slice(0, Math.max(8, n)) as [number, number][]
  }
}

const stationsCache = new Map<string, [number, number][]>()
function stationsFor(roomId: RoomId, period: TimePeriod) {
  const key = `${roomId}-${period}`
  let s = stationsCache.get(key)
  if (!s) {
    s = stationLayout(EXHIBITIONS_BY_ROOM[roomId].filter((e) => e.period === period).length)
    stationsCache.set(key, s)
  }
  return s
}

/** The Before & After installation stands just inside each hall, left of the entrance. */
export const BEFORE_AFTER_SPOT = { u: 4.4, v: NAVE.start + NAVE.length + 2.8 } as const

function inRoom(roomId: RoomId, u: number, v: number): boolean {
  const spec = ROOM_SPECS[roomId]
  // Nave
  if (Math.abs(u) <= NAVE.width / 2 - 0.6 && v >= NAVE.start - 1 && v <= NAVE.start + NAVE.length + 1.5) return true
  // Hall floor, around the central installation and the Before & After station
  const cv = hallCentreV(roomId)
  const eu = Math.abs(u) / (spec.rx - 1.1)
  const ev = Math.abs(v - cv) / (spec.rz - 1.1)
  if (
    Math.pow(eu, spec.n) + Math.pow(ev, spec.n) <= 1 &&
    Math.hypot(u, v - cv) >= spec.centreRadius &&
    Math.hypot(u - BEFORE_AFTER_SPOT.u, v - BEFORE_AFTER_SPOT.v) >= 0.9
  )
    return true
  // Period alcoves, around their stations
  for (const b of BAYS) {
    const { a, d } = bayLocal(roomId, b, u, v)
    if (Math.abs(a) <= ALCOVE.width / 2 - 0.6 && d >= -1 && d <= ALCOVE.depth - 0.7) {
      const blocked = stationsFor(roomId, b.period).some(([sa, sd]) => Math.hypot(a - sa, d - sd) < 0.75)
      if (!blocked) return true
    }
  }
  return false
}

/* ------------------ Lumen, veilleur de nuit du musée ------------------- */

export const LUMEN_SPOT = { x: 0, z: GALLERY.gateZ - 16 } as const
export const CHOICE_GATES = {
  guided: { x: 3.4, z: LUMEN_SPOT.z + 0.6 },
  free: { x: -3.4, z: LUMEN_SPOT.z + 0.6 },
} as const

/* ------------------------- walkable space -------------------------------- */

function inRotunda(x: number, z: number): boolean {
  const r = Math.hypot(x, z)
  return r <= ROTUNDA.radius - WALL_CLEARANCE && r >= HELIX.plinthRadius + 0.6
}

function inGallery(x: number, z: number): boolean {
  if (Math.hypot(x - LUMEN_SPOT.x, z - LUMEN_SPOT.z) < 1.15) return false
  return (
    Math.abs(x) <= GALLERY.width / 2 - 1.2 &&
    z >= GALLERY.startZ - 3 &&
    z <= GALLERY.gateZ - 2.2
  )
}

function inVestibule(index: number, x: number, z: number): boolean {
  const { u, v } = worldToWing(index, x, z)
  const open = isWingOpen(WING_ORDER[index])
  const maxDepth = open ? PORTAL.vestibuleDepth + 0.5 : PORTAL.vestibuleDepth - 1.6
  return Math.abs(u) <= PORTAL.width / 2 - 1 && v >= -WALL_CLEARANCE - 0.5 && v <= maxDepth
}

export function isWalkable(x: number, z: number): boolean {
  if (inRotunda(x, z) || inGallery(x, z)) return true
  for (let i = 0; i < WING_ORDER.length; i++) {
    if (inVestibule(i, x, z)) return true
  }
  for (let i = 0; i < WING_ORDER.length; i++) {
    const { u, v } = worldToWing(i, x, z)
    if (v > PORTAL.vestibuleDepth - 1 && Math.abs(u) < 40 && inRoom(WING_ORDER[i], u, v)) return true
  }
  return false
}

export type RoomArea = 'nave' | 'theatre' | 'bay'

export type Zone =
  | { kind: 'gate' }
  | { kind: 'gallery' }
  | { kind: 'rotunda' }
  | { kind: 'helix' }
  | { kind: 'wing'; roomId: RoomId; index: number }
  | { kind: 'room'; roomId: RoomId; area: RoomArea; period?: TimePeriod }

/** Describes where the visitor currently stands (for wayfinding captions). */
export function zoneAt(x: number, z: number): Zone {
  if (z > GALLERY.gateZ - 9 && Math.abs(x) < GALLERY.width) return { kind: 'gate' }
  if (z > GALLERY.startZ - 1 && Math.abs(x) < GALLERY.width) return { kind: 'gallery' }

  // Inside one of the six wings?
  for (let i = 0; i < WING_ORDER.length; i++) {
    const roomId = WING_ORDER[i]
    const spec = ROOM_SPECS[roomId]
    const m = worldToWing(i, x, z)
    if (m.v < NAVE.start - 0.5 || Math.abs(m.u) > spec.rx + ALCOVE.depth + 2) continue
    for (const b of BAYS) {
      const { a, d } = bayLocal(roomId, b, m.u, m.v)
      if (Math.abs(a) < ALCOVE.width / 2 + 0.2 && d > -0.6 && d < ALCOVE.depth + 0.5) {
        return { kind: 'room', roomId, area: 'bay', period: b.period }
      }
    }
    if (m.v < NAVE.start + NAVE.length + 0.5 && Math.abs(m.u) < NAVE.width) {
      return { kind: 'room', roomId, area: 'nave' }
    }
    const cv = hallCentreV(roomId)
    if (Math.abs(m.v - cv) < spec.rz + 1 && Math.abs(m.u) < spec.rx + 1) {
      return { kind: 'room', roomId, area: 'theatre' }
    }
  }

  for (let i = 0; i < WING_ORDER.length; i++) {
    const { u, v } = worldToWing(i, x, z)
    if (Math.abs(u) < PORTAL.width * 0.9 && v > -9 && v < PORTAL.vestibuleDepth + 1) {
      return { kind: 'wing', roomId: WING_ORDER[i], index: i }
    }
  }
  if (Math.hypot(x, z) < HELIX.plinthRadius + 5) return { kind: 'helix' }
  return { kind: 'rotunda' }
}

/** Arrival pose: just in front of the Chrono Gate, facing the rotunda. */
export const ARRIVAL_POSE = {
  startZ: GALLERY.gateZ - 1.2,
  endZ: GALLERY.gateZ - 8.5,
  startY: EYE_HEIGHT + 0.9,
  yaw: 0,
  pitch: 0.035,
} as const

/** Daylight falling through the oculus: a slightly raking shaft. */
export const SUN_SHAFT = {
  top: [0, DOME_APEX_Y + 0.5, 0] as [number, number, number],
  bottom: [4.4, 0, 6.4] as [number, number, number],
  topRadius: ROTUNDA.oculusRadius * 0.92,
  bottomRadius: 4.4,
}
