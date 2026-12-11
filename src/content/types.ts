import type { CommandResult, DirNode, ShellState } from '../shell'

/**
 * Predict, then run: before the player runs the command for an objective,
 * Pip asks what they think will happen. Any guess is fine, it is not graded.
 * After the command, Pip says whether the guess was right and points at the
 * line on screen that shows it.
 */
export type Predict = {
  /** Pip's question. It must not give the command away. */
  prompt: string
  /** Three choices. */
  options: [string, string, string]
  /** Index into options of what really happens. */
  correct: 0 | 1 | 2
  /**
   * The line on screen that shows the answer, after the command has run: a
   * line of its output, or the new prompt when a command prints nothing.
   * Use the helpers in checks.ts. An empty string means there is none.
   */
  proof: (shell: ShellState, last: CommandResult) => string
  /** One or two short sentences on why. */
  explain: string
}

export type Objective = {
  id: string
  /** Shown in the quest list, e.g. "Make a directory called treasure". */
  label: string
  /** Pip's gentle nudge toward this objective. */
  hint: string
  /** The exact command revealed by SHOW ANSWER. */
  answer: string
  why?: string
  /** Returns true once this objective is satisfied. */
  check: (shell: ShellState, last: CommandResult) => boolean
  /**
   * A recall objective: a command from an earlier world, with no hint. Pip
   * may say which world it came from, never the command. SHOW ANSWER only
   * appears after 3 tries.
   */
  recall?: boolean
  /** A "what do you think will happen?" question, asked while this objective is the current one. */
  predict?: Predict
}

export type ChallengeTest = {
  kind: 'challenge'
  /** Starting filesystem (root node). */
  seedFs: DirNode
  /** Absolute directory the learner starts in. */
  startDir: string
  /** Commands unlocked for this level. */
  commands: string[]
  objectives: Objective[]
  /** Commands already run before the player starts, so they show up in history (daily puzzles). */
  preRun?: string[]
  /**
   * A boss level: timed (the player can turn the timer off in settings), and
   * SHOW ANSWER only appears after 3 tries. Running out of time costs nothing.
   */
  boss?: { timeLimitSec: number }
  /**
   * Called after every command. Return a message if the mission can no
   * longer be won (an important file was deleted), and the level must be
   * restarted. Return null while all is well.
   */
  failure?: (shell: ShellState) => string | null
}

export type QuizQuestion = {
  prompt: string
  options: string[]
  /** Index into options of the correct answer. */
  correct: number
  explain: string
}

export type QuizTest = {
  kind: 'quiz'
  questions: QuizQuestion[]
}

/**
 * One step of a spot the mistake test: a short terminal session in which
 * the last command failed, and a multiple choice question about why.
 *
 * The session is not typed out here. The level player runs `commands` in
 * the shell engine and shows what it prints, so the output is always what
 * the terminal really says.
 */
export type SpotCase = {
  /** One short sentence: what the person was trying to do. It must not give the answer away. */
  goal: string
  /** Starting filesystem (root node) for this case. */
  seedFs: DirNode
  /** Absolute directory the commands are run in. */
  startDir: string
  /**
   * The command lines, run in order and shown with their output. Earlier
   * ones (an `ls`, say) can hold clues. One of them must fail.
   */
  commands: string[]
  /**
   * The line that reports the mistake, exactly as real GNU tools and bash
   * print it. A test checks that the terminal prints this very line.
   */
  error: string
  /** The question under the session. Left out, it is "What went wrong?". */
  prompt?: string
  /** Three or more causes to choose from. */
  options: string[]
  /** Index into options of the real cause. */
  correct: number
  /** One or two short sentences: where the clue is, and what would have worked. */
  explain: string
}

/** Spot the mistake. Scored like a quiz: 80% to clear, so use 5 (or 10) cases. */
export type SpotTest = {
  kind: 'spot'
  cases: SpotCase[]
}

export type Test = ChallengeTest | QuizTest | SpotTest

/**
 * A primary source the facts of a lesson were checked against: a manual page
 * or an official manual. An internal record. It is not shown to learners.
 */
export type LessonSource = { title: string; url: string }

export type Level = {
  /** Stable id, e.g. "w2-l4-dig-a-folder". */
  id: string
  world: number
  /** Position within the world, 1-based. */
  level: number
  title: string
  /** One-line summary for the map and headers. */
  blurb: string
  xp: number
  /**
   * The day (`YYYY-MM-DD`) every command of this level, and every command and
   * output its lesson shows, was last run on a real Linux system and matched.
   * Left out when that was not done: never set a date that was not earned.
   */
  lastChecked?: string
  /**
   * The knowledge break of this level: the id of a comic in
   * src/content/comics.ts. It is its own step, between the lesson pages and
   * the test. Left out, the level has no break.
   */
  knowledgeBreak?: string
  /** Short markdown pages, read before the test. */
  lessonPages: string[]
  /**
   * "You learned": 2 to 4 short points (inline markdown), shown on the level
   * clear screen and on the recap page once the level is cleared.
   */
  recap: string[]
  /**
   * Where the facts of this lesson were checked: primary sources only
   * (sources.test.ts). An internal record for whoever writes or reviews the
   * lesson. It is never shown on screen: lessons do not link to outside
   * reading, and everything a learner needs is inside the lesson.
   */
  sources?: LessonSource[]
  test: Test
}
