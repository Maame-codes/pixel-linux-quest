import { getLevel, getLevelsByWorld } from '../content/levels'
import { getWorld } from '../content/worlds'
import { clearedDate, isWorldCleared, type Progress } from './progress'

/** Everything the WORLD COMPLETE card shows, worked out before anything is drawn. */
export type WorldCardData = {
  world: number
  /** The world's name, e.g. "File Forest". */
  name: string
  /** XP from every level in this world. */
  xp: number
  /** The date on the card, e.g. "8 DEC 2026". */
  date: string
  /** The same date written out, e.g. "8 December 2026". */
  dateSpoken: string
  /** The player's name, if they typed one: on the picture only, never in the file name or the share text. */
  player: string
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

/** The caption and the text alternative, with the player's name when there is one. */
function cardWords(d: Pick<WorldCardData, 'world' | 'name' | 'xp' | 'dateSpoken' | 'player'>) {
  const by = d.player ? ` Cleared by ${d.player}.` : ''
  const caption = `World ${d.world}, ${d.name}.${by} ${d.xp} XP earned. Finished on ${d.dateSpoken}.`
  return { caption, alt: `World complete card: ${caption} Pip the penguin stands next to a flag.` }
}

/** The card for a world, or null if there is no such world or it has no levels. */
export function worldCardData(world: number, date: Date, player = ''): WorldCardData | null {
  const info = getWorld(world)
  const levels = getLevelsByWorld(world)
  if (!info || levels.length === 0) return null
  const facts = {
    world,
    name: info.name,
    xp: levels.reduce((sum, lvl) => sum + lvl.xp, 0),
    dateSpoken: spokenDate(date),
    player: player.trim(),
  }
  return {
    ...facts,
    date: formatCardDate(date),
    fileName: `pixel-linux-quest-world-${world}-${slug(info.name)}.png`,
    ...cardWords(facts),
  }
}

/** The same card with another name on it (or none). */
export function withPlayer(card: WorldCardData, player: string): WorldCardData {
  const named = { ...card, player: player.trim() }
  return { ...named, ...cardWords(named) }
}

/**
 * The day a cleared world was finished: the latest date among its levels.
 * Null if the world is not cleared. Levels cleared before dates were kept
 * have none: if no level has one, the card is dated today, like the certificate.
 */
export function worldFinishedOn(p: Progress, world: number, today: Date): Date | null {
  if (!isWorldCleared(p, world)) return null
  let latest: Date | null = null
  for (const level of getLevelsByWorld(world)) {
    const iso = clearedDate(p, level.id)
    if (!iso) continue
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) continue
    if (!latest || date > latest) latest = date
  }
  return latest ?? today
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
