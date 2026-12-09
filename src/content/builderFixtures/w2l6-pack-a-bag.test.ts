import { describe, expect, it } from 'vitest'

import { createShellState, runCommand } from '../../shell'
import type { ChallengeTest } from '../types'
import { packABag } from './w2l6-pack-a-bag'

if (packABag.test.kind !== 'challenge') throw new Error('expected a challenge test')
const test: ChallengeTest = packABag.test

// The answer of every objective, in order.
const ANSWERS = ['cat list.txt', 'mkdir bag', 'cd bag', 'touch torch.txt', 'pwd']

/** Play the lines. Returns which objectives are done (they stay done, as in the level) and the exit codes. */
function play(lines: string[]): { done: boolean[]; codes: number[] } {
  let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir })
  const done = test.objectives.map(() => false)
  const codes: number[] = []
  for (const line of lines) {
    const r = runCommand(state, line, { commands: test.commands })
    state = r.state
    codes.push(r.code)
    test.objectives.forEach((o, i) => {
      if (!done[i] && o.check(state, r)) done[i] = true
    })
  }
  return { done, codes }
}

describe('Pack a Bag level', () => {
  it('has 2 to 4 lesson pages and 2 to 4 recap points', () => {
    expect(packABag.lessonPages.length).toBeGreaterThanOrEqual(2)
    expect(packABag.lessonPages.length).toBeLessThanOrEqual(4)
    expect(packABag.recap.length).toBeGreaterThanOrEqual(2)
    expect(packABag.recap.length).toBeLessThanOrEqual(4)
  })

  it('shows the answer of every objective', () => {
    expect(test.objectives.map((o) => o.answer)).toEqual(ANSWERS)
  })

  it('completes when every answer is played, and every answer works', () => {
    const { done, codes } = play(ANSWERS)
    expect(codes.every((code) => code === 0)).toBe(true)
    expect(done).toEqual([true, true, true, true, true])
  })

  it('is not complete after the first answer alone', () => {
    expect(play(ANSWERS.slice(0, 1)).done.every(Boolean)).toBe(false)
  })
})
