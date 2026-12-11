import type { ChallengeTest, Level } from './types'

/**
 * The commands a level counts as teaching: for a challenge level, its
 * `teaches` list, or every command it unlocks when it has none. A level may
 * let the learner use a command ahead of the level that teaches it properly
 * (Distro Families uses `cat` and `ls`, which World 2 teaches): it then
 * lists them in `commands` and leaves them out of `teaches`.
 */
export function taughtCommands(level: Pick<Level, 'test'>): string[] {
  if (level.test.kind !== 'challenge') return []
  return level.test.teaches ?? level.test.commands
}

/**
 * Every terminal a level has the learner work in: the practice of each task
 * (a level built to the Lesson standard), then the level's own challenge.
 */
export function terminalsOf(level: Pick<Level, 'test' | 'tasks'>): { name: string; test: ChallengeTest }[] {
  const practices = (level.tasks ?? []).map((task, i) => ({ name: `task ${i + 1}`, test: task.practice }))
  return level.test.kind === 'challenge' ? [...practices, { name: 'challenge', test: level.test }] : practices
}
