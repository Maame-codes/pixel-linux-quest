import { afterEach, describe, expect, it } from 'vitest'

import { DAILY_PUZZLES } from '../content/dailyPuzzles'
import {
  currentStreak,
  DAILY_KEY,
  dailyTask,
  dayNumber,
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
import { dailyShareText } from './share'

afterEach(() => localStorage.clear())

/** The n days ending on `last`, oldest first. */
function daysUpTo(last: string, n: number): string[] {
  const days = [last]
  while (days.length < n) days.unshift(previousDay(days[0]))
  return days
}

describe('picking the puzzle by date', () => {
  it('uses the UTC date, so everyone in the world gets the same day', () => {
    expect(utcDay(new Date('2026-12-08T00:00:00Z'))).toBe('2026-12-08')
    expect(utcDay(new Date('2026-12-08T23:59:59Z'))).toBe('2026-12-08')
    // 8 December, 7pm in New York is already 9 December in UTC.
    expect(utcDay(new Date('2026-12-08T19:00:00-05:00'))).toBe('2026-12-09')
    // 9 December, 8am in Tokyo is still 8 December in UTC.
    expect(utcDay(new Date('2026-12-09T08:00:00+09:00'))).toBe('2026-12-08')
  })

  it('numbers the days one by one, across months, years and leap days', () => {
    expect(dayNumber('1970-01-01')).toBe(0)
    expect(dayNumber('1970-01-02')).toBe(1)
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1)
    expect(dayNumber('2028-03-01') - dayNumber('2028-02-28')).toBe(2)
  })

  it('gives the same puzzle for the same date, at any time of that UTC day', () => {
    for (const day of ['2026-12-08', '2027-01-01', '2028-02-29']) {
      expect(dailyTask(day)).toBe(dailyTask(day))
    }
    const morning = dailyTask(utcDay(new Date('2026-12-08T00:05:00Z')))
    const night = dailyTask(utcDay(new Date('2026-12-08T23:55:00Z')))
    expect(morning).toBe(night)
  })

  it('always picks from the daily pool', () => {
    for (const day of daysUpTo('2026-12-31', 400)) expect(DAILY_PUZZLES).toContain(dailyTask(day))
  })

  it('plays every puzzle once before any comes back', () => {
    const n = DAILY_PUZZLES.length
    // A round starts on a day whose number divides by the pool size.
    let start = '2026-12-01'
    while (dayNumber(start) % n !== 0) start = previousDay(start)
    const round = daysUpTo(previousDay(start), n).map((day) => dailyTask(day).id)
    expect(new Set(round).size).toBe(n)
  })

  it('mixes each round in its own order, and never repeats a puzzle two days running', () => {
    const days = daysUpTo('2028-12-31', DAILY_PUZZLES.length * 12)
    const ids = days.map((day) => dailyTask(day).id)
    for (let i = 1; i < ids.length; i++) expect(ids[i], days[i]).not.toBe(ids[i - 1])
    const n = DAILY_PUZZLES.length
    const offset = (n - (dayNumber(days[0]) % n)) % n
    const first = ids.slice(offset, offset + n).join()
    const second = ids.slice(offset + n, offset + 2 * n).join()
    expect(first).not.toBe(second)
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

describe('the share text', () => {
  it('has the date, the result, the streak and the address', () => {
    expect(dailyShareText('8 DEC 2026', 3)).toBe(
      'Pixel Linux Quest, Daily Terminal\n8 DEC 2026: solved!\nStreak: 3 days\nCan you solve it too? https://pixel-linux-quest.vercel.app/daily',
    )
    expect(dailyShareText('9 DEC 2026', 1)).toContain('Streak: 1 day\n')
  })

  it('never gives the puzzle away', () => {
    for (const day of daysUpTo('2026-12-31', DAILY_PUZZLES.length)) {
      const puzzle = dailyTask(day)
      const text = dailyShareText(formatDay(day), 2)
      expect(text).not.toContain(puzzle.answer)
      expect(text).not.toContain(puzzle.label)
      expect(text).not.toContain(puzzle.hint)
    }
  })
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

  it('is removed by Clear my saved data', () => {
    saveDaily({ lastSolved: '2026-12-08', streak: 3 })
    clearSavedData()
    expect(localStorage.getItem(DAILY_KEY)).toBeNull()
    expect(loadDaily()).toEqual(NO_STREAK)
  })
})
