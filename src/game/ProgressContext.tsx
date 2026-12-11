import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { isEmbedded } from './embed'
import { onSavedDataChanged } from './savedData'
import { defaultProgress, loadProgress, saveProgress, withBreakSeen, withLevelCleared, withTasksDone, type Progress } from './progress'

type ProgressContextValue = {
  progress: Progress
  completeLevel: (id: string) => void
  markIntroSeen: () => void
  /** Earn a secret badge (does nothing if already earned). */
  earnSecret: (id: string) => void
  /** Add XP earned outside levels (a cleared practice round). */
  addBonusXp: (xp: number) => void
  /** Unlock every world up to this one (a passed skip-ahead test). Clears no level. */
  skipTo: (world: number) => void
  /** Remember that a knowledge break (a comic) was opened. */
  markBreakSeen: (comicId: string) => void
  /** Remember that the first `count` tasks of a level are finished. */
  markTasksDone: (levelId: string, count: number) => void
  resetProgress: () => void
}

const ProgressContext = createContext<ProgressContextValue | null>(null)

export function ProgressProvider({ children }: { children: ReactNode }) {
  // The embed sits in someone else's page: it starts from nothing, and
  // neither reads nor writes the saved progress.
  const [embedded] = useState(isEmbedded)
  const [progress, setProgress] = useState<Progress>(() => (embedded ? defaultProgress() : loadProgress()))

  useEffect(() => {
    if (embedded) return
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    saveProgress(progress)
  }, [progress, embedded])

  const completeLevel = useCallback((id: string) => {
    // The moment is read here, outside the updater, so the updater stays pure.
    const now = new Date()
    setProgress((p) => withLevelCleared(p, id, now))
  }, [])

  const markIntroSeen = useCallback(() => {
    setProgress((p) => (p.introSeen ? p : { ...p, introSeen: true }))
  }, [])

  const earnSecret = useCallback((id: string) => {
    setProgress((p) => (p.secrets[id] ? p : { ...p, secrets: { ...p.secrets, [id]: true } }))
  }, [])

  const addBonusXp = useCallback((xp: number) => {
    setProgress((p) => ({ ...p, bonusXp: p.bonusXp + xp }))
  }, [])

  const skipTo = useCallback((world: number) => {
    setProgress((p) => (world > p.skippedTo ? { ...p, skippedTo: world } : p))
  }, [])

  const markBreakSeen = useCallback((comicId: string) => {
    setProgress((p) => withBreakSeen(p, comicId))
  }, [])

  const markTasksDone = useCallback((levelId: string, count: number) => {
    setProgress((p) => withTasksDone(p, levelId, count))
  }, [])

  const resetProgress = useCallback(() => {
    setProgress(defaultProgress())
  }, [])

  // "Clear my saved data" wipes storage and a save code replaces it: load
  // again from storage, without writing the old progress straight back.
  const skipSave = useRef(false)
  useEffect(() => {
    if (embedded) return
    return onSavedDataChanged(() => {
      skipSave.current = true
      setProgress(loadProgress())
    })
  }, [embedded])

  const value = useMemo(
    () => ({ progress, completeLevel, markIntroSeen, earnSecret, addBonusXp, skipTo, markBreakSeen, markTasksDone, resetProgress }),
    [progress, completeLevel, markIntroSeen, earnSecret, addBonusXp, skipTo, markBreakSeen, markTasksDone, resetProgress],
  )

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used within a ProgressProvider')
  return ctx
}
