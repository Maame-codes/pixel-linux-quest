import { describe, expect, it } from 'vitest'

import { createShellState, runCommand, shortenPath } from '../../shell'
import { terminalsOf } from '../levelCommands'
import { LEVELS } from './index'

const challenges = LEVELS.filter((level) => level.test.kind === 'challenge')
/** Every terminal of every challenge level: a level made of tasks has one per task, then its final challenge. */
const terminals = challenges.flatMap((level) => terminalsOf(level).map((t) => ({ level, id: t.name === 'challenge' ? level.id : `${level.id}, ${t.name}`, test: t.test })))

describe('predict, then run', () => {
  it('every World 2 and World 3 challenge level has at least one predict question', () => {
    for (const level of challenges.filter((l) => l.world === 2 || l.world === 3)) {
      const count = terminalsOf(level).flatMap((t) => t.test.objectives).filter((o) => o.predict).length
      expect(count, level.id).toBeGreaterThanOrEqual(1)
    }
  })

  for (const { id, test } of terminals) {
    const predicted = test.objectives.filter((o) => o.predict)
    if (predicted.length === 0) continue

    describe(id, () => {
      it('asks well formed questions', () => {
        for (const obj of predicted) {
          const p = obj.predict!
          expect(p.options).toHaveLength(3)
          expect(new Set(p.options).size, obj.id).toBe(3)
          expect([0, 1, 2]).toContain(p.correct)
          expect(p.prompt.trim().endsWith('?'), obj.id).toBe(true)
          expect(p.explain.length, obj.id).toBeGreaterThan(20)
        }
      })

      it('never asks on a recall objective, and never gives the command away', () => {
        for (const obj of predicted) {
          const p = obj.predict!
          expect(obj.recall, obj.id).not.toBe(true)
          const shown = [p.prompt, ...p.options].join(' ')
          // Where the level itself does not name the command (World 3 on), neither does Pip's question.
          const command = obj.answer.split(' ')[0]
          const named = (text: string) => text.split(/[^A-Za-z]+/).includes(command)
          if (!named(obj.label) && !named(obj.hint)) expect(named(shown), `${obj.id}: ${command}`).toBe(false)
          // And the full answer is never spelled out, unless it is a single word the label already uses.
          if (obj.answer.includes(' ') || !named(obj.label)) expect(shown, obj.id).not.toContain(obj.answer)
        }
      })

      it('points at a line that is really on screen after the answer runs', () => {
        let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
        for (const line of test.preRun ?? []) state = runCommand(state, line, { commands: test.commands }).state
        for (const obj of test.objectives) {
          const result = runCommand(state, obj.answer, { commands: test.commands })
          state = result.state
          // A question (answer by doing) is completed by picking an option, never by a command.
          if (!obj.ask) expect(obj.check(state, result), obj.id).toBe(true)
          if (!obj.predict) continue

          const line = obj.predict.proof(state, result)
          expect(line, obj.id).not.toBe('')
          const output = result.stdout.split('\n').map((l) => l.trim())
          const prompt = `${state.user}@${state.host}:${shortenPath(state.cwd, state.home)}$`
          if (result.stdout.trim() === '') expect(line, obj.id).toBe(prompt)
          else expect(output, obj.id).toContain(line)
        }
      })
    })
  }

  it('does not always put the right answer in the same place', () => {
    const places = terminals.flatMap(({ test }) => test.objectives.flatMap((o) => (o.predict ? [o.predict.correct] : [])))
    expect(new Set(places).size).toBe(3)
  })

  it('the right option matches what the terminal shows', () => {
    // Spot checks against the real output, so a changed level cannot leave a wrong "right" answer behind.
    const run = (id: string, objective: string) => {
      const level = LEVELS.find((l) => l.id === id)!
      for (const { test } of terminalsOf(level)) {
        let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir, host: test.host })
        for (const obj of test.objectives) {
          const result = runCommand(state, obj.answer, { commands: test.commands })
          state = result.state
          if (obj.id === objective) return { line: obj.predict!.proof(state, result), result, predict: obj.predict! }
        }
      }
      throw new Error(`no objective ${objective}`)
    }
    expect(run('w2-l1-first-commands', 't2-gear').line).toBe('rope.txt  torch.txt')
    expect(run('w2-l2-moving-around', 't1-cave').line).toBe('pip@island:~/cave$')
    expect(run('w2-l3-finding-your-way', 't1-root').line).toBe('pip@island:/$')
    expect(run('w2-l4-dig-a-folder', 't4-twice').line).toBe('pip@web-01:~$')
    expect(run('w2-l5-getting-help', 't6-history').line).toMatch(/^\d+\s+history$/)
    expect(run('w3-l1-copy-and-move', 'photos').result.stdout).toBe('')
    expect(run('w3-l2-clean-up', 'cache').result.stdout).toBe('')
    expect(run('w3-l3-read-the-logs', 'count').line).toMatch(/^\d+ server\.log$/)
    expect(run('w3-l4-find-it', 'dirs').line).toBe('forest')
    expect(run('w3-l5-permissions', 'look').line).toMatch(/^d.* site$/)
    expect(run('w3-l6-forest-fire', 'plan').line).toMatch(/^server\/.*evacuation-plan\.txt$/)
  })
})
