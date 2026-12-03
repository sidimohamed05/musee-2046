import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  ExperienceStage,
  NavigationMode,
  RoomId,
  VisitorPassport,
} from '../../contenu/donnees/types'
import { MuseumContext, type MuseumContextValue } from './useMuseum'

const STORAGE_KEY = 'motf_2046_passport_v1'

const DEFAULT_PASSPORT: VisitorPassport = {
  navigationMode: null,
  visitedRooms: [],
  viewedExhibits: [],
  messageToFuture: '',
}

function loadPassport(): VisitorPassport {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PASSPORT
    const parsed = JSON.parse(raw) as Partial<VisitorPassport>
    return {
      navigationMode: parsed.navigationMode ?? null,
      visitedRooms: Array.isArray(parsed.visitedRooms) ? parsed.visitedRooms : [],
      viewedExhibits: Array.isArray(parsed.viewedExhibits) ? parsed.viewedExhibits : [],
      messageToFuture: typeof parsed.messageToFuture === 'string' ? parsed.messageToFuture : '',
    }
  } catch {
    return DEFAULT_PASSPORT
  }
}

/**
 * Provides global journey state, accessibility preferences, and passport progress
 * across all stages of the Museum of the Future 2046.
 */
export function MuseumProvider({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<ExperienceStage>('welcome')
  const [activeRoomId, setActiveRoomId] = useState<RoomId | null>(null)
  const [passport, setPassport] = useState<VisitorPassport>(() => loadPassport())
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(passport))
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }, [passport])

  const startExperience = useCallback(() => {
    setStage('time-travel-forward')
  }, [])

  const completeForwardTravel = useCallback(() => {
    setStage('aria-intro')
  }, [])

  const returnTo2026 = useCallback(() => {
    setStage('time-travel-return')
  }, [])

  const completeReturnTravel = useCallback(() => {
    setActiveRoomId(null)
    setStage('welcome')
  }, [])

  const selectNavigationMode = useCallback((mode: NavigationMode) => {
    setPassport((prev) => ({ ...prev, navigationMode: mode }))
    setStage('lobby')
  }, [])

  const enterRoom = useCallback((roomId: RoomId) => {
    setActiveRoomId(roomId)
    setPassport((prev) => ({
      ...prev,
      visitedRooms: prev.visitedRooms.includes(roomId)
        ? prev.visitedRooms
        : [...prev.visitedRooms, roomId],
    }))
    setStage('room')
  }, [])

  const markExhibitViewed = useCallback((exhibitId: string) => {
    setPassport((prev) => ({
      ...prev,
      viewedExhibits: prev.viewedExhibits.includes(exhibitId)
        ? prev.viewedExhibits
        : [...prev.viewedExhibits, exhibitId],
    }))
  }, [])

  const setMessageToFuture = useCallback((message: string) => {
    setPassport((prev) => ({ ...prev, messageToFuture: message }))
  }, [])

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev)
  }, [])

  const resetJourney = useCallback(() => {
    setPassport(DEFAULT_PASSPORT)
    setActiveRoomId(null)
    setStage('welcome')
  }, [])

  const value = useMemo<MuseumContextValue>(
    () => ({
      stage,
      activeRoomId,
      reducedMotion,
      passport,
      setStage,
      startExperience,
      completeForwardTravel,
      returnTo2026,
      completeReturnTravel,
      selectNavigationMode,
      enterRoom,
      markExhibitViewed,
      setMessageToFuture,
      toggleReducedMotion,
      resetJourney,
    }),
    [
      stage,
      activeRoomId,
      reducedMotion,
      passport,
      startExperience,
      completeForwardTravel,
      returnTo2026,
      completeReturnTravel,
      selectNavigationMode,
      enterRoom,
      markExhibitViewed,
      setMessageToFuture,
      toggleReducedMotion,
      resetJourney,
    ],
  )

  return <MuseumContext.Provider value={value}>{children}</MuseumContext.Provider>
}
