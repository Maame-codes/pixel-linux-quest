import { useSyncExternalStore } from 'react'

import { activities } from './activity'
import { updater } from './update'

// Applies a new version of the site by itself when that is safe.
//
// - A new version is waiting and nothing is in progress: it is applied with
//   no bar, once the page has been idle for a moment (SETTLE_MS). The page
//   reloads on the new version. The moment matters: a page that is just
//   opening, or changing to another page, has not yet said what it is doing.
// - Something is in progress (src/pwa/activity.ts): it waits, and is applied
//   when the learner finishes or leaves the page.
// - It has waited more than 30 minutes during one activity: the update bar
//   is shown (UpdatePrompt.tsx), and the learner chooses.
// - One reload per new version at most: a page does this once, and a page
//   that was itself just reloaded for an update does not do it again by
//   itself. It shows the bar instead, so there can be no reload loop.
//
// Saved progress lives in localStorage and is written the moment it changes,
// so a reload cannot lose it.

/** How long a new version waits during one activity before the bar is shown. */
export const WAIT_BEFORE_ASKING_MS = 30 * 60 * 1000

/** How long nothing must be in progress before a new version is applied. */
export const SETTLE_MS = 1000

/** A page reloaded for an update less than this long ago does not reload itself again. */
export const NO_SECOND_RELOAD_MS = 5 * 60 * 1000

/** Where the time of the last automatic reload is kept: for this tab only, never in a save code. */
export const RELOAD_MARK = 'pixelLinuxQuest.updateReloadedAt'

type UpdaterLike = { ready: () => boolean; apply: () => void; subscribe: (listener: () => void) => () => void }
type ActivitiesLike = { busy: () => boolean; subscribe: (listener: () => void) => () => void }
type MemoryLike = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void }

export type AutoUpdateParts = {
  updater: UpdaterLike
  activities: ActivitiesLike
  /** The tab's own short memory (sessionStorage), or null where there is none. */
  memory: () => MemoryLike | null
  now: () => number
  setTimer: (run: () => void, ms: number) => unknown
  clearTimer: (timer: unknown) => void
}

export type AutoUpdate = {
  /** Start watching. Returns a function that stops it. */
  start: () => () => void
  /** Should the update bar be shown? */
  asking: () => boolean
  subscribe: (listener: () => void) => () => void
}

export function createAutoUpdate(parts: AutoUpdateParts): AutoUpdate {
  let applied = false
  let asking = false
  let timer: unknown = null
  let settle: unknown = null
  const listeners = new Set<() => void>()

  const setAsking = (to: boolean) => {
    if (asking === to) return
    asking = to
    for (const listener of [...listeners]) listener()
  }

  const stopTimer = () => {
    if (timer === null) return
    parts.clearTimer(timer)
    timer = null
  }

  /** Was this page loaded by an automatic update reload a moment ago? */
  const justReloaded = (): boolean => {
    try {
      const at = Number(parts.memory()?.getItem(RELOAD_MARK))
      return Number.isFinite(at) && at > 0 && parts.now() - at < NO_SECOND_RELOAD_MS
    } catch {
      return false
    }
  }

  const rememberReload = () => {
    try {
      parts.memory()?.setItem(RELOAD_MARK, String(parts.now()))
    } catch {
      // No memory for the tab: the page still reloads only once (applied).
    }
  }

  const stopSettle = () => {
    if (settle === null) return
    parts.clearTimer(settle)
    settle = null
  }

  const consider = () => {
    if (applied || !parts.updater.ready()) return
    if (parts.activities.busy()) {
      stopSettle()
      // Wait. If it is still waiting after 30 minutes of this, ask.
      if (timer === null && !asking) {
        timer = parts.setTimer(() => {
          timer = null
          if (!applied && parts.updater.ready() && parts.activities.busy()) setAsking(true)
        }, WAIT_BEFORE_ASKING_MS)
      }
      return
    }
    stopTimer()
    // Idle: apply once it has stayed that way for a moment.
    if (settle === null) {
      settle = parts.setTimer(() => {
        settle = null
        if (!applied && parts.updater.ready() && !parts.activities.busy()) applyNow()
      }, SETTLE_MS)
    }
  }

  const applyNow = () => {
    if (justReloaded()) {
      // Never a second reload by itself: let the learner choose.
      setAsking(true)
      return
    }
    applied = true
    setAsking(false)
    rememberReload()
    parts.updater.apply()
  }

  return {
    start() {
      const offUpdater = parts.updater.subscribe(consider)
      const offActivities = parts.activities.subscribe(consider)
      consider()
      return () => {
        offUpdater()
        offActivities()
        stopTimer()
        stopSettle()
      }
    },
    asking: () => asking,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** The one automatic updater of the running site. */
export const autoUpdate = createAutoUpdate({
  updater,
  activities,
  memory: () => {
    try {
      return window.sessionStorage
    } catch {
      return null
    }
  },
  now: () => Date.now(),
  setTimer: (run, ms) => window.setTimeout(run, ms),
  clearTimer: (timer) => window.clearTimeout(timer as number),
})

/** True when the update bar should be shown. */
export function useUpdateAsking(source: AutoUpdate = autoUpdate): boolean {
  return useSyncExternalStore(source.subscribe, source.asking)
}
