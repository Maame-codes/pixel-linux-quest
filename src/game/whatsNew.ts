// What's new: dates and grouping for the list of updates. Pure, no React.
// Everything works on the UTC calendar day written in the content
// ("2026-12-09"), so the page reads the same in every time zone and locale.

import type { WhatsNewEntry } from '../content/whatsNew'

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

/** The parts of a real calendar day written as YYYY-MM-DD, or null. */
function parts(date: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const made = new Date(Date.UTC(year, month - 1, day))
  // Date rolls 31 February over into March: a real day comes back unchanged.
  if (made.getUTCFullYear() !== year || made.getUTCMonth() !== month - 1 || made.getUTCDate() !== day) return null
  return { year, month, day }
}

/** Is this a real calendar day written as YYYY-MM-DD? */
export function isValidDate(date: string): boolean {
  return parts(date) !== null
}

/** "2026-12-09" as "9 December 2026". Anything that is not a real day comes back as it was. */
export function formatDate(date: string): string {
  const found = parts(date)
  if (!found) return date
  return `${found.day} ${MONTHS[found.month - 1]} ${found.year}`
}

/** The UTC day of a moment, as YYYY-MM-DD. */
export function utcDay(moment: Date): string {
  return moment.toISOString().slice(0, 10)
}

/** Is this day after `today` (both YYYY-MM-DD)? Such dates sort as text. */
export function isFuture(date: string, today: string): boolean {
  return date > today
}

/** Is the list newest first? Entries of the same day may be in any order. */
export function isNewestFirst(entries: readonly WhatsNewEntry[]): boolean {
  return entries.every((entry, i) => i === 0 || entries[i - 1].date >= entry.date)
}

export type WhatsNewDay = { date: string; heading: string; entries: WhatsNewEntry[] }

/** The entries under one heading per day, newest day first, keeping the order inside a day. */
export function groupByDay(entries: readonly WhatsNewEntry[]): WhatsNewDay[] {
  const days = new Map<string, WhatsNewEntry[]>()
  for (const entry of entries) {
    const list = days.get(entry.date)
    if (list) list.push(entry)
    else days.set(entry.date, [entry])
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, list]) => ({ date, heading: formatDate(date), entries: list }))
}
