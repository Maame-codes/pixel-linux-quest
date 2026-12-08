// The Daily Terminal: one short puzzle a day, the same for everyone, picked
// from the practice tasks with the UTC date as the seed. The streak (days in
// a row solved) lives in this browser's localStorage only.

import { randomInt } from '../arcade/random'
import { PRACTICE_TASKS, type PracticeTask } from '../content/practice'
import { COMMAND_WORLDS, lookupCommand, tokenize } from '../shell'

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

/** The seed for a day: its digits as one number, e.g. 20261208. */
export function daySeed(day: Day): number {
  return Number(day.replaceAll('-', ''))
}

/** The task for a day: the same day always gives the same task. */
export function dailyTask(day: Day, tasks: readonly PracticeTask[] = PRACTICE_TASKS): PracticeTask {
  const [index] = randomInt(daySeed(day), tasks.length)
  return tasks[index]
}

/** The command names a line runs: the first word of each part between |, ; and &&. */
function commandsInLine(line: string): string[] {
  const names: string[] = []
  for (const part of line.split(/&&|\|\||[|;]/)) {
    const words = tokenize(part)
    const first = words.ok ? words.tokens[0]?.text : undefined
    if (first) names.push(first)
  }
  return names
}

/** Every command a task needs: the one it practises, the ones in its answer and the ones Pip runs first. */
export function dailyCommands(task: PracticeTask): string[] {
  const names = new Set<string>([task.command])
  for (const line of [task.answer, ...(task.preRun ?? [])]) {
    for (const name of commandsInLine(line)) if (lookupCommand(name)) names.add(name)
  }
  return [...names].sort()
}

/** The world that teaches the task's command, so Pip's notes on locked commands make sense. */
export function dailyWorld(task: PracticeTask): number {
  return COMMAND_WORLDS[task.command] ?? 2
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
