import { describe, expect, it } from 'vitest'

import { terminalsOf } from '../levelCommands'
import { LEVELS } from './index'

// "Show me" reveals an objective's answer with one line on why it works.
describe('the reason shown with an answer', () => {
  const levels = LEVELS.filter((level) => level.world === 2 || level.world === 3)

  it('is written for every World 2 and World 3 challenge objective', () => {
    let checked = 0
    for (const level of levels) {
      for (const { test } of terminalsOf(level)) {
        for (const objective of test.objectives) {
          // A question answered by picking an option explains itself in its own words.
          if (objective.ask) continue
          expect(objective.why?.trim() ?? '', `${level.id}: ${objective.id}`).not.toBe('')
          checked += 1
        }
      }
    }
    expect(checked).toBeGreaterThan(0)
  })

  it('is one short sentence with no dash used as punctuation', () => {
    for (const level of LEVELS) {
      for (const objective of terminalsOf(level).flatMap((t) => t.test.objectives)) {
        const why = objective.why
        if (why === undefined) continue
        const where = `${level.id}: ${objective.id}`
        expect(why, where).toBe(why.trim())
        expect(why.endsWith('.'), where).toBe(true)
        // One sentence: no full stop followed by a new sentence.
        expect(/[.!?]\s+[A-Z]/.test(why), where).toBe(false)
        expect(why.length, where).toBeLessThanOrEqual(120)
        // A hyphen may start an option (-r, --help) or sit inside a word, never stand alone.
        expect(/\s-\s|[‒-―]/.test(why), where).toBe(false)
      }
    }
  })
})
