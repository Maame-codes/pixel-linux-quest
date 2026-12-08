import { afterEach, describe, expect, it } from 'vitest'

import { randomInt } from '../arcade/random'
import { PRACTICE_TASKS } from '../content/practice'
import { createShellState, runCommand } from '../shell'
import {
  currentStreak,
  DAILY_KEY,
  dailyCommands,
  dailyTask,
  daySeed,
  formatDay,
  loadDaily,
  NO_STREAK,
  previousDay,
  recordSolve,
  saveDaily,
  solvedOn,
  utcDay,
} from './daily'
import { clearSavedData } from './savedData'

afterEach(() => localStorage.clear())

describe('picking the task by date', () => {
  it('uses the UTC date, so everyone in the world gets the same day', () => {
    expect(utcDay(new Date('2026-12-08T00:00:00Z'))).toBe('2026-12-08')
    expect(utcDay(new Date('2026-12-08T23:59:59Z'))).toBe('2026-12-08')
    // 8 December, 7pm in New York is already 9 December in UTC.
    expect(utcDay(new Date('2026-12-08T19:00:00-05:00'))).toBe('2026-12-09')
    // 9 December, 8am in Tokyo is still 8 December in UTC.
    expect(utcDay(new Date('2026-12-09T08:00:00+09:00'))).toBe('2026-12-08')
  })

  it('seeds the shared random generator with the date', () => {
    expect(daySeed('2026-12-08')).toBe(20261208)
    const [index] = randomInt(20261208, PRACTICE_TASKS.length)
    expect(dailyTask('2026-12-08')).toBe(PRACTICE_TASKS[index])
  })

  it('gives the same task for the same date, every time', () => {
    for (const day of ['2026-12-08', '2027-01-01', '2028-02-29']) {
      expect(dailyTask(day).id).toBe(dailyTask(day).id)
    }
  })

  it('gives the same task at any time of that UTC day', () => {
    const morning = dailyTask(utcDay(new Date('2026-12-08T00:05:00Z')))
    const night = dailyTask(utcDay(new Date('2026-12-08T23:55:00Z')))
    expect(morning).toBe(night)
  })

  it('moves around the pool from day to day', () => {
    const ids = new Set<string>()
    let day = '2027-03-01'
    for (let i = 0; i < 60; i++) {
      ids.add(dailyTask(day).id)
      day = previousDay(day)
    }
    expect(ids.size).toBeGreaterThan(20)
  })

  it('always picks a task from the practice pool', () => {
    let day = '2026-12-31'
    for (let i = 0; i < 400; i++) {
      expect(PRACTICE_TASKS).toContain(dailyTask(day))
      day = previousDay(day)
    }
  })

  it('counts back across months, years and leap days', () => {
    expect(previousDay('2026-12-08')).toBe('2026-12-07')
    expect(previousDay('2027-01-01')).toBe('2026-12-31')
    expect(previousDay('2028-03-01')).toBe('2028-02-29')
    expect(previousDay('2027-03-01')).toBe('2027-02-28')
  })

  it('shows the date as day, short month and year', () => {
    expect(formatDay('2026-12-08')).toBe('8 DEC 2026')
    expect(formatDay('2027-01-31')).toBe('31 JAN 2027')
  })
})

describe('the commands a task unlocks', () => {
  it('include the command it practises, and the ones Pip ran first', () => {
    const history2 = PRACTICE_TASKS.find((t) => t.id === 'history-2')
    expect(history2 && dailyCommands(history2)).toEqual(['cat', 'cd', 'history', 'ls'])
    const pwd = PRACTICE_TASKS.find((t) => t.id === 'pwd-1')
    expect(pwd && dailyCommands(pwd)).toEqual(['pwd'])
  })

  for (const task of PRACTICE_TASKS) {
    it(`"${task.id}" can be solved with only the commands it unlocks`, () => {
      const commands = dailyCommands(task)
      let state = createShellState({ seedFs: task.seedFs(), cwd: task.startDir })
      for (const line of task.preRun ?? []) {
        const pre = runCommand(state, line, { commands })
        expect(pre.code, `${line}: ${pre.stderr}`).toBe(0)
        state = pre.state
      }
      const result = runCommand(state, task.answer, { commands })
      expect(result.code, `${task.answer}: ${result.stderr}`).toBe(0)
      expect(task.check(result.state, result)).toBe(true)
    })
  }
})

describe('the streak', () => {
  it('starts at 1 on the first solve', () => {
    expect(recordSolve(NO_STREAK, '2026-12-08')).toEqual({ lastSolved: '2026-12-08', streak: 1 })
  })

  it('same day: solving again changes nothing', () => {
    const rec = { lastSolved: '2026-12-08', streak: 4 }
    expect(recordSolve(rec, '2026-12-08')).toEqual(rec)
    expect(currentStreak(rec, '2026-12-08')).toBe(4)
    expect(solvedOn(rec, '2026-12-08')).toBe(true)
  })

  it('next day: goes up by one', () => {
    const rec = { lastSolved: '2026-12-08', streak: 4 }
    expect(recordSolve(rec, '2026-12-09')).toEqual({ lastSolved: '2026-12-09', streak: 5 })
    expect(recordSolve({ lastSolved: '2026-12-31', streak: 2 }, '2027-01-01').streak).toBe(3)
  })

  it('next day, not solved yet: the streak still stands, waiting for today', () => {
    const rec = { lastSolved: '2026-12-08', streak: 4 }
    expect(currentStreak(rec, '2026-12-09')).toBe(4)
    expect(solvedOn(rec, '2026-12-09')).toBe(false)
  })

  it('missed day: back to zero, and the next solve starts again at 1', () => {
    const rec = { lastSolved: '2026-12-08', streak: 4 }
    expect(currentStreak(rec, '2026-12-10')).toBe(0)
    expect(currentStreak(rec, '2027-06-01')).toBe(0)
    expect(recordSolve(rec, '2026-12-10')).toEqual({ lastSolved: '2026-12-10', streak: 1 })
  })

  it('never goes backwards from a tab left open past midnight', () => {
    const rec = { lastSolved: '2026-12-09', streak: 5 }
    expect(recordSolve(rec, '2026-12-08')).toEqual(rec)
  })
})

describe('saving the streak', () => {
  it('keeps only the date and the count, under plq.daily', () => {
    saveDaily({ lastSolved: '2026-12-08', streak: 3 })
    expect(JSON.parse(localStorage.getItem(DAILY_KEY) ?? '')).toEqual({ lastSolved: '2026-12-08', streak: 3 })
    expect(DAILY_KEY.startsWith('plq.')).toBe(true)
    expect(loadDaily()).toEqual({ lastSolved: '2026-12-08', streak: 3 })
  })

  it('falls back to no streak on missing or broken data', () => {
    expect(loadDaily()).toEqual(NO_STREAK)
    for (const bad of ['not json', 'null', '{"lastSolved":"yesterday","streak":3}', '{"lastSolved":"2026-12-08","streak":-2}']) {
      localStorage.setItem(DAILY_KEY, bad)
      const rec = loadDaily()
      expect(rec.streak, bad).toBeGreaterThanOrEqual(0)
      if (bad.includes('yesterday') || bad === 'not json' || bad === 'null') expect(rec).toEqual(NO_STREAK)
    }
  })

  it('is removed by CLEAR MY SAVED DATA', () => {
    saveDaily({ lastSolved: '2026-12-08', streak: 3 })
    clearSavedData()
    expect(localStorage.getItem(DAILY_KEY)).toBeNull()
    expect(loadDaily()).toEqual(NO_STREAK)
  })
})
