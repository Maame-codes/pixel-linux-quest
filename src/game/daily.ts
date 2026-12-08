// The Daily Terminal: one short puzzle a day, the same for everyone, picked
// from its own pool (src/content/dailyPuzzles.ts) by the UTC date. The streak
// (days in a row solved) lives in this browser's localStorage only.

import { randomInt } from '../arcade/random'
import { DAILY_PUZZLES } from '../content/dailyPuzzles'
import type { PracticeTask } from '../content/practice'

/** localStorage key for the streak. Starts with "plq." so CLEAR MY SAVED DATA removes it. */
export const DAILY_KEY = 'plq.daily'

/** A UTC calendar day, "YYYY-MM-DD". */
export type Day = string

/** The UTC date of a moment, as "YYYY-MM-DD": the same everywhere in the world at that moment. */
export function utcDay(date: Date): Day {
  return date.toISOString().slice(0, 10)
}

/** The day before, in UTC. */
export function previousDay(day: Day): Day {
  const [y, m, d] = day.split('-').map(Number)
  return utcDay(new Date(Date.UTC(y, m - 1, d - 1)))
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

/** A day as the page shows it: "8 DEC 2026". */
export function formatDay(day: Day): string {
  const [y, m, d] = day.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** Days since 1 January 1970, in UTC: goes up by exactly one every day. */
export function dayNumber(day: Day): number {
  const [y, m, d] = day.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

/** The numbers 0 to n-1 in a mixed order that depends only on the seed. */
function shuffled(n: number, seed: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i)
  let s = seed
  for (let i = n - 1; i > 0; i--) {
    const [j, next] = randomInt(s, i + 1)
    s = next
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

/** The order of the pool in one round of n days. A round never starts with the puzzle the round before ended on. */
function roundOrder(n: number, round: number): number[] {
  const order = shuffled(n, round)
  if (n > 2 && order[0] === shuffled(n, round - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]]
  return order
}

/**
 * The puzzle for a day: the same day always gives the same puzzle. The pool
 * is played in rounds, each round in its own mixed order, so every puzzle
 * comes up once before any comes back.
 */
export function dailyTask(day: Day, tasks: readonly PracticeTask[] = DAILY_PUZZLES): PracticeTask {
  const n = tasks.length
  const num = dayNumber(day)
  const round = Math.floor(num / n)
  return tasks[roundOrder(n, round)[num - round * n]]
}

// ---- Streak ------------------------------------------------------------------

export type DailyRecord = {
  /** The last day the puzzle was solved, or null if never. */
  lastSolved: Day | null
  /** Days in a row, ending on lastSolved. */
  streak: number
}

export const NO_STREAK: DailyRecord = { lastSolved: null, streak: 0 }

/** The record after solving on `today`. Solving twice on one day changes nothing. */
export function recordSolve(rec: DailyRecord, today: Day): DailyRecord {
  // Same day, or a later day already solved (another tab left open past midnight).
  if (rec.lastSolved !== null && rec.lastSolved >= today) return rec
  const streak = rec.lastSolved === previousDay(today) ? rec.streak + 1 : 1
  return { lastSolved: today, streak }
}

/** The streak as it stands on `today`: back to 0 once a whole day has been missed. */
export function currentStreak(rec: DailyRecord, today: Day): number {
  if (rec.lastSolved === today || rec.lastSolved === previousDay(today)) return rec.streak
  return 0
}

export function solvedOn(rec: DailyRecord, today: Day): boolean {
  return rec.lastSolved === today
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Load the streak, falling back to none on any problem. Only a date and a number are stored. */
export function loadDaily(): DailyRecord {
  try {
    const raw = localStorage.getItem(DAILY_KEY)
    if (!raw) return NO_STREAK
    const parsed = JSON.parse(raw) as Partial<DailyRecord> | null
    const lastSolved = typeof parsed?.lastSolved === 'string' && DAY_PATTERN.test(parsed.lastSolved) ? parsed.lastSolved : null
    const streak =
      typeof parsed?.streak === 'number' && Number.isInteger(parsed.streak) && parsed.streak > 0 ? parsed.streak : 0
    return lastSolved ? { lastSolved, streak } : NO_STREAK
  } catch {
    return NO_STREAK
  }
}

export function saveDaily(rec: DailyRecord): void {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(rec))
  } catch {
    // Storage may be unavailable (private mode). The streak stays in memory for this visit.
  }
}
