import type { Level } from './types'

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
