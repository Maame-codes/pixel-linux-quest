import { describe, expect, it } from 'vitest'
import { LEVELS, LEVEL_ORDER } from './levels'
import {
  DEFAULT_TRACK,
  LINUX_TRACK,
  TRACKS,
  getTrack,
  levelsOfTrack,
  trackOfLevel,
  trackOfWorld,
  worldsOfTrack,
  type Track,
} from './tracks'
import type { Level } from './types'
import { WORLDS, type World } from './worlds'

describe('the tracks', () => {
  it('has Linux as the first and only track, and as the default', () => {
    expect(TRACKS.map((t) => t.id)).toEqual(['linux'])
    expect(TRACKS[0]).toBe(LINUX_TRACK)
    expect(DEFAULT_TRACK).toBe('linux')
    expect(getTrack(DEFAULT_TRACK)).toBe(LINUX_TRACK)
  })

  it('gives every track an id, a name, a short description and at least one world', () => {
    for (const track of TRACKS) {
      expect(track.id).toMatch(/^[a-z][a-z0-9-]*$/)
      expect(track.name.trim()).not.toBe('')
      expect(track.description.trim()).not.toBe('')
      expect(track.description.length).toBeLessThanOrEqual(120)
      expect(track.worlds.length).toBeGreaterThan(0)
    }
  })

  it('has unique track ids', () => {
    const ids = TRACKS.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('puts every world in exactly one track', () => {
    for (const world of WORLDS) {
      const holders = TRACKS.filter((t) => t.worlds.some((w) => w.num === world.num))
      expect(holders.map((t) => t.id), `World ${world.num}`).toHaveLength(1)
    }
  })

  it('has world numbers that are unique across tracks', () => {
    const nums = TRACKS.flatMap((t) => t.worlds.map((w) => w.num))
    expect(new Set(nums).size).toBe(nums.length)
  })

  it('has level ids that are unique across tracks', () => {
    const ids = TRACKS.flatMap((t) => levelsOfTrack(t.id).map((lvl) => lvl.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('puts every level in a track, through its world', () => {
    for (const level of LEVELS) {
      expect(trackOfLevel(level)?.id, level.id).toBeDefined()
    }
    const inTracks = TRACKS.flatMap((t) => levelsOfTrack(t.id))
    expect(inTracks).toHaveLength(LEVELS.length)
  })
})

describe('the Linux track', () => {
  it('holds every world, in play order', () => {
    expect(worldsOfTrack('linux')).toEqual(WORLDS)
    const nums = worldsOfTrack('linux').map((w) => w.num)
    expect(nums).toEqual([...nums].sort((a, b) => a - b))
  })

  it('holds every level, in play order', () => {
    expect(levelsOfTrack('linux').map((lvl) => lvl.id)).toEqual(LEVEL_ORDER)
    expect(levelsOfTrack('linux')).toEqual(LEVELS)
  })

  it('is the track of every world and every level', () => {
    for (const world of WORLDS) expect(trackOfWorld(world.num)).toBe(LINUX_TRACK)
    for (const level of LEVELS) expect(trackOfLevel(level)).toBe(LINUX_TRACK)
  })
})

describe('the helpers', () => {
  it('answer with nothing for a track or a world that does not exist', () => {
    expect(getTrack('no-such-track')).toBeUndefined()
    expect(worldsOfTrack('no-such-track')).toEqual([])
    expect(levelsOfTrack('no-such-track')).toEqual([])
    expect(trackOfWorld(9999)).toBeUndefined()
  })
})

// A second track that exists only in this test: it proves the helpers do not
// assume there is one track, and that adding a track leaves Linux alone.
describe('with a second track', () => {
  const world = (num: number, name: string): World => ({
    num,
    name,
    topic: `About ${name}.`,
    levelCount: 2,
    color: '#41a6f6',
    icon: WORLDS[0].icon,
  })
  const level = (id: string, worldNum: number, n: number): Level => ({
    id,
    world: worldNum,
    level: n,
    title: id,
    blurb: '',
    xp: 10,
    lessonPages: ['A page.'],
    recap: ['A point.', 'Another point.'],
    test: { kind: 'quiz', questions: [] },
  })

  const pond: Track = {
    id: 'pond',
    name: 'Pond',
    description: 'A made-up second course, for this test only.',
    worlds: [world(101, 'Reed Bank'), world(102, 'Lily Pads')],
  }
  const tracks = [...TRACKS, pond]
  // Given out of play order on purpose.
  const pondLevels = [level('p2-l1', 102, 1), level('p1-l2', 101, 2), level('p1-l1', 101, 1)]
  const levels = [...pondLevels, ...LEVELS]

  it('finds each track by its id', () => {
    expect(getTrack('pond', tracks)).toBe(pond)
    expect(getTrack('linux', tracks)).toBe(LINUX_TRACK)
  })

  it('keeps each track to its own worlds', () => {
    expect(worldsOfTrack('pond', tracks).map((w) => w.num)).toEqual([101, 102])
    expect(worldsOfTrack('linux', tracks)).toEqual(WORLDS)
    expect(trackOfWorld(101, tracks)).toBe(pond)
    expect(trackOfWorld(102, tracks)).toBe(pond)
    for (const w of WORLDS) expect(trackOfWorld(w.num, tracks)).toBe(LINUX_TRACK)
  })

  it('keeps each track to its own levels, in play order', () => {
    expect(levelsOfTrack('pond', tracks, levels).map((lvl) => lvl.id)).toEqual(['p1-l1', 'p1-l2', 'p2-l1'])
    expect(levelsOfTrack('linux', tracks, levels).map((lvl) => lvl.id)).toEqual(LEVEL_ORDER)
    expect(trackOfLevel(pondLevels[0], tracks)).toBe(pond)
    for (const lvl of LEVELS) expect(trackOfLevel(lvl, tracks)).toBe(LINUX_TRACK)
  })

  it('still has every world in exactly one track and unique ids', () => {
    const nums = tracks.flatMap((t) => t.worlds.map((w) => w.num))
    expect(new Set(nums).size).toBe(nums.length)
    const ids = tracks.flatMap((t) => levelsOfTrack(t.id, tracks, levels).map((lvl) => lvl.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(levels.length)
  })

  it('does not change the real content', () => {
    expect(TRACKS).toEqual([LINUX_TRACK])
    expect(LINUX_TRACK.worlds).toBe(WORLDS)
  })
})
