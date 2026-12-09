import { getLevelsByWorld } from '../content/levels'
import type { Level } from '../content/types'
import { WORLDS, type World } from '../content/worlds'
import {
  isCompleted,
  isLevelUnlocked,
  isWorldUnlocked,
  nextLevelInWorld,
  nextPlayableLevel,
  worldClearedCount,
  worldStatus,
  type Progress,
} from './progress'
import { canSkipTo } from './skipAhead'

// The map's island trail and the panel of the selected world, worked out from
// the player's progress before anything is drawn.

/**
 * How a world shows on the trail:
 * cleared (a flag), here (Pip stands on it), open (reachable, shows its level
 * count: unlocked, or one skip-ahead test away) or locked (grey, a padlock).
 */
export type TrailState = 'cleared' | 'here' | 'open' | 'locked'

export type TrailStop = {
  world: World
  state: TrailState
  /** The line under the world's name: "Cleared", "You are here", "7 levels" or "Locked". */
  stateText: string
  /** Is the dashed line that leads to this world green? It is, up to the current world. */
  reached: boolean
}

/**
 * The world the player is in: the world of the next level to play. With every
 * released world cleared it is the last cleared one, so there is always a
 * world to select, and null only if no world has levels at all.
 */
export function currentWorld(p: Progress): number | null {
  const next = nextPlayableLevel(p)
  if (next) {
    const world = WORLDS.find((w) => getLevelsByWorld(w.num).some((lvl) => lvl.id === next))
    if (world) return world.num
  }
  const cleared = WORLDS.filter((w) => worldStatus(p, w.num) === 'done')
  return cleared.length > 0 ? cleared[cleared.length - 1].num : null
}

const levelCount = (n: number) => `${n} ${n === 1 ? 'level' : 'levels'}`

/** Every world as a stop on the trail, in order. */
export function worldTrail(p: Progress): TrailStop[] {
  const here = currentWorld(p)
  return WORLDS.map((world) => {
    const status = worldStatus(p, world.num)
    const total = getLevelsByWorld(world.num).length
    let state: TrailState
    if (status === 'done') state = 'cleared'
    else if (world.num === here) state = 'here'
    else if (status === 'current' || canSkipTo(p, world.num)) state = 'open'
    else state = 'locked'
    const stateText =
      state === 'cleared'
        ? 'Cleared'
        : state === 'here'
          ? 'You are here'
          : state === 'open'
            ? levelCount(total)
            : 'Locked'
    return { world, state, stateText, reached: here !== null && world.num <= here }
  })
}

export type PanelLevelState = 'done' | 'next' | 'locked'

export type PanelLevel = {
  level: Level
  /** The level's number within its world, from 1. */
  number: number
  state: PanelLevelState
  /** Where the row links to. Done and Next levels are links; a locked level is not. */
  href: string | null
}

export type WorldPanelData = {
  world: World
  /** Levels cleared and levels in all, for "2 of 5 levels cleared". */
  cleared: number
  total: number
  /** "World 2 · 2 of 5 levels cleared", or "World 4 · Coming soon" for a world with no levels yet. */
  summary: string
  /** The one yellow button, or null where there is nothing to play (a locked world). */
  action: { label: string; href: string } | null
  /** The skip-ahead test of a locked world that has one, as today. */
  skipHref: string | null
  /** A line in place of the button on a locked world. */
  lockedNote: string | null
  /** The world's levels in their real order. */
  levels: PanelLevel[]
}

/** Everything the panel of the selected world shows. */
export function worldPanel(p: Progress, world: World): WorldPanelData {
  const levels = getLevelsByWorld(world.num)
  const total = levels.length
  const cleared = worldClearedCount(p, world.num)
  const unlocked = isWorldUnlocked(p, world.num)

  const rows: PanelLevel[] = levels.map((level, i) => {
    const done = isCompleted(p, level.id)
    const state: PanelLevelState = done ? 'done' : isLevelUnlocked(p, level.id) ? 'next' : 'locked'
    return { level, number: i + 1, state, href: state === 'locked' ? null : `/level/${level.id}` }
  })

  let action: WorldPanelData['action'] = null
  if (total > 0 && cleared === total) {
    action = { label: 'Replay', href: `/level/${levels[0].id}` }
  } else if (unlocked) {
    const nextId = nextLevelInWorld(p, world.num)
    const next = rows.find((row) => row.level.id === nextId)
    if (next) {
      action = {
        label: `${cleared > 0 ? 'Continue' : 'Start'} level ${next.number}`,
        href: `/level/${next.level.id}`,
      }
    }
  }

  const skipHref = !unlocked && canSkipTo(p, world.num) ? `/skip/${world.num}` : null
  let lockedNote: string | null = null
  if (total === 0) lockedNote = 'This world is still being built.'
  else if (!unlocked) {
    const before = WORLDS.find((w) => w.num === world.num - 1)
    lockedNote = before ? `Clear ${before.name} to open this world.` : 'This world is locked.'
  }

  return {
    world,
    cleared,
    total,
    summary:
      total === 0 ? `World ${world.num} · Coming soon` : `World ${world.num} · ${cleared} of ${total} levels cleared`,
    action,
    skipHref,
    lockedNote,
    levels: rows,
  }
}

/** Pip's line under the map, from the player's real progress. */
export function mapPipLine(p: Progress): string {
  const here = currentWorld(p)
  const world = WORLDS.find((w) => w.num === here)
  if (!world) return 'Hi, I’m Pip! Pick a world and let’s dig in.'
  const total = getLevelsByWorld(world.num).length
  const cleared = worldClearedCount(p, world.num)
  if (cleared === total) return 'Every open world is cleared. Replay any level you like, more worlds are on the way!'
  const anyCleared = WORLDS.some((w) => worldClearedCount(p, w.num) > 0)
  if (!anyCleared && p.skippedTo === 0) return 'Hi, I’m Pip! Pick a world and let’s dig in.'
  if (cleared === 0) return `Welcome to ${world.name}. It has ${levelCount(total)}. Ready when you are!`
  return `${cleared} down, ${total - cleared} to go in ${world.name}. Ready when you are!`
}
