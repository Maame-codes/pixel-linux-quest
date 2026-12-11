// The syllabus: every world and every level of a track, with what a level
// teaches (its own recap), the commands it teaches, the kind of test and
// about how long it takes. Everything is worked out from the content, so a
// new level shows up here by itself.
//
// THE TIME ESTIMATE, one formula for every level:
//
//   seconds = words in the lesson pages / READING_WORDS_PER_MINUTE * 60
//           + quiz questions       * SECONDS_PER_QUIZ_QUESTION
//           + spot the mistake cases * SECONDS_PER_SPOT_CASE
//           + terminal objectives  * SECONDS_PER_OBJECTIVE
//             (in a level made of tasks: every step of every task, a question
//             answered in the terminal included, plus the final challenge)
//           + SECONDS_PER_KNOWLEDGE_BREAK, for a level with a knowledge break
//   minutes = seconds / 60, rounded up to a whole minute
//
// A level has one kind of test, so only one of the three test terms counts.
// The five numbers are assumptions chosen for a beginner. Nobody was timed.
// A world's time is the sum of its levels' minutes, and the course's time
// is the sum of its worlds'.

import { DEFAULT_TRACK, levelsOfTrack, worldsOfTrack } from '../content/tracks'
import type { Level } from '../content/types'
import type { World } from '../content/worlds'
import { teachingLevel } from './review'

/** Assumed reading speed of a beginner taking in new ideas. Not measured. */
export const READING_WORDS_PER_MINUTE = 150
/** Assumed time to read and answer one quiz question. Not measured. */
export const SECONDS_PER_QUIZ_QUESTION = 30
/** Assumed time to read one spot the mistake session and answer it. Not measured. */
export const SECONDS_PER_SPOT_CASE = 45
/** Assumed time to work out and type the command for one terminal objective. Not measured. */
export const SECONDS_PER_OBJECTIVE = 45
/** Assumed time to read a knowledge break, the comic in the middle of a level. Not measured. */
export const SECONDS_PER_KNOWLEDGE_BREAK = 60

export type TestKind = 'quiz' | 'challenge' | 'spot' | 'boss' | 'tasks'

/** How each kind of test is named on the page. */
export const TEST_KIND_TEXT: Record<TestKind, string> = {
  quiz: 'Quiz',
  challenge: 'Terminal challenge',
  spot: 'Spot the mistake',
  boss: 'Boss level, a timed terminal challenge',
  tasks: 'Tasks in the terminal, then a final challenge',
}

export type SyllabusLevel = {
  level: Level
  /** The commands this level is the first to unlock, in the order the level lists them. */
  commands: string[]
  kind: TestKind
  /** Quiz questions, spot the mistake cases or terminal objectives. */
  steps: number
  minutes: number
}

export type SyllabusWorld = {
  world: World
  /** Empty for a world that has no levels yet. */
  levels: SyllabusLevel[]
  /** The sum of the levels' minutes. 0 for a world with no levels. */
  minutes: number
}

export type Syllabus = {
  worlds: SyllabusWorld[]
  /** Levels that exist today. */
  levelCount: number
  /** The sum of the worlds' minutes. */
  minutes: number
}

/** Words in a piece of lesson text: the pieces between spaces that hold a letter or a digit. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((piece) => /[\p{L}\p{N}]/u.test(piece)).length
}

export function lessonWords(level: Pick<Level, 'lessonPages'>): number {
  return level.lessonPages.reduce((sum, page) => sum + countWords(page), 0)
}

export function testKind(level: Pick<Level, 'test' | 'tasks'>): TestKind {
  const { test } = level
  if (level.tasks) return 'tasks'
  if (test.kind === 'challenge') return test.boss ? 'boss' : 'challenge'
  return test.kind
}

/** How many questions, cases or objectives a level's test has. */
export function testSteps(level: Pick<Level, 'test' | 'tasks'>): number {
  const { test } = level
  // A level made of tasks: everything done in its terminals, the final challenge included.
  const inTasks = (level.tasks ?? []).reduce((sum, task) => sum + task.practice.objectives.length, 0)
  if (test.kind === 'challenge') return inTasks + test.objectives.length
  if (test.kind === 'quiz') return test.questions.length
  return test.cases.length
}

function secondsPerStep(level: Pick<Level, 'test'>): number {
  if (level.test.kind === 'quiz') return SECONDS_PER_QUIZ_QUESTION
  if (level.test.kind === 'spot') return SECONDS_PER_SPOT_CASE
  return SECONDS_PER_OBJECTIVE
}

/** About how long a level takes, in whole minutes. The formula is at the top of this file. */
export function estimateMinutes(level: Pick<Level, 'lessonPages' | 'test' | 'knowledgeBreak' | 'tasks'>): number {
  const reading = (lessonWords(level) / READING_WORDS_PER_MINUTE) * 60
  const test = testSteps(level) * secondsPerStep(level)
  const comic = level.knowledgeBreak ? SECONDS_PER_KNOWLEDGE_BREAK : 0
  return Math.ceil((reading + test + comic) / 60)
}

/**
 * The commands a level teaches: the ones it is the first level, in play
 * order, to unlock. `teaches` says which level that is for a command, and
 * is the same rule the spaced review uses.
 */
export function commandsTaught(
  level: Pick<Level, 'id' | 'test'>,
  teaches: (command: string) => string | null = teachingLevel,
): string[] {
  if (level.test.kind !== 'challenge') return []
  return level.test.commands.filter((command) => teaches(command) === level.id)
}

/** "About 6 minutes", "About 1 minute", or "About 1 hour 5 minutes" from an hour up. */
export function aboutMinutes(minutes: number): string {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  if (minutes < 60) return `About ${plural(minutes, 'minute')}`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `About ${plural(hours, 'hour')}` : `About ${plural(hours, 'hour')} ${plural(rest, 'minute')}`
}

/** The whole syllabus of a track. Worlds and levels default to the real content; tests pass their own. */
export function syllabus(
  worlds: World[] = worldsOfTrack(DEFAULT_TRACK),
  levels: Level[] = levelsOfTrack(DEFAULT_TRACK),
  teaches: (command: string) => string | null = teachingLevel,
): Syllabus {
  const out = worlds.map((world): SyllabusWorld => {
    const mine = levels
      .filter((level) => level.world === world.num)
      .sort((a, b) => a.level - b.level)
      .map(
        (level): SyllabusLevel => ({
          level,
          commands: commandsTaught(level, teaches),
          kind: testKind(level),
          steps: testSteps(level),
          minutes: estimateMinutes(level),
        }),
      )
    return { world, levels: mine, minutes: mine.reduce((sum, l) => sum + l.minutes, 0) }
  })
  return {
    worlds: out,
    levelCount: out.reduce((sum, w) => sum + w.levels.length, 0),
    minutes: out.reduce((sum, w) => sum + w.minutes, 0),
  }
}
