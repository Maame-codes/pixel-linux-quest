// Spaced review: every command a player learns comes back as one quick
// practice task 1, 3 and 7 days later. Coming back to something after a gap
// is what makes it stick.
//
// A command is learned when the level that teaches it is cleared. Each
// review waits for the one before it: 1 day after learning, then 2 days
// after that review, then 4 days after that one. Played on time, that is
// day 1, day 3 and day 7. Played late, the later reviews move back with it,
// so they never pile up on one day.
//
// Saved only in this browser, under plq.review: command names, a stage and
// a date. Nothing the player typed. It is separate from weak spots
// (weakSpots.ts), which counts mistakes: a review neither reads nor changes
// those counts.

import { taughtCommands } from '../content/levelCommands'
import { LEVELS } from '../content/levels'
import { PRACTICE_TASKS, PRACTISABLE, type PracticeTask } from '../content/practice'
import { registry } from '../shell'
import { isIsoUtc, isoUtc, type Progress } from './progress'

const KEY = 'plq.review'
const VERSION = 1
const DAY_MS = 24 * 60 * 60 * 1000

/** Days to wait before each review, counted from learning or from the review before. */
export const REVIEW_GAPS_DAYS = [1, 2, 4] as const
/** The same schedule as days after learning, for a player who reviews on time. */
export const REVIEW_DAYS = [1, 3, 7] as const
/** How many reviews a command gets. After that it is done. */
export const REVIEW_COUNT = REVIEW_GAPS_DAYS.length
/** The most tasks in one review round. */
export const MAX_REVIEW_TASKS = 5

export type ReviewEntry = {
  /** Reviews done so far: 0 to 3. At 3 the command is finished. */
  stage: number
  /** When the wait for the next review started: the moment of learning, or of the last review. ISO, UTC. */
  from: string
}

/** One entry per learned command. */
export type ReviewRecord = Record<string, ReviewEntry>

function isReviewable(name: string): boolean {
  return Object.hasOwn(registry, name) && PRACTISABLE.includes(name)
}

export function loadReview(): ReviewRecord {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as { version?: unknown; commands?: unknown } | null
    if (!parsed || parsed.version !== VERSION || typeof parsed.commands !== 'object' || parsed.commands === null) return {}
    const out: ReviewRecord = {}
    for (const [name, value] of Object.entries(parsed.commands as Record<string, unknown>)) {
      if (!isReviewable(name) || typeof value !== 'object' || value === null) continue
      const { stage, from } = value as { stage?: unknown; from?: unknown }
      if (typeof stage !== 'number' || !Number.isInteger(stage) || stage < 0 || stage > REVIEW_COUNT) continue
      if (!isIsoUtc(from)) continue
      out[name] = { stage, from }
    }
    return out
  } catch {
    return {}
  }
}

export function saveReview(record: ReviewRecord): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, commands: record }))
  } catch {
    // Storage blocked: reviews just are not remembered.
  }
}

/** The id of the level that teaches a command: the first one, in play order, that unlocks it. */
export function teachingLevel(command: string): string | null {
  const level = LEVELS.find((l) => taughtCommands(l).includes(command))
  return level ? level.id : null
}

/**
 * The record with an entry for every command the player has learned and that
 * has practice tasks. A command whose level was cleared before dates were
 * kept (progress.clearedAt has no entry) counts as learned at `now`.
 * Returns the same object when nothing is new.
 */
export function withLearned(record: ReviewRecord, progress: Progress, now: Date): ReviewRecord {
  let out = record
  for (const command of PRACTISABLE) {
    if (out[command]) continue
    const levelId = teachingLevel(command)
    if (!levelId || !progress.completed[levelId]) continue
    if (out === record) out = { ...record }
    out[command] = { stage: 0, from: progress.clearedAt[levelId] ?? isoUtc(now) }
  }
  return out
}

/** When a command's next review is due, in ms since 1970. Null once all its reviews are done. */
export function dueAt(entry: ReviewEntry): number | null {
  if (entry.stage >= REVIEW_COUNT) return null
  return Date.parse(entry.from) + REVIEW_GAPS_DAYS[entry.stage] * DAY_MS
}

/** Commands whose review is due at `now`: the longest overdue first, then by name. */
export function dueCommands(record: ReviewRecord, now: Date): string[] {
  const due: [string, number][] = []
  for (const [command, entry] of Object.entries(record)) {
    const at = dueAt(entry)
    if (at !== null && at <= now.getTime()) due.push([command, at])
  }
  return due.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([command]) => command)
}

/** Whole days (rounded up, at least 1) until the next review that is not due yet. Null if there is none. */
export function daysUntilNext(record: ReviewRecord, now: Date): number | null {
  let soonest: number | null = null
  for (const entry of Object.values(record)) {
    const at = dueAt(entry)
    if (at !== null && at > now.getTime() && (soonest === null || at < soonest)) soonest = at
  }
  return soonest === null ? null : Math.max(1, Math.ceil((soonest - now.getTime()) / DAY_MS))
}

/**
 * The record after a review task was cleared at `now`.
 * Remembered (no "Show me"): on to the next stage, with a longer wait.
 * Not remembered: the same stage again, so the same wait starts over.
 */
export function afterReview(record: ReviewRecord, command: string, now: Date, remembered: boolean): ReviewRecord {
  const entry = record[command]
  if (!entry || entry.stage >= REVIEW_COUNT) return record
  return { ...record, [command]: { stage: remembered ? entry.stage + 1 : entry.stage, from: isoUtc(now) } }
}

/**
 * One practice task for each due command, at most MAX_REVIEW_TASKS. Each
 * review of a command uses a different task where the pool has one.
 */
export function pickReviewTasks(record: ReviewRecord, due: readonly string[]): PracticeTask[] {
  const tasks: PracticeTask[] = []
  for (const command of due.slice(0, MAX_REVIEW_TASKS)) {
    const pool = PRACTICE_TASKS.filter((t) => t.command === command)
    const task = pool[(record[command]?.stage ?? 0) % Math.max(1, pool.length)]
    if (task) tasks.push(task)
  }
  return tasks
}

/** Load the record, add anything newly learned, and save it if that changed it. */
export function syncReview(progress: Progress, now: Date): ReviewRecord {
  const stored = loadReview()
  const record = withLearned(stored, progress, now)
  if (record !== stored) saveReview(record)
  return record
}

/** A review task was cleared: save the new stage. */
export function recordReview(command: string, now: Date, remembered: boolean): void {
  const stored = loadReview()
  const record = afterReview(stored, command, now, remembered)
  if (record !== stored) saveReview(record)
}
