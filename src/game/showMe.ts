// "Show me": the one way a stuck learner gets to see the answer to a terminal
// objective, in levels, the daily puzzle, weak spots practice and spaced
// review. It is offered after a few failed tries, shows the command and (where
// the content has one) a line on why it works, and types nothing for the
// learner. Pure: the pages keep the count and decide where it is drawn.

/** "Show me" is offered after this many failed tries on one objective. */
export const TRIES_BEFORE_SHOW_ME = 3

/**
 * A failed try: a command that ran and did not complete the current
 * objective. An empty line runs nothing, so it is not a try.
 */
export function isFailedTry(input: string, completed: boolean): boolean {
  return input.trim() !== '' && !completed
}

/** The count of failed tries on an objective after one more line was entered. */
export function countTry(tries: number, input: string, completed: boolean): number {
  return isFailedTry(input, completed) ? tries + 1 : tries
}

/** True once "Show me" may be offered. */
export function showMeReady(tries: number): boolean {
  return tries >= TRIES_BEFORE_SHOW_ME
}

export type Solution = {
  /** The command to type. */
  answer: string
  /** One line on why it works, or null where the content has none. */
  why: string | null
}

/** What "Show me" reveals for an objective or task, or null when it has no answer written. */
export function solutionOf(source: { answer: string; why?: string }): Solution | null {
  const answer = source.answer.trim()
  if (answer === '') return null
  const why = source.why?.trim() ?? ''
  return { answer, why: why === '' ? null : why }
}

export type ShowMeView =
  /** Nothing to show: not enough tries yet, or no answer written. */
  | { kind: 'hidden' }
  /** The "Show me" link is offered. */
  | { kind: 'offer' }
  /** The learner asked: the answer and its reason are on screen. */
  | { kind: 'shown'; solution: Solution }

/**
 * What to draw for one objective. `asked` is whether the learner pressed
 * "Show me" for this objective. The link is never offered before the tries
 * are in, whatever `asked` says.
 */
export function showMeView(source: { answer: string; why?: string }, tries: number, asked: boolean): ShowMeView {
  const solution = solutionOf(source)
  if (!solution || !showMeReady(tries)) return { kind: 'hidden' }
  return asked ? { kind: 'shown', solution } : { kind: 'offer' }
}
