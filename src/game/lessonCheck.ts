// The small line at the bottom of every level: when the lesson was last
// checked on a real Linux system, and where to report a mistake. Pure.

import type { Level } from '../content/types'
import { REPO_URL } from '../site'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

type Day = { year: number; month: number; day: number }

/** Reads a `YYYY-MM-DD` date. Null for any other text, and for a day that does not exist (30 February). */
function parseDay(text: string): Day | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!m) return null
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const utc = new Date(Date.UTC(year, month - 1, day))
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null
  return { year, month, day }
}

/**
 * Is this a `lastChecked` date a level may carry: a real day, written
 * `YYYY-MM-DD`, that is not after `now` (in UTC)?
 */
export function isCheckedDate(text: string, now: Date = new Date()): boolean {
  if (!parseDay(text)) return false
  // Both are YYYY-MM-DD, so comparing the text compares the days.
  return text <= now.toISOString().slice(0, 10)
}

/**
 * "2026-12-10" becomes "10 December 2026". Worked out from the text alone,
 * so it reads the same in every time zone and language. Null when the text
 * is not a date.
 */
export function formatCheckedDate(text: string): string | null {
  const d = parseDay(text)
  return d ? `${d.day} ${MONTHS[d.month - 1]} ${d.year}` : null
}

/** The sentence shown under a level that has a date, or null when it has none. */
export function lastCheckedLine(level: Pick<Level, 'lastChecked'>): string | null {
  const date = level.lastChecked ? formatCheckedDate(level.lastChecked) : null
  return date ? `Last checked on a real Linux system: ${date}` : null
}

/** Where a level is, as the correction form asks: "World 2, Level 4: Dig a Folder". */
export function whereOfLevel(level: Pick<Level, 'world' | 'level' | 'title'>): string {
  return `World ${level.world}, Level ${level.level}: ${level.title}`
}

/** The id of the "Where is it?" field in .github/ISSUE_TEMPLATE/lesson_correction.yml. */
const WHERE_FIELD = 'where'

/**
 * Opens the lesson correction form on GitHub with "Where is it?" filled in
 * for this level. GitHub fills a form field from a query parameter named
 * after the field's id.
 */
export function reportMistakeUrl(level: Pick<Level, 'world' | 'level' | 'title'>): string {
  return `${REPO_URL}/issues/new?template=lesson_correction.yml&${WHERE_FIELD}=${encodeURIComponent(whereOfLevel(level))}`
}
