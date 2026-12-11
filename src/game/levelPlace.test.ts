import { beforeEach, describe, expect, it } from 'vitest'

import {
  clearAllLevelPlaces,
  clearLevelPlace,
  clearQuizPlace,
  loadPhase,
  loadQuizPlace,
  savePhase,
  saveQuizPlace,
} from './levelPlace'

beforeEach(() => clearAllLevelPlaces())

describe('the place inside a level, kept for the visit', () => {
  it('remembers the step of each level on its own', () => {
    expect(loadPhase('a')).toBeNull()
    savePhase('a', 'test')
    savePhase('b', 'lesson')
    expect(loadPhase('a')).toBe('test')
    expect(loadPhase('b')).toBe('lesson')
  })

  it('remembers the question and the answers of a quiz, as a copy', () => {
    const answers = [1, null, null, null, null]
    saveQuizPlace('a', { answers, index: 1 })
    answers[1] = 2
    expect(loadQuizPlace('a', 5)).toEqual({ answers: [1, null, null, null, null], index: 1 })
  })

  it('gives nothing when the place does not fit the quiz', () => {
    saveQuizPlace('a', { answers: [1, null], index: 1 })
    expect(loadQuizPlace('a', 5)).toBeNull()
    saveQuizPlace('b', { answers: [1, null], index: 4 })
    expect(loadQuizPlace('b', 2)).toBeNull()
    expect(loadQuizPlace('none', 5)).toBeNull()
  })

  it('forgets a quiz place, a level, or everything', () => {
    savePhase('a', 'test')
    saveQuizPlace('a', { answers: [0], index: 0 })
    savePhase('b', 'test')
    clearQuizPlace('a')
    expect(loadQuizPlace('a', 1)).toBeNull()
    expect(loadPhase('a')).toBe('test')
    clearLevelPlace('a')
    expect(loadPhase('a')).toBeNull()
    clearAllLevelPlaces()
    expect(loadPhase('b')).toBeNull()
  })
})
