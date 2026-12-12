import { describe, expect, it } from 'vitest'

import { createShellState, runCommand } from '../../shell'
import type { ChallengeTest } from '../types'
import { digAFolder } from './w2l4-dig-a-folder'

// The final challenge of Dig a Folder says what to make, not how. These play
// it in the different ways a learner may get there.

if (digAFolder.test.kind !== 'challenge') throw new Error('expected a challenge test')
const test: ChallengeTest = digAFolder.test

/** Which typed steps are done after these lines, the way the player latches them. */
function done(lines: string[]): Record<string, boolean> {
  let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
  const flags: Record<string, boolean> = {}
  for (const line of lines) {
    const result = runCommand(state, line, { commands: test.commands })
    state = result.state
    for (const o of test.objectives) if (!o.ask && o.check(state, result)) flags[o.id] = true
  }
  return flags
}

describe('Dig a Folder, the final challenge', () => {
  it('is cleared by its own answers', () => {
    const flags = done(test.objectives.map((o) => o.answer))
    for (const o of test.objectives.filter((x) => !x.ask)) expect(flags[o.id], o.id).toBe(true)
  })

  it('accepts the folders made one at a time, or by walking into them', () => {
    expect(done(['mkdir blog', 'mkdir blog/posts', 'mkdir blog/images'])['final-dirs']).toBe(true)
    expect(done(['mkdir blog', 'cd blog', 'mkdir posts images'])['final-dirs']).toBe(true)
    expect(done(['mkdir -p blog/posts'])['final-dirs']).toBeUndefined()
  })

  it('wants the file where the note says, however it is reached', () => {
    expect(done(['mkdir -p blog/posts', 'cd blog/posts', 'touch first.txt'])['final-touch']).toBe(true)
    expect(done(['mkdir blog', 'touch blog/first.txt'])['final-touch']).toBeUndefined()
  })

  it('takes any way of keeping the space in one name, and not two folders', () => {
    expect(done(['mkdir "old drafts"'])['final-space']).toBe(true)
    expect(done(["mkdir 'old drafts'"])['final-space']).toBe(true)
    expect(done(['mkdir old\\ drafts'])['final-space']).toBe(true)
    expect(done(['mkdir old drafts'])['final-space']).toBeUndefined()
  })

  it('the last look only counts once everything is made', () => {
    expect(done(['ls'])['final-look']).toBeUndefined()
    expect(done(['mkdir -p blog/posts blog/images', 'mkdir "old drafts"', 'ls'])['final-look']).toBe(true)
  })
})
