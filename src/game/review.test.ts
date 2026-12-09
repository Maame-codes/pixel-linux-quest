import { beforeEach, describe, expect, it } from 'vitest'

import { LEVELS } from '../content/levels'
import { PRACTICE_TASKS, PRACTISABLE } from '../content/practice'
import { defaultProgress, withLevelCleared, type Progress } from './progress'
import {
  afterReview,
  daysUntilNext,
  dueAt,
  dueCommands,
  loadReview,
  MAX_REVIEW_TASKS,
  pickReviewTasks,
  recordReview,
  REVIEW_DAYS,
  REVIEW_GAPS_DAYS,
  saveReview,
  syncReview,
  teachingLevel,
  withLearned,
  type ReviewRecord,
} from './review'
import { clearSavedData } from './savedData'
import { loadWeakSpots, recordMistake } from './weakSpots'

const LEARNED = new Date('2026-12-01T10:00:00.000Z')
/** A moment `days` days (and `hours` hours) after LEARNED. */
const after = (days: number, hours = 0) => new Date(LEARNED.getTime() + (days * 24 + hours) * 3600_000)

const FIRST_COMMANDS = 'w2-l1-first-commands'

/** Progress with levels cleared at given moments. */
function cleared(levels: [string, Date][]): Progress {
  return levels.reduce((p, [id, when]) => withLevelCleared(p, id, when), defaultProgress())
}

describe('the schedule', () => {
  it('is 1, 3 and 7 days after learning for a player who reviews on time', () => {
    expect([...REVIEW_DAYS]).toEqual([1, 3, 7])
    // Each wait starts at the review before it.
    let sum = 0
    expect(REVIEW_GAPS_DAYS.map((gap) => (sum += gap))).toEqual([...REVIEW_DAYS])
  })

  it('a learned command is first due exactly 1 day later', () => {
    const record: ReviewRecord = { ls: { stage: 0, from: LEARNED.toISOString() } }
    expect(dueAt(record.ls)).toBe(after(1).getTime())
    expect(dueCommands(record, after(0, 23))).toEqual([])
    expect(dueCommands(record, after(1))).toEqual(['ls'])
    expect(dueCommands(record, after(30))).toEqual(['ls'])
  })

  it('played on time, the three reviews fall on day 1, day 3 and day 7, and then it is done', () => {
    let record: ReviewRecord = { ls: { stage: 0, from: LEARNED.toISOString() } }
    const reviewedOn: number[] = []
    for (let day = 0; day <= 30; day++) {
      if (dueCommands(record, after(day)).includes('ls')) {
        reviewedOn.push(day)
        record = afterReview(record, 'ls', after(day), true)
      }
    }
    expect(reviewedOn).toEqual([1, 3, 7])
    expect(record.ls.stage).toBe(3)
    expect(dueAt(record.ls)).toBeNull()
  })

  it('a late review moves the later ones back with it, so they never pile up', () => {
    let record: ReviewRecord = { ls: { stage: 0, from: LEARNED.toISOString() } }
    // The player comes back after 10 days: one review is due, not three.
    expect(dueCommands(record, after(10))).toEqual(['ls'])
    record = afterReview(record, 'ls', after(10), true)
    expect(dueCommands(record, after(10))).toEqual([])
    expect(dueCommands(record, after(11, 23))).toEqual([])
    expect(dueCommands(record, after(12))).toEqual(['ls'])
    record = afterReview(record, 'ls', after(12), true)
    expect(dueCommands(record, after(15, 23))).toEqual([])
    expect(dueCommands(record, after(16))).toEqual(['ls'])
  })

  it('a command the player needed the answer for comes back after the same wait', () => {
    let record: ReviewRecord = { ls: { stage: 1, from: LEARNED.toISOString() } }
    record = afterReview(record, 'ls', after(2), false)
    expect(record.ls).toEqual({ stage: 1, from: after(2).toISOString() })
    expect(dueCommands(record, after(3, 23))).toEqual([])
    expect(dueCommands(record, after(4))).toEqual(['ls'])
  })

  it('afterReview leaves a finished or unknown command alone', () => {
    const record: ReviewRecord = { ls: { stage: 3, from: LEARNED.toISOString() } }
    expect(afterReview(record, 'ls', after(1), true)).toBe(record)
    expect(afterReview(record, 'cd', after(1), true)).toBe(record)
  })

  it('lists due commands longest overdue first, then by name', () => {
    const record: ReviewRecord = {
      pwd: { stage: 0, from: after(2).toISOString() },
      ls: { stage: 0, from: after(1).toISOString() },
      cd: { stage: 0, from: after(1).toISOString() },
      mkdir: { stage: 3, from: LEARNED.toISOString() },
      touch: { stage: 0, from: after(9).toISOString() },
    }
    expect(dueCommands(record, after(5))).toEqual(['cd', 'ls', 'pwd'])
  })

  it('says how many days until the next review', () => {
    const record: ReviewRecord = {
      ls: { stage: 0, from: LEARNED.toISOString() },
      cd: { stage: 2, from: LEARNED.toISOString() },
    }
    expect(daysUntilNext(record, after(0))).toBe(1)
    expect(daysUntilNext(record, after(0, 20))).toBe(1)
    // ls is due now, so the next one that is not due yet is cd, on day 4.
    expect(daysUntilNext(record, after(1, 12))).toBe(3)
    expect(daysUntilNext({ ls: { stage: 3, from: LEARNED.toISOString() } }, after(0))).toBeNull()
    expect(daysUntilNext({}, after(0))).toBeNull()
  })
})

describe('what counts as learned', () => {
  it('every command with practice tasks is taught by some level', () => {
    for (const command of PRACTISABLE) expect(teachingLevel(command), command).not.toBeNull()
  })

  it('a command is learned when the level that teaches it is cleared, at the moment it was cleared', () => {
    expect(teachingLevel('pwd')).toBe(FIRST_COMMANDS)
    const record = withLearned({}, cleared([[FIRST_COMMANDS, LEARNED]]), after(5))
    expect(record.pwd).toEqual({ stage: 0, from: LEARNED.toISOString() })
    // Nothing from a level that is not cleared.
    const later = LEVELS.find((l) => l.world === 3 && l.test.kind === 'challenge')!
    const world3Only = PRACTISABLE.filter((c) => teachingLevel(c) === later.id)
    expect(world3Only.length).toBeGreaterThan(0)
    for (const command of world3Only) expect(record[command]).toBeUndefined()
  })

  it('a level cleared before dates were kept counts from today', () => {
    const old: Progress = { ...defaultProgress(), completed: { [FIRST_COMMANDS]: true } }
    const record = withLearned({}, old, after(5))
    expect(record.pwd).toEqual({ stage: 0, from: after(5).toISOString() })
    expect(dueCommands(record, after(5))).toEqual([])
    expect(dueCommands(record, after(6))).toContain('pwd')
  })

  it('never restarts a command that is already on the schedule', () => {
    const existing: ReviewRecord = { pwd: { stage: 2, from: after(3).toISOString() } }
    const record = withLearned(existing, cleared([[FIRST_COMMANDS, LEARNED]]), after(9))
    expect(record.pwd).toEqual(existing.pwd)
  })

  it('returns the same record when nothing is new', () => {
    const progress = cleared([[FIRST_COMMANDS, LEARNED]])
    const once = withLearned({}, progress, after(1))
    expect(withLearned(once, progress, after(2))).toBe(once)
    expect(withLearned({}, defaultProgress(), after(1))).toEqual({})
  })
})

describe('review tasks', () => {
  it('gives one task per due command, from the practice pool', () => {
    const record: ReviewRecord = { ls: { stage: 0, from: LEARNED.toISOString() }, cd: { stage: 0, from: LEARNED.toISOString() } }
    const tasks = pickReviewTasks(record, ['cd', 'ls'])
    expect(tasks.map((t) => t.command)).toEqual(['cd', 'ls'])
    for (const task of tasks) expect(PRACTICE_TASKS).toContain(task)
  })

  it('uses a different task for the next review of the same command', () => {
    const first = pickReviewTasks({ ls: { stage: 0, from: LEARNED.toISOString() } }, ['ls'])[0]
    const second = pickReviewTasks({ ls: { stage: 1, from: LEARNED.toISOString() } }, ['ls'])[0]
    expect(first.id).not.toBe(second.id)
  })

  it(`keeps a round to ${MAX_REVIEW_TASKS} tasks`, () => {
    const due = PRACTISABLE.slice(0, MAX_REVIEW_TASKS + 3)
    const record: ReviewRecord = Object.fromEntries(due.map((c) => [c, { stage: 0, from: LEARNED.toISOString() }]))
    expect(pickReviewTasks(record, due)).toHaveLength(MAX_REVIEW_TASKS)
  })
})

describe('saved in the browser', () => {
  beforeEach(() => localStorage.clear())

  it('is kept under the key plq.review', () => {
    syncReview(cleared([[FIRST_COMMANDS, LEARNED]]), after(0))
    const stored = JSON.parse(localStorage.getItem('plq.review') ?? '{}') as { version: number; commands: ReviewRecord }
    expect(stored.version).toBe(1)
    expect(stored.commands.pwd).toEqual({ stage: 0, from: LEARNED.toISOString() })
    expect(Object.keys(localStorage).filter((key) => !key.startsWith('plq.'))).toEqual([])
  })

  it('stores only command names, a stage and a date', () => {
    syncReview(cleared([[FIRST_COMMANDS, LEARNED]]), after(0))
    recordReview('pwd', after(1), true)
    const stored = JSON.parse(localStorage.getItem('plq.review') ?? '{}') as { commands: Record<string, object> }
    for (const [name, entry] of Object.entries(stored.commands)) {
      expect(PRACTISABLE).toContain(name)
      expect(Object.keys(entry).sort()).toEqual(['from', 'stage'])
    }
    expect(loadReview().pwd).toEqual({ stage: 1, from: after(1).toISOString() })
  })

  it('drops anything that is not a real entry when loading', () => {
    localStorage.setItem(
      'plq.review',
      JSON.stringify({
        version: 1,
        commands: {
          ls: { stage: 1, from: LEARNED.toISOString() },
          'rm -rf secret': { stage: 0, from: LEARNED.toISOString() },
          cd: { stage: 9, from: LEARNED.toISOString() },
          pwd: { stage: 0, from: 'yesterday' },
          mkdir: 'soon',
        },
      }),
    )
    expect(loadReview()).toEqual({ ls: { stage: 1, from: LEARNED.toISOString() } })
    localStorage.setItem('plq.review', 'not json')
    expect(loadReview()).toEqual({})
    localStorage.setItem('plq.review', JSON.stringify({ version: 2, commands: { ls: { stage: 1, from: LEARNED.toISOString() } } }))
    expect(loadReview()).toEqual({})
  })

  it('is deleted by CLEAR MY SAVED DATA', () => {
    saveReview({ ls: { stage: 1, from: LEARNED.toISOString() } })
    clearSavedData()
    expect(localStorage.getItem('plq.review')).toBeNull()
    expect(loadReview()).toEqual({})
  })

  it('is separate from weak spots: neither changes the other', () => {
    recordMistake('ls')
    recordMistake('ls')
    syncReview(cleared([[FIRST_COMMANDS, LEARNED]]), after(0))
    recordReview('ls', after(1), true)
    expect(loadWeakSpots()).toEqual({ ls: 2 })
    const before = localStorage.getItem('plq.review')
    recordMistake('ls')
    expect(localStorage.getItem('plq.review')).toBe(before)
  })
})
