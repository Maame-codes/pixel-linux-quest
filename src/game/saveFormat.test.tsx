import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LEVELS } from '../content/levels'
import {
  badges,
  clearedDate,
  defaultProgress,
  earnedXp,
  isIsoUtc,
  isoUtc,
  loadProgress,
  PROGRESS_VERSION,
  readProgress,
  saveProgress,
  storedVersion,
  withLevelCleared,
} from './progress'
import { ProgressProvider, useProgress } from './ProgressContext'
import { makeSaveCode, PROBLEM_TEXT, readSaveCode } from './saveCode'
import { exportSaveCode, importSaveCode, readSavedData } from './savedData'

const KEY = 'plq.progress'
const [L1, L2, L3] = LEVELS.map((l) => l.id)

/** A save exactly as version 1 of the site wrote it. */
const V1 = JSON.stringify({
  version: 1,
  completed: { [L1]: true, [L2]: true },
  introSeen: true,
  secrets: { 'chaos-penguin': true },
  bonusXp: 20,
  skippedTo: 2,
})

beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())

describe('the save format', () => {
  it('is version 2, with a cleared-at date for every level cleared from now on', () => {
    expect(PROGRESS_VERSION).toBe(2)
    expect(defaultProgress()).toEqual({ version: 2, completed: {}, clearedAt: {}, introSeen: false, secrets: {}, bonusXp: 0, skippedTo: 0, breaksSeen: {}, tasksDone: {} })
    const cleared = withLevelCleared(defaultProgress(), L1, new Date('2026-12-08T17:30:00Z'))
    expect(cleared.completed).toEqual({ [L1]: true })
    expect(cleared.clearedAt).toEqual({ [L1]: '2026-12-08T17:30:00.000Z' })
    expect(clearedDate(cleared, L1)).toBe('2026-12-08T17:30:00.000Z')
    expect(clearedDate(cleared, L2)).toBeNull()
  })

  it('writes dates as Iso 8601 in UTC, whatever the time zone of the moment given', () => {
    expect(isoUtc(new Date('2026-12-08T19:00:00-05:00'))).toBe('2026-12-09T00:00:00.000Z')
    expect(isIsoUtc('2026-12-09T00:00:00.000Z')).toBe(true)
    expect(isIsoUtc('2026-12-09T00:00:00Z')).toBe(true)
    for (const bad of ['2026-12-09', '2026-12-09T00:00:00+01:00', '2026-13-45T00:00:00Z', 'yesterday', '', 7, null]) {
      expect(isIsoUtc(bad), String(bad)).toBe(false)
    }
  })

  it('keeps the first date when a level is cleared again', () => {
    const first = withLevelCleared(defaultProgress(), L1, new Date('2026-12-08T10:00:00Z'))
    const again = withLevelCleared(first, L1, new Date('2026-12-20T10:00:00Z'))
    expect(again).toBe(first)
  })

  it('holds what XP and badges are worked out from', () => {
    let p = defaultProgress()
    for (const level of LEVELS) p = withLevelCleared(p, level.id, new Date('2026-12-08T10:00:00Z'))
    saveProgress(p)
    const loaded = loadProgress()
    expect(loaded).toEqual(p)
    expect(earnedXp(loaded)).toBe(LEVELS.reduce((sum, l) => sum + l.xp, 0))
    expect(badges(loaded).filter((b) => b.earned).length).toBeGreaterThan(0)
  })
})

describe('migrating a version 1 save', () => {
  it('loses nothing, and marks the old levels as cleared on an unknown date', () => {
    localStorage.setItem(KEY, V1)
    const p = loadProgress()
    expect(p).toEqual({
      version: 2,
      completed: { [L1]: true, [L2]: true },
      clearedAt: {},
      introSeen: true,
      secrets: { 'chaos-penguin': true },
      bonusXp: 20,
      skippedTo: 2,
      breaksSeen: {},
      tasksDone: {},
    })
    expect(clearedDate(p, L1)).toBeNull()
    expect(clearedDate(p, L2)).toBeNull()
  })

  it('happens on the first load, and writes the new format back', () => {
    localStorage.setItem(KEY, V1)
    expect(storedVersion(localStorage.getItem(KEY))).toBe(1)
    const first = loadProgress()
    expect(storedVersion(localStorage.getItem(KEY))).toBe(2)
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toEqual(first)
    // The second load finds version 2 and changes nothing.
    const stored = localStorage.getItem(KEY)
    expect(loadProgress()).toEqual(first)
    expect(localStorage.getItem(KEY)).toBe(stored)
  })

  it('leaves every other saved key as it was', () => {
    localStorage.setItem(KEY, V1)
    localStorage.setItem('plq.daily', '{"lastSolved":"2026-12-07","streak":4}')
    localStorage.setItem('plq.highScores', '{"snake":120}')
    loadProgress()
    expect(localStorage.getItem('plq.daily')).toBe('{"lastSolved":"2026-12-07","streak":4}')
    expect(localStorage.getItem('plq.highScores')).toBe('{"snake":120}')
  })

  it('levels cleared after the migration get a date, next to the old ones without', () => {
    localStorage.setItem(KEY, V1)
    const p = withLevelCleared(loadProgress(), L3, new Date('2026-12-09T08:15:00Z'))
    expect(p.clearedAt).toEqual({ [L3]: '2026-12-09T08:15:00.000Z' })
    expect(Object.keys(p.completed)).toEqual([L1, L2, L3])
  })

  it('reads a version 1 save with the oldest fields only', () => {
    const oldest = JSON.stringify({ version: 1, completed: { [L1]: true }, introSeen: false })
    expect(readProgress(oldest)).toEqual({ ...defaultProgress(), completed: { [L1]: true } })
  })
})

describe('loading a save that is not right', () => {
  it('drops dates that are malformed or belong to levels that are not cleared', () => {
    const raw = JSON.stringify({
      version: 2,
      completed: { [L1]: true, [L2]: true },
      clearedAt: { [L1]: '2026-12-08T17:30:00.000Z', [L2]: 'last Tuesday', [L3]: '2026-12-08T17:30:00.000Z' },
      introSeen: true,
    })
    expect(readProgress(raw)?.clearedAt).toEqual({ [L1]: '2026-12-08T17:30:00.000Z' })
    expect(readProgress(JSON.stringify({ version: 2, completed: {}, clearedAt: 'nope' }))?.clearedAt).toEqual({})
  })

  it('starts clean on broken data, and does not read a newer version', () => {
    for (const raw of [null, '', 'not json', 'null', '[]', '{"version":2}', '{"version":0,"completed":{}}', '{"version":3,"completed":{}}']) {
      expect(readProgress(raw), String(raw)).toBeNull()
      if (raw !== null) localStorage.setItem(KEY, raw)
      expect(loadProgress()).toEqual(defaultProgress())
    }
  })
})

describe('save codes and the save format', () => {
  it('round trip: copy a save code, then load it in an empty browser', () => {
    let p = withLevelCleared(defaultProgress(), L1, new Date('2026-12-08T17:30:00Z'))
    p = { ...withLevelCleared(p, L2, new Date('2026-12-09T09:00:00Z')), introSeen: true, bonusXp: 10 }
    saveProgress(p)
    localStorage.setItem('plq.settings', '{"sound":true}')
    const before = readSavedData()
    const code = exportSaveCode()

    localStorage.clear()
    expect(loadProgress()).toEqual(defaultProgress())
    expect(importSaveCode(code)).toEqual({ ok: true })
    expect(readSavedData()).toEqual(before)
    expect(loadProgress()).toEqual(p)
    expect(clearedDate(loadProgress(), L2)).toBe('2026-12-09T09:00:00.000Z')
  })

  it('a save code made before the migration still loads, and is migrated', () => {
    const oldCode = makeSaveCode({ [KEY]: V1, 'plq.daily': '{"lastSolved":"2026-12-07","streak":4}' })
    expect(importSaveCode(oldCode)).toEqual({ ok: true })
    const p = loadProgress()
    expect(p.version).toBe(2)
    expect(p.completed).toEqual({ [L1]: true, [L2]: true })
    expect(p.clearedAt).toEqual({})
    expect(p.bonusXp).toBe(20)
    expect(localStorage.getItem('plq.daily')).toBe('{"lastSolved":"2026-12-07","streak":4}')
  })

  it('refuses a code that holds progress from a newer version, and changes nothing', () => {
    saveProgress(withLevelCleared(defaultProgress(), L1, new Date('2026-12-08T17:30:00Z')))
    const stored = localStorage.getItem(KEY)
    const newer = makeSaveCode({ [KEY]: JSON.stringify({ version: 3, completed: { [L1]: true, [L2]: true }, stars: {} }) })
    expect(readSaveCode(newer)).toEqual({ ok: false, problem: 'newer-version' })
    expect(importSaveCode(newer)).toEqual({ ok: false, problem: 'newer-version' })
    expect(localStorage.getItem(KEY)).toBe(stored)
    expect(PROBLEM_TEXT['newer-version']).toMatch(/newer version/)
  })

  it('a tampered or cut code is refused, with the dates untouched', () => {
    saveProgress(withLevelCleared(defaultProgress(), L1, new Date('2026-12-08T17:30:00Z')))
    const stored = localStorage.getItem(KEY)
    const code = exportSaveCode()
    const [head, payload, check] = code.split('.')
    const changed = [head, payload.slice(0, -2) + (payload.endsWith('AA') ? 'BB' : 'AA'), check].join('.')
    for (const bad of [changed, code.slice(0, code.length - 12), `${code}x`, code.replace('PLQ1', 'PLQ0')]) {
      expect(importSaveCode(bad).ok, bad.slice(0, 12)).toBe(false)
      expect(localStorage.getItem(KEY)).toBe(stored)
    }
  })
})

describe('clearing a level in the app', () => {
  function Probe() {
    const { progress, completeLevel } = useProgress()
    return (
      <button type="button" onClick={() => completeLevel(L1)}>
        {clearedDate(progress, L1) ?? 'no date'}
      </button>
    )
  }

  it('saves the moment it was first cleared, in UTC', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T22:30:00Z'))
    render(
      <ProgressProvider>
        <Probe />
      </ProgressProvider>,
    )
    expect(screen.getByRole('button')).toHaveTextContent('no date')
    act(() => screen.getByRole('button').click())
    expect(screen.getByRole('button')).toHaveTextContent('2026-12-08T22:30:00.000Z')
    expect(JSON.parse(localStorage.getItem(KEY) ?? '{}')).toMatchObject({
      version: 2,
      completed: { [L1]: true },
      clearedAt: { [L1]: '2026-12-08T22:30:00.000Z' },
    })

    // Replaying it later does not move the date.
    vi.setSystemTime(new Date('2026-12-25T10:00:00Z'))
    act(() => screen.getByRole('button').click())
    expect(screen.getByRole('button')).toHaveTextContent('2026-12-08T22:30:00.000Z')
  })
})
