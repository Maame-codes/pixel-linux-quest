import { describe, expect, it } from 'vitest'

import { isCheckedDate } from '../../game/lessonCheck'
import { LEVELS } from './index'

describe('lastChecked dates', () => {
  it('are real days, written YYYY-MM-DD, that are not in the future', () => {
    for (const level of LEVELS) {
      if (level.lastChecked === undefined) continue
      expect(level.lastChecked, level.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(isCheckedDate(level.lastChecked), `${level.id}: ${level.lastChecked}`).toBe(true)
    }
  })

  it('are never set on a quiz level, which has no commands to check', () => {
    for (const level of LEVELS) {
      if (level.test.kind === 'quiz') expect(level.lastChecked, level.id).toBeUndefined()
    }
  })
})
