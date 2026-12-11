import { describe, expect, it } from 'vitest'

import { createShellState, runCommand } from '../shell'
import { getLevel, LEVELS } from './levels'
import { getSkipTest, SKIP_MAX_MISSED, SKIP_TASK_COMMANDS, SKIP_TESTS } from './skipTests'

describe('skip-ahead tests', () => {
  it('exist for World 2 and World 3 only', () => {
    expect(SKIP_TESTS.map((t) => t.target)).toEqual([2, 3])
    expect(getSkipTest(1)).toBeUndefined()
    expect(getSkipTest(4)).toBeUndefined()
  })

  for (const test of SKIP_TESTS) {
    describe(`to World ${test.target}`, () => {
      const items = [...test.questions, ...test.tasks]

      it('is short, and one miss is allowed', () => {
        expect(items.length).toBeGreaterThanOrEqual(5)
        expect(items.length).toBeLessThanOrEqual(10)
        expect(SKIP_MAX_MISSED).toBe(1)
      })

      it('only asks about the worlds being skipped, and about every one of them', () => {
        const worlds = new Set<number>()
        for (const item of items) {
          const level = getLevel(item.levelId)
          expect(level, item.levelId).toBeDefined()
          expect(level!.world).toBeLessThan(test.target)
          worlds.add(level!.world)
        }
        for (let w = 1; w < test.target; w++) expect(worlds.has(w), `World ${w}`).toBe(true)
      })

      it('has well formed questions that are not copies of the level quizzes', () => {
        const levelPrompts = new Set(
          LEVELS.flatMap((l) => (l.test.kind === 'quiz' ? l.test.questions.map((q) => q.prompt) : [])),
        )
        const prompts = test.questions.map((q) => q.prompt)
        expect(new Set(prompts).size).toBe(prompts.length)
        for (const q of test.questions) {
          expect(q.options).toHaveLength(4)
          expect(new Set(q.options).size).toBe(4)
          expect(q.correct).toBeGreaterThanOrEqual(0)
          expect(q.correct).toBeLessThan(4)
          expect(q.explain.length).toBeGreaterThan(20)
          expect(levelPrompts.has(q.prompt), q.prompt).toBe(false)
          // The level it points back to is one of the worlds being skipped.
          expect(getLevel(q.levelId)).toBeDefined()
        }
      })

      it('does not always put the right answer in the same place', () => {
        expect(new Set(test.questions.map((q) => q.correct)).size).toBeGreaterThan(1)
      })

      it('has terminal tasks that their answer solves in one command, with the commands on offer', () => {
        for (const { task, levelId } of test.tasks) {
          const level = getLevel(levelId)!
          expect(level.test.kind).toBe('challenge')
          // The level named for review really teaches the command.
          if (level.test.kind === 'challenge') expect(level.test.commands, task.id).toContain(task.command)
          expect(test.commands, task.id).toContain(task.command)

          let state = createShellState({ seedFs: task.seedFs(), cwd: task.startDir })
          for (const line of task.preRun ?? []) state = runCommand(state, line, { commands: test.commands }).state
          const idle = runCommand(state, 'pwd', { commands: test.commands })
          expect(task.check(idle.state, idle) && task.command !== 'pwd', task.id).toBe(false)
          const result = runCommand(state, task.answer, { commands: test.commands })
          expect(result.code, `${task.answer}: ${result.stderr}`).toBe(0)
          expect(task.check(result.state, result), task.id).toBe(true)
        }
        expect(SKIP_TASK_COMMANDS).toBeGreaterThanOrEqual(2)
      })
    })
  }

  it('the World 3 test has a terminal task for every World 2 level', () => {
    const covered = new Set(getSkipTest(3)!.tasks.map((t) => t.levelId))
    for (const level of LEVELS.filter((l) => l.world === 2)) expect(covered.has(level.id), level.id).toBe(true)
  })

  it('offers no World 3 commands in the World 3 test', () => {
    const commands = getSkipTest(3)!.commands
    for (const later of ['rm', 'cp', 'mv', 'chmod', 'find']) expect(commands).not.toContain(later)
  })
})
