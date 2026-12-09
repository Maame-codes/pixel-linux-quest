// Tracks: the top layer of the content. A track is one course (Linux is the
// first and, for now, the only one). Content is addressed as track, then
// world, then level.
//
// WORLDS and LEVELS are the Linux track's content and keep working as before.
// World numbers and level ids are unique across every track, so a level's
// `world` number is enough to say which track it belongs to, and nothing
// saved in a browser has to change when a second track arrives.

import { LEVELS } from './levels'
import type { Level } from './types'
import { WORLDS, type World } from './worlds'

export type Track = {
  /** Stable id, e.g. "linux". Never changes once released. */
  id: string
  name: string
  /** One short sentence on what the track teaches. */
  description: string
  /** The track's worlds, in play order. */
  worlds: World[]
}

export const LINUX_TRACK: Track = {
  id: 'linux',
  name: 'Linux',
  description: 'The Linux command line from zero: files, folders, commands and permissions.',
  worlds: WORLDS,
}

/** Every track, in the order they are shown. */
export const TRACKS: Track[] = [LINUX_TRACK]

/** The track a player is on when nothing says otherwise. */
export const DEFAULT_TRACK: string = LINUX_TRACK.id

// Each helper takes the list of tracks (and levels) to look in as its last
// arguments. They default to the real content, and tests pass their own.

export function getTrack(id: string, tracks: Track[] = TRACKS): Track | undefined {
  return tracks.find((t) => t.id === id)
}

/** The track that holds this world number. */
export function trackOfWorld(worldNum: number, tracks: Track[] = TRACKS): Track | undefined {
  return tracks.find((t) => t.worlds.some((w) => w.num === worldNum))
}

/** The track a level belongs to, through its world. */
export function trackOfLevel(level: Level, tracks: Track[] = TRACKS): Track | undefined {
  return trackOfWorld(level.world, tracks)
}

/** A track's worlds in play order. An unknown track has none. */
export function worldsOfTrack(id: string, tracks: Track[] = TRACKS): World[] {
  return getTrack(id, tracks)?.worlds ?? []
}

/** A track's levels in play order: world by world, then by level. An unknown track has none. */
export function levelsOfTrack(id: string, tracks: Track[] = TRACKS, levels: Level[] = LEVELS): Level[] {
  return worldsOfTrack(id, tracks).flatMap((w) =>
    levels.filter((lvl) => lvl.world === w.num).sort((a, b) => a.level - b.level),
  )
}
