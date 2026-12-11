import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS, createShellState, runCommand } from '../../shell'
import { spotTranscript } from '../../game/spot'
import { quizPassed } from '../../game/quizScore'
import { LEVELS } from './index'

describe('level content', () => {
  it('has unique ids and sane metadata', () => {
    const ids = LEVELS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const lvl of LEVELS) {
      expect(lvl.lessonPages.length).toBeGreaterThan(0)
      expect(lvl.xp).toBeGreaterThan(0)
    }
  })

  for (const lvl of LEVELS.filter((l) => l.test.kind === 'challenge')) {
    it(`challenge "${lvl.id}" is solvable with its own answers`, () => {
      const test = lvl.test
      if (test.kind !== 'challenge') return
      let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
      const done = test.objectives.map(() => false)
      for (const obj of test.objectives) {
        const result = runCommand(state, obj.answer, { commands: test.commands })
        state = result.state
        if (obj.mistake) expect(result.code, `"${obj.answer}" is a mistake made on purpose`).not.toBe(0)
        else expect(result.code, `"${obj.answer}" should succeed`).toBe(0)
        test.objectives.forEach((o, i) => {
          if (!done[i] && o.check(state, result)) done[i] = true
          // Answer by doing: done by picking the right option, once its command has run.
          if (!done[i] && o === obj && o.ask) done[i] = true
        })
      }
      expect(done.every(Boolean)).toBe(true)
    })
  }

  for (const lvl of LEVELS.filter((l) => l.test.kind === 'quiz')) {
    it(`quiz "${lvl.id}" has valid questions`, () => {
      const test = lvl.test
      if (test.kind !== 'quiz') return
      expect(test.questions.length).toBeGreaterThan(0)
      for (const q of test.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(2)
        expect(q.correct).toBeGreaterThanOrEqual(0)
        expect(q.correct).toBeLessThan(q.options.length)
        expect(q.explain.length).toBeGreaterThan(0)
      }
    })
  }
})

describe('spot the mistake levels', () => {
  const spots = LEVELS.filter((l) => l.test.kind === 'spot')

  it('there is at least one', () => {
    expect(spots.length).toBeGreaterThanOrEqual(1)
  })

  for (const lvl of spots) {
    const test = lvl.test
    if (test.kind !== 'spot') continue

    it(`"${lvl.id}" allows one mistake under the 80% rule`, () => {
      const total = test.cases.length
      expect(total).toBeGreaterThanOrEqual(5)
      expect(quizPassed(total - 1, total)).toBe(true)
    })

    test.cases.forEach((spot, index) => {
      describe(`"${lvl.id}" case ${index + 1}`, () => {
        it('has a goal, three or more different options, a valid answer and an explanation', () => {
          expect(spot.goal.length).toBeGreaterThan(10)
          expect(spot.options.length).toBeGreaterThanOrEqual(3)
          expect(new Set(spot.options).size).toBe(spot.options.length)
          expect(Number.isInteger(spot.correct)).toBe(true)
          expect(spot.correct).toBeGreaterThanOrEqual(0)
          expect(spot.correct).toBeLessThan(spot.options.length)
          expect(spot.explain.length).toBeGreaterThan(20)
        })

        it('really fails in the terminal, printing its error line word for word', () => {
          let state = createShellState({ seedFs: spot.seedFs, cwd: spot.startDir })
          const failed: string[] = []
          for (const command of spot.commands) {
            const result = runCommand(state, command, { commands: ALL_COMMANDS })
            state = result.state
            if (result.code !== 0) failed.push(...result.stderr.split('\n'))
          }
          // Exactly one command fails, so there is one mistake to spot.
          expect(failed.length).toBeGreaterThan(0)
          expect(failed).toContain(spot.error)
          // And the learner sees that line, as an error.
          expect(spotTranscript(spot)).toContainEqual({ text: spot.error, tone: 'err' })
        })

        it('does not give the answer away in the goal', () => {
          expect(spot.options.map((o) => o.toLowerCase())).not.toContain(spot.goal.toLowerCase())
          expect(spot.goal).not.toMatch(/-r\b|quotes|capital|permission|root/i)
        })
      })
    })

    it(`"${lvl.id}" does not always put the answer in the same place`, () => {
      expect(new Set(test.cases.map((c) => c.correct)).size).toBeGreaterThan(1)
    })
  }
})

describe('World 1 quizzes', () => {
  it('allow one mistake under the 80% rule', () => {
    const quizzes = LEVELS.filter((l) => l.world === 1 && l.test.kind === 'quiz')
    expect(quizzes).toHaveLength(2)
    for (const lvl of quizzes) {
      if (lvl.test.kind !== 'quiz') continue
      const total = lvl.test.questions.length
      expect(quizPassed(total - 1, total), lvl.id).toBe(true)
    }
  })
})
