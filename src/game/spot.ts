import { promptLine } from '../content/checks'
import type { QuizQuestion, QuizTest, SpotCase, SpotTest } from '../content/types'
import { ALL_COMMANDS, createShellState, runCommand } from '../shell'

// Spot the mistake: the learner reads a short terminal session in which the
// last command failed, and picks what went wrong. The session is not written
// by hand: the commands are run in the shell engine, so what the learner
// reads is what the terminal really prints.

export type SpotLine = { text: string; tone: 'in' | 'out' | 'err' }

/** The terminal session of a case: each command behind its prompt, then what it printed. */
export function spotTranscript(spot: SpotCase): SpotLine[] {
  let state = createShellState({ seedFs: spot.seedFs, cwd: spot.startDir })
  const lines: SpotLine[] = []
  for (const command of spot.commands) {
    lines.push({ text: `${promptLine(state)} ${command}`, tone: 'in' })
    const result = runCommand(state, command, { commands: ALL_COMMANDS })
    state = result.state
    if (result.stdout) for (const text of result.stdout.split('\n')) lines.push({ text, tone: 'out' })
    if (result.stderr) for (const text of result.stderr.split('\n')) lines.push({ text, tone: 'err' })
  }
  return lines
}

export const SPOT_PROMPT = 'What went wrong?'

/** The multiple choice part of a case, in the shape the quiz card shows. */
export function spotQuestion(spot: SpotCase): QuizQuestion {
  return { prompt: spot.prompt ?? SPOT_PROMPT, options: spot.options, correct: spot.correct, explain: spot.explain }
}

/** A spot test is scored like a quiz: one answer per case, 80% to clear. */
export function spotAsQuiz(test: SpotTest): QuizTest {
  return { kind: 'quiz', questions: test.cases.map(spotQuestion) }
}
