import { describe, expect, it } from 'vitest'

import { getLevelsByWorld, LEVELS } from '../content/levels'
import { WORLDS } from '../content/worlds'
import { defaultProgress, type Progress } from './progress'
import { currentWorld, mapPipLine, worldPanel, worldTrail } from './worldTrail'

/** Progress with the first `n` levels (in play order) cleared. */
function cleared(n: number, extra: Partial<Progress> = {}): Progress {
  const completed: Record<string, true> = {}
  for (const level of LEVELS.slice(0, n)) completed[level.id] = true
  return { ...defaultProgress(), completed, ...extra }
}

const world = (num: number) => WORLDS.find((w) => w.num === num)!
const count = (num: number) => getLevelsByWorld(num).length

describe('the worlds content', () => {
  it('gives every world its colour and icon', () => {
    expect(WORLDS.map((w) => [w.num, w.color, w.icon])).toEqual([
      [1, '#41a6f6', 'island'],
      [2, '#ef7d57', 'cave'],
      [3, '#38b764', 'tree'],
      [4, '#b13e53', 'peak'],
      [5, '#73eff7', 'snow'],
      [6, '#ffcd75', 'castle'],
    ])
  })
})

describe('the island trail', () => {
  it('for a new player: Pip on World 1, worlds with a skip test show their level count, the rest are locked', () => {
    const trail = worldTrail(defaultProgress())
    expect(trail.map((s) => s.state)).toEqual(['here', 'open', 'open', 'locked', 'locked', 'locked'])
    expect(trail.map((s) => s.stateText)).toEqual([
      'You are here',
      `${count(2)} levels`,
      `${count(3)} levels`,
      'Locked',
      'Locked',
      'Locked',
    ])
    expect(currentWorld(defaultProgress())).toBe(1)
  })

  it('part way through World 2: a flag on World 1, Pip on World 2, and the line is green up to there', () => {
    const p = cleared(count(1) + 2)
    const trail = worldTrail(p)
    expect(trail.map((s) => s.state)).toEqual(['cleared', 'here', 'open', 'locked', 'locked', 'locked'])
    expect(trail[0].stateText).toBe('Cleared')
    expect(trail.map((s) => s.reached)).toEqual([true, true, false, false, false, false])
    expect(currentWorld(p)).toBe(2)
  })

  it('with everything cleared: every released world has a flag, and the last one is the current world', () => {
    const p = cleared(LEVELS.length)
    const trail = worldTrail(p)
    expect(trail.map((s) => s.state)).toEqual(['cleared', 'cleared', 'cleared', 'locked', 'locked', 'locked'])
    expect(currentWorld(p)).toBe(3)
    expect(trail.map((s) => s.reached)).toEqual([true, true, true, false, false, false])
  })

  it('after skipping ahead: Pip is on the world skipped to, and the worlds behind stay open, not cleared', () => {
    const p = cleared(0, { skippedTo: 3 })
    expect(worldTrail(p).map((s) => s.state)).toEqual(['open', 'open', 'here', 'locked', 'locked', 'locked'])
    expect(currentWorld(p)).toBe(3)
  })

  it('never shows a world as cleared before every level of it is', () => {
    for (let n = 0; n <= LEVELS.length; n++) {
      const p = cleared(n)
      for (const stop of worldTrail(p)) {
        const all = getLevelsByWorld(stop.world.num)
        const done = all.length > 0 && all.every((l) => p.completed[l.id])
        expect(stop.state === 'cleared', `${n} cleared, world ${stop.world.num}`).toBe(done)
      }
    }
  })
})

describe('the panel of the selected world', () => {
  it('for a new player on World 1: "Start level 1", first level Next, the others locked', () => {
    const panel = worldPanel(defaultProgress(), world(1))
    expect(panel.summary).toBe(`World 1 · 0 of ${count(1)} levels cleared`)
    expect(panel.action).toEqual({ label: 'Start level 1', href: `/level/${getLevelsByWorld(1)[0].id}` })
    expect(panel.levels.map((l) => l.state)).toEqual(['next', ...Array(count(1) - 1).fill('locked')])
    expect(panel.skipHref).toBeNull()
    expect(panel.lockedNote).toBeNull()
  })

  it('part way through: "Continue level N", with the levels in their real order', () => {
    const p = cleared(count(1) + 2)
    const panel = worldPanel(p, world(2))
    const levels = getLevelsByWorld(2)
    expect(panel.summary).toBe(`World 2 · 2 of ${levels.length} levels cleared`)
    expect(panel.action).toEqual({ label: 'Continue level 3', href: `/level/${levels[2].id}` })
    expect(panel.levels.map((l) => l.level.id)).toEqual(levels.map((l) => l.id))
    expect(panel.levels.map((l) => l.number)).toEqual(levels.map((_, i) => i + 1))
    expect(panel.levels.map((l) => l.state)).toEqual(['done', 'done', 'next', 'locked', 'locked'])
    // Done and Next levels are links. A locked level is not.
    expect(panel.levels.map((l) => l.href)).toEqual([
      `/level/${levels[0].id}`,
      `/level/${levels[1].id}`,
      `/level/${levels[2].id}`,
      null,
      null,
    ])
  })

  it('a cleared world: "Replay", back to its first level', () => {
    const p = cleared(count(1) + 2)
    const panel = worldPanel(p, world(1))
    expect(panel.action).toEqual({ label: 'Replay', href: `/level/${getLevelsByWorld(1)[0].id}` })
    expect(panel.levels.every((l) => l.state === 'done')).toBe(true)
  })

  it('a locked world with a skip test: no button, Skip ahead, and every level locked', () => {
    const panel = worldPanel(defaultProgress(), world(3))
    expect(panel.action).toBeNull()
    expect(panel.skipHref).toBe('/skip/3')
    expect(panel.lockedNote).toBe('Clear Command Caves to open this world.')
    expect(panel.levels.every((l) => l.state === 'locked' && l.href === null)).toBe(true)
  })

  it('a world that is still being built: coming soon, nothing to play', () => {
    const panel = worldPanel(cleared(LEVELS.length), world(4))
    expect(panel.summary).toBe('World 4 · Coming soon')
    expect(panel.action).toBeNull()
    expect(panel.skipHref).toBeNull()
    expect(panel.levels).toEqual([])
    expect(panel.lockedNote).toBe('This world is still being built.')
  })

  it('a world opened by skipping ahead: "Start level 1"', () => {
    const panel = worldPanel(cleared(0, { skippedTo: 3 }), world(3))
    expect(panel.action?.label).toBe('Start level 1')
    expect(panel.skipHref).toBeNull()
  })
})

describe("Pip's line on the map", () => {
  it('follows the real progress', () => {
    expect(mapPipLine(defaultProgress())).toMatch(/^Hi, I’m Pip!/)
    expect(mapPipLine(cleared(count(1) + 2))).toBe('2 down, 3 to go in Command Caves. Ready when you are!')
    expect(mapPipLine(cleared(count(1)))).toMatch(/^Welcome to Command Caves\./)
    expect(mapPipLine(cleared(LEVELS.length))).toMatch(/^Every open world is cleared\./)
  })
})
