import { describe, expect, it } from 'vitest'

import { getLevelsByWorld, LEVEL_ORDER, LEVELS } from '../content/levels'
import { WORLDS } from '../content/worlds'
import { journeyLine, journeyStops, landingNumbers, numberWord, openWorlds, startAction } from './landing'
import { defaultProgress, type Progress } from './progress'

const cleared = (ids: string[]): Progress => ({
  ...defaultProgress(),
  introSeen: true,
  completed: Object.fromEntries(ids.map((id) => [id, true as const])),
})

describe('the first page, worked out from the content', () => {
  it('counts the levels and worlds that exist, and nothing to install', () => {
    expect(landingNumbers()).toEqual([
      { value: LEVELS.length, label: 'levels live' },
      { value: WORLDS.length, label: 'worlds on the map' },
      { value: 0, label: 'things to install' },
    ])
  })

  it('says how many worlds there are and how many are open, in words', () => {
    const open = WORLDS.filter((w) => getLevelsByWorld(w.num).length > 0).length
    expect(openWorlds()).toHaveLength(open)
    expect(journeyLine().toLowerCase()).toBe(
      `${numberWord(WORLDS.length)} worlds, one trail. ${numberWord(open)} ${open === 1 ? 'is' : 'are'} open now.`,
    )
    expect(numberWord(3)).toBe('three')
    expect(numberWord(40)).toBe('40')
  })

  it('gives every world its level count, or "being built"', () => {
    const stops = journeyStops(defaultProgress())
    expect(stops.map((s) => s.world.num)).toEqual(WORLDS.map((w) => w.num))
    for (const stop of stops) {
      const count = getLevelsByWorld(stop.world.num).length
      expect(stop.open).toBe(count > 0)
      expect(stop.meta).toBe(`World ${stop.world.num} · ${count > 0 ? `${count} levels` : 'being built'}`)
    }
  })

  it('puts Pip on World 1 for a first visit and on the current world later', () => {
    expect(journeyStops(defaultProgress()).filter((s) => s.here).map((s) => s.world.num)).toEqual([1])
    const worldOne = getLevelsByWorld(1).map((l) => l.id)
    expect(journeyStops(cleared(worldOne)).filter((s) => s.here).map((s) => s.world.num)).toEqual([2])
  })

  it('draws the line green only between two open worlds', () => {
    for (const [i, stop] of journeyStops(defaultProgress()).entries()) {
      const next = WORLDS[i + 1]
      expect(stop.lineOpen).toBe(stop.open && next !== undefined && getLevelsByWorld(next.num).length > 0)
    }
  })
})

describe('the main button', () => {
  it('is Press start for a new visitor: the story first, then the map', () => {
    expect(startAction(defaultProgress())).toEqual({ returning: false, label: 'Press start', detail: null, to: '/intro' })
    expect(startAction({ ...defaultProgress(), introSeen: true }).to).toBe('/map')
  })

  it('is Continue with the current level for a returning learner', () => {
    const done = LEVEL_ORDER.slice(0, 4)
    const next = LEVELS.find((l) => l.id === LEVEL_ORDER[4])!
    const number = getLevelsByWorld(next.world).findIndex((l) => l.id === next.id) + 1
    const action = startAction(cleared(done))
    expect(action.returning).toBe(true)
    expect(action.label).toBe(`Continue level ${number}`)
    expect(action.detail).toContain(next.title)
    expect(action.detail).toContain(WORLDS.find((w) => w.num === next.world)!.name)
    expect(action.to).toBe(`/level/${next.id}`)
  })

  it('goes to the map once every open level is cleared', () => {
    const action = startAction(cleared(LEVEL_ORDER))
    expect(action.returning).toBe(true)
    expect(action.to).toBe('/map')
    expect(action.label).toBe('Continue to the map')
  })

  it('counts a learner who skipped ahead as returning', () => {
    expect(startAction({ ...defaultProgress(), introSeen: true, skippedTo: 2 }).returning).toBe(true)
  })
})
