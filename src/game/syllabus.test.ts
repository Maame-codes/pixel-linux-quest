import { describe, expect, it } from 'vitest'

import { LEVELS } from '../content/levels'
import { LINUX_TRACK } from '../content/tracks'
import type { Level, Objective, QuizQuestion, SpotCase } from '../content/types'
import type { World } from '../content/worlds'
import { teachingLevel } from './review'
import { worldOfCommand } from './spellbook'
import {
  aboutMinutes,
  commandsTaught,
  countWords,
  estimateMinutes,
  lessonWords,
  READING_WORDS_PER_MINUTE,
  SECONDS_PER_OBJECTIVE,
  SECONDS_PER_QUIZ_QUESTION,
  SECONDS_PER_SPOT_CASE,
  syllabus,
  testKind,
  testSteps,
  TEST_KIND_TEXT,
} from './syllabus'

const root = { kind: 'dir' as const, children: {} }

/** A lesson page of exactly n words. */
const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ')

const question: QuizQuestion = { prompt: 'Q', options: ['a', 'b'], correct: 0, explain: 'E' }
const spotCase: SpotCase = {
  goal: 'G',
  seedFs: root,
  startDir: '/',
  commands: ['ls nope'],
  error: 'x',
  options: ['a', 'b', 'c'],
  correct: 0,
  explain: 'E',
}
const objective: Objective = { id: 'o', label: 'L', hint: 'H', answer: 'ls', check: () => true }

function level(part: Partial<Level> & Pick<Level, 'test'>): Level {
  return { id: 'w1-l1-x', world: 1, level: 1, title: 'X', blurb: 'B', xp: 10, lessonPages: [], recap: ['a', 'b'], ...part }
}

const quiz = (n: number, pages: string[] = []) =>
  level({ lessonPages: pages, test: { kind: 'quiz', questions: Array.from({ length: n }, () => question) } })
const spot = (n: number, pages: string[] = []) =>
  level({ lessonPages: pages, test: { kind: 'spot', cases: Array.from({ length: n }, () => spotCase) } })
const challenge = (n: number, pages: string[] = [], extra: { commands?: string[]; boss?: boolean } = {}) =>
  level({
    lessonPages: pages,
    test: {
      kind: 'challenge',
      seedFs: root,
      startDir: '/',
      commands: extra.commands ?? [],
      objectives: Array.from({ length: n }, () => objective),
      ...(extra.boss ? { boss: { timeLimitSec: 480 } } : {}),
    },
  })

describe('counting words', () => {
  it('counts the pieces between spaces and line breaks', () => {
    expect(countWords('')).toBe(0)
    expect(countWords('   \n ')).toBe(0)
    expect(countWords('one two\nthree\n\nfour')).toBe(4)
  })

  it('does not count markdown marks that hold no letter or digit', () => {
    expect(countWords('- a list item')).toBe(3)
    expect(countWords('## A **bold** `ls -l` 42')).toBe(5)
    expect(countWords('```\n$ pwd\n```')).toBe(1)
  })

  it('adds up every lesson page of a level', () => {
    expect(lessonWords({ lessonPages: [words(10), words(5), ''] })).toBe(15)
  })
})

describe('the time estimate', () => {
  it('uses the stated assumptions', () => {
    expect(READING_WORDS_PER_MINUTE).toBe(150)
    expect(SECONDS_PER_QUIZ_QUESTION).toBe(30)
    expect(SECONDS_PER_SPOT_CASE).toBe(45)
    expect(SECONDS_PER_OBJECTIVE).toBe(45)
  })

  it('is reading time plus a fixed time per quiz question', () => {
    // 300 words = 2 minutes, 4 questions = 2 minutes.
    expect(estimateMinutes(quiz(4, [words(300)]))).toBe(4)
  })

  it('is reading time plus a fixed time per spot the mistake case', () => {
    // 150 words = 1 minute, 4 cases = 3 minutes.
    expect(estimateMinutes(spot(4, [words(150)]))).toBe(4)
  })

  it('is reading time plus a fixed time per terminal objective, boss or not', () => {
    // 150 words = 1 minute, 4 objectives = 3 minutes.
    expect(estimateMinutes(challenge(4, [words(100), words(50)]))).toBe(4)
    expect(estimateMinutes(challenge(4, [words(150)], { boss: true }))).toBe(4)
  })

  it('rounds up to a whole minute', () => {
    expect(estimateMinutes(quiz(2))).toBe(1)
    expect(estimateMinutes(quiz(1))).toBe(1)
    expect(estimateMinutes(quiz(3))).toBe(2)
    expect(estimateMinutes(quiz(2, [words(1)]))).toBe(2)
    expect(estimateMinutes(quiz(0, [words(150)]))).toBe(1)
    expect(estimateMinutes(quiz(0, [words(151)]))).toBe(2)
  })

  it('says the time as an estimate in words', () => {
    expect(aboutMinutes(1)).toBe('About 1 minute')
    expect(aboutMinutes(6)).toBe('About 6 minutes')
    expect(aboutMinutes(59)).toBe('About 59 minutes')
    expect(aboutMinutes(60)).toBe('About 1 hour')
    expect(aboutMinutes(61)).toBe('About 1 hour 1 minute')
    expect(aboutMinutes(125)).toBe('About 2 hours 5 minutes')
  })
})

describe('the kind of test', () => {
  it('tells quiz, challenge, spot and boss apart', () => {
    expect(testKind(quiz(5))).toBe('quiz')
    expect(testKind(spot(5))).toBe('spot')
    expect(testKind(challenge(3))).toBe('challenge')
    expect(testKind(challenge(3, [], { boss: true }))).toBe('boss')
  })

  it('counts questions, cases and objectives', () => {
    expect(testSteps(quiz(5))).toBe(5)
    expect(testSteps(spot(4))).toBe(4)
    expect(testSteps(challenge(3))).toBe(3)
  })

  it('has a name for every kind', () => {
    for (const text of Object.values(TEST_KIND_TEXT)) expect(text).not.toBe('')
  })
})

describe('commands taught', () => {
  it('keeps only the commands this level is the first to unlock', () => {
    const teaches = (command: string) => (command === 'ls' ? 'w1-l0-earlier' : 'w1-l1-x')
    expect(commandsTaught(challenge(1, [], { commands: ['ls', 'cd', 'pwd'] }), teaches)).toEqual(['cd', 'pwd'])
  })

  it('is empty for a quiz and for spot the mistake', () => {
    expect(commandsTaught(quiz(5), () => 'w1-l1-x')).toEqual([])
    expect(commandsTaught(spot(5), () => 'w1-l1-x')).toEqual([])
  })
})

describe('the syllabus of made-up content', () => {
  const worlds: World[] = [
    { num: 1, name: 'One', topic: 'T', levelCount: 2, color: '#41a6f6', icon: 'island' },
    { num: 2, name: 'Two', topic: 'T', levelCount: 3, color: '#ef7d57', icon: 'cave' },
  ]
  const second = { ...quiz(4, [words(300)]), id: 'w1-l2-b', level: 2 }
  const first = { ...challenge(4, [words(150)], { commands: ['ls'] }), id: 'w1-l1-a', level: 1 }
  const made = syllabus(worlds, [second, first], () => 'w1-l1-a')

  it('lists a world’s levels in play order with their facts', () => {
    expect(made.worlds[0].levels.map((l) => l.level.id)).toEqual(['w1-l1-a', 'w1-l2-b'])
    expect(made.worlds[0].levels[0]).toMatchObject({ commands: ['ls'], kind: 'challenge', steps: 4, minutes: 4 })
    expect(made.worlds[0].levels[1]).toMatchObject({ commands: [], kind: 'quiz', steps: 4, minutes: 4 })
  })

  it('adds the levels up for the world and the worlds up for the course', () => {
    expect(made.worlds[0].minutes).toBe(8)
    expect(made.minutes).toBe(8)
    expect(made.levelCount).toBe(2)
  })

  it('keeps a world with no levels, empty', () => {
    expect(made.worlds[1]).toEqual({ world: worlds[1], levels: [], minutes: 0 })
  })
})

describe('the syllabus of the real course', () => {
  const real = syllabus()
  const entries = real.worlds.flatMap((w) => w.levels)

  it('has every world of the track, in order', () => {
    expect(real.worlds.map((w) => w.world)).toEqual(LINUX_TRACK.worlds)
  })

  it('has every level once, in play order', () => {
    expect(entries.map((e) => e.level.id)).toEqual(LEVELS.map((l) => l.id))
    expect(real.levelCount).toBe(LEVELS.length)
  })

  it('gives every level a time of at least a minute, and totals that add up', () => {
    for (const entry of entries) expect(entry.minutes).toBeGreaterThanOrEqual(1)
    for (const world of real.worlds) expect(world.minutes).toBe(world.levels.reduce((n, l) => n + l.minutes, 0))
    expect(real.minutes).toBe(entries.reduce((n, l) => n + l.minutes, 0))
  })

  it('names each command under one level only: the one the review and the spellbook say teaches it', () => {
    const seen = new Set<string>()
    for (const { level, commands } of entries) {
      for (const command of commands) {
        expect(seen.has(command)).toBe(false)
        seen.add(command)
        expect(teachingLevel(command)).toBe(level.id)
        expect(worldOfCommand(command)).toBe(level.world)
      }
    }
    const unlocked = new Set(LEVELS.flatMap((l) => (l.test.kind === 'challenge' ? l.test.commands : [])))
    expect([...seen].sort()).toEqual([...unlocked].sort())
  })

  it('knows the levels it is easy to check by eye', () => {
    const byId = new Map(entries.map((e) => [e.level.id, e]))
    expect(byId.get('w2-l4-dig-a-folder')?.commands).toEqual(['mkdir', 'touch'])
    expect(byId.get('w2-l3-finding-your-way')?.commands).toEqual([])
    expect(byId.get('w1-l1-what-is-linux')?.kind).toBe('tasks')
    expect(byId.get('w3-l6-what-went-wrong')?.kind).toBe('spot')
    expect(byId.get('w3-l6-forest-fire')?.kind).toBe('boss')
  })
})
