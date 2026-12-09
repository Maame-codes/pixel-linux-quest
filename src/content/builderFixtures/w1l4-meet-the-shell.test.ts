import { describe, expect, it } from 'vitest'

import { quizPassed } from '../../game/quizScore'
import type { QuizTest } from '../types'
import { meetTheShell } from './w1l4-meet-the-shell'

if (meetTheShell.test.kind !== 'quiz') throw new Error('expected a quiz')
const quiz: QuizTest = meetTheShell.test

describe('Meet the Shell level', () => {
  it('has 2 to 4 lesson pages and 2 to 4 recap points', () => {
    expect(meetTheShell.lessonPages.length).toBeGreaterThanOrEqual(2)
    expect(meetTheShell.lessonPages.length).toBeLessThanOrEqual(4)
    expect(meetTheShell.recap.length).toBeGreaterThanOrEqual(2)
    expect(meetTheShell.recap.length).toBeLessThanOrEqual(4)
  })

  it('has 5 or 10 questions, so one mistake still clears it at 80%', () => {
    const total = quiz.questions.length
    expect([5, 10]).toContain(total)
    expect(quizPassed(total - 1, total)).toBe(true)
  })

  it('gives every question different options, one correct answer and an explanation', () => {
    for (const q of quiz.questions) {
      expect(q.prompt.length).toBeGreaterThan(0)
      expect(q.options.length).toBeGreaterThanOrEqual(2)
      expect(new Set(q.options).size).toBe(q.options.length)
      expect(Number.isInteger(q.correct)).toBe(true)
      expect(q.correct).toBeGreaterThanOrEqual(0)
      expect(q.correct).toBeLessThan(q.options.length)
      expect(q.explain.length).toBeGreaterThan(0)
    }
  })
})
