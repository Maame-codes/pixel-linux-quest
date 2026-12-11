import { describe, expect, it } from 'vitest'

import { createActivities } from './activity'
import {
  createAutoUpdate,
  NO_SECOND_RELOAD_MS,
  RELOAD_MARK,
  SETTLE_MS,
  WAIT_BEFORE_ASKING_MS,
} from './autoUpdate'

/** A world to run the automatic updater in: a fake updater, a clock, timers and the tab's memory. */
function world(options: { memory?: 'none' | 'broken'; reloadedAgoMs?: number } = {}) {
  let ready = false
  let applies = 0
  let now = 1_000_000_000
  const updaterListeners = new Set<() => void>()
  const timers: { at: number; run: () => void }[] = []
  const store = new Map<string, string>()
  if (options.reloadedAgoMs !== undefined) store.set(RELOAD_MARK, String(now - options.reloadedAgoMs))
  const activities = createActivities()

  const auto = createAutoUpdate({
    updater: {
      ready: () => ready,
      apply: () => void applies++,
      subscribe: (listener) => {
        updaterListeners.add(listener)
        return () => updaterListeners.delete(listener)
      },
    },
    activities,
    memory: () => {
      if (options.memory === 'none') return null
      if (options.memory === 'broken') throw new Error('storage is blocked')
      return { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => void store.set(key, value) }
    },
    now: () => now,
    setTimer: (run, ms) => {
      const timer = { at: now + ms, run }
      timers.push(timer)
      return timer
    },
    clearTimer: (timer) => {
      const i = timers.indexOf(timer as (typeof timers)[number])
      if (i >= 0) timers.splice(i, 1)
    },
  })

  return {
    auto,
    activities,
    applies: () => applies,
    store,
    timers,
    /** A new version finished downloading and is waiting. */
    newVersion: () => {
      ready = true
      for (const listener of [...updaterListeners]) listener()
    },
    /** Nothing in progress for a moment: the point at which a waiting version is applied. */
    settle: () => {
      now += SETTLE_MS
      for (const timer of [...timers]) {
        if (timer.at <= now) {
          timers.splice(timers.indexOf(timer), 1)
          timer.run()
        }
      }
    },
    /** Let time pass, running the timers that come due. */
    pass: (ms: number) => {
      now += ms
      for (const timer of [...timers]) {
        if (timer.at <= now) {
          timers.splice(timers.indexOf(timer), 1)
          timer.run()
        }
      }
    },
  }
}

describe('applying a new version by itself', () => {
  it('does nothing while there is no new version', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.activities.set('level', false)
    expect(w.applies()).toBe(0)
    expect(w.auto.asking()).toBe(false)
  })

  it('applies with no bar when nothing is in progress, once the page has been idle for a moment', () => {
    const w = world()
    w.auto.start()
    w.newVersion()
    expect(w.applies()).toBe(0)
    w.settle()
    expect(w.applies()).toBe(1)
    expect(w.auto.asking()).toBe(false)
  })

  it('applies a version that was already waiting when the page opened', () => {
    const w = world()
    w.newVersion()
    w.auto.start()
    w.settle()
    expect(w.applies()).toBe(1)
  })

  for (const activity of ['level', 'daily', 'review', 'practice', 'skip', 'sandbox', 'builder', 'game'] as const) {
    it(`waits while this is in progress: ${activity}`, () => {
      const w = world()
      w.auto.start()
      w.activities.set(activity, true)
      w.newVersion()
      expect(w.applies()).toBe(0)
      expect(w.auto.asking()).toBe(false)
      // Finished, or the page was left: now it is applied.
      w.activities.set(activity, false)
      w.settle()
      expect(w.applies()).toBe(1)
      expect(w.auto.asking()).toBe(false)
    })
  }

  it('does not apply to a page that is just opening: the level says it is in progress within the moment', () => {
    const w = world()
    w.auto.start()
    w.newVersion()
    w.activities.set('level', true)
    w.settle()
    expect(w.applies()).toBe(0)
  })

  it('does not apply between two activities: leaving one level for the next keeps waiting', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.newVersion()
    w.activities.set('level', false)
    w.activities.set('level', true)
    w.settle()
    expect(w.applies()).toBe(0)
  })

  it('waits until every activity has ended', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.activities.set('game', true)
    w.newVersion()
    w.activities.set('level', false)
    expect(w.applies()).toBe(0)
    w.activities.set('game', false)
    w.settle()
    expect(w.applies()).toBe(1)
  })

  it('shows the bar only after the version has waited more than 30 minutes during one activity', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.newVersion()
    w.pass(WAIT_BEFORE_ASKING_MS - 1)
    expect(w.auto.asking()).toBe(false)
    w.pass(1)
    expect(w.auto.asking()).toBe(true)
    expect(w.applies()).toBe(0)
  })

  it('tells the page when the bar should appear', () => {
    const w = world()
    let told = 0
    w.auto.subscribe(() => void told++)
    w.auto.start()
    w.activities.set('level', true)
    w.newVersion()
    w.pass(WAIT_BEFORE_ASKING_MS)
    expect(told).toBe(1)
  })

  it('counts the 30 minutes from when the version started waiting, not from when the activity began', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.pass(WAIT_BEFORE_ASKING_MS * 2)
    w.newVersion()
    expect(w.auto.asking()).toBe(false)
    w.pass(WAIT_BEFORE_ASKING_MS)
    expect(w.auto.asking()).toBe(true)
  })

  it('never shows the bar when the activity ends before the 30 minutes are up', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.newVersion()
    w.pass(WAIT_BEFORE_ASKING_MS - 1000)
    w.activities.set('level', false)
    w.settle()
    expect(w.applies()).toBe(1)
    expect(w.timers).toHaveLength(0)
    w.pass(WAIT_BEFORE_ASKING_MS)
    expect(w.auto.asking()).toBe(false)
  })

  it('after the bar is shown, still applies by itself when the activity ends, and takes the bar away', () => {
    const w = world()
    w.auto.start()
    w.activities.set('level', true)
    w.newVersion()
    w.pass(WAIT_BEFORE_ASKING_MS)
    expect(w.auto.asking()).toBe(true)
    w.activities.set('level', false)
    w.settle()
    expect(w.applies()).toBe(1)
    expect(w.auto.asking()).toBe(false)
  })

  it('reloads once per new version at most: later changes on the same page do nothing', () => {
    const w = world()
    w.auto.start()
    w.newVersion()
    w.settle()
    w.newVersion()
    w.activities.set('level', true)
    w.activities.set('level', false)
    w.settle()
    expect(w.applies()).toBe(1)
  })

  it('remembers the reload for this tab', () => {
    const w = world()
    w.auto.start()
    w.newVersion()
    w.settle()
    expect(Number(w.store.get(RELOAD_MARK))).toBeGreaterThan(0)
  })

  it('a page that was itself just reloaded for an update does not reload again: it asks', () => {
    const w = world({ reloadedAgoMs: 2000 })
    w.auto.start()
    w.newVersion()
    w.settle()
    expect(w.applies()).toBe(0)
    expect(w.auto.asking()).toBe(true)
  })

  it('applies by itself again once that reload is long ago', () => {
    const w = world({ reloadedAgoMs: NO_SECOND_RELOAD_MS + 1 })
    w.auto.start()
    w.newVersion()
    w.settle()
    expect(w.applies()).toBe(1)
  })

  it('still works where the tab has no memory, or it is blocked', () => {
    for (const memory of ['none', 'broken'] as const) {
      const w = world({ memory })
      w.auto.start()
      w.newVersion()
      w.newVersion()
      w.settle()
      expect(w.applies(), memory).toBe(1)
    }
  })

  it('stops watching when asked', () => {
    const w = world()
    const stop = w.auto.start()
    w.activities.set('level', true)
    w.newVersion()
    stop()
    expect(w.timers).toHaveLength(0)
    w.activities.set('level', false)
    w.settle()
    expect(w.applies()).toBe(0)
  })
})

describe('what is in progress', () => {
  it('is busy while any activity is on, and tells listeners only when that changes', () => {
    const activities = createActivities()
    let told = 0
    const off = activities.subscribe(() => void told++)
    expect(activities.busy()).toBe(false)
    activities.set('level', true)
    activities.set('level', true)
    activities.set('game', true)
    expect(activities.busy()).toBe(true)
    expect(told).toBe(1)
    activities.set('level', false)
    expect(activities.busy()).toBe(true)
    activities.set('game', false)
    expect(activities.busy()).toBe(false)
    expect(told).toBe(2)
    off()
    activities.set('level', true)
    expect(told).toBe(2)
  })
})
