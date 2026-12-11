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

/**
 * Answer by doing: a question whose answer is on the screen only after the
 * learner has run a command and read what it printed. It is asked in a card
 * above the terminal while its objective is the current one. Picking the
 * right option completes the objective; a wrong pick costs nothing and gets
 * `nudge`. The answer must not be in the lesson pages.
 */
export type Ask = {
  question: string
  /** Three or four choices. */
  options: string[]
  /** Index into options of the right one. */
  correct: number
  /** Shown after a wrong pick: where to look, never the answer. */
  nudge: string
  /** Shown after the right pick: the line that held the answer, and what it means. */
  right: string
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
  /** A mistake made on purpose, to see the error: `answer` is a command that fails. */
  mistake?: boolean
  /**
   * Answer by doing. With `ask`, the objective is completed by picking the
   * right option, not by a command: `check` must return false, `answer` is
   * the command that puts the answer on screen and `hint` says where to look.
   */
  ask?: Ask
}

export type ChallengeTest = {
  kind: 'challenge'
  /** Starting filesystem (root node). */
  seedFs: DirNode
  /** Absolute directory the learner starts in. */
  startDir: string
  /** Commands unlocked for this level. */
  commands: string[]
  /**
   * The commands this level counts as teaching, when that is not all of
   * `commands` (see src/content/levelCommands.ts). Left out, it teaches every
   * command it unlocks.
   */
  teaches?: string[]
  /** The machine's name, shown in the prompt and by `uname -n`. Left out, it is "island". */
  host?: string
  /**
   * A final challenge with no hints: Pip does not nudge, and "Stuck? Show me"
   * still appears after 3 tries on an objective.
   */
  noHints?: boolean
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
 * One task of a level built to the Lesson standard (CLAUDE.md): a few short
 * pages to read, then a terminal of its own where the learner does 2 to 4
 * things and answers 1 or 2 questions by running commands (objectives with
 * `ask`). A task has hints; the level's `test` is the final challenge.
 */
export type LessonTask = {
  /** A few words, shown in the trail's label: "What a distro is". */
  title: string
  /** Read: 2 to 4 short markdown pages, about 80 words each at most. */
  pages: string[]
  /** Do and answer by doing, in one terminal. Never a boss, never `noHints`. */
  practice: ChallengeTest
}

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
  /**
   * A level built to the Lesson standard: its tasks, in order. `test` is then
   * the final challenge (a challenge with `noHints`), and `lessonPages` must
   * be every task's pages in order (use `pagesOf(tasks)`), so the syllabus,
   * the glossary links and the checks on lesson text see them.
   */
  tasks?: LessonTask[]
  /** For a level with tasks: the knowledge break comes after this many tasks. */
  breakAfterTask?: number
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
