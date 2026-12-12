import { getLevel, getLevelsByWorld, LEVELS } from '../content/levels'
import { taughtCommands } from '../content/levelCommands'
import { WORLDS } from '../content/worlds'

/**
 * The save format, kept under one versioned key (plq.progress).
 *
 * Version 2 added clearedAt. A version 1 save is migrated the first time it
 * is loaded: everything in it is kept, and the levels it had cleared have no
 * entry in clearedAt, because nobody knows when they were cleared.
 * XP and badges are not stored: they are worked out from these fields.
 */
export type Progress = {
  version: number
  /** Map of completed level ids. */
  completed: Record<string, true>
  /**
   * When each level was first cleared: an ISO date and time in UTC, like
   * "2026-12-08T17:30:00.000Z". A cleared level with no entry here was
   * cleared before dates were kept: its date is unknown.
   */
  clearedAt: Record<string, string>
  introSeen: boolean
  /** Secret badges earned, by id (added in the same version; missing means none). */
  secrets: Record<string, true>
  /** XP from outside levels, like practice rounds (missing in older saves means 0). */
  bonusXp: number
  /**
   * The highest world unlocked by a skip-ahead test (0 when none, also in
   * older saves). Worlds up to it are open. It clears no level: no XP, no badges.
   */
  skippedTo: number
  /**
   * The knowledge breaks (comics) the learner has opened, by comic id. Added
   * without a new version: a save without it just means none seen, and an
   * unknown id is kept, so a save from a later build loses nothing.
   */
  breaksSeen: Record<string, true>
  /**
   * For a level made of tasks: how many of its tasks the learner has finished
   * in the run they are in, so a reload carries on at the next task and not at
   * task 1. Dropped when the level is cleared. Added without a new version,
   * like breaksSeen: a save without it means no task finished.
   */
  tasksDone: Record<string, number>
}

const KEY = 'plq.progress'
/** The version this code writes. It also reads every older one (see loadProgress). */
export const PROGRESS_VERSION = 2
const VERSION = PROGRESS_VERSION

export function defaultProgress(): Progress {
  return { version: VERSION, completed: {}, clearedAt: {}, introSeen: false, secrets: {}, bonusXp: 0, skippedTo: 0, breaksSeen: {}, tasksDone: {} }
}

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/

/** A moment as the save format writes it: ISO 8601 in UTC, e.g. "2026-12-08T17:30:00.000Z". */
export function isoUtc(date: Date): string {
  return date.toISOString()
}

/** Is this a date the save format accepts? */
export function isIsoUtc(value: unknown): value is string {
  return typeof value === 'string' && ISO_UTC.test(value) && !Number.isNaN(Date.parse(value))
}

/** When a level was first cleared, or null: not cleared, or cleared before dates were kept. */
export function clearedDate(p: Progress, id: string): string | null {
  return p.completed[id] ? (p.clearedAt[id] ?? null) : null
}

/** The progress after clearing a level at `now`. Clearing it again keeps the first date. */
export function withLevelCleared(p: Progress, id: string, now: Date): Progress {
  // A new run of the level starts at its first task.
  const tasksDone = { ...p.tasksDone }
  delete tasksDone[id]
  if (p.completed[id]) return p.tasksDone[id] === undefined ? p : { ...p, tasksDone }
  return { ...p, completed: { ...p.completed, [id]: true }, clearedAt: { ...p.clearedAt, [id]: isoUtc(now) }, tasksDone }
}

/** The progress after finishing the first `count` tasks of a level. It never goes down. */
export function withTasksDone(p: Progress, levelId: string, count: number): Progress {
  if (!Number.isInteger(count) || count <= (p.tasksDone[levelId] ?? 0)) return p
  return { ...p, tasksDone: { ...p.tasksDone, [levelId]: count } }
}

/** The progress after opening a knowledge break. Opening it again changes nothing. */
export function withBreakSeen(p: Progress, comicId: string): Progress {
  if (p.breaksSeen[comicId]) return p
  return { ...p, breaksSeen: { ...p.breaksSeen, [comicId]: true } }
}

/**
 * Read a stored save of any version this code knows (1 or 2) into the
 * current format. Returns null for anything else: broken data, or a save
 * from a newer version of the site.
 */
export function readProgress(raw: string | null): Progress | null {
  try {
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Progress> | null
    if (!parsed || typeof parsed !== 'object' || (parsed.version !== 1 && parsed.version !== 2)) return null
    if (!parsed.completed || typeof parsed.completed !== 'object') return null
    const completed: Record<string, true> = {}
    for (const id of Object.keys(parsed.completed ?? {})) completed[id] = true
    // Dates only for cleared levels, and only well-formed ones. A version 1 save has none.
    const clearedAt: Record<string, string> = {}
    if (parsed.clearedAt && typeof parsed.clearedAt === 'object') {
      for (const [id, when] of Object.entries(parsed.clearedAt as Record<string, unknown>)) {
        if (completed[id] && isIsoUtc(when)) clearedAt[id] = when
      }
    }
    const secrets: Record<string, true> = {}
    if (parsed.secrets && typeof parsed.secrets === 'object') {
      for (const id of Object.keys(parsed.secrets)) secrets[id] = true
    }
    const bonusXp =
      typeof parsed.bonusXp === 'number' && Number.isFinite(parsed.bonusXp) && parsed.bonusXp > 0
        ? Math.floor(parsed.bonusXp)
        : 0
    const skippedTo =
      typeof parsed.skippedTo === 'number' && Number.isInteger(parsed.skippedTo) && parsed.skippedTo > 1
        ? Math.min(parsed.skippedTo, WORLDS.length)
        : 0
    const breaksSeen: Record<string, true> = {}
    if (parsed.breaksSeen && typeof parsed.breaksSeen === 'object') {
      for (const id of Object.keys(parsed.breaksSeen)) breaksSeen[id] = true
    }
    const tasksDone: Record<string, number> = {}
    if (parsed.tasksDone && typeof parsed.tasksDone === 'object') {
      for (const [id, n] of Object.entries(parsed.tasksDone as Record<string, unknown>)) {
        if (typeof n === 'number' && Number.isInteger(n) && n > 0) tasksDone[id] = n
      }
    }
    return {
      version: VERSION,
      completed,
      clearedAt,
      introSeen: Boolean(parsed.introSeen),
      secrets,
      bonusXp,
      skippedTo,
      breaksSeen,
      tasksDone,
    }
  } catch {
    return null
  }
}

/** The version number written in a stored save, or null if there is none to read. */
export function storedVersion(raw: string | null | undefined): number | null {
  try {
    const parsed = JSON.parse(raw ?? 'null') as { version?: unknown } | null
    return typeof parsed?.version === 'number' ? parsed.version : null
  } catch {
    return null
  }
}

/**
 * Load progress from localStorage, falling back to a clean slate on any
 * problem. An older save is migrated and written back in the current format
 * straight away, so the migration happens once.
 */
export function loadProgress(): Progress {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return defaultProgress()
  }
  const progress = readProgress(raw)
  if (!progress) return defaultProgress()
  if (storedVersion(raw) !== VERSION) saveProgress(progress)
  return progress
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress))
  } catch {
    // Storage may be unavailable (private mode, quota). Progress stays in memory.
  }
}

// ---- Derived selectors -----------------------------------------------------

export function isCompleted(p: Progress, id: string): boolean {
  return Boolean(p.completed[id])
}

export function earnedXp(p: Progress): number {
  return LEVELS.reduce((sum, lvl) => (p.completed[lvl.id] ? sum + lvl.xp : sum), p.bonusXp)
}

/** All the XP levels can give, plus any bonus XP already earned. */
export function totalXp(p: Progress): number {
  return LEVELS.reduce((sum, lvl) => sum + lvl.xp, p.bonusXp)
}

export function completedCount(p: Progress): number {
  return LEVELS.filter((lvl) => p.completed[lvl.id]).length
}

export function worldClearedCount(p: Progress, world: number): number {
  return getLevelsByWorld(world).filter((lvl) => p.completed[lvl.id]).length
}

export function isWorldCleared(p: Progress, world: number): boolean {
  const levels = getLevelsByWorld(world)
  return levels.length > 0 && levels.every((lvl) => p.completed[lvl.id])
}

export function isWorldUnlocked(p: Progress, world: number): boolean {
  if (getLevelsByWorld(world).length === 0) return false
  return world === 1 || world <= p.skippedTo || isWorldCleared(p, world - 1)
}

export function isLevelUnlocked(p: Progress, id: string): boolean {
  const lvl = getLevel(id)
  if (!lvl) return false
  if (!isWorldUnlocked(p, lvl.world)) return false
  const levels = getLevelsByWorld(lvl.world)
  const idx = levels.findIndex((l) => l.id === id)
  if (idx <= 0) return true
  return Boolean(p.completed[levels[idx - 1].id])
}

/** The next uncompleted level in a world, or null if the world is cleared. */
export function nextLevelInWorld(p: Progress, world: number): string | null {
  const levels = getLevelsByWorld(world)
  const next = levels.find((lvl) => !p.completed[lvl.id])
  return next ? next.id : null
}

/**
 * Every command taught in a level the player has unlocked. A command a level
 * only lends (see `taughtCommands`) is not unlocked by it: What is Linux?
 * lets a new learner type `ls`, and `ls` still unlocks in World 2.
 */
export function unlockedCommands(p: Progress): string[] {
  const names = new Set<string>()
  for (const lvl of LEVELS) {
    if (isLevelUnlocked(p, lvl.id)) taughtCommands(lvl).forEach((c) => names.add(c))
  }
  return [...names].sort()
}

/**
 * The next level to play across the whole game, for the "continue" button.
 * After a skip-ahead test, the world skipped to (and later ones) come first:
 * the earlier levels stay open, but they are not where the player is headed.
 */
export function nextPlayableLevel(p: Progress): string | null {
  const open = LEVELS.filter((lvl) => isLevelUnlocked(p, lvl.id) && !p.completed[lvl.id])
  const ahead = open.find((lvl) => lvl.world >= p.skippedTo)
  return (ahead ?? open[0])?.id ?? null
}

export type WorldStatus = 'done' | 'current' | 'locked'

export function worldStatus(p: Progress, world: number): WorldStatus {
  if (getLevelsByWorld(world).length === 0) return 'locked'
  if (isWorldCleared(p, world)) return 'done'
  if (isWorldUnlocked(p, world)) return 'current'
  return 'locked'
}

export type Badge = {
  world: number
  name: string
  cleared: number
  total: number
  earned: boolean
}

export function badges(p: Progress): Badge[] {
  return WORLDS.map((w) => {
    const total = getLevelsByWorld(w.num).length
    const cleared = worldClearedCount(p, w.num)
    return { world: w.num, name: w.name, cleared, total, earned: total > 0 && cleared === total }
  })
}

export type SecretBadge = {
  id: string
  name: string
  /** What you did to earn it, shown once it is earned. */
  how: string
  earned: boolean
}

/** Badges that stay hidden (shown as ???) until earned. */
export const SECRET_BADGES: readonly Omit<SecretBadge, 'earned'>[] = [
  { id: 'chaos-penguin', name: 'Chaos Penguin', how: 'Broke the Break It sandbox on purpose.' },
]

export function secretBadges(p: Progress): SecretBadge[] {
  return SECRET_BADGES.map((b) => ({ ...b, earned: Boolean(p.secrets[b.id]) }))
}
