// Skip ahead: scoring for the skip-ahead tests (src/content/skipTests.ts).
// Passing unlocks a world (progress.skippedTo). It never marks a level as
// cleared, so it gives no XP and no badges.

import { getLevel } from '../content/levels'
import { getSkipTest, SKIP_MAX_MISSED, type SkipTest } from '../content/skipTests'
import type { Level } from '../content/types'
import { worldStatus, type Progress } from './progress'

/** One item of a test, in the order they are asked: questions, then terminal tasks. */
export type SkipItem =
  | { kind: 'question'; index: number; levelId: string }
  | { kind: 'task'; index: number; levelId: string }

export function skipItems(test: SkipTest): SkipItem[] {
  return [
    ...test.questions.map((q, index): SkipItem => ({ kind: 'question', index, levelId: q.levelId })),
    ...test.tasks.map((t, index): SkipItem => ({ kind: 'task', index, levelId: t.levelId })),
  ]
}

/** True when the map should offer a skip-ahead test for this world: it is locked and has a test. */
export function canSkipTo(progress: Progress, world: number): boolean {
  return getSkipTest(world) !== undefined && worldStatus(progress, world) === 'locked'
}

export type SkipResult = {
  passed: boolean
  right: number
  total: number
  /** The levels that teach what was missed, each once, in play order. */
  review: Level[]
}

/** Score a finished test. `outcomes[i]` is true when item i was right. */
export function skipResult(test: SkipTest, outcomes: readonly boolean[]): SkipResult {
  const items = skipItems(test)
  const missed = items.filter((_, i) => outcomes[i] !== true)
  const review: Level[] = []
  for (const item of missed) {
    const level = getLevel(item.levelId)
    if (level && !review.includes(level)) review.push(level)
  }
  review.sort((a, b) => a.world - b.world || a.level - b.level)
  return {
    passed: missed.length <= SKIP_MAX_MISSED,
    right: items.length - missed.length,
    total: items.length,
    review,
  }
}
