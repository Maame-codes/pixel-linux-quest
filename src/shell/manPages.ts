// Which commands have a manual page, and the one-line index that
// `man -k` and `apropos` search.
//
// On a real system a manual page belongs to a program file. A command that
// exists only inside the shell (cd, help, history, type) has no page of its
// own: bash documents those in its own manual, and `help NAME` shows them.
// pwd and echo are built into bash too, but they are also program files in
// /usr/bin, and those have pages.

import type { Command } from './types'

/** Commands that are built into the shell and are not also a program file. */
export const SHELL_ONLY = ['cd', 'help', 'history', 'type']

export const hasManual = (cmd: Command): boolean => !SHELL_ONLY.includes(cmd.name)

/** The line man prints when it has no page for a name. */
export const noManualEntry = (name: string): string => `No manual entry for ${name}`

/**
 * One line of the index, laid out as man-db prints it: the name with its
 * section in brackets, filled to 20 columns, then " - " and the one-line
 * description. Section 1 is "user commands", and every command here is one.
 */
export function whatisLine(cmd: Command): string {
  return `${`${cmd.name} (1)`.padEnd(20)} - ${cmd.summary}`
}

/**
 * The pages whose name or one-line description contains any of the words,
 * upper and lower case alike, sorted by name: what `apropos WORD...` and
 * `man -k WORD...` print.
 */
export function aproposLines(words: string[], commands: Command[]): string[] {
  const wanted = words.map((w) => w.toLowerCase())
  return commands
    .filter(hasManual)
    .filter((cmd) => wanted.some((w) => cmd.name.toLowerCase().includes(w) || cmd.summary.toLowerCase().includes(w)))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(whatisLine)
}

/** What apropos (and man -k) answers for these words: the lines, or man-db's "nothing appropriate". */
export function aproposOutput(words: string[], commands: Command[]): { stdout?: string; stderr?: string; code: number } {
  if (words.length === 0) return { stderr: 'apropos what?', code: 1 }
  const out: string[] = []
  const err: string[] = []
  // Like man-db: each word is looked up by itself, and a word with no match is reported.
  const seen = new Set<string>()
  for (const word of words) {
    const lines = aproposLines([word], commands)
    if (lines.length === 0) err.push(`${word}: nothing appropriate.`)
    for (const line of lines) {
      if (!seen.has(line)) out.push(line)
      seen.add(line)
    }
  }
  out.sort((a, b) => a.localeCompare(b))
  return { stdout: out.join('\n') || undefined, stderr: err.join('\n') || undefined, code: out.length > 0 ? 0 : 16 }
}
