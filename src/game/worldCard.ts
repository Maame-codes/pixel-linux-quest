import { getLevel, getLevelsByWorld } from '../content/levels'
import { getWorld } from '../content/worlds'

/** Everything the WORLD COMPLETE card shows, worked out before anything is drawn. */
export type WorldCardData = {
  world: number
  /** The world's name, e.g. "File Forest". */
  name: string
  /** XP from every level in this world. */
  xp: number
  /** The date on the card, e.g. "8 DEC 2026". */
  date: string
  /** File name for SAVE IMAGE, e.g. "pixel-linux-quest-world-3-file-forest.png". */
  fileName: string
  /** The card's facts in plain words, shown under it so they can be read at phone width. */
  caption: string
  /** Text alternative for the card picture. */
  alt: string
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const MONTHS_LONG = [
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

/** The date as the card shows it, the same in every language setting: "8 DEC 2026". */
export function formatCardDate(date: Date): string {
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`
}

/** The same date written out for screen readers: "8 December 2026". */
function spokenDate(date: Date): string {
  return `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** The card for a world, or null if there is no such world or it has no levels. */
export function worldCardData(world: number, date: Date): WorldCardData | null {
  const info = getWorld(world)
  const levels = getLevelsByWorld(world)
  if (!info || levels.length === 0) return null
  const xp = levels.reduce((sum, lvl) => sum + lvl.xp, 0)
  const caption = `World ${world}, ${info.name}. ${xp} XP earned. Finished on ${spokenDate(date)}.`
  return {
    world,
    name: info.name,
    xp,
    date: formatCardDate(date),
    fileName: `pixel-linux-quest-world-${world}-${slug(info.name)}.png`,
    caption,
    alt: `World complete card: ${caption} Pip the penguin stands next to a flag.`,
  }
}

/**
 * The world that clearing `levelId` finishes, or null. Only the last level of a
 * world counts, and only when every other level of that world is already done.
 */
export function worldFinishedBy(completed: Readonly<Record<string, true>>, levelId: string): number | null {
  const level = getLevel(levelId)
  if (!level) return null
  const levels = getLevelsByWorld(level.world)
  if (levels[levels.length - 1]?.id !== levelId) return null
  return levels.every((lvl) => lvl.id === levelId || completed[lvl.id]) ? level.world : null
}
