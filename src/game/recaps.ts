// Recaps: each level's "You learned" points, for the recap page. A recap is
// only shown once its level is cleared.

import { getLevelsByWorld } from '../content/levels'
import type { Level } from '../content/types'
import { WORLDS, type World } from '../content/worlds'
import type { Progress } from './progress'

export type RecapEntry = {
  level: Level
  /** The level's points, or null until the level is cleared. */
  recap: string[] | null
}

export type WorldRecaps = {
  world: World
  entries: RecapEntry[]
  cleared: number
}

/** Every world that has levels, with the recap of each cleared level. */
export function recapsByWorld(progress: Progress): WorldRecaps[] {
  return WORLDS.flatMap((world) => {
    const levels = getLevelsByWorld(world.num)
    if (levels.length === 0) return []
    const entries = levels.map((level) => ({ level, recap: progress.completed[level.id] ? level.recap : null }))
    return [{ world, entries, cleared: entries.filter((e) => e.recap !== null).length }]
  })
}
