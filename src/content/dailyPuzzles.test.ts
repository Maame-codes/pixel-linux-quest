import { describe, expect, it } from 'vitest'

import { createShellState, runCommand, tokenize, type CommandResult, type ShellState } from '../shell'
import { COMMAND_WORLDS } from '../shell/explain'
import { DAILY_COMMANDS, DAILY_PUZZLES } from './dailyPuzzles'
import { LEVELS } from './levels'
import { PRACTICE_TASKS, type PracticeTask } from './practice'

const OPTIONS = { commands: DAILY_COMMANDS }

/** The puzzle as the player finds it: its files, its folder, and what Pip typed first. */
function begin(puzzle: PracticeTask): ShellState {
  let state = createShellState({ seedFs: puzzle.seedFs(), cwd: puzzle.startDir })
  for (const line of puzzle.preRun ?? []) {
    const pre = runCommand(state, line, OPTIONS)
    expect(pre.code, `${line}: ${pre.stderr}`).toBe(0)
    state = pre.state
  }
  return state
}

const play = (puzzle: PracticeTask, line: string): CommandResult => runCommand(begin(puzzle), line, OPTIONS)

describe('the daily puzzle pool', () => {
  it('has at least 30 puzzles, each with its own id, task and answer', () => {
    expect(DAILY_PUZZLES.length).toBeGreaterThanOrEqual(30)
    expect(new Set(DAILY_PUZZLES.map((p) => p.id)).size).toBe(DAILY_PUZZLES.length)
    expect(new Set(DAILY_PUZZLES.map((p) => p.label)).size).toBe(DAILY_PUZZLES.length)
    expect(new Set(DAILY_PUZZLES.map((p) => `${p.startDir} ${p.answer}`)).size).toBe(DAILY_PUZZLES.length)
  })

  it('is original: no puzzle repeats a practice task or a level objective', () => {
    const taken = new Set([
      ...PRACTICE_TASKS.map((t) => t.label),
      ...LEVELS.flatMap((l) => (l.test.kind === 'challenge' ? l.test.objectives.map((o) => o.label) : [])),
    ])
    for (const puzzle of DAILY_PUZZLES) expect(taken.has(puzzle.label), puzzle.id).toBe(false)
  })

  it('unlocks the World 2 commands and nothing later', () => {
    const world2 = LEVELS.filter((l) => l.world === 2).flatMap((l) => (l.test.kind === 'challenge' ? l.test.commands : []))
    for (const name of DAILY_COMMANDS) {
      expect(world2, name).toContain(name)
      expect(COMMAND_WORLDS[name], name).toBe(2)
    }
    expect([...DAILY_COMMANDS].sort()).toEqual(DAILY_COMMANDS)
  })

  for (const puzzle of DAILY_PUZZLES) {
    describe(puzzle.id, () => {
      it('is solved by its own answer, using World 2 commands only', () => {
        const words = tokenize(puzzle.answer)
        expect(words.ok && DAILY_COMMANDS.includes(words.tokens[0].text), puzzle.answer).toBe(true)
        expect(DAILY_COMMANDS).toContain(puzzle.command)
        const result = play(puzzle, puzzle.answer)
        expect(result.code, `${puzzle.answer}: ${result.stderr}`).toBe(0)
        expect(puzzle.check(result.state, result)).toBe(true)
      })

      it('is not solved before the player does anything, or by just looking around', () => {
        const state = begin(puzzle)
        for (const line of ['ls', 'pwd', 'whoami', 'history', 'cat map.txt', 'echo hello'].filter((l) => l !== puzzle.answer)) {
          const result = runCommand(state, line, OPTIONS)
          expect(puzzle.check(result.state, result), `${puzzle.id} after ${line}`).toBe(false)
        }
      })

      it('has a short task, a hint that keeps the answer back, and a real start folder', () => {
        expect(puzzle.label.length).toBeLessThanOrEqual(120)
        expect(puzzle.label).toMatch(/[.?!]$/)
        expect(puzzle.hint).toMatch(/[.?!]$/)
        expect(puzzle.hint).not.toContain(puzzle.answer)
        expect(play(puzzle, 'pwd').stdout).toBe(puzzle.startDir)
      })
    })
  }

  it('lets the player explore first: the treasure map can be read, then followed', () => {
    const puzzle = DAILY_PUZZLES.find((p) => p.id === 'treasure-map')!
    let state = begin(puzzle)
    for (const line of ['ls', 'cat map.txt', 'cd caves', 'cd deep']) {
      const step = runCommand(state, line, OPTIONS)
      expect(puzzle.check(step.state, step), line).toBe(false)
      state = step.state
    }
    const last = runCommand(state, 'cd vault', OPTIONS)
    expect(puzzle.check(last.state, last)).toBe(true)
  })

  it('accepts other right answers, and turns down near misses', () => {
    const by = (id: string) => DAILY_PUZZLES.find((p) => p.id === id)!
    const solves = (id: string, line: string) => {
      const result = play(by(id), line)
      return by(id).check(result.state, result)
    }
    expect(solves('long-way-home', 'cd')).toBe(true)
    expect(solves('long-way-home', 'cd /home/pip')).toBe(true)
    expect(solves('two-up', 'cd ../../')).toBe(true)
    expect(solves('two-up', 'cd /home/pip/caves')).toBe(false)
    expect(solves('two-up', 'cd ..')).toBe(false)
    expect(solves('door-password', 'echo waddle on')).toBe(true)
    expect(solves('door-password', 'echo Cold Snap')).toBe(false)
    expect(solves('count-sardines', 'echo 3')).toBe(false)
    expect(solves('home-from-afar', 'ls /home/pip')).toBe(false)
    expect(solves('both-letters', 'cat letters/from-mum.txt')).toBe(false)
    expect(solves('quick-help', 'ls')).toBe(false)
    expect(solves('manual-empty-file', 'man mkdir')).toBe(false)
  })
})
