import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS } from '../../shell'
import { LEVELS } from './index'

describe('level recaps', () => {
  it('every level has a recap of 2 to 4 points', () => {
    for (const level of LEVELS) {
      expect(Array.isArray(level.recap), level.id).toBe(true)
      expect(level.recap.length, level.id).toBeGreaterThanOrEqual(2)
      expect(level.recap.length, level.id).toBeLessThanOrEqual(4)
    }
  })

  it('keeps every point short and tidy', () => {
    for (const level of LEVELS) {
      expect(new Set(level.recap).size, level.id).toBe(level.recap.length)
      for (const point of level.recap) {
        expect(point.length, `${level.id}: ${point}`).toBeGreaterThan(15)
        expect(point.length, `${level.id}: ${point}`).toBeLessThanOrEqual(170)
        expect(point.trim(), level.id).toBe(point)
        expect(point.endsWith('.'), `${level.id}: ${point}`).toBe(true)
        expect(point.startsWith('- '), `${level.id}: ${point}`).toBe(false)
        expect(point, level.id).not.toContain('\n')
        // Backticks and bold markers come in pairs.
        expect((point.match(/`/g) ?? []).length % 2, `${level.id}: ${point}`).toBe(0)
        expect((point.replace(/`[^`]*`/g, '').match(/\*\*/g) ?? []).length % 2, `${level.id}: ${point}`).toBe(0)
      }
    }
  })

  it('is written for the recap, not copied from the lesson pages', () => {
    for (const level of LEVELS) {
      for (const point of level.recap) {
        for (const page of level.lessonPages) expect(page.includes(point), `${level.id}: ${point}`).toBe(false)
      }
    }
  })

  it('a challenge level recaps commands that level really teaches', () => {
    for (const level of LEVELS) {
      if (level.test.kind !== 'challenge') continue
      const inCode = level.recap.flatMap((point) => [...point.matchAll(/`([^`]+)`/g)].map((m) => m[1].split(' ')[0]))
      const commands = inCode.filter((word) => ALL_COMMANDS.includes(word))
      expect(commands.length, level.id).toBeGreaterThanOrEqual(1)
      // less is explained in Read the Logs but is not part of Pip's terminal.
      const taught = new Set([...level.test.commands, 'help'])
      for (const command of commands) expect(taught.has(command), `${level.id}: ${command}`).toBe(true)
    }
  })
})
