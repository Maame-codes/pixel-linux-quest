import { describe, expect, it } from 'vitest'

import type { LessonTask } from '../content/types'
import { nextName, pagesOf, resumeStep, stepLabel, stepsOf, trailPlace } from './taskSteps'

const task = (title: string, pages: string[]): LessonTask => ({
  title,
  pages,
  practice: { kind: 'challenge', seedFs: { kind: 'dir', children: {} }, startDir: '/', commands: [], objectives: [] },
})
const tasks = [task('One', ['a', 'b']), task('Two', ['c']), task('Three', ['d', 'e'])]
const level = { tasks, breakAfterTask: 2 }

describe('the steps of a level made of tasks', () => {
  it('reads then practises each task, with the break after the task named, and ends on the final challenge', () => {
    expect(stepsOf(level, true)).toEqual([
      { kind: 'read', task: 0 },
      { kind: 'practice', task: 0 },
      { kind: 'read', task: 1 },
      { kind: 'practice', task: 1 },
      { kind: 'break' },
      { kind: 'read', task: 2 },
      { kind: 'practice', task: 2 },
      { kind: 'final' },
    ])
  })

  it('has no break when the level has no comic', () => {
    expect(stepsOf(level, false).some((s) => s.kind === 'break')).toBe(false)
    expect(stepsOf({ tasks }, true).some((s) => s.kind === 'break')).toBe(false)
  })

  it('can put the break after the last task, before the final challenge', () => {
    const steps = stepsOf({ tasks, breakAfterTask: 3 }, true)
    expect(steps.slice(-2)).toEqual([{ kind: 'break' }, { kind: 'final' }])
  })

  it('gives every page of every task, in order', () => {
    expect(pagesOf(tasks)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('carries on at the pages of the first task not finished yet', () => {
    const steps = stepsOf(level, true)
    expect(resumeStep(steps, 0)).toBe(0)
    expect(steps[resumeStep(steps, 1)]).toEqual({ kind: 'read', task: 1 })
    expect(steps[resumeStep(steps, 2)]).toEqual({ kind: 'read', task: 2 })
    // Every task finished: the final challenge.
    expect(steps[resumeStep(steps, 3)]).toEqual({ kind: 'final' })
  })

  it('places a step on the trail: its task, the break, or the last square', () => {
    expect(trailPlace({ kind: 'read', task: 1 }, 3)).toBe(1)
    expect(trailPlace({ kind: 'practice', task: 2 }, 3)).toBe(2)
    expect(trailPlace({ kind: 'break' }, 3)).toBe('break')
    expect(trailPlace({ kind: 'final' }, 3)).toBe(3)
  })

  it('labels a step in words', () => {
    expect(stepLabel({ kind: 'read', task: 1 }, tasks)).toBe('Task 2 of 4: Two')
    expect(stepLabel({ kind: 'final' }, tasks)).toBe('Task 4 of 4: Final challenge, no hints')
    expect(stepLabel({ kind: 'break' }, tasks)).toBe('Knowledge break')
  })

  it('names what comes next', () => {
    const steps = stepsOf(level, true)
    expect(nextName(steps, 1, tasks)).toBe('task 2, Two')
    expect(nextName(steps, 3, tasks)).toBe('a knowledge break')
    expect(nextName(steps, 4, tasks)).toBe('task 3, Three')
    expect(nextName(steps, 6, tasks)).toBe('the final challenge')
  })
})
