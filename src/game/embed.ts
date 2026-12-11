// The embeddable mini terminal (/embed): one practice task in a small page
// made to sit in an iframe on someone else's site. This file is the pure
// part: which task an address asks for, which commands it may use, and the
// next task for "Try another". The embed saves nothing in the browser.

import { taughtCommands } from '../content/levelCommands'
import { LEVELS } from '../content/levels'
import { PRACTICE_TASKS, type PracticeTask } from '../content/practice'

export const EMBED_PATH = '/embed'

/** The task shown when the address names none, or one that does not exist. */
export const DEFAULT_EMBED_TASK = 'ls-1'

/** Is this address the embed page? (With or without a trailing slash.) */
export function isEmbedPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === EMBED_PATH
}

/**
 * Is the page that is open right now the embed? Asked by the parts of the
 * site that save things (progress, the last page, the offline copy), so they
 * leave the browser alone inside someone else's page.
 */
export function isEmbedded(): boolean {
  try {
    return isEmbedPath(window.location.pathname)
  } catch {
    return false
  }
}

function defaultTask(pool: readonly PracticeTask[]): PracticeTask {
  return pool.find((t) => t.id === DEFAULT_EMBED_TASK) ?? pool[0]
}

/**
 * The task an address asks for. `?task=ls-2` names one task, `?command=cd`
 * the first task for a command; `task` wins when both are there. Anything
 * unknown gives the default task, never an error.
 */
export function embedTask(search: string, pool: readonly PracticeTask[] = PRACTICE_TASKS): PracticeTask {
  const params = new URLSearchParams(search)
  const id = params.get('task')?.trim().toLowerCase()
  const byId = id ? pool.find((t) => t.id === id) : undefined
  if (byId) return byId
  const command = params.get('command')?.trim().toLowerCase()
  const byCommand = command ? pool.find((t) => t.command === command) : undefined
  return byCommand ?? defaultTask(pool)
}

/**
 * The commands that work in a task's terminal: everything taught up to the
 * end of the world that teaches the task's command. A World 2 task gets the
 * World 2 commands, so the reader can look around first, and nothing later.
 */
export function embedCommands(task: PracticeTask): string[] {
  const teaches = LEVELS.find((l) => taughtCommands(l).includes(task.command))
  const world = teaches ? teaches.world : 0
  const names = new Set<string>([task.command])
  for (const level of LEVELS) {
    if (level.test.kind === 'challenge' && level.world <= world) level.test.commands.forEach((c) => names.add(c))
  }
  return [...names].sort()
}

/**
 * "Try another": the next task for the same command, going round the pool.
 * Null when the command has only this one task.
 */
export function nextEmbedTask(task: PracticeTask, pool: readonly PracticeTask[] = PRACTICE_TASKS): PracticeTask | null {
  const same = pool.filter((t) => t.command === task.command)
  if (same.length < 2) return null
  const at = same.findIndex((t) => t.id === task.id)
  return same[(at + 1) % same.length]
}
