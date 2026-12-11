import { useEffect } from 'react'

// What the learner is in the middle of, so that a new version of the site is
// not loaded under their hands (src/pwa/autoUpdate.ts). A page says so with
// useActivity; nothing is saved and nothing is sent.
//
// In progress means: inside a level (lesson, quiz, terminal challenge or spot
// the mistake), the Daily Terminal before it is solved, a review or weak
// spots round, a skip ahead test, a sandbox session with typed history, the
// level builder with unsaved input, or a Break Room game in play.

export type ActivityName = 'level' | 'daily' | 'review' | 'practice' | 'skip' | 'sandbox' | 'builder' | 'game'

export type Activities = {
  /** Say that an activity started (true) or ended (false). */
  set: (name: ActivityName, on: boolean) => void
  /** Is anything in progress? */
  busy: () => boolean
  subscribe: (listener: () => void) => () => void
}

export function createActivities(): Activities {
  const active = new Set<ActivityName>()
  const listeners = new Set<() => void>()
  return {
    set(name, on) {
      const was = active.size > 0
      if (on) active.add(name)
      else active.delete(name)
      if (was !== (active.size > 0)) for (const listener of [...listeners]) listener()
    },
    busy: () => active.size > 0,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** The one list of the running site. */
export const activities = createActivities()

/**
 * While `on` is true and the component is on the page, this activity is in
 * progress. It ends when `on` turns false or the page is left.
 */
export function useActivity(name: ActivityName, on: boolean, source: Activities = activities): void {
  useEffect(() => {
    if (!on) return
    source.set(name, true)
    return () => source.set(name, false)
  }, [name, on, source])
}
