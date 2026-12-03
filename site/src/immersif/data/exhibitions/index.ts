import type { Exhibition, RoomId, TimePeriod } from '../../types/museum'
import { ENERGY_BEFORE_AFTER, ENERGY_EXHIBITIONS } from './energy'
import { ENVIRONMENT_BEFORE_AFTER, ENVIRONMENT_EXHIBITIONS } from './environment'
import type { BeforeAfter } from './helpers'
import { MEDICINE_BEFORE_AFTER, MEDICINE_EXHIBITIONS } from './medicine'
import { SOCIETY_BEFORE_AFTER, SOCIETY_EXHIBITIONS } from './society'
import { SPACE_BEFORE_AFTER, SPACE_EXHIBITIONS } from './space'
import { TECHNOLOGY_BEFORE_AFTER, TECHNOLOGY_EXHIBITIONS } from './technology'

export type { BeforeAfter } from './helpers'

/** Every exhibition in the museum, grouped by wing. */
export const EXHIBITIONS_BY_ROOM: Record<RoomId, Exhibition[]> = {
  medicine: MEDICINE_EXHIBITIONS,
  technology: TECHNOLOGY_EXHIBITIONS,
  environment: ENVIRONMENT_EXHIBITIONS,
  space: SPACE_EXHIBITIONS,
  society: SOCIETY_EXHIBITIONS,
  energy: ENERGY_EXHIBITIONS,
}

export const ALL_EXHIBITIONS: Exhibition[] = Object.values(EXHIBITIONS_BY_ROOM).flat()

export const BEFORE_AFTER: Record<RoomId, BeforeAfter> = {
  medicine: MEDICINE_BEFORE_AFTER,
  technology: TECHNOLOGY_BEFORE_AFTER,
  environment: ENVIRONMENT_BEFORE_AFTER,
  space: SPACE_BEFORE_AFTER,
  society: SOCIETY_BEFORE_AFTER,
  energy: ENERGY_BEFORE_AFTER,
}

export const PERIODS: TimePeriod[] = ['2006-2016', '2016-2026', '2026-2036', '2036-2046']

export function exhibitionsFor(roomId: RoomId, period: TimePeriod) {
  return EXHIBITIONS_BY_ROOM[roomId].filter((e) => e.period === period)
}

export function findExhibition(id: string) {
  return ALL_EXHIBITIONS.find((e) => e.id === id) ?? null
}
