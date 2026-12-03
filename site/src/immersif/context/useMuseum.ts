import { createContext, useContext } from 'react'
import type {
  ExperienceStage,
  NavigationMode,
  RoomId,
  VisitorPassport,
} from '../../contenu/donnees/types'

export interface MuseumContextValue {
  stage: ExperienceStage
  activeRoomId: RoomId | null
  reducedMotion: boolean
  passport: VisitorPassport
  setStage: (stage: ExperienceStage) => void
  startExperience: () => void
  completeForwardTravel: () => void
  returnTo2026: () => void
  completeReturnTravel: () => void
  selectNavigationMode: (mode: NavigationMode) => void
  enterRoom: (roomId: RoomId) => void
  markExhibitViewed: (exhibitId: string) => void
  setMessageToFuture: (message: string) => void
  toggleReducedMotion: () => void
  resetJourney: () => void
}

export const MuseumContext = createContext<MuseumContextValue | null>(null)

export function useMuseum() {
  const ctx = useContext(MuseumContext)
  if (!ctx) {
    throw new Error('useMuseum must be used within a MuseumProvider')
  }
  return ctx
}
