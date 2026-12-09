import { beforeEach, describe, expect, it } from 'vitest'

import { getLevelsByWorld } from '../content/levels'
import { getSkipTest } from '../content/skipTests'
import {
  badges,
  completedCount,
  defaultProgress,
  earnedXp,
  isLevelUnlocked,
  isWorldUnlocked,
  loadProgress,
  nextPlayableLevel,
  saveProgress,
  unlockedCommands,
  worldStatus,
  type Progress,
} from './progress'
import { canSkipTo, skipItems, skipResult } from './skipAhead'

const ids = (world: number) => getLevelsByWorld(world).map((l) => l.id)
const done = (levelIds: string[], skippedTo = 0): Progress => ({
  ...defaultProgress(),
  completed: Object.fromEntries(levelIds.map((id) => [id, true as const])),
  skippedTo,
})

describe('skip result', () => {
  const test3 = getSkipTest(3)!
  const count = skipItems(test3).length
  const all = (value: boolean) => Array.from({ length: count }, () => value)

  it('asks the questions first, then the terminal tasks', () => {
    expect(skipItems(test3).map((i) => i.kind)).toEqual([
      ...test3.questions.map(() => 'question'),
      ...test3.tasks.map(() => 'task'),
    ])
  })

  it('passes with everything right, and with one miss', () => {
    expect(skipResult(test3, all(true))).toEqual({ passed: true, right: count, total: count, review: [] })
    const oneMiss = all(true)
    oneMiss[count - 1] = false
    const result = skipResult(test3, oneMiss)
    expect(result.passed).toBe(true)
    expect(result.right).toBe(count - 1)
    expect(result.review.map((l) => l.id)).toEqual(['w2-l5-getting-help'])
  })

  it('does not pass with two misses, and lists each level to review once, in play order', () => {
    const outcomes = all(true)
    outcomes[count - 1] = false // man: World 2, Level 5
    outcomes[2] = false // boot order: World 1, Level 3
    outcomes[3] = false // init: World 1, Level 3 again
    const result = skipResult(test3, outcomes)
    expect(result.passed).toBe(false)
    expect(result.right).toBe(count - 3)
    expect(result.review.map((l) => l.id)).toEqual(['w1-l3-how-it-boots', 'w2-l5-getting-help'])
  })

  it('counts an unanswered item as missed', () => {
    expect(skipResult(test3, []).passed).toBe(false)
    expect(skipResult(test3, []).right).toBe(0)
  })
})

describe('what skipping ahead unlocks', () => {
  it('is offered only for a locked World 2 or World 3', () => {
    const fresh = defaultProgress()
    expect([1, 2, 3, 4, 5, 6].filter((w) => canSkipTo(fresh, w))).toEqual([2, 3])
    expect(canSkipTo(done(ids(1)), 2)).toBe(false)
    expect(canSkipTo(done(ids(1)), 3)).toBe(true)
    expect(canSkipTo(done([], 3), 2)).toBe(false)
    expect(canSkipTo(done([], 3), 3)).toBe(false)
  })

  it('opens the target world and every world before it', () => {
    const p = done([], 3)
    expect([1, 2, 3].map((w) => isWorldUnlocked(p, w))).toEqual([true, true, true])
    expect([1, 2, 3].map((w) => worldStatus(p, w))).toEqual(['current', 'current', 'current'])
    expect(isWorldUnlocked(done([], 2), 3)).toBe(false)
    expect(isLevelUnlocked(p, ids(3)[0])).toBe(true)
    expect(isLevelUnlocked(p, ids(3)[1])).toBe(false)
    expect(isLevelUnlocked(p, ids(2)[0])).toBe(true)
  })

  it('never opens a world that has no levels yet', () => {
    expect(isWorldUnlocked(done([], 6), 4)).toBe(false)
  })

  it('gives no XP, no cleared levels and no badges', () => {
    const p = done([], 3)
    expect(earnedXp(p)).toBe(0)
    expect(completedCount(p)).toBe(0)
    expect(badges(p).filter((b) => b.earned)).toEqual([])
  })

  it('unlocks the commands of the first level of each open world', () => {
    const commands = unlockedCommands(done([], 3))
    expect(commands).toContain('cp')
    expect(commands).toContain('pwd')
    expect(commands).not.toContain('chmod')
  })

  it('sends Continue to the world skipped to, then on to earlier levels when it is cleared', () => {
    expect(nextPlayableLevel(done([], 3))).toBe(ids(3)[0])
    expect(nextPlayableLevel(done([ids(3)[0]], 3))).toBe(ids(3)[1])
    expect(nextPlayableLevel(done([], 2))).toBe(ids(2)[0])
    // World 3 cleared after a skip, and World 4 has no levels yet: back to what was skipped.
    expect(nextPlayableLevel(done(ids(3), 3))).toBe(ids(1)[0])
    expect(nextPlayableLevel(defaultProgress())).toBe(ids(1)[0])
  })
})

describe('saving a skip', () => {
  beforeEach(() => localStorage.clear())

  it('is kept in saved progress', () => {
    saveProgress(done([], 3))
    expect(loadProgress().skippedTo).toBe(3)
  })

  it('is 0 in older saves and for values that make no sense', () => {
    localStorage.setItem('plq.progress', JSON.stringify({ version: 1, completed: {}, introSeen: true }))
    expect(loadProgress().skippedTo).toBe(0)
    for (const bad of [1, -2, 2.5, '3', null, {}]) {
      localStorage.setItem('plq.progress', JSON.stringify({ version: 1, completed: {}, skippedTo: bad }))
      expect(loadProgress().skippedTo, String(bad)).toBe(0)
    }
    localStorage.setItem('plq.progress', JSON.stringify({ version: 1, completed: {}, skippedTo: 99 }))
    expect(isWorldUnlocked(loadProgress(), 4)).toBe(false)
  })
})
